import type {Choice,Exchange} from './cloud.ts'
import { current, remaining, totals, records } from '@aesthetic/workout-engine'
import type { Command, Active } from '@aesthetic/workout-engine'
import { catalog } from '@aesthetic/exercise-library'
import type {Profile} from './profile.ts'
import type { Operation, Repository, Snapshot } from './index.ts'

type IntentOf<T> = T extends Command ? Omit<T, 'at' | 'session' | 'revision'> : never
export type Intent = IntentOf<Command> | {type:'profile';profile:Profile} | { type: 'start'; plan: string;rest?:number }
type Status =
  | 'loading'
  | 'ready'
  | 'saving'
  | 'saved'
  | 'failed'
  | 'unconfirmed'
  | 'conflict'
  | 'invalid'
  | 'blocked'
export interface View {
  status: Status
  data: Snapshot | null
}
const messages: Record<Status, string> = {
  loading: 'Opening workouts…',
  ready: 'Local workouts ready',
  saving: 'Saving…',
  saved: 'Saved on this device',
  failed: 'Not saved. Retry the change.',
  unconfirmed: 'Could not verify the save. Retry safely.',
  conflict: 'Newer changes detected. Reload before continuing.',
  invalid: 'Change rejected. Reload your workout.',
  blocked: 'Cannot read workouts. Data kept intact. Retry opening.',
}
export function statusText(v: View) {
  return messages[v.status] + (v.data?.recovered ? ' · Recovered from a backup copy' : '')
}
export function enabled(v: View) {
  return v.status === 'ready' || v.status === 'saved'
}
export function summary(data: Snapshot) {
  const gains = records(data.history)
  const bySession = new Map<string, typeof gains>()
  for (const gain of gains) {
    const group = bySession.get(gain.session) ?? []
    group.push(gain)
    bySession.set(gain.session, group)
  }
  return data.history.map((h) => ({
    id: h.id,
    name: h.name,
    end: h.end,
    items: h.items,
    ...totals(h.items),
    records: bySession.get(h.id) ?? [],
  }))
}

