import { initialHead, repository } from '@aesthetic/persistence'
import type { Batch, Driver, Repository, Table } from '@aesthetic/persistence'

export function openIndexed(factory: IDBFactory, name = 'aesthetic-workouts'): Promise<Repository> {
  return new Promise((resolve, reject) => {
    const req = factory.open(name, 2)
    let blocked = false
    req.onblocked = () => {
      blocked = true
      reject(Error('Close older tabs and retry'))
    }
    req.onerror = () => reject(req.error)
    req.onupgradeneeded = (event) => {
      const db = req.result
      if (event.oldVersion === 0) {
        const records = db.createObjectStore('records')
        records.add(initialHead, 'head')
      }
      if (event.oldVersion < 2) {
        const copies = db.createObjectStore('copies')
        const cursor = req.transaction!.objectStore('records').openCursor()
        cursor.onsuccess = () => {
          const row = cursor.result
          if (!row) return
          if (row.key === 'head' || String(row.key).startsWith('h:')) copies.add(row.value, row.key)
          row.continue()
        }
      }
    }
    req.onsuccess = () => {
      const db = req.result
      db.onversionchange = () => db.close()
      if (blocked) {
        db.close()
        return
      }
      resolve(repository(indexedDriver(db)))
    }
  })
}
function indexedDriver(db: IDBDatabase): Driver {
  return {
    close: () => db.close(),
    atomic<T>(keys: string[] | null, change: (b: Batch) => T) {
      return new Promise<T>((resolve, reject) => {
        const tx = db.transaction(['records', 'copies'], keys ? 'readwrite' : 'readonly', {
          durability: 'strict',
        })
        const b: Batch = { records: new Map(), copies: new Map(), writes: [] }
        let output: T, failure: unknown
        tx.oncomplete = () => resolve(output)
        tx.onabort = () => reject(failure ?? tx.error ?? Error('Transaction aborted'))
        let pending = 0
        function ready() {
          if (--pending !== 0) return
          try {
            output = change(b)
            for (const w of b.writes) {
              const store = tx.objectStore(w.table)
              if (w.insert) store.add(w.value, w.key)
              else store.put(w.value, w.key)
            }
          } catch (e) {
            failure = e
            tx.abort()
          }
        }
        function collect(table: Table) {
          const store = tx.objectStore(table)
          for (const key of ['head', ...(table === 'records' && keys ? keys : [])]) {
            pending++
            const q = store.get(key)
            q.onsuccess = () => {
              if (q.result !== undefined) b[table].set(key, q.result)
              ready()
            }
          }
          if (!keys) {
            pending++
            const q = store.openCursor(IDBKeyRange.bound('h:', 'h;', false, true))
            q.onsuccess = () => {
              const row = q.result
              if (!row) {
                ready()
                return
              }
              b[table].set(String(row.key), row.value)
              row.continue()
            }
          }
        }
        collect('records')
        collect('copies')
      })
    },
  }
}
