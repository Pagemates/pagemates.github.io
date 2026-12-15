// Peer-to-peer transport. One browser is the Host (authority: owns state and document);
// the rest are Guests. No server: peers find each other through public signaling relays
// (Trystero) and then talk directly over WebRTC.
import { joinRoom, roles } from 'trystero'
import { addParticipant, type HostSession } from '../core/store'
import { handle, presence, snapshot, toOne, type Msg, type Out } from '../core/hub'
import { removeSession, saveSession } from './db'
import { turnServers } from './ice'
import { toArrayBuffer } from '../core/bytes'

const APP_ID = 'pagemates.app'
const HELLO_RETRY_MS = 3000

export interface Conn {
  role: 'host' | 'guest'
  /** token others use to join and verify this host: "CODE~hostUserId" */
  invite: Promise<string>
  send: (msg: Msg) => void
  getDoc: () => Promise<ArrayBuffer>
  close: () => void
}
export interface ConnEvents {
  onMsg: (m: Msg) => void
  /** transport status: 'open' once state is in sync */
  onStatus: (s: 'connecting' | 'open', note?: string) => void
}

type Wire = { pid: string; name?: string; msg: Msg }

export function connectHost(s: HostSession, doc: ArrayBuffer, me: string, ev: ConnEvents): Conn {
  // selfAsAdmin: this browser's signed identity becomes the room's only 'admin'. Actions below are
  // admin-only, so guests reject anything the host did not really send.
  const room = joinRoom({ appId: APP_ID, turnConfig: turnServers(), use: [roles({ selfAsAdmin: true })] }, `pm-${s.code}`)
  const up = room.makeAction<Wire>('up') // guest -> host
  const down = room.makeAction<Msg>('down', { roles: 'admin' }) // host -> guest
  const docOut = room.makeAction<ArrayBuffer>('doc', { roles: 'admin' })
  const self = room.getSelf()
  const invite = self.then((x) => `${s.code}~${x.userId}`)
  void self.then((x) => { (s.bindings ||= {})[me] = x.userId; persist() })
  const peers = new Map<string, string>() // peerId -> pid
  let saveTimer: ReturnType<typeof setTimeout> | undefined
  let gone = false

  const persist = () => {
    clearTimeout(saveTimer)
    if (gone) return
    saveTimer = setTimeout(() => saveSession({ code: s.code, state: s, doc }).catch(() => {}), 300)
  }
  const online = () => [...new Set([me, ...peers.values()])]
  const deliver = (outs: Out[]) => {
    for (const o of outs) {
      // The host's own UI gets a copy: the rules mutate session state in place, and React skips updates for an unchanged reference.
      if (!o.only || o.only(me)) ev.onMsg(structuredClone(o.msg))
      for (const [peerId, pid] of peers) if (!o.only || o.only(pid)) down.send(o.msg, { target: peerId }).catch(() => {})
    }
  }
  const run = (pid: string, msg: Msg) => {
    try {
      deliver(handle(s, pid, msg))
      if (msg.t === 'session.delete') { gone = true; clearTimeout(saveTimer); removeSession(s.code).catch(() => {}) } else persist()
    } catch (e) { deliver([toOne(pid, { t: 'error', message: (e as Error).message })]) }
  }

  up.onMessage((w, { peerId, userId }) => {
    if (!w || typeof w.pid !== 'string' || !w.msg) return
    // First hello binds this peer to a participant id; later messages must match it.
    if (w.msg.t === 'hello') {
      // A participant id belongs to the first verified identity that used it.
      const bound = (s.bindings ||= {})[w.pid]
      if (bound && bound !== userId) { down.send({ t: 'error', message: 'name already taken by another device' }, { target: peerId }).catch(() => {}); return }
      if (!bound) s.bindings[w.pid] = userId
      for (const [other, pid] of peers) if (pid === w.pid && other !== peerId) peers.delete(other) // reconnect from a new peer
      peers.set(peerId, w.pid)
      addParticipant(s, { id: w.pid, name: w.name ?? '' })
      deliver([toOne(w.pid, snapshot(s, w.pid, online())), presence(s, online())])
      persist()
      return
    }
    const pid = peers.get(peerId)
    if (!pid || pid !== w.pid) return
    if (w.msg.t === 'need-doc') { docOut.send(doc, { target: peerId, metadata: { code: s.code } }).catch(() => {}); return }
    run(pid, w.msg)
  })
  room.onPeerLeave(({ peerId }) => {
    if (peers.delete(peerId)) deliver([presence(s, online())])
  })

  ev.onStatus('open')
  ev.onMsg(structuredClone(snapshot(s, me, online())))
  return {
    role: 'host',
    invite,
    send: (msg) => run(me, msg),
    getDoc: async () => doc,
    close: () => { clearTimeout(saveTimer); if (!gone) saveSession({ code: s.code, state: s, doc }).catch(() => {}); void room.leave() },
  }
}

/** `token` is "CODE~hostUserId": the room is scoped to that host, so only they hold the admin role. */
export function connectGuest(token: string, me: string, name: string, ev: ConnEvents): Conn {
  const room = joinRoom({ appId: APP_ID, turnConfig: turnServers(), use: [roles()] }, `pm-${token}`)
  const up = room.makeAction<Wire>('up')
  const down = room.makeAction<Msg>('down', { roles: 'admin' })
  const docIn = room.makeAction<ArrayBuffer>('doc', { roles: 'admin' })
  let hostPeer: string | null = null
  let docWaiter: ((d: ArrayBuffer) => void) | null = null
  let cached: ArrayBuffer | null = null
  let closed = false

  const hello = () => { if (!hostPeer && !closed) { up.send({ pid: me, name, msg: { t: 'hello' } }).catch(() => {}); setTimeout(hello, HELLO_RETRY_MS) } }
  ev.onStatus('connecting', 'Looking for the host…')
  hello()
  room.onPeerJoin(() => { if (!hostPeer) up.send({ pid: me, name, msg: { t: 'hello' } }).catch(() => {}) })
  room.onPeerLeave(({ peerId }) => {
    if (peerId !== hostPeer) return
    hostPeer = null
    ev.onStatus('connecting', 'Host went offline. Waiting for them to return…')
    hello()
  })
  down.onMessage((m, { peerId }) => {
    if (!m || typeof m.t !== 'string') return
    if (m.t === 'state') {
      if (hostPeer !== peerId) { hostPeer = peerId; ev.onStatus('open') }
    } else if (peerId !== hostPeer) return // ignore anyone who has not introduced themselves as host
    ev.onMsg(m)
  })
  docIn.onMessage((d) => {
    const buf = toArrayBuffer(d as unknown as ArrayBuffer | ArrayBufferView)
    cached = buf; docWaiter?.(buf); docWaiter = null
  })

  return {
    role: 'guest',
    invite: Promise.resolve(token),
    send: (msg) => { if (hostPeer) up.send({ pid: me, msg }, { target: hostPeer }).catch(() => {}) },
    getDoc: () => {
      if (cached) return Promise.resolve(cached)
      return new Promise((res, rej) => {
        docWaiter = res
        const ask = () => { if (hostPeer) up.send({ pid: me, msg: { t: 'need-doc' } }, { target: hostPeer }).catch(() => {}) }
        ask()
        const t = setInterval(() => (cached || closed ? clearInterval(t) : ask()), 5000)
        setTimeout(() => { if (!cached) rej(new Error('Could not get the document from the host.')) }, 120000)
      })
    },
    close: () => { closed = true; void room.leave() },
  }
}