// Platform code supplies wall time, operation identifiers and the actual driver.
export class Tracker {
  private view: View = { status: 'loading', data: null }
  private listeners = new Set<() => void>()
  private repo: Repository | null = null
  private generation = 0
  private pending: Operation | null = null
  private open: () => Promise<Repository>
  private now: () => number
  private id: () => string
  constructor(open: () => Promise<Repository>, now: () => number, id: () => string) {
    this.open = open
    this.now = now
    this.id = id
  }
  get = () => this.view
  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }
  private publish(status: Status, data = this.view.data) {
    this.view = { status, data }
    for (const listener of this.listeners) listener()
  }
  close = () => {
    this.generation++
    this.repo?.close()
    this.repo = null
  }
  reload = async () => {
    if (this.repo && this.view.status === 'saving') return
    this.close()
    const generation = this.generation
    this.publish('loading')
    try {
      const repo = await this.open()
      if (this.generation !== generation) {
        repo.close()
        return
      }
      this.repo = repo
      const data = await repo.load()
      if (this.generation !== generation) return
      this.pending = null
      this.publish('ready', data)
      await this.tick()
    } catch {
      if (generation === this.generation) this.publish('blocked')
    }
  }
  async sync(remote:Exchange,choice?:Choice){
    const repo=this.repo,gen=this.generation
    if(!repo||!enabled(this.view))return 'retry'
    const result=await repo.synchronize(remote,choice)
    if(result==='updated'&&gen===this.generation&&enabled(this.view))await this.reload()
    return result
  }
  tick = async () => {
    const a = this.view.data?.active
    if (a?.timer?.mode === 'running' && remaining(a.timer, this.now()) === 0)
      await this.send({ type: 'tick' })
  }
  send = async (intent: Intent) => {
    const { data } = this.view
    if (!data || !enabled(this.view)) return
    const at = this.now(),
      id = this.id(),
      a = data.active
    if(intent.type==='profile') this.pending={id,base:data.revision,action:intent}
    else if (intent.type === 'start') {
      if (a) return
      this.pending = { id, base: data.revision, action: { ...(data.profile?.rest!=null?{rest:data.profile.rest}:{}), ...intent, session: id, at } }
    } else {
      if (!a) return
      this.pending = {
        id,
        base: data.revision,
        action: { ...intent, session: a.id, revision: a.revision, at },
      }
    }
    await this.retry()
  }
  retry = async () => {
    const repo = this.repo,
      op = this.pending,
      generation = this.generation
    if (!repo || !op || this.view.status === 'saving') return
    this.publish('saving')
    try {
      const result = await repo.commit(op)
      if (generation !== this.generation) return
      if (result.kind === 'failed') {
        this.publish('failed')
        return
      }
      if (result.kind === 'damaged') {
        this.publish('blocked')
        return
      }
      if (result.kind === 'invalid' || result.kind === 'conflict') {
        this.publish(result.kind)
        return
      }
      const data = await repo.load()
      if (generation !== this.generation) return
      this.pending = null
      this.publish(data.revision === op.base + 1 ? 'saved' : 'ready', data)
    } catch {
      if (generation === this.generation) this.publish('unconfirmed')
    }
  }
}
export interface Control {
  label: string
  intent: Intent
}
export function describe(a: Active, now: number) {
  const item = current(a),
    counts = totals(a.items)
  const controls: Control[] = []
  const add = (label: string, intent: Intent) => controls.push({ label, intent })
  if (a.pause) add('Resume workout', { type: 'resume' })
  else {
    if (a.timer) {
      if (a.timer.mode === 'running') add('Pause rest', { type: 'pauseRest' })
      else add('Resume rest', { type: 'resumeRest' })
      add('+15 s', { type: 'extend', seconds: 15 })
      add('+30 s', { type: 'extend', seconds: 30 })
      add('Skip rest', { type: 'skipRest' })
    }
    add('Pause workout', { type: 'pause' })
    const index = a.items.indexOf(item)
    const previous = a.items[index - 1],
      next = a.items[index + 1]
    if (previous) add('Previous', { type: 'select', item: previous.id })
    if (next) add('Next', { type: 'select', item: next.id })
    add('Add set', { type: 'add' })
    if (counts.completed)
      add('Finish workout', { type: 'finish', confirmEarly: counts.pending > 0 })
  }
  add('Discard workout', { type: 'discard', confirmed: true })
  const name = catalog.exercises.find((e) => e.id === item.target.exercise)?.name
  return {
    name,
    counts,
    controls,
    item,
    rest: a.timer
      ? 'Rest ' +
        Math.ceil(remaining(a.timer, now) / 1000) +
        ' s' +
        (a.timer.mode === 'paused' ? ' · paused' : '')
      : '',
  }
}
export function setControls(a: Active, i: number) {
  const item = current(a),
    s = item.sets[i],
    controls: Control[] = []
  if (!s || a.pause) return controls
  if (s.status === 'pending') {
    if (!a.timer) controls.push({ label: 'Complete', intent: { type: 'complete', set: s.id } })
    controls.push({ label: 'Skip', intent: { type: 'skip', set: s.id } })
  } else controls.push({ label: 'Undo', intent: { type: 'undo', set: s.id } })
  if (item.sets.length > 1)
    controls.push({ label: 'Remove', intent: { type: 'remove', set: s.id } })
  return controls
}
export function confirmation(intent: Intent) {
  switch (intent.type) {
    case 'discard':
      return 'Discard this workout?'
    case 'finish':
      return intent.confirmEarly
        ? 'Finish early and save completed sets only?'
        : 'Finish this workout?'
    case 'remove':
      return 'Remove this set?'
  }
  return null
}

export function weeklyCoverage(data:Snapshot|null,now:number){
 const counts:Record<string,number>={}
 for(const h of data?.history??[]){
  if(h.end>now||now-h.end>=7*86400000)continue
  for(const item of h.items){
   const g=catalog.exercises.find(e=>e.id===item.target.exercise)?.group
   if(g) counts[g]=(counts[g]??0)+item.sets.length
  }
 }
 return counts
}
