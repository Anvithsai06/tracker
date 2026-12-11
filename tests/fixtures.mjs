export const target = { exercise: 'v1-02', kg: 10, reps: 12, count: 3, rest: 60 }
export const plan = {
  id: 'fixture',
  name: 'Synthetic',
  items: [target, { ...target, count: 1, rest: 0 }],
}
export const initial = { id: 'workout', at: 1000, plan }
