import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openSQLite } from '../apps/mobile/sqlite.ts'
import { cases } from './storage-cases.mjs'
import { test, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import process from 'node:process'
function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'aesthetic-test-'))
  const file = join(dir, 'workouts.db')
  const raw = new DatabaseSync(file)
  const dbs = new Set()
  return {
    file,
    async open() {
      const db = new DatabaseSync(file)
      dbs.add(db)
      return openSQLite({
        execSync: (sql) => db.exec(sql),
        getAllSync: (sql, ...params) => db.prepare(sql).all(...params),
        runSync: (sql, ...params) => db.prepare(sql).run(...params),
        closeSync: () => {
          if (dbs.delete(db)) db.close()
        },
      })
    },
    put: (table, key, value) =>
      raw.prepare('INSERT OR REPLACE INTO ' + table + ' VALUES(?,?)').run(key, value),
    get: (table, key) => raw.prepare('SELECT value FROM ' + table + ' WHERE key=?').get(key)?.value,
    fail: () =>
      raw.exec(
        "CREATE TRIGGER fail_receipt BEFORE INSERT ON records WHEN NEW.key='op:retry' BEGIN SELECT RAISE(ABORT,'simulated interruption'); END",
      ),
    restore: () => raw.exec('DROP TRIGGER fail_receipt'),
    seedLegacy: () => raw.exec('DROP TABLE copies; PRAGMA user_version=1'),
    cleanup() {
      for (const db of dbs) db.close()
      raw.close()
      rmSync(dir, { recursive: true })
    },
  }
}
cases('SQLite on disk', fixture)

test('SQLite rolls back an uncommitted write after abrupt process exit', async () => {
  const f = fixture()
  try {
    const repo = await f.open()
    expect(
      (
        await repo.commit({
          id: 'original',
          base: 0,
          action: { type: 'start', plan: 'plan-v1-00', session: 'a', at: 100 },
        })
      ).kind,
    ).toBe('saved')
    const before = await repo.load()
    repo.close()
    const child = spawnSync(process.execPath, [
      '-e',
      `
    const db=new (require('node:sqlite').DatabaseSync)(process.argv[1])
    db.exec("BEGIN IMMEDIATE;UPDATE records SET value='corrupted' WHERE key='head'; DELETE FROM copies")
    process.exit(42)
  `,
      f.file,
    ])
    expect(child.status).toBe(42)
    expect(await (await f.open()).load()).toEqual(before)
  } finally {
    f.cleanup()
  }
})
