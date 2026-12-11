import 'fake-indexeddb/auto'
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb'
import { test, expect, vi } from 'vitest'
import { openIndexed } from '../apps/web/app/indexed.ts'
import { Tracker } from '../packages/persistence/src/index.ts'
import { cases } from './storage-cases.mjs'
function fixture() {
  let factory = new IDBFactory()
  const repos = []
  let failure
  const name = 'fixture'
  async function raw(table, action) {
    return new Promise((resolve, reject) => {
      const req = factory.open(name)
      req.onerror = () => reject(req.error)
      req.onsuccess = () => {
        const db = req.result
        const tx = db.transaction(table, 'readwrite')
        const result = action(tx.objectStore(table))
        tx.oncomplete = () => {
          db.close()
          resolve(result.result)
        }
        tx.onabort = () => {
          db.close()
          reject(tx.error)
        }
      }
    })
  }
  return {
    async open() {
      const repo = await openIndexed(factory, name)
      repos.push(repo)
      return repo
    },
    get: (table, key) => raw(table, (s) => s.get(key)),
    put: (table, key, value) => raw(table, (s) => s.put(value, key)),
    fail() {
      const add = IDBObjectStore.prototype.add
      failure = vi.spyOn(IDBObjectStore.prototype, 'add').mockImplementation(function (value, key) {
        const req = add.call(this, value, key)
        if (key === 'op:retry') req.onsuccess = () => this.transaction.abort()
        return req
      })
    },
    restore() {
      failure?.mockRestore()
    },
    async seedLegacy() {
      const keys = await raw('records', (s) => s.getAllKeys())
      const values = await raw('records', (s) => s.getAll())
      factory = new IDBFactory()
      await new Promise((resolve, reject) => {
        const req = factory.open(name, 1)
        req.onupgradeneeded = () => {
          const s = req.result.createObjectStore('records')
          keys.forEach((key, i) => s.add(values[i], key))
        }
        req.onsuccess = () => {
          req.result.close()
          resolve()
        }
        req.onerror = () => reject(req.error)
      })
    },
    cleanup() {
      failure?.mockRestore()
      repos.forEach((r) => r.close())
    },
  }
}
cases('IndexedDB', fixture)
test('B1 malformed aesthetic-v1 in legacy localStorage cannot block IndexedDB startup', async () => {
  const legacy = new Map([['aesthetic-v1', '{broken']])
  const read = vi.fn((k) => legacy.get(k))
  vi.stubGlobal('localStorage', {
    getItem: read,
    setItem: () => {
      throw Error('legacy storage must remain untouched')
    },
  })
  const f = fixture()
  try {
    const ui = new Tracker(
      f.open,
      () => 100,
      () => 'new',
    )
    await ui.reload()
    expect(ui.get().status).toBe('ready')
    expect(read).not.toHaveBeenCalled()
    expect(legacy.get('aesthetic-v1')).toBe('{broken')
  } finally {
    f.cleanup()
    vi.unstubAllGlobals()
  }
})
