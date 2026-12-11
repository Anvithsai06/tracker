import { apply, start } from '@aesthetic/workout-engine'
import type { Active, Command, History } from '@aesthetic/workout-engine'
import { catalog } from '@aesthetic/exercise-library'
import { encode, decode, headSchema, historySchema } from './schema.ts'
import type { Head } from './schema.ts'

import {defaults,profileSchema,type Profile} from './profile.ts'
export * from './profile.ts'
export type Action = {type:'profile';profile:Profile}| { type: 'start'; plan: string; session: string; at: number;rest?:number } | Command
export interface Operation {
  id: string
  base: number
  action: Action
}
export interface Snapshot {
  revision: number
  active: Active | null
  history: History[]
  profile?:Profile
  queue?:NonNullable<Head['queue']>
  recovered: boolean
}
export type Outcome =
  | { kind: 'saved' | 'duplicate'; revision: number }
  | { kind: 'conflict' | 'failed' | 'damaged' | 'invalid' }
export interface Repository {
  synchronize(remote:Exchange,choice?:Choice):Promise<'current'|'updated'|'retry'|number>
  load(): Promise<Snapshot>
  commit(op: Operation): Promise<Outcome>
  close(): void
}
export type Table = 'records' | 'copies'
export interface Write {
  table: Table
  key: string
  value: string
  insert?: boolean
}
export interface Batch {
  records: Map<string, unknown>
  copies: Map<string, unknown>
  writes: Write[]
}
// null selects the head and all finished sessions. Commit reads only head and receipt.
// The callback must be synchronous. Resolve only after the transaction has committed.
export interface Driver {
  atomic<T>(keys: string[] | null, change: (batch: Batch) => T): Promise<T>
  close(): void
}
export class Damaged extends Error {}
const empty: Head = { version: 1, revision: 0, count: 0, active: null }
function both(b: Batch, key: string, value: unknown, insert = false) {
  const raw = encode(value)
  for (const table of ['records', 'copies'] as const)
    b.writes.push({ table, key, value: raw, insert })
}
function verified<T>(b: Batch, key: string, parse: (input: unknown) => T) {
  const first = b.records.get(key),
    second = b.copies.get(key)
  function read(raw: unknown) {
    try {
      if (typeof raw === 'string') return parse(decode(raw))
    } catch {
      return undefined
    }
  }
  const a = read(first),
    c = first === second ? a : read(second)
  if (a === undefined && c === undefined) throw new Damaged('No valid copy of ' + key)
  if (a !== undefined && c !== undefined && first !== second)
    throw new Damaged('Diverging copies of ' + key)
  return { value: (a ?? c) as T, recovered: first !== second }
}
function readHead(b: Batch) {
  if (!b.records.has('head') && !b.copies.has('head')) throw new Damaged('Missing workout state')
  return verified(b, 'head', (v) => headSchema.parse(v))
}
export const initialHead = encode(empty)
export function repository(driver: Driver): Repository {
  return {
    close: () => driver.close(),
    load: () =>
      driver.atomic(null, (b) => {
        const h = readHead(b)
        let recovered = h.recovered
        const keys = new Set([...b.records.keys(), ...b.copies.keys()])
        keys.delete('head')
        if (keys.size !== h.value.count) throw new Damaged('History count mismatch')
        const history: History[] = []
        const ids = new Set<string>()
        if (h.value.active) ids.add(h.value.active.id)
        for (let n = h.value.count; n > 0; n--) {
          const row = verified(b, 'h:' + n, (v) => historySchema.parse(v))
          recovered ||= row.recovered
          if (ids.has(row.value.id)) throw new Damaged('Duplicate session')
          ids.add(row.value.id)
          history.push(row.value)
        }
        history.sort((a,b)=>b.end-a.end)
        return { revision: h.value.revision, active: h.value.active,history,recovered,...(h.value.profile?{profile:h.value.profile}:{}),...(h.value.queue?{queue:h.value.queue}:{}) }
      }),
    async synchronize(remote,choice){
      const local=await this.load()
      const queue=local.queue??{cursor:0,pending:null,dirty:[]}
      const dirty=new Set(queue.dirty)
      const history=local.history.filter(h=>dirty.has(h.id))
      if(history.length!==dirty.size||local.recovered)throw new Damaged('Repair local data before syncing')
      const payload=queue.pending?{history,profile:local.profile??defaults,active:local.active}:null
      const response=reply.parse(await remote(queue.cursor,queue.pending,payload))
      if(response.cursor<queue.cursor||(!response.conflict&&queue.pending&&response.cursor===queue.cursor))throw new Damaged('Unexpected version')
      if(response.conflict&&choice?.cursor!==response.cursor)return response.cursor
      if(response.cursor===queue.cursor)return 'current'
      const keep=response.conflict&&choice?.pick==='device'
      const ids=new Map(local.history.map(h=>[h.id,h]))
      const incoming:History[]=[]
      for(const h of response.history){
        const old=ids.get(h.id)
        if(old&&JSON.stringify(old)!==JSON.stringify(h))throw new Damaged('Conflicting completed sessions')
        if(!old)incoming.push(h)
        ids.set(h.id,h)
        dirty.delete(h.id)
      }
      if(!response.conflict&&dirty.size)throw new Damaged('Missing completion receipt')
      const cloud=headSchema.parse({version:1,revision:Number.MAX_SAFE_INTEGER,active:response.active,count:0}).active
      if(!response.profile)throw new Damaged('Missing profile')
      const active=keep?local.active:cloud
      if(active&&ids.has(active.id))throw new Damaged('Already completed on another device')
      const pending=keep||dirty.size?'merge-'+response.cursor+'-'+queue.pending:null
      const next=headSchema.parse({version:1,count:ids.size,revision:Math.max(local.revision+1,ids.size,(active?.revision??0)+1),profile:keep?local.profile??defaults:response.profile,active,queue:{cursor:response.cursor,pending,dirty:[...dirty]}})
      return driver.atomic(incoming.map(h=>'used:'+h.id),b=>{
       const current=readHead(b)
       if(current.recovered||current.value.revision!==local.revision)return 'retry' as const
       if(response.conflict)both(b,'archive:'+local.revision,{local:current.value,remote:response},true)
       let n=local.history.length
       for(const h of incoming){
         both(b,'h:'+(++n),h,true)
         if(!b.records.has('used:'+h.id))b.writes.push({table:'records',key:'used:'+h.id,value:'remote',insert:true})
       }
       both(b,'head',next)
       return 'updated' as const
      })
    },
    async commit(input) {
      try {
        const action = input.action
        // Snapshot nested values before IndexedDB yields to another task.
        const op: Operation = {
          ...input,
          action:
            action.type==='profile'?{...action,profile:profileSchema.parse(action.profile)}:action.type === 'append'
              ? { ...action, target: { ...action.target } }
              : (action.type === 'edit' || action.type === 'add') && action.value
                ? { ...action, value: { ...action.value } }
                : { ...action },
        }
        if (!op.id.trim() || !Number.isSafeInteger(op.base) || op.base < 0)
          return { kind: 'invalid' }
        const key = 'op:' + op.id
        const fingerprint = encode(op)
        return await driver.atomic<Outcome>(
          [key, ...(op.action.type === 'start' ? ['used:' + op.action.session] : [])],
          (b) => {
            const { value: head, recovered } = readHead(b)
            if (b.records.has(key))
              return b.records.get(key) === fingerprint
                ? { kind: 'duplicate', revision: head.revision }
                : { kind: 'conflict' }
            if (head.revision !== op.base) return { kind: 'conflict' }
            let active: Active | null = null,
              finished: History | null = null
            const action = op.action
            try {
              if(action.type==='profile') active=head.active
              else if (action.type === 'start') {
                const single=catalog.exercises.find(e=>e.id===action.plan)
                const plan = single?{id:single.id,name:single.name,items:[{exercise:single.id,reps:single.reps,kg:0,count:3,rest:single.rest}]}:catalog.templates.find((t) => t.id === action.plan)
                if (head.active || !plan || b.records.has('used:' + action.session))
                  return { kind: 'invalid' }
                active = start({ id: action.session, plan:action.rest==null?plan:{...plan,items:plan.items.map(i=>({...i,rest:action.rest??i.rest}))}, at: action.at })
              } else {
                if (!head.active) return { kind: 'conflict' }
                const result = apply(head.active, action)
                if (result.kind === 'active') {
                  if (result.active === head.active) return { kind: 'invalid' }
                  active = result.active
                }
                if (result.kind === 'finished') finished = historySchema.parse(result.history)
              }
              const next = headSchema.parse({
                version: 1,
                revision: head.revision + 1,
                profile:action.type==='profile'?action.profile:head.profile??defaults,
                queue:{cursor:head.queue?.cursor??0,pending:op.id,dirty:[...(head.queue?.dirty??[]),...(finished?[finished.id]:[])]},
                active,
                count: head.count + (finished ? 1 : 0),
              })
              if (recovered) {
                for (const table of ['records', 'copies'] as const) {
                  const raw = b[table].get('head')
                  if (raw !== undefined)
                    b.writes.push({
                      table: 'records',
                      key: 'quarantine:' + head.revision + ':' + table,
                      value: JSON.stringify(raw),
                      insert: true,
                    })
                }
              }
              if (action.type === 'start')
                b.writes.push({
                  table: 'records',
                  key: 'used:' + action.session,
                  value: op.id,
                  insert: true,
                })
              if (finished) both(b, 'h:' + next.count, finished, true)
              both(b, 'head', next)
              b.writes.push({ table: 'records', key, value: fingerprint, insert: true })
              return { kind: 'saved', revision: next.revision }
            } catch {
              b.writes.length = 0
              return { kind: 'invalid' }
            }
          },
        )
      } catch (e) {
        return { kind: e instanceof Damaged ? 'damaged' : 'failed' }
      }
    },
  }
}
export * from './controller.ts'
export * from './cloud.ts'
import type {Exchange,Choice} from './cloud.ts'
import {z} from 'zod'
const reply=z.strictObject({cursor:z.int().nonnegative(),conflict:z.boolean(),history:z.array(historySchema),profile:profileSchema.nullable(),active:z.unknown()})
export * from './progress.ts'
