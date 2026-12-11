export interface Load {
  readonly reps: number
  readonly kg: number
}
export interface Prescription extends Load {
  readonly exercise: string
  readonly count: number
  readonly rest: number // seconds, as stored by v1
}
export interface Template {
  readonly id: string
  readonly name: string
  readonly items: readonly Prescription[]
}
