import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {
  catalog,
  catalogSchema,
  crosswalk,
  groups,
} from '../packages/exercise-library/src/index.ts'
import {
  apply,
  start,
  current,
  totals,
  remaining,
  elapsed,
  records,
  hasPersonalRecord,
  inspectJson,
  checkRevision,
  resolveChange,
} from '../packages/workout-engine/src/index.ts'
import { plan, initial, target } from './fixtures.mjs'

function cmd(a, type, options = {}) {
  return { session: a.id, revision: a.revision, at: a.lastAt, type, ...options }
}
function step(a, type, options = {}) {
  const r = apply(a, cmd(a, type, options))
  assert.equal(r.kind, 'active')
  return r.active
}
function set(a, n = 0) {
  return current(a).sets[n].id
}
function complete(a, n = 0) {
  return step(a, 'complete', { set: set(a, n) })
}
function finish(a, confirmEarly = true) {
  const r = apply(a, cmd(a, 'finish', { confirmEarly }))
  assert.equal(r.kind, 'finished')
  return r.history
}
function log(id, reps, kg = 10) {
  let a = start({
    ...initial,
    id,
    plan: { ...plan, items: [{ ...target, count: reps.length, rest: 0, kg }] },
  })
  reps.forEach((r, i) => {
    a = step(a, 'edit', { set: set(a, i), value: { reps: r, kg } })
    a = complete(a, i)
  })
  return finish(a, false)
}
export function suite(test) {
  test('v1: all source fields, group order, templates, defaults and weekly slots', () => {
    const src = fs.readFileSync(new URL('../reference/v1/library.js', import.meta.url), 'utf8')
    const v = JSON.parse(
      vm.runInNewContext(src + ';JSON.stringify({groups,exercises,...initial()})'),
    )
    assert.deepEqual(groups, v.groups)
    assert.equal(catalog.exercises.length, 22)
    assert.equal(catalog.templates.length, 17)
    assert.deepEqual(
      catalog.exercises.map(({ id, legacyId, ...rest }) => {
        assert.equal(id, crosswalk.exercise[legacyId])
        return { id: legacyId, ...rest }
      }),
      v.exercises,
    )
    assert.deepEqual(
      catalog.templates.map(({ name, items, legacyId, id }) => {
        assert.equal(id, crosswalk.template[legacyId])
        return {
          name,
          items: items.map(({ exercise, ...p }) => ({
            id: crosswalk.exercise.indexOf(exercise),
            ...p,
          })),
        }
      }),
      v.plans,
    )
    assert.deepEqual(
      catalog.week.map((id) => crosswalk.template.indexOf(id)),
      v.week,
    )
  })
  test('v1: permanent IDs and start all templates', () => {
    for (const [i, id] of crosswalk.exercise.entries())
      assert.equal(id, 'v1-' + String(i).padStart(2, '0'))
    for (const [i, p] of catalog.templates.entries()) {
      assert.equal(p.id, 'plan-v1-' + String(i).padStart(2, '0'))
      const a = start({ ...initial, plan: p })
      assert.equal(totals(a.items).pending, p.items.length * 3)
      assert.deepEqual(
        a.items.map((x) => x.target),
        p.items,
      )
    }
  })
  test('Zod rejects identity, ordering, relationship and bounds errors', () => {
    for (const mutate of [
      (c) => c.exercises.reverse(),
      (c) => (c.exercises[0].secondary = ''),
      (c) => (c.exercises[0].group = 'Unknown'),
      (c) => (c.templates[0].items[0].count = 0),
      (c) => (c.templates[0].items[0].exercise = 'missing'),
      (c) => (c.templates[0].items[0].kg = 1.001),
      (c) => c.week.pop(),
      (c) => (c.templates[1] = c.templates[0]),
    ]) {
      const c = structuredClone(catalog)
      mutate(c)
      assert.equal(catalogSchema.safeParse(c).success, false)
    }
  })
  test('start snapshots the plan, repeated exercise IDs retain distinct item IDs', () => {
    const p = structuredClone(initial)
    const a = start(p)
    assert.deepEqual(start(p), a)
    p.plan.items[0].kg = 22
    assert.equal(current(a).target.kg, 10)
    assert.notEqual(a.items[0].id, a.items[1].id)
    assert.equal(new Set(a.items.flatMap((x) => x.sets.map((s) => s.id))).size, 4)
  })
  test('set edits, completion, skip, undo, target and exact totals', () => {
    const original = start(initial)
    let a = step(original, 'edit', { set: set(original), value: { kg: 10.25, reps: 10 } })
    a = complete(a)
    a = step(a, 'skip', { set: set(a, 2) })
    assert.deepEqual(totals([current(a)]), {
      completed: 1,
      pending: 1,
      skipped: 1,
      completedReps: 10,
      remainingReps: 12,
      volumeKg: 102.5,
    })
    a = step(a, 'target', { kg: 12.5, rest: 0 })
    assert.deepEqual(
      current(a).sets.map((s) => s.kg),
      [10.25, 12.5, 10],
    )
    a = step(a, 'edit', { set: set(a), value: { kg: 11, reps: 9 } })
    assert.equal(totals(a.items).volumeKg, 99)
    a = step(a, 'undo', { set: set(a, 2) })
    a = step(a, 'undo', { set: set(a) })
    assert.equal(a.timer, null)
    assert.equal(totals(a.items).pending, 4)
    assert.deepEqual(original, start(initial))
  })
  test('add/remove, append, manual navigation and last-set protection', () => {
    let a = start(initial)
    const first = a.current
    a = step(a, 'add')
    const added = set(a, 3)
    a = step(a, 'remove', { set: added })
    a = step(a, 'add', { value: { kg: 0, reps: 5 } })
    assert.notEqual(set(a, 3), added)
    a = step(a, 'append', { target: { ...target, count: 1 } })
    assert.throws(() => step(a, 'remove', { set: set(a) }))
    a = step(a, 'select', { item: first })
    assert.equal(current(a).sets.length, 4)
    assert.throws(() => step(a, 'select', { item: 'absent' }))
  })
  test('running and paused extension, late expiry, auto advance, no duplicate tick', () => {
    let a = start({ ...initial, plan: { ...plan, items: [{ ...target, count: 1 }, target] } })
    a = complete(a)
    a = step(a, 'extend', { seconds: 15, at: 2000 })
    a = step(a, 'pauseRest', { at: 3000 })
    a = step(a, 'extend', { seconds: 30 })
    assert.equal(remaining(a.timer, 900000), 103000)
    a = step(a, 'resumeRest', { at: 900000 })
    assert.equal(remaining(a.timer, 1002999), 1)
    a = step(a, 'tick', { at: 1003000 })
    assert.equal(a.current, a.items[1].id)
    assert.equal(a.timer, null)
    assert.equal(step(a, 'tick', { at: 1200000 }), a)
  })
  test('workout pause freezes elapsed and preserves manual rest pause', () => {
    for (const manual of [false, true]) {
      let a = complete(start(initial))
      if (manual) a = step(a, 'pauseRest', { at: 2000 })
      a = step(a, 'pause', { at: 2000 })
      assert.equal(elapsed(a, 12000), 1000)
      assert.throws(() => complete(a, 1))
      a = step(a, 'resume', { at: 12000 })
      assert.equal(remaining(a.timer, 13000), manual ? 59000 : 58000)
      assert.equal(elapsed(a, 13000), 2000)
      assert.equal(finish(a).pausedMs, 10000)
    }
  })
  test('zero rest advances, final completion has no rest, history contains done only', () => {
    let a = start({
      ...initial,
      plan: {
        ...plan,
        items: [
          { ...target, count: 1, rest: 0 },
          { ...target, count: 2 },
        ],
      },
    })
    a = complete(a)
    assert.equal(a.current, a.items[1].id)
    a = step(a, 'skip', { set: set(a, 1) })
    a = complete(a)
    assert.equal(a.timer, null)
    assert.equal(totals(finish(a, false).items).completed, 2)
    assert.equal(totals(finish(a, false).items).skipped, 0)
  })
  test('empty/early finish and discard require correct confirmation', () => {
    let a = start(initial)
    assert.throws(() => finish(a))
    a = complete(a)
    assert.throws(() => finish(a, false))
    assert.throws(() => apply(a, cmd(a, 'discard', { confirmed: false })))
    assert.deepEqual(apply(a, cmd(a, 'discard', { confirmed: true })), { kind: 'discarded' })
    assert.equal(finish(a).items[0].sets.length, 1)
  })
  test('bad timestamps, wrong session, invalid loads and duplicate completion rejected', () => {
    const a = start(initial)
    for (const patch of [{ at: 999 }, { session: 'other' }, { at: NaN }])
      assert.throws(() => step(a, 'pause', patch))
    for (const value of [
      { kg: NaN, reps: 5 },
      { kg: -1, reps: 5 },
      { kg: 0, reps: 0 },
      { kg: 1.234, reps: 3 },
    ])
      assert.throws(() => step(a, 'edit', { set: set(a), value }))
    const done = complete(a)
    assert.throws(() => complete(done, 1))
    assert.throws(() => complete(step(done, 'skipRest')))
  })
  test('timer on another exercise remains tied to its source', () => {
    let a = complete(start(initial))
    a = step(a, 'select', { item: a.items[1].id })
    assert.throws(() => complete(a))
    a = step(a, 'skipRest')
    assert.equal(a.current, a.items[1].id)
    a = complete(a)
    assert.equal(a.current, a.items[0].id)
  })
  test('completed-only snapshots remain independent of subsequent edits', () => {
    const a = complete(start(initial))
    const h = finish(a)
    const edited = step(a, 'edit', { set: set(a), value: { kg: 77, reps: 5 } })
    assert.equal(finish(edited).items[0].sets[0].kg, 77)
    assert.equal(h.items[0].sets[0].kg, 10)
    assert.equal(h.items[0].sets[0].completedAt, 1000)
  })
  test('B1 malformed input kept intact without default overwrite', () => {
    for (const raw of ['{', 'null', '{}'])
      assert.deepEqual(
        inspectJson(raw, (x) => catalogSchema.parse(x)),
        { kind: 'recovery', raw },
      )
    assert.equal(inspectJson(null, (x) => x).kind, 'empty')
    assert.equal(inspectJson(JSON.stringify(catalog), (x) => catalogSchema.parse(x)).kind, 'valid')
  })
  test('B2 old revision rejected for domain action and proposed profile change', () => {
    const a = start(initial),
      b = complete(a)
    assert.throws(() => apply(b, cmd(a, 'pause')), /Stale/)
    const p = { operation: 'op-1', baseRevision: 0, candidate: { name: 'B' } }
    assert.equal(checkRevision(p, 0), 'eligible')
    assert.equal(checkRevision(p, 1), 'conflict')
    assert.equal(resolveChange(p, { kind: 'conflict' }).kind, 'conflict')
  })
  test('B3 finish proposal retains unsaved data until correct success receipt', () => {
    const a = complete(start(initial)),
      p = { operation: 'op-1', baseRevision: a.revision, candidate: finish(a) }
    assert.deepEqual(resolveChange(p, { kind: 'failed' }), { kind: 'unsaved', retry: p })
    assert.equal(
      resolveChange(p, { kind: 'committed', operation: 'op-1', revision: 0 }).kind,
      'conflict',
    )
    assert.equal(
      resolveChange(p, { kind: 'committed', operation: 'op-1', revision: 2 }).kind,
      'saved',
    )
    assert.equal(
      resolveChange(p, { kind: 'committed', operation: 'op-2', revision: 2 }).kind,
      'conflict',
    )
    assert.equal(totals(a.items).completed, 1)
  })
  test('B4 unrelated skip and undo retain rest, deleting source clears it', () => {
    let a = complete(start(initial))
    const t = a.timer
    a = step(a, 'skip', { set: set(a, 2) })
    assert.deepEqual(a.timer, t)
    a = step(a, 'undo', { set: set(a, 2) })
    assert.deepEqual(a.timer, t)
    a = step(a, 'remove', { set: set(a) })
    assert.equal(a.timer, null)
  })
  test('B5 no unearned PR or lost badge, weight increase detected', () => {
    assert.equal(hasPersonalRecord([]), false)
    const base = log('a', [10])
    assert.equal(hasPersonalRecord([base]), false)
    assert.equal(hasPersonalRecord([log('c', [8]), log('b', [11]), base]), true)
    assert.equal(records([log('d', [5], 12.5), base])[0].difference, 2.5)
  })
  test('B6 strongest rep gain wins regardless of set order', () => {
    for (const reps of [
      [17, 13],
      [13, 17],
    ])
      assert.deepEqual(
        records([log('b', reps), log('a', [12])]).map((g) => g.difference),
        [5],
      )
  })
  test('B7 early finish on second item drops cursor and empty items', () => {
    let a = start(initial)
    a = step(a, 'select', { item: a.items[1].id })
    const h = finish(complete(a))
    assert.equal(h.items.length, 1)
    assert.equal(h.items[0].id, a.items[1].id)
    for (const k of ['current', 'i', 'timer', 'pause', 'revision']) assert.ok(!(k in h))
  })
}
