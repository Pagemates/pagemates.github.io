// Invite tickets: the host decides who may join. A ticket is a random secret in the invite link,
// with an expiry and a use limit (default: one person). Pure functions over the host's session state.
import type { HostSession } from './store'

export interface Ticket { exp: number; max: number; used: string[]; createdAt: number; revoked?: boolean }
export type Denial = 'missing' | 'invalid' | 'expired' | 'used' | 'revoked'
export type Admit = { ok: true } | { ok: false; reason: Denial }

export const DENIAL_TEXT: Record<Denial, string> = {
  missing: 'This invite link is out of date. Ask the host for a new invite link.',
  invalid: 'This invite link is not valid. Ask the host for a new one.',
  expired: 'This invite link has expired. Ask the host for a new one.',
  used: 'This invite link has already been used. Ask the host for a new one.',
  revoked: 'The host cancelled this invite link. Ask for a new one.',
}

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
export const TICKET_LENGTH = 24 // 24 base62 characters is about 143 bits
const KEEP_MS = 7 * 24 * 3600 * 1000 // finished tickets are kept this long so a refused guest gets a clear reason

/** Random base62 string without modulo bias. */
export function randomId(length: number): string {
  let out = ''
  while (out.length < length) {
    for (const b of crypto.getRandomValues(new Uint8Array(length * 2))) {
      if (b < 248 && out.length < length) out += ALPHABET[b % 62] // 248 = 62 * 4, so every character is equally likely
    }
  }
  return out
}

/** Create a ticket. `max` is how many different people may use it (1 = single use). Returns the secret. */
export function createTicket(s: HostSession, o: { ttlMs: number; max: number }, now = Date.now()): string {
  const book = (s.invites ||= {})
  for (const [id, t] of Object.entries(book)) if (t.exp + KEEP_MS < now) delete book[id] // forget very old tickets
  const id = randomId(TICKET_LENGTH)
  book[id] = { exp: now + Math.max(60_000, o.ttlMs), max: Math.max(1, Math.floor(o.max)), used: [], createdAt: now }
  return id
}

/** Use a ticket for a new participant. Does nothing if this participant already used it. */
export function redeemTicket(s: HostSession, ticket: unknown, pid: string, now = Date.now()): Admit {
  if (typeof ticket !== 'string' || !ticket) return { ok: false, reason: 'missing' }
  const t = s.invites?.[ticket]
  if (!t) return { ok: false, reason: 'invalid' }
  if (t.revoked) return { ok: false, reason: 'revoked' }
  if (t.used.includes(pid)) return { ok: true }
  if (t.exp < now) return { ok: false, reason: 'expired' }
  if (t.used.length >= t.max) return { ok: false, reason: 'used' }
  t.used.push(pid)
  return { ok: true }
}

/** Who may enter: anyone already in the session (so they can reconnect), otherwise someone holding a valid ticket. */
export function admitGuest(s: HostSession, pid: string, ticket: unknown, now = Date.now()): Admit {
  if (s.participants[pid]) return { ok: true }
  return redeemTicket(s, ticket, pid, now)
}

/** Cancel every link that is still open. People already in the session stay in. */
export function revokeTickets(s: HostSession, now = Date.now()): number {
  let n = 0
  for (const t of Object.values(s.invites ?? {})) if (!t.revoked && t.exp >= now && t.used.length < t.max) { t.revoked = true; n++ }
  return n
}

export interface TicketInfo { ticket: string; exp: number; max: number; used: string[]; status: 'active' | 'used' | 'expired' | 'revoked' }

/** Tickets for the host's screen, newest first. */
export function listTickets(s: HostSession, now = Date.now()): TicketInfo[] {
  return Object.entries(s.invites ?? {})
    .sort(([, a], [, b]) => b.createdAt - a.createdAt)
    .map(([ticket, t]) => ({
      ticket, exp: t.exp, max: t.max, used: [...t.used],
      status: t.revoked ? 'revoked' : t.used.length >= t.max ? 'used' : t.exp < now ? 'expired' : 'active',
    }))
}
