import 'fake-indexeddb/auto'
import {IDBFactory} from 'fake-indexeddb'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
import {test,expect,vi} from 'vitest'
import {openIndexed} from '../apps/web/app/indexed.ts'
import {openSQLite} from '../apps/mobile/sqlite.ts'
import {space,defaults,report,weight,kilograms,authenticate,Tracker} from '../packages/persistence/src/index.ts'
const owner='10000000-0000-4000-8000-000000000001'
const factory=new IDBFactory()
const at=1798000000000
function mobile(){
 const db=new DatabaseSync(':memory:')
 return openSQLite({execSync:q=>db.exec(q),getAllSync:(q,...args)=>db.prepare(q).all(...args),runSync:(q,...args)=>db.prepare(q).run(...args),closeSync:()=>db.close()})
}
test('guest and account partitions, invalid identity, units and validation',async()=>{
 expect(space(null)).toBe('aesthetic-workouts')
 expect(()=>space('../guest')).toThrow()
 const guest=await openIndexed(factory,space(null))
 const user=await openIndexed(factory,space(owner))
 expect((await user.commit({id:'x',base:0,action:{type:'profile',profile:{...defaults,name:'Sam'}}})).kind).toBe('saved')
 expect((await guest.load()).profile).toBeUndefined()
 const p={...defaults,unit:'lb'}
 expect(kilograms(weight(12.5,p),p)).toEqual(12.5)
 guest.close();user.close()
})
test('auth routes recovery OTP before password update and refuses malformed inputs',async()=>{
 const auth={verifyOtp:vi.fn(async()=>({})),updateUser:vi.fn(async()=>({})),signUp:vi.fn(),signInWithPassword:vi.fn(),resetPasswordForEmail:vi.fn()}
 const run=(mode,code)=>authenticate({auth},mode,'qa@example.org','fixture-password',code)
 await run('Reset password','bad')
 expect(auth.verifyOtp).not.toHaveBeenCalled()
 await run('Reset password','123456')
 expect(auth.verifyOtp).toHaveBeenCalledWith({email:'qa@example.org',token:'123456',type:'recovery'})
 expect(auth.updateUser).toHaveBeenCalledOnce()
 auth.verifyOtp.mockResolvedValueOnce({error:Error('expired')})
 await expect(run('Reset password','123456')).rejects.toThrow('expired')
 expect(auth.updateUser).toHaveBeenCalledOnce()
})
test('IndexedDB ↔ PostgreSQL ↔ SQLite, lost acknowledgment, offline conflict and merged history',async()=>{
 const server=new PGlite()
 const web=await openIndexed(factory,'integration'),native=mobile()
 try{
 await server.exec(`create schema auth;create role authenticated;create role anon;create table auth.users(id uuid primary key);
 insert into auth.users values ('${owner}');create function auth.uid() returns uuid language sql as 'select ''${owner}''::uuid';`)
 for(const f of readdirSync('supabase/migrations').sort())await server.exec(readFileSync('supabase/migrations/'+f,'utf8'))
 await server.exec('set role authenticated')
 const rpc=async(...args)=>(await server.query('select public.sync_workouts($1,$2,$3,$4) as result',[owner,...args])).rows[0].result
 let n=0
 const start=async(r,id)=>{const t=new Tracker(async()=>({...r,close:()=>undefined}),()=>at+n,()=>id+'-'+ ++n)
 await t.reload()
 await t.send({type:'start',plan:'plan-v1-00'})
 const set=t.get().data.active.items[0].sets[0].id
 await t.send({type:'complete',set})
 return t}
 const t=await start(web,'web')
 await expect(web.synchronize(async(...args)=>{await rpc(...args);throw Error('lost')})).rejects.toThrow('lost')
 expect((await web.load()).queue.pending).toBeTruthy()
 expect(await web.synchronize(rpc)).toBe('updated')
 expect(await native.synchronize(rpc)).toBe('updated')
 expect((await native.load()).active.timer).toEqual(t.get().data.active.timer)
 await t.reload()
 await t.send({type:'finish',confirmEarly:true})
 await web.synchronize(rpc)
 await native.synchronize(rpc)
 const a=await start(native,'android')
 const b=await start(web,'browser')
 await a.send({type:'finish',confirmEarly:true})
 await b.send({type:'finish',confirmEarly:true})
 await web.synchronize(rpc)
 const cursor=await native.synchronize(rpc)
 expect(cursor).toBe(3)
 expect(await native.synchronize(rpc,{cursor,pick:'cloud'})).toBe('updated')
 expect((await native.load()).history).toHaveLength(3)
 expect((await native.load()).queue.dirty).toHaveLength(1)
 await native.synchronize(rpc);await web.synchronize(rpc)
 const d=await web.load()
 expect(d.history).toEqual((await native.load()).history)
 const stats=report(d,at+100,x=>Math.floor(x/86400000))
 expect(stats.xp).toBe(300)
 expect(stats.bars.at(-1)).toBe(3)
 expect(stats.gains).toHaveLength(0)
 expect(await web.synchronize(rpc)).toBe('current')
 }finally{web.close();native.close();await server.close()}
},30000)
