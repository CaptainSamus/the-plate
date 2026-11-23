import { get, set } from 'idb-keyval'
import { supabase } from './supabase'

/**
 * Keeps one account's data in Supabase, item by item (one row per meal, page, clipping...),
 * so the phone and the PC see the same book. Last save wins per item; deletions sync too.
 *
 * The store hands us its collections as id → item maps; we work out what changed since the
 * last sync, push that, and pull anything newer from the other devices.
 */

export type Snapshot = Record<string, Record<string, unknown>> // kind → id → item
export type RemoteChange = { kind: string; id: string; data: unknown | null } // null = deleted

export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'error'

interface SyncState {
  /** Newest server timestamp we've pulled. */
  pulledAt: string | null
  /** kind → id → fingerprint of the version the server has. */
  synced: Record<string, Record<string, string>>
}

const TABLE = 'plate_items'
const PAGE = 1000
const PUSH_CHUNK = 40

const fp = (v: unknown) => {
  const s = JSON.stringify(v) ?? ''
  // Cheap fingerprint (photos make items long; we only need "did it change?").
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return s.length + ':' + h
}

export class CloudSync {
  private state: SyncState = { pulledAt: null, synced: {} }
  private ready: Promise<void>
  private pushTimer: number | undefined
  private running = false
  private again = false
  private latest: Snapshot | null = null
  status: SyncStatus = 'idle'
  lastSynced: number | null = null
  private listeners = new Set<() => void>()

  private userId: string
  /** Applies other devices' changes to the store. */
  private apply: (changes: RemoteChange[]) => void

  constructor(userId: string, apply: (changes: RemoteChange[]) => void) {
    this.userId = userId
    this.apply = apply
    this.ready = get(this.key).then((s) => {
      if (s && typeof s === 'object') this.state = s as SyncState
    })
  }

  private get key() {
    return `u:${this.userId}:sync`
  }

  private preferLocal = false
  /** This device's data predates the account: on the first sync, keep it over the account's defaults. */
  preferLocalOnFirstSync() {
    this.preferLocal = true
  }

  onChange(fn: () => void) {
    this.listeners.add(fn)
    return () => { this.listeners.delete(fn) }
  }

  private setStatus(s: SyncStatus) {
    this.status = s
    if (s === 'idle') this.lastSynced = Date.now()
    this.listeners.forEach((f) => f())
  }

  /** Call whenever the store's data changes. */
  changed(snap: Snapshot) {
    this.latest = snap
    window.clearTimeout(this.pushTimer)
    this.pushTimer = window.setTimeout(() => this.run(), 1200)
  }

  /** Pull from other devices, then push what's new here. Safe to call often. */
  async run() {
    if (!supabase) return
    if (this.running) {
      this.again = true
      return
    }
    this.running = true
    this.setStatus('syncing')
    try {
      await this.ready
      await this.pull()
      await this.push()
      await set(this.key, this.state)
      this.setStatus('idle')
    } catch (e) {
      console.warn('[sync]', e)
      this.setStatus(navigator.onLine ? 'error' : 'offline')
    } finally {
      this.running = false
      if (this.again) {
        this.again = false
        void this.run()
      }
    }
  }

  private dirty(kind: string, id: string): boolean {
    const cur = this.latest?.[kind]?.[id]
    const was = this.state.synced[kind]?.[id]
    // Never synced: the server's copy wins, unless this device is bringing its older data into the account.
    if (was === undefined) return this.preferLocal && this.state.pulledAt === null && cur !== undefined
    return cur === undefined || fp(cur) !== was
  }

  private async pull() {
    const changes: RemoteChange[] = []
    let newest = this.state.pulledAt
    for (let from = 0; ; from += PAGE) {
      let q = supabase!.from(TABLE).select('kind,item_id,data,deleted,updated_at').order('updated_at').range(from, from + PAGE - 1)
      if (this.state.pulledAt) q = q.gt('updated_at', this.state.pulledAt)
      const { data, error } = await q
      if (error) throw error
      for (const r of data ?? []) {
        newest = r.updated_at
        // Something edited here and not pushed yet beats the server's older copy.
        if (this.latest && this.dirty(r.kind, r.item_id)) continue
        const book = (this.state.synced[r.kind] ??= {})
        // Our own push coming back: nothing to do.
        if (r.deleted ? !(r.item_id in book) && !(r.item_id in (this.latest?.[r.kind] ?? {})) : book[r.item_id] === fp(r.data)) continue
        if (r.deleted) delete book[r.item_id]
        else book[r.item_id] = fp(r.data)
        changes.push({ kind: r.kind, id: r.item_id, data: r.deleted ? null : r.data })
      }
      if (!data || data.length < PAGE) break
    }
    this.state.pulledAt = newest
    if (changes.length) {
      this.apply(changes)
      // Keep our picture of local data in step with what we just applied.
      if (this.latest) {
        for (const c of changes) {
          const k = (this.latest[c.kind] ??= {})
          if (c.data === null) delete k[c.id]
          else k[c.id] = c.data
        }
      }
    }
  }

  private async push() {
    const snap = this.latest
    if (!snap) return
    const rows: { user_id: string; kind: string; item_id: string; data: unknown; deleted: boolean }[] = []
    const marks: [string, string, string | null][] = []
    for (const [kind, items] of Object.entries(snap)) {
      const book = this.state.synced[kind] ?? {}
      for (const [id, item] of Object.entries(items)) {
        const f = fp(item)
        if (book[id] !== f) {
          rows.push({ user_id: this.userId, kind, item_id: id, data: item, deleted: false })
          marks.push([kind, id, f])
        }
      }
      for (const id of Object.keys(book)) {
        if (!(id in items)) {
          rows.push({ user_id: this.userId, kind, item_id: id, data: null, deleted: true })
          marks.push([kind, id, null])
        }
      }
    }
    for (let i = 0; i < rows.length; i += PUSH_CHUNK) {
      const { error } = await supabase!.from(TABLE).upsert(rows.slice(i, i + PUSH_CHUNK), { onConflict: 'user_id,kind,item_id' })
      if (error) throw error
      for (const [kind, id, f] of marks.slice(i, i + PUSH_CHUNK)) {
        const book = (this.state.synced[kind] ??= {})
        if (f === null) delete book[id]
        else book[id] = f
      }
    }
  }
}
