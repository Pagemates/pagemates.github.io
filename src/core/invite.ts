// Invite token = session code + the host's cryptographic user id: "ABC234~<22 base62 chars>".
// The id is what lets guests verify who the host really is (Trystero roles plugin).
const TOKEN = /([A-Za-z0-9]{6})~([0-9A-Za-z]{22})/
const CODE = /^[A-Za-z0-9]{6}$/

export interface Invite { code: string; hostId?: string }

/** Accepts a bare code, a token, or a whole pasted link. Returns null if nothing usable. */
export function parseInvite(text: string): Invite | null {
  const t = text.trim()
  const m = t.match(TOKEN)
  if (m) return { code: m[1].toUpperCase(), hostId: m[2] }
  return CODE.test(t) ? { code: t.toUpperCase() } : null
}
export const inviteToken = (i: Invite) => (i.hostId ? `${i.code}~${i.hostId}` : i.code)
export const inviteLink = (token: string) => `${location.origin}${location.pathname}#/s/${token}`
