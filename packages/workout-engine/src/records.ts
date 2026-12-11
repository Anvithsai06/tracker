import type { History } from './model.ts'
export interface Gain {
  session: string
  exercise: string
  kg: number
  reps: number
  kind: 'weight' | 'reps'
  difference: number
}

// History is newest first, as in v1. Compare the best set per load to prior
// sessions only. An initial observation creates a baseline, never a badge.
export function records(history: readonly History[]): Gain[] {
  const best = new Map<string, Map<number, number>>()
  const gains: Gain[] = []
  for (const session of [...history].reverse()) {
    const batch = new Map<string, Map<number, number>>()
    for (const {
      target: { exercise },
      sets,
    } of session.items) {
      const byLoad = batch.get(exercise) ?? new Map<number, number>()
      batch.set(exercise, byLoad)
      for (const set of sets) {
        const load = Math.round(set.kg * 100)
        byLoad.set(load, Math.max(set.reps, byLoad.get(load) ?? 0))
      }
    }
    for (const [exercise, loads] of batch) {
      const prior = best.get(exercise) ?? new Map<number, number>()
      const oldMax = Math.max(...prior.keys())
      const newMax = Math.max(...loads.keys())
      for (const [load, reps] of loads) {
        const prev = prior.get(load)
        const base = { session: session.id, exercise, kg: load / 100, reps }
        if (prev !== undefined && reps > prev)
          gains.push({ ...base, kind: 'reps', difference: reps - prev })
        if (prior.size && Number.isFinite(oldMax) && load === newMax && load > oldMax)
          gains.push({ ...base, kind: 'weight', difference: (load - oldMax) / 100 })
        prior.set(load, Math.max(prev ?? 0, reps))
      }
      best.set(exercise, prior)
    }
  }
  return gains
}
export function hasPersonalRecord(history: readonly History[]) {
  return records(history).length > 0
}
