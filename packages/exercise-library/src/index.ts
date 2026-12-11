import { z } from 'zod'
import type { Template } from '@aesthetic/types'
import { source } from './data.ts'
import { crosswalk, groups } from './legacy.ts'
export { crosswalk, groups }

const text = z.string().trim().min(1)
const reps = z.int().min(1).max(500)
const rest = z.int().min(0).max(900)
const exerciseId = z.enum(crosswalk.exercise)
const templateId = z.enum(crosswalk.template)
export const exerciseSchema = z
  .strictObject({
    id: exerciseId,
    legacyId: z.int().nonnegative(),
    name: text,
    group: z.enum(groups),
    secondary: text,
    start: text,
    move: text,
    error: text,
    level: z.enum(['Beginner', 'Intermediate']),
    gear: z.enum(['Bodyweight', 'Dumbbells']),
    reps,
    rest,
  })
  .refine((x) => crosswalk.exercise[x.legacyId] === x.id, 'Exercise identity mismatch')
export const prescriptionSchema = z.strictObject({
  exercise: exerciseId,
  reps,
  rest,
  kg: z.number().min(0).max(999).multipleOf(0.01),
  count: z.int().min(1).max(30),
})
export const templateSchema = z
  .strictObject({
    id: templateId,
    legacyId: z.int().nonnegative(),
    name: text,
    items: z.array(prescriptionSchema).min(1),
  })
  .refine((x) => crosswalk.template[x.legacyId] === x.id, 'Template identity mismatch')
export const catalogSchema = z
  .strictObject({
    exercises: z.array(exerciseSchema).length(crosswalk.exercise.length),
    templates: z.array(templateSchema).length(crosswalk.template.length),
    week: z.array(templateId.nullable()).length(7),
  })
  .refine(
    (x) =>
      x.exercises.every((e, i) => e.legacyId === i) &&
      x.templates.every((t, i) => t.legacyId === i),
    'Duplicate or reordered v1 identity',
  )

export type Exercise = z.infer<typeof exerciseSchema>
export type Routine = z.infer<typeof templateSchema>
catalogSchema.parse(source)
export const catalog = source
export const templates: readonly Template[] = catalog.templates
export * from './visual.ts'
