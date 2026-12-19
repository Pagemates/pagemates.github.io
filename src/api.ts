import { pid } from './identity'
import { inviteToken, parseInvite } from './core/invite'
import { createSession as newSession, newCode } from './core/store'
import { listSessions, loadSession, removeSession, saveSession } from './net/db'
import type { Location } from './types'

export const AUDIO_EXT = /\.(mp3|m4a|m4b|aac|ogg|oga|opus|wav|flac)$/i
export const docTypeOf = (name: string): 'pdf' | 'epub' | 'audio' | null =>
  /\.pdf$/i.test(name) ? 'pdf' : /\.epub$/i.test(name) ? 'epub' : AUDIO_EXT.test(name) ? 'audio' : null
export const stripExt = (name: string) => name.replace(/\.(pdf|epub|mp3|m4a|m4b|aac|ogg|oga|opus|wav|flac)$/i, '')

/** 3725 -> "1:02:05", 65 -> "1:05". */
export const fmtTime = (sec: number) => {
  const s = Math.max(0, Math.floor(sec || 0)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60)
  return `${h ? h + ':' + String(m).padStart(2, '0') : m}:${String(s % 60).padStart(2, '0')}`
}

/** Start a session on this device: this browser becomes the Host and keeps the file. */
export async function createSession(file: File, title: string, name: string, protectedRoom = false) {
  const docType = docTypeOf(file.name)
  if (!docType) throw new Error('only PDF, EPUB and audio files (MP3, M4A, M4B, OGG, WAV, FLAC) are supported')
  if (file.size > 100 * 1024 * 1024) throw new Error('file is larger than 100 MB')
  const s = newSession({ title: title.slice(0, 120), docName: file.name, docType, creator: { id: pid(), name }, protected: protectedRoom }, newCode())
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
export const shortLoc = (l: Location) => (l.kind === 'pdf' && l.page ? `Page ${l.page}` : l.kind === 'audio' ? fmtTime(l.time ?? 0) : l.chapter || l.label || 'this place')

export const sameLoc = (a: Location | null | undefined, b: Location | null | undefined) =>
  !!a && !!b && a.kind === b.kind && (a.kind === 'pdf' ? a.page === b.page : a.kind === 'audio' ? Math.abs((a.time ?? 0) - (b.time ?? 0)) < 4 : a.cfi === b.cfi)

/** "Same page" for PDF; "same chapter" for EPUB (spine part of the CFI). */
export const sameSpot = (a: Location | null | undefined, b: Location | null | undefined) => {
  if (!a || !b || a.kind !== b.kind) return false
  if (a.kind === 'pdf') return a.page === b.page
  if (a.kind === 'audio') return Math.abs((a.time ?? 0) - (b.time ?? 0)) <= 30 // "this moment": within half a minute
  const spine = (c?: string) => c?.match(/^epubcfi\((\/\d+\/\d+)/)?.[1]
  return !!spine(a.cfi) && spine(a.cfi) === spine(b.cfi)
}
