import type { Load, Prescription } from '@aesthetic/types'
import type { Active, Command, History, Item, Rest, Result, SetRow, Start } from './model.ts'
export type * from './model.ts'
export * from './records.ts'
export * from './boundary.ts'

function requireValid(value: unknown, reason: string): asserts value {
  if (!value) throw new Error(reason)
}
function integer(n: number, min = 0, max = Number.MAX_SAFE_INTEGER) {
  requireValid(Number.isSafeInteger(n) && n >= min && n <= max, 'Out of range')
  return n
}
function validateLoad({ kg, reps }: Load, max = 999) {
  integer(reps, 1, max)
  requireValid(
    Number.isFinite(kg) && kg >= 0 && kg <= 999 && Math.round(kg * 100) / 100 === kg,
    'Invalid kg',
  )
  return { kg, reps }
}
function pending(id: string, value: Load): SetRow {
  return { id, ...validateLoad(value), status: 'pending' }
}
function createItem(id: string, target: Prescription): Item {
  requireValid(target.exercise.trim(), 'Missing exercise')
  validateLoad(target, 500)
  integer(target.rest, 0, 900)
  const sets = Array.from({ length: integer(target.count, 1, 30) }, (_, i) =>
    pending(id + '/set/' + i, target),
  )
  return { id, target: { ...target }, sets }
}
export function start({ id, at, plan }: Start): Active {
  requireValid(id.trim() && plan.id.trim() && plan.name.trim(), 'Missing identity')
  const items = plan.items.map((p, i) => createItem(id + '/item/' + i, p))
  const first = items[0]
  requireValid(first, 'Empty workout')
  return {
    id,
    template: plan.id,
    name: plan.name,
    start: integer(at),
    lastAt: at,
    revision: 0,
    pausedMs: 0,
    pause: null,
    timer: null,
    current: first.id,
    items,
  }
}
export function current(a: Active) {
  const item = a.items.find((x) => x.id === a.current)
  requireValid(item, 'Unknown item')
  return item
}
export function totals(items: readonly Item[]) {
  const t = {
    completed: 0,
    pending: 0,
    skipped: 0,
    completedReps: 0,
    remainingReps: 0,
    volumeKg: 0,
  }
  for (const item of items)
    for (const s of item.sets) {
      if (s.status === 'done') {
        t.completed++
        t.completedReps += s.reps
        t.volumeKg += Math.round(s.kg * 100) * s.reps
      } else if (s.status === 'pending') {
        t.pending++
        t.remainingReps += s.reps
      } else t.skipped++
    }
  t.volumeKg /= 100
  return t
}
export function elapsed(a: Active, at: number) {
  return Math.max(0, (a.pause?.at ?? Math.max(at, a.lastAt)) - a.start - a.pausedMs)
}
export function remaining(t: Rest | null, at: number) {
  if (!t) return 0
  return t.mode === 'paused' ? t.left : Math.max(0, Math.min(t.totalMs, t.deadline - at))
}
function freeze(t: Rest, at: number): Rest {
  return { source: t.source, totalMs: t.totalMs, mode: 'paused', left: remaining(t, at) }
}
function run(t: Rest, at: number): Rest {
  return {
    source: t.source,
    totalMs: t.totalMs,
    mode: 'running',
    deadline: integer(at + remaining(t, at)),
  }
}
const unfinished = (item: Item) => item.sets.some((s) => s.status === 'pending')
function advance(a: Active) {
  a.timer = null
  if (!unfinished(current(a))) a.current = a.items.find(unfinished)?.id ?? a.current
}
function finish(a: Active, end: number, confirmEarly: boolean): History {
  const { id, name, template, start, pausedMs } = a
  const items = a.items
    .map(({ id, target, sets }) => ({
      id,
      target: { ...target },
      sets: sets.filter((s) => s.status === 'done').map((s) => ({ ...s })),
    }))
    .filter((i) => i.sets.length > 0)
  requireValid(items.length, 'No completed sets')
  requireValid(confirmEarly || !a.items.some(unfinished), 'Early finish needs confirmation')
  return { id, name, template, start, pausedMs, end, items }
}

