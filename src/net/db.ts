// Host-side persistence in IndexedDB: the session state and the document bytes,
// so a host can close the tab and resume the same session code later.
import type { HostSession } from '../core/store'

export interface Saved { code: string; state: HostSession; doc: ArrayBuffer }

const open = () =>
  new Promise<IDBDatabase>((res, rej) => {
    const r = indexedDB.open('pagemates', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('sessions', { keyPath: 'code' })
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise<T>((res, rej) => {
    const r = fn(db.transaction('sessions', mode).objectStore('sessions'))
    r.onsuccess = () => { res(r.result); db.close() }
    r.onerror = () => { rej(r.error); db.close() }
  })
}

export const saveSession = (x: Saved) => tx('readwrite', (s) => s.put(x))
export const loadSession = (code: string) => tx<Saved | undefined>('readonly', (s) => s.get(code))
export const removeSession = (code: string) => tx('readwrite', (s) => s.delete(code))
export const listSessions = () => tx<Saved[]>('readonly', (s) => s.getAll())
