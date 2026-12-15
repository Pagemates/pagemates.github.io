import { pid } from './identity'
import { inviteToken, parseInvite } from './core/invite'
import { createSession as newSession, newCode } from './core/store'
import { listSessions, loadSession, removeSession, saveSession } from './net/db'
import type { Location } from './types'

/** Start a session on this device: this browser becomes the Host and keeps the file. */
export async function createSession(file: File, title: string, name: string) {
  const docType = /\.pdf$/i.test(file.name) ? 'pdf' : /\.epub$/i.test(file.name) ? 'epub' : null
  if (!docType) throw new Error('only PDF and EPUB are supported')
  if (file.size > 100 * 1024 * 1024) throw new Error('file is larger than 100 MB')
  const s = newSession({ title: title.slice(0, 120), docName: file.name, docType, creator: { id: pid(), name } }, newCode())
  await saveSession({ code: s.code, state: s, doc: await file.arrayBuffer() })
  return { code: s.code }
}

/** Joining needs no network call: the connection is made when the session view opens. */
export async function joinSession(text: string, _name: string) {
  const inv = parseInvite(text)
  if (!inv?.hostId) throw new Error('Paste the full invite link (or code~key) from the host. A bare code cannot prove who the host is.')
  return { code: inviteToken(inv) }
}

export const hostedSessions = async () =>
  (await listSessions().catch(() => [])).filter((x) => x.state.creatorId === pid()).sort((a, b) => b.state.lastActive - a.state.lastActive)
export const forgetSession = (code: string) => removeSession(code)
export const loadHosted = async (code: string) => {
  const x = await loadSession(code).catch(() => undefined)
  return x && x.state.creatorId === pid() ? x : undefined
}

/** Short place name for buttons: "Page 4" for PDFs, the chapter label for EPUBs. */
export const shortLoc = (l: Location) => (l.kind === 'pdf' && l.page ? `Page ${l.page}` : l.chapter || l.label || 'this place')

export const sameLoc = (a: Location | null | undefined, b: Location | null | undefined) =>
  !!a && !!b && a.kind === b.kind && (a.kind === 'pdf' ? a.page === b.page : a.cfi === b.cfi)

/** "Same page" for PDF; "same chapter" for EPUB (spine part of the CFI). */
export const sameSpot = (a: Location | null | undefined, b: Location | null | undefined) => {
  if (!a || !b || a.kind !== b.kind) return false
  if (a.kind === 'pdf') return a.page === b.page
  const spine = (c?: string) => c?.match(/^epubcfi\((\/\d+\/\d+)/)?.[1]
  return !!spine(a.cfi) && spine(a.cfi) === spine(b.cfi)
}