// One accepted mutation per (session, revision). Input remains untouched on failure.
export function apply(state: Active, c: Command): Result {
  requireValid(c.session === state.id && c.revision === state.revision, 'Stale command')
  integer(c.at, state.lastAt)
  const a: Active = {
    ...state,
    lastAt: c.at,
    revision: integer(state.revision + 1),
    items: state.items.map((i) => ({ ...i, sets: [...i.sets] })),
  }
  const active: Result = { kind: 'active', active: a }
  if (c.type === 'discard') {
    requireValid(c.confirmed, 'Confirm discard')
    return { kind: 'discarded' }
  }
  const expired = a.timer?.mode === 'running' && remaining(a.timer, c.at) === 0
  if (expired) advance(a)
  if (c.type === 'tick') return expired ? active : { kind: 'active', active: state }
  if (c.type === 'resume') {
    requireValid(a.pause, 'Not paused')
    a.pausedMs += c.at - a.pause.at
    if (a.pause.resumeRest && a.timer) a.timer = run(a.timer, c.at)
    a.pause = null
    return active
  }
  requireValid(!a.pause, 'Workout paused')
  const item = current(a)
  const timer = a.timer
  const index = 'set' in c ? item.sets.findIndex((s) => s.id === c.set) : -1
  const row = item.sets[index]
  if ('set' in c) requireValid(row, 'Unknown set')
  switch (c.type) {
    case 'pause':
      a.pause = { at: c.at, resumeRest: timer?.mode === 'running' }
      if (timer) a.timer = freeze(timer, c.at)
      break
    case 'pauseRest':
      requireValid(timer?.mode === 'running', 'Rest not running')
      a.timer = freeze(timer, c.at)
      break
    case 'resumeRest':
      requireValid(timer?.mode === 'paused', 'Rest not paused')
      a.timer = run(timer, c.at)
      break
    case 'skipRest':
      requireValid(timer || expired, 'No rest')
      advance(a)
      break
    case 'extend': {
      requireValid(timer, 'No rest')
      const extra = integer(c.seconds, 1) * 1000
      const totalMs = integer(timer.totalMs + extra)
      a.timer =
        timer.mode === 'running'
          ? { ...timer, totalMs, deadline: integer(timer.deadline + extra) }
          : { ...timer, totalMs, left: timer.left + extra }
      break
    }
    case 'select':
      requireValid(
        a.items.some((x) => x.id === c.item),
        'Unknown item',
      )
      a.current = c.item
      break
    case 'append':
      a.current = a.id + '/append/' + a.revision
      a.items.push(createItem(a.current, c.target))
      break
    case 'add':
      item.sets.push(pending(item.id + '/added/' + a.revision, c.value ?? item.target))
      break
    case 'target':
      validateLoad({ kg: c.kg, reps: item.target.reps })
      item.target = { ...item.target, kg: c.kg, rest: integer(c.rest, 0, 900) }
      item.sets = item.sets.map((s) => (s.status === 'pending' ? { ...s, kg: c.kg } : s))
      break
    case 'edit':
      requireValid(row, 'Unknown set')
      item.sets[index] = { ...row, ...validateLoad(c.value) }
      break
    case 'complete':
      requireValid(row?.status === 'pending' && !timer, 'Set unavailable')
      item.sets[index] = { ...row, status: 'done', completedAt: c.at }
      if (a.items.some(unfinished)) {
        const totalMs = item.target.rest * 1000
        if (totalMs)
          a.timer = { source: row.id, totalMs, mode: 'running', deadline: integer(c.at + totalMs) }
        else advance(a)
      }
      break
    case 'skip':
      requireValid(row?.status === 'pending', 'Set unavailable')
      item.sets[index] = { ...row, status: 'skipped' }
      break
    case 'undo':
    case 'remove':
      requireValid(row, 'Unknown set')
      if (c.type === 'remove') {
        requireValid(item.sets.length > 1, 'Keep one set')
        item.sets.splice(index, 1)
      } else {
        requireValid(row.status !== 'pending', 'Nothing to undo')
        item.sets[index] = pending(row.id, row)
      }
      if (timer?.source === row.id) a.timer = null
      break
    case 'finish':
      return { kind: 'finished', history: finish(a, c.at, c.confirmEarly) }
    default: {
      const unknown: never = c
      throw new Error('Invalid command ' + String(unknown))
    }
  }
  return active
}
