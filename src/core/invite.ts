// Invite token = session code + the host's cryptographic user id + (for joining) a one-time ticket:
// "ABC234~<22 base62 chars>~<24 base62 chars>".
// The host id lets guests verify who the host really is (Trystero roles plugin). The ticket is what the host
// checks before letting a new person in: it can expire, be limited to one person, or be cancelled.
const TOKEN = /([A-Za-z0-9]{6})~([0-9A-Za-z]{22})(?:~([0-9A-Za-z]{24}))?(?![0-9A-Za-z])/
const CODE = /^[A-Za-z0-9]{6}$/

export interface Invite { code: string; hostId?: string; ticket?: string }

/** Accepts a bare code, a token, or a whole pasted link. Returns null if nothing usable. */
export function parseInvite(text: string): Invite | null {
  const t = text.trim()
  const m = t.match(TOKEN)
  if (m) return { code: m[1].toUpperCase(), hostId: m[2], ...(m[3] ? { ticket: m[3] } : {}) }
  return CODE.test(t) ? { code: t.toUpperCase() } : null
}
export const inviteToken = (i: Invite) => (i.hostId ? `${i.code}~${i.hostId}${i.ticket ? `~${i.ticket}` : ''}` : i.code)
/** The room both sides join: scoped to the host's key so only they hold the admin role. The ticket is never part of it. */
export const roomKey = (i: Invite) => `${i.code}~${i.hostId}`
export const inviteLink = (token: string) => `${location.origin}${location.pathname}#/s/${token}`
