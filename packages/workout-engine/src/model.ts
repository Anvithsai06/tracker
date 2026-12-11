import type { Load, Prescription, Template } from '@aesthetic/types'

export type SetRow = Load & { id: string } & (
    | { status: 'pending' | 'skipped' }
    | { status: 'done'; completedAt: number }
  )
export interface Item {
  id: string
  target: Prescription
  sets: SetRow[]
}
export type Rest = { source: string; totalMs: number } & (
  | { mode: 'running'; deadline: number }
  | { mode: 'paused'; left: number }
)
interface Base {
  id: string
  template: string
  name: string
  start: number
  pausedMs: number
}
export interface Active extends Base {
  revision: number
  lastAt: number
  items: Item[]
  current: string
  pause: null | { at: number; resumeRest: boolean }
  timer: Rest | null
}
export interface History extends Base {
  end: number
  items: Array<Omit<Item, 'sets'> & { sets: Extract<SetRow, { status: 'done' }>[] }>
}
export interface Start {
  id: string
  at: number
  plan: Template
}
export type Command = { session: string; at: number; revision: number } & (
  | { type: 'select'; item: string }
  | { type: 'append'; target: Prescription }
  | { type: 'add'; value?: Load }
  | { type: 'edit'; set: string; value: Load }
  | { type: 'target'; kg: number; rest: number }
  | { type: 'complete' | 'skip' | 'undo' | 'remove'; set: string }
  | { type: 'extend'; seconds: number }
  | { type: 'pauseRest' }
  | { type: 'resumeRest' }
  | { type: 'skipRest' }
  | { type: 'tick' }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'finish'; confirmEarly: boolean }
  | { type: 'discard'; confirmed: boolean }
)
export type Result =
  | { kind: 'active'; active: Active }
  | { kind: 'finished'; history: History }
  | { kind: 'discarded' }
