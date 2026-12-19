import { describe, expect, it } from 'vitest'
import { createSession, addParticipant } from './store'
import { admitGuest, createTicket, listTickets, randomId, redeemTicket, revokeTickets } from './tickets'
import { inviteToken, parseInvite, roomKey } from './invite'

const HOST = 'AbCdEfGhIjKlMnOpQrStUv'
const mk = () => createSession({ title: 't', docName: 'a.pdf', docType: 'pdf', creator: { id: 'host', name: 'Hana' } })
const MIN = 60_000, HOUR = 3600_000

describe('tickets', () => {
  it('makes long random secrets', () => {
    const a = randomId(24), b = randomId(24)
    expect(a).toMatch(/^[0-9A-Za-z]{24}$/)
    expect(a).not.toBe(b)
  })

  it('single use: the first person gets in, the second is refused', () => {
    const s = mk(); const t = createTicket(s, { ttlMs: HOUR, max: 1 })
    expect(admitGuest(s, 'ravi', t)).toEqual({ ok: true })
    addParticipant(s, { id: 'ravi', name: 'Ravi' })
    expect(admitGuest(s, 'sam', t)).toEqual({ ok: false, reason: 'used' })
  })

  it('lets someone who is already in reconnect without a ticket', () => {
    const s = mk(); const t = createTicket(s, { ttlMs: HOUR, max: 1 })
    admitGuest(s, 'ravi', t); addParticipant(s, { id: 'ravi', name: 'Ravi' })
    expect(admitGuest(s, 'ravi', undefined)).toEqual({ ok: true }) // reconnect after a dropped connection
    expect(admitGuest(s, 'host', undefined)).toEqual({ ok: true }) // the host is a participant
  })

  it('refuses an unknown or missing ticket', () => {
    const s = mk(); createTicket(s, { ttlMs: HOUR, max: 1 })
    expect(admitGuest(s, 'x', undefined)).toEqual({ ok: false, reason: 'missing' })
    expect(admitGuest(s, 'x', 'nope')).toEqual({ ok: false, reason: 'invalid' })
    expect(admitGuest(s, 'x', 42)).toEqual({ ok: false, reason: 'missing' })
  })

  it('expires', () => {
    const s = mk(); const t0 = 1_000_000; const t = createTicket(s, { ttlMs: 15 * MIN, max: 1 }, t0)
    expect(redeemTicket(s, t, 'a', t0 + 14 * MIN)).toEqual({ ok: true })
    const s2 = mk(); const u = createTicket(s2, { ttlMs: 15 * MIN, max: 1 }, t0)
    expect(redeemTicket(s2, u, 'a', t0 + 16 * MIN)).toEqual({ ok: false, reason: 'expired' })
  })

  it('allows several people up to the limit', () => {
    const s = mk(); const t = createTicket(s, { ttlMs: HOUR, max: 2 })
    expect(redeemTicket(s, t, 'a')).toEqual({ ok: true })
    expect(redeemTicket(s, t, 'b')).toEqual({ ok: true })
    expect(redeemTicket(s, t, 'c')).toEqual({ ok: false, reason: 'used' })
    expect(redeemTicket(s, t, 'a')).toEqual({ ok: true }) // same person again does not use another place
  })

  it('cancelling stops new people but not those already in', () => {
    const s = mk(); const t = createTicket(s, { ttlMs: HOUR, max: 5 })
    admitGuest(s, 'a', t); addParticipant(s, { id: 'a', name: 'A' })
    expect(revokeTickets(s)).toBe(1)
    expect(admitGuest(s, 'b', t)).toEqual({ ok: false, reason: 'revoked' })
    expect(admitGuest(s, 'a', t)).toEqual({ ok: true })
  })

  it('reports status for the host screen, newest first', () => {
    const s = mk(); const now = 5_000_000
    const a = createTicket(s, { ttlMs: HOUR, max: 1 }, now - 3 * HOUR)
    const b = createTicket(s, { ttlMs: HOUR, max: 1 }, now)
    redeemTicket(s, b, 'x', now)
    const l = listTickets(s, now)
    expect(l.map((x) => x.ticket)).toEqual([b, a])
    expect(l.map((x) => x.status)).toEqual(['used', 'expired'])
  })

  it('enforces a minimum lifetime and at least one use', () => {
    const s = mk(); const t = createTicket(s, { ttlMs: 1, max: 0 }, 0)
    expect(s.invites![t]).toMatchObject({ exp: MIN, max: 1 })
  })
})

describe('invite tokens with tickets', () => {
  const T = 'abcdefghijklmnopqrstuvwx'
  it('parses code, host and ticket from a pasted link', () => {
    expect(parseInvite(`https://readmesh.github.io/#/s/abc234~${HOST}~${T}`)).toEqual({ code: 'ABC234', hostId: HOST, ticket: T })
  })
  it('still parses a link without a ticket', () => {
    expect(parseInvite(`abc234~${HOST}`)).toEqual({ code: 'ABC234', hostId: HOST })
  })
  it('builds tokens and a room key that never contains the ticket', () => {
    const i = { code: 'ABC234', hostId: HOST, ticket: T }
    expect(inviteToken(i)).toBe(`ABC234~${HOST}~${T}`)
    expect(roomKey(i)).toBe(`ABC234~${HOST}`)
  })
})
