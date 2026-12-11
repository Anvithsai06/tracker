import { initialHead, repository } from '@aesthetic/persistence'
import type { Batch, Driver, Table } from '@aesthetic/persistence'

// Expo SQLite's synchronous subset keeps BEGIN/COMMIT on a single connection.
// No promises or UI work are scheduled inside a transaction.
export interface Connection {
  execSync(sql: string): void
  runSync(sql: string, ...params: string[]): unknown
  getAllSync<T>(sql: string, ...params: string[]): T[]
  closeSync(): void
}
function transaction<T>(db: Connection, write: boolean, work: () => T) {
  db.execSync(write ? 'BEGIN IMMEDIATE' : 'BEGIN')
  try {
    const result = work()
    db.execSync('COMMIT')
    return result
  } catch (e) {
    try {
      db.execSync('ROLLBACK')
    } catch {
      /* SQLite may already have rolled back. */
    }
    throw e
  }
}
export function openSQLite(db: Connection) {
  try {
    db.execSync('PRAGMA busy_timeout=1500; PRAGMA synchronous=FULL;')
    transaction(db, true, () => {
      const version = db.getAllSync<{ user_version: number }>('PRAGMA user_version')[0]
        ?.user_version
      if (version === undefined || version < 0 || version > 2)
        throw Error('Unsupported database version')
      if (version === 0) {
        db.execSync('CREATE TABLE records (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)')
        db.runSync('INSERT INTO records VALUES (?,?)', 'head', initialHead)
        db.execSync('PRAGMA user_version=1')
      }
      if (version < 2) {
        db.execSync(`CREATE TABLE copies (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
      INSERT INTO copies SELECT key,value FROM records WHERE key='head' OR key GLOB 'h:*';
      PRAGMA user_version=2`)
      }
    })
  } catch (e) {
    db.closeSync()
    throw e
  }
  const driver: Driver = {
    close: () => db.closeSync(),
    async atomic<T>(keys: string[] | null, change: (b: Batch) => T) {
      return transaction(db, keys !== null, () => {
        function read(table: Table) {
          const selected = ['head', ...(keys && table === 'records' ? keys : [])]
          const condition = keys
            ? 'key IN (' + selected.map(() => '?').join(',') + ')'
            : "key='head' OR key GLOB 'h:*'"
          const rows = db.getAllSync<{ key: string; value: string }>(
            'SELECT key,value FROM ' + table + ' WHERE ' + condition,
            ...(keys ? selected : []),
          )
          return new Map(rows.map((r) => [r.key, r.value]))
        }
        const b: Batch = { records: read('records'), copies: read('copies'), writes: [] }
        const result = change(b)
        for (const w of b.writes) {
          db.runSync(
            'INSERT INTO ' +
              w.table +
              ' (key,value) VALUES (?,?)' +
              (w.insert ? '' : ' ON CONFLICT(key) DO UPDATE SET value=excluded.value'),
            w.key,
            w.value,
          )
        }
        return result
      })
    },
  }
  return repository(driver)
}
