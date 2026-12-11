import { test, expect } from 'vitest'
import { Tracker, statusText, summary } from '../packages/persistence/src/index.ts'
const at = 1798000000000
const start = (id = 'A', base = 0) => ({
  id,
  base,
  action: { type: 'start', plan: 'plan-v1-00', at, session: id },
})
const op = (d, action) => ({
  id: 'action-' + d.revision,
  base: d.revision,
  action: { session: d.active.id, revision: d.active.revision, at: d.active.lastAt, ...action },
})
const first = (d) => d.active.items[0].sets[0].id
const complete = (d) => op(d, { type: 'complete', set: first(d) })
const finish = (d) => op(d, { type: 'finish', confirmEarly: true })
async function save(repo, operation) {
  expect((await repo.commit(operation)).kind).toBe('saved')
  return repo.load()
}
export function cases(platform, fixture) {
  function check(label, body) {
    test(platform + ' · ' + label, async () => {
      const f = await fixture()
      try {
        await body(f)
      } finally {
        await f.cleanup()
      }
    })
  }
  check('B1 bad head recovers and damaged bytes are kept', async (f) => {
    const r = await f.open()
    const d = await save(r, complete(await save(r, start())))
    r.close()
    await f.put('records', 'head', '{broken')
    const ui = new Tracker(
      f.open,
      () => at + 1,
      () => 'repair',
    )
    await ui.reload()
    expect(ui.get().data.active).toEqual(d.active)
    expect(ui.get().data.recovered).toBe(true)
    await ui.send({ type: 'pause' })
    expect(ui.get().status).toBe('saved')
    expect(await f.get('records', 'quarantine:2:records')).toContain('{broken')
    ui.close()
  })
  check('B1 two bad copies block writes without deletion', async (f) => {
    const r = await f.open()
    await f.put('records', 'head', '{')
    await f.put('copies', 'head', '[]')
    const ui = new Tracker(
      f.open,
      () => at,
      () => 'blocked',
    )
    await ui.reload()
    expect(ui.get().status).toBe('blocked')
    expect((await r.commit(start())).kind).toBe('damaged')
    expect(await f.get('records', 'head')).toBe('{')
    ui.close()
  })
  check('B2 racing clients and stale discard', async (f) => {
    const a = await f.open(),
      b = await f.open()
    const outcomes = await Promise.all([a.commit(start('first')), b.commit(start('second'))])
    expect(outcomes.map((x) => x.kind).sort()).toEqual(['conflict', 'saved'])
    const d = await b.load()
    expect(d.revision).toBe(1)
    const after = await save(a, complete(d))
    const stale = op(d, { type: 'discard', confirmed: true })
    expect((await b.commit({ ...stale, id: 'stale-discard' })).kind).toBe('conflict')
    expect(await b.load()).toEqual(after)
  })
  check('B3 abort final write, no false success, retry once', async (f) => {
    const r = await f.open()
    const d = await save(r, complete(await save(r, start())))
    const ui = new Tracker(
      f.open,
      () => at + 100,
      () => 'retry',
    )
    await ui.reload()
    const states = []
    ui.subscribe(() => states.push(statusText(ui.get())))
    await f.fail()
    await ui.send({ type: 'finish', confirmEarly: true })
    expect(ui.get().status).toBe('failed')
    expect(states).not.toContain('Saved on this device')
    expect(ui.get().data).toEqual(d)
    await f.restore()
    expect(await r.load()).toEqual(d)
    await ui.retry()
    expect(ui.get().status).toBe('saved')
    expect((await r.load()).history).toHaveLength(1)
    ui.close()
  })
  check('a read failure after a committed finish can be retried without duplication', async (f) => {
    const r = await f.open()
    await save(r, complete(await save(r, start())))
    let reads = 0
    const ui = new Tracker(
      async () => ({
        ...r,
        load: async () => {
          if (++reads === 2) throw Error('simulated lost read')
          return r.load()
        },
      }),
      () => at + 10,
      () => 'lost-read',
    )
    await ui.reload()
    await ui.send({ type: 'finish', confirmEarly: true })
    expect(ui.get().status).toBe('unconfirmed')
    expect((await r.load()).history).toHaveLength(1)
    await ui.retry()
    expect(ui.get().status).toBe('saved')
    expect(ui.get().data.history).toHaveLength(1)
    ui.close()
  })
  check('complete an entire routine, reopen and verify all sets', async (f) => {
    const r = await f.open()
    let d = await save(r, start())
    for (let n = 0; n < 15; n++) {
      const item = d.active.items.find((x) => x.id === d.active.current)
      const next = item.sets.find((x) => x.status === 'pending')
      d = await save(r, op(d, { type: 'complete', set: next.id }))
      if (d.active.timer) d = await save(r, op(d, { type: 'skipRest' }))
    }
    await save(r, op(d, { type: 'finish', confirmEarly: false }))
    r.close()
    const reopened = await (await f.open()).load()
    expect(reopened.active).toBeNull()
    expect(summary(reopened)[0]).toMatchObject({ completed: 15, completedReps: 180, pending: 0 })
  })
  check(
    'a stale whole record with valid checksum cannot silently replace its mirror',
    async (f) => {
      const r = await f.open()
      const old = await f.get('records', 'head')
      await save(r, start())
      await f.put('records', 'head', old)
      await expect(r.load()).rejects.toThrow(/Diverging/)
      expect((await r.commit(start('other'))).kind).toBe('damaged')
    },
  )
  check('upgrade populated schema 1 then reopen schema 2', async (f) => {
    const r = await f.open()
    const a = await save(r, complete(await save(r, start())))
    await save(r, finish(a))
    const d = await save(r, start('B', 3))
    r.close()
    await f.seedLegacy()
    const migrated = await f.open()
    expect(await migrated.load()).toEqual(d)
    expect(await f.get('copies', 'h:1')).toEqual(await f.get('records', 'h:1'))
    expect(await (await f.open()).load()).toEqual(d)
  })
  check('autosave edit, skip, undo and expire exactly once on reopen', async (f) => {
    let now = at,
      n = 0
    const ui = new Tracker(
      f.open,
      () => now,
      () => String(++n),
    )
    await ui.reload()
    await ui.send({ type: 'start', plan: 'plan-v1-00' })
    const observer = await f.open()
    const id = first(await observer.load())
    for (const action of [
      { type: 'edit', value: { kg: 22.5, reps: 8 } },
      { type: 'skip' },
      { type: 'undo' },
      { type: 'complete' },
    ]) {
      await ui.send({ ...action, set: id })
      expect(ui.get().status).toBe('saved')
      expect(await observer.load()).toEqual(ui.get().data)
    }
    now = ui.get().data.active.timer.deadline + 60000
    ui.close()
    await ui.reload()
    expect(ui.get().data.active.timer).toBeNull()
    expect(ui.get().data.revision).toBe(6)
    expect(ui.get().data.active.items[0].sets[0]).toMatchObject({
      kg: 22.5,
      reps: 8,
      status: 'done',
    })
    await ui.reload()
    expect(ui.get().data.revision).toBe(6)
    ui.close()
  })
  check('paused workout resumes with exact rest remaining', async (f) => {
    const r = await f.open()
    const d = await save(r, complete(await save(r, start())))
    const paused = await save(r, op(d, { type: 'pause', at: at + 3000 }))
    r.close()
    const other = await f.open()
    expect(await other.load()).toEqual(paused)
    const resumed = await save(other, op(paused, { type: 'resume', at: at + 300000 }))
    expect(resumed.active.timer.deadline).toBe(d.active.timer.deadline + 297000)
  })
  check('completed-only history, PRs and volume survive damaged history', async (f) => {
    const r = await f.open()
    for (const [i, reps] of [12, 17].entries()) {
      const d = await save(r, start('session' + i, 5 * i))
      const e = await save(r, op(d, { type: 'edit', value: { kg: 12.5, reps }, set: first(d) }))
      const a = await save(r, complete(e))
      const b = await save(r, op(a, { type: 'skip', set: a.active.items[0].sets[1].id }))
      const done = finish(b)
      await save(r, done)
      expect((await r.commit(done)).kind).toBe('duplicate')
    }
    r.close()
    await f.put('records', 'h:1', 'bad')
    const restored = await (await f.open()).load()
    expect(restored.recovered).toBe(true)
    expect(restored.history).toHaveLength(2)
    expect(restored.history[0].items).toHaveLength(1)
    const latest = summary(restored)[0]
    expect(latest).toMatchObject({ completed: 1, pending: 0, skipped: 0, volumeKg: 212.5 })
    expect(latest.records[0].difference).toBe(5)
  })
  check('idempotency, reused ID, invalid state and empty finish', async (f) => {
    const r = await f.open()
    const d = await save(r, start())
    expect((await r.commit(start())).kind).toBe('duplicate')
    expect((await r.commit({ ...start(), action: { ...start().action, at: at + 1 } })).kind).toBe(
      'conflict',
    )
    expect((await r.commit(finish(d))).kind).toBe('invalid')
    expect(
      (await r.commit(op(d, { type: 'edit', set: first(d), value: { kg: NaN, reps: 3 } }))).kind,
    ).toBe('invalid')
    expect(await r.load()).toEqual(d)
  })
}
