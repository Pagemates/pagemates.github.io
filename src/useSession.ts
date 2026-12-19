import { useCallback, useEffect, useRef, useState } from 'react'
import { loadHosted, forgetSession } from './api'
import { pid, getName } from './identity'
import { connectGuest, connectHost, type Conn } from './net/room'
import { parseInvite } from './core/invite'
import type { TicketInfo } from './core/tickets'
import type { Msg } from './core/hub'
import type { Location, Mark, Participant, PositionMeta, SessionInfo } from './types'

export interface LiveSession {
  status: 'connecting' | 'open' | 'closed'
  note: string
  error: string
  role: 'host' | 'guest' | null
  session: SessionInfo | null
  participants: Participant[]
  online: string[]
  marks: Mark[]
  positions: Record<string, PositionMeta>
  send: (msg: object) => void
  getDoc: () => Promise<ArrayBuffer>
  /** shareable token, e.g. ABC234~hostId (empty until known) */
  invite: string
  deleteSession: () => Promise<void>
  /** host only: invite tickets with their status (never sent to guests) */
  invites: TicketInfo[]
  newInvite: (o: { ttlMs: number; max: number }) => string | null
  revokeInvites: () => void
}

/**
 * Live session state. If this device hosts `code` (found in IndexedDB) it runs as Host,
 * otherwise as a Guest that connects to the host peer-to-peer.
 */
export function useSession(token: string): LiveSession {
  const [status, setStatus] = useState<LiveSession['status']>('connecting')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [role, setRole] = useState<LiveSession['role']>(null)
  const [session, setSession] = useState<SessionInfo | null>(null)
  const [participants, setParticipants] = useState<Participant[]>([])
  const [online, setOnline] = useState<string[]>([])
  const [marks, setMarks] = useState<Mark[]>([])
  const [positions, setPositions] = useState<Record<string, PositionMeta>>({})
  const [invite, setInvite] = useState('')
  const [invites, setInvites] = useState<TicketInfo[]>([])
  const conn = useRef<Conn | null>(null)
  const code = parseInvite(token)?.code ?? token

  useEffect(() => {
    let dead = false
    let c: Conn | null = null
    const onMsg = (m: Msg) => {
      const x = m as any // messages come from the host rules in core/hub.ts
      switch (m.t) {
        case 'state': setSession(x.session); setParticipants(x.participants); setOnline(x.online); setMarks(x.marks); setPositions(x.positions ?? {}); break
        case 'positions': setPositions(x.positions); break
        case 'participants': setParticipants(x.participants); setOnline(x.online); break
        case 'presenter': setSession((p) => p && { ...p, presenterId: x.presenterId, presenterLoc: x.loc }); break
        case 'presenterLoc': setSession((p) => p && { ...p, presenterLoc: x.loc as Location }); break
        case 'mark':
          if (x.op === 'delete') setMarks((p) => p.filter((y) => !x.ids.includes(y.id)))
          else setMarks((p) => (p.some((y) => y.id === x.mark.id) ? p.map((y) => (y.id === x.mark.id ? x.mark : y)) : [...p, x.mark]))
          break
        case 'protect': setSession((p) => p && { ...p, protected: !!x.value }); break
        case 'invites': setInvites(x.list); break
        case 'denied': setError(x.message); setStatus('closed'); break
        case 'deleted': setError('This session was deleted by its host.'); setStatus('closed'); break
        case 'error': setError(x.message); window.setTimeout(() => setError(''), 4000); break
      }
    }
    const ev = {
      onMsg,
      onStatus: (s: 'connecting' | 'open', n = '') => { setStatus(s); setNote(n) },
    }
    // Deferred a tick so React StrictMode's throwaway first mount never opens a real connection.
    const timer = setTimeout(async () => {
      const saved = await loadHosted(code)
      if (dead) return
      if (!saved && !parseInvite(token)?.hostId) { setError('This link has no host key. Ask the host for the full invite link.'); setStatus('closed'); return }
      c = saved ? connectHost(saved.state, saved.doc, pid(), ev) : connectGuest(token, pid(), getName(), ev)
      conn.current = c
      setRole(c.role)
      void c.invite.then((i) => !dead && setInvite(i))
    }, 0)
    return () => { dead = true; clearTimeout(timer); c?.close(); conn.current = null }
  }, [token, code])

  const send = useCallback((msg: object) => conn.current?.send(msg as Msg), [])
  const getDoc = useCallback(() => (conn.current ? conn.current.getDoc() : Promise.reject(new Error('not connected'))), [])
  const deleteSession = useCallback(async () => {
    conn.current?.send({ t: 'session.delete' })
    await forgetSession(code)
  }, [code])
  const newInvite = useCallback((o: { ttlMs: number; max: number }) => conn.current?.createInvite?.(o) ?? null, [])
  const revokeInvites = useCallback(() => conn.current?.revokeInvites?.(), [])
  return { invites, newInvite, revokeInvites, status, note, error, role, session, participants, online, marks, positions, send, getDoc, invite, deleteSession }
}
