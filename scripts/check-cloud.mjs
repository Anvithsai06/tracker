import { PGlite } from '@electric-sql/pglite'
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
const a='10000000-0000-4000-8000-000000000001',b='20000000-0000-4000-8000-000000000002'
await db.exec(`create schema auth;create role authenticated; create role anon;create table auth.users(id uuid primary key);
insert into auth.users values ('${a}'),('${b}');
create function auth.uid() returns uuid language sql as 'select current_setting(''test.uid'')::uuid';`)
for(const f of readdirSync('supabase/migrations').sort())await db.exec(readFileSync('supabase/migrations/'+f,'utf8'))
await db.exec(`set role authenticated; set test.uid='${a}'`)
const call=async(owner,version,op,payload)=>(await db.query('select public.sync_workouts($1,$2,$3,$4) result',[owner,version,op,payload])).rows[0].result
const payload={profile:{name:'Test'},active:null,history:[{id:'one',start:1,end:2,items:[{target:{exercise:'v1-00'},sets:[{kg:2,reps:5,status:'done',completedAt:2}]}]}]}
assert.equal((await call(a,0,'write',payload)).cursor,1)
assert.equal((await call(a,0,'write',payload)).cursor,1)
assert.equal((await call(a,0,'other',payload)).conflict,true)
await assert.rejects(call(a,0,'write',{}),/receipt mismatch/)
await assert.rejects(call(b,0,null,null),/identity mismatch/)
await assert.rejects(db.exec('delete from public.sessions'),/permission denied/)
assert.equal((await db.query('select * from public.completed_sets')).rows.length,1)
payload.history[0].items[0].sets[0].status='pending'
await assert.rejects(call(a,1,'bad',payload),/invalid history/)
assert.equal((await call(a,1,null,null)).history.length,0)
await db.exec(`set test.uid='${b}'`)
assert.equal((await db.query('select * from public.sessions')).rows.length,0)
assert.equal((await call(b,0,null,null)).cursor,0)
await db.exec('set role anon')
await assert.rejects(call(b,0,null,null),/permission denied/)
await db.close()
console.log('Postgres migrations, ownership, RLS, atomicity, receipts, conflicts and deltas passed')
