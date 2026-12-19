// Session state owned by the host browser. Plain data, no I/O.
import type { Mark, Participant, PositionMeta, SessionInfo } from '../types'

// Each reader's pencil colour: distinct from each other and from the wine accent, readable on paper and on night.
const COLORS = ['#2f6fde', '#0e9c8f', '#d99a00', '#5e9e2e', '#7c4ddb', '#e26b9c', '#2e8fb8', '#e8742a']
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export interface HostSession extends SessionInfo {
  createdAt: number
  lastActive: number
  participants: Record<string, Participant>
  positions: Record<string, PositionMeta> // pid -> metadata only
  marks: Mark[]
  /** participant id -> verified Trystero user id; stops one guest posing as another. Never sent to clients. */
  bindings?: Record<string, string>
  /** invite tickets (secrets in invite links) with expiry and use limits. Never sent to clients. */
  invites?: Record<string, import('./tickets').Ticket>
}

export const newCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => CODE_CHARS[b % CODE_CHARS.length]).join('')

export function createSession(a: { title: string; docName: string; docType: 'pdf' | 'epub' | 'audio'; creator: { id: string; name: string }; protected?: boolean }, code = newCode()): HostSession {
  const s: HostSession = {
    code, title: a.title, docName: a.docName, docType: a.docType,
    createdAt: Date.now(), lastActive: Date.now(),
    creatorId: a.creator.id,
    presenterId: null, // nobody presents until someone chooses to
    presenterLoc: null,
    protected: !!a.protected,
    participants: {}, positions: {}, marks: [],
  }
  addParticipant(s, a.creator)
  return s
}

/** Add or rename a participant. Duplicate names get a numeric suffix ("Ravi · 2"). */
export function addParticipant(s: HostSession, { id, name }: { id: string; name: string }): Participant {
  const clean = String(name || '').trim().slice(0, 40) || 'Guest'
  const existing = s.participants[id]
  if (existing) { existing.name = clean; return existing }
  const same = Object.values(s.participants).filter((p) => p.name === clean).length
  const p: Participant = {
    id, name: clean,
    label: same ? `${clean} · ${same + 1}` : clean,
    color: COLORS[Object.keys(s.participants).length % COLORS.length],
  }
  s.participants[id] = p
  s.lastActive = Date.now()
  return p
}

/** Marks a given participant may see: all shared, plus their own private ones. */
export const visibleMarks = (s: HostSession, pid: string) =>
  s.marks.filter((m) => m.visibility === 'shared' || m.authorId === pid)
