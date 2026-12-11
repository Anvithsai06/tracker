import {profileSchema} from './profile.ts'
import { z } from 'zod'
import { prescriptionSchema } from '@aesthetic/exercise-library'
import type { Active, History } from '@aesthetic/workout-engine'

const id = z
  .string()
  .min(1)
  .refine((s) => s === s.trim())
const time = z.int().nonnegative()
const fields = {
  id,
  reps: z.int().min(1).max(999),
  kg: z
    .number()
    .min(0)
    .max(999)
    .refine((n) => Math.round(n * 100) / 100 === n),
}
const done = z.strictObject({ ...fields, status: z.literal('done'), completedAt: time })
const set = z.union([done, z.strictObject({ ...fields, status: z.enum(['pending', 'skipped']) })])
const item = { id, target: prescriptionSchema }
const common = { id, template: id, name: id, start: time, pausedMs: time }
const timer = { source: id, totalMs: z.int().positive() }
const active = z.strictObject({
  ...common,
  revision: time,
  lastAt: time,
  current: id,
  items: z.array(z.strictObject({ ...item, sets: z.array(set).min(1) })).min(1),
  pause: z.strictObject({ at: time, resumeRest: z.boolean() }).nullable(),
  timer: z
    .union([
      z.strictObject({ ...timer, mode: z.literal('running'), deadline: time }),
      z.strictObject({ ...timer, mode: z.literal('paused'), left: z.int().positive() }),
    ])
    .nullable(),
})
function coherent(session: Active | History, end: number) {
  const ids = new Set<string>()
  if (session.start + session.pausedMs > end) return false
  for (const i of session.items) {
    if (ids.has(i.id)) return false
    ids.add(i.id)
    for (const s of i.sets) {
      if (ids.has(s.id)) return false
      ids.add(s.id)
      if (s.status === 'done' && (s.completedAt < session.start || s.completedAt > end))
        return false
    }
  }
  return true
}
export const historySchema = z
  .strictObject({
    ...common,
    end: time,
    items: z.array(z.strictObject({ ...item, sets: z.array(done).min(1) })).min(1),
  })
  .refine((h) => coherent(h, h.end))
export const headSchema = z
  .strictObject({
    version: z.literal(1),
    revision: time,
    count: time,
    profile:profileSchema.optional(),
    queue:z.strictObject({cursor:time, pending:id.nullable(),dirty:z.array(id)}).optional(),
    active: active.nullable(),
  })
  .refine((h) => {
    const a = h.active
    if (h.count > h.revision) return false
    if (!a) return true
    if (
      a.revision >= h.revision ||
      !coherent(a, a.lastAt) ||
      !a.items.some((i) => i.id === a.current)
    )
      return false
    if (
      a.pause &&
      (a.pause.at !== a.lastAt || a.timer?.mode === 'running' || (a.pause.resumeRest && !a.timer))
    )
      return false
    const t = a.timer
    if (!t) return true
    const left = t.mode === 'paused' ? t.left : t.deadline - a.lastAt
    return (
      left > 0 &&
      left <= t.totalMs &&
      a.items.some((i) => i.sets.some((s) => s.id === t.source && s.status === 'done'))
    )
  })
export type Head = z.infer<typeof headSchema>

// Detect accidental changes even when the resulting JSON still satisfies the shape.
function checksum(s: string) {
  let value = 2166136261
  for (let i = 0; i < s.length; i++) value = Math.imul(value ^ s.charCodeAt(i), 16777619)
  return (value >>> 0).toString(16)
}
export function encode(value: unknown) {
  const json = JSON.stringify(value)
  return checksum(json) + '|' + json
}
export function decode(raw: string): unknown {
  const pos = raw.indexOf('|')
  const json = raw.slice(pos + 1)
  if (pos < 1 || raw.slice(0, pos) !== checksum(json)) throw Error('Invalid checksum')
  return JSON.parse(json)
}
