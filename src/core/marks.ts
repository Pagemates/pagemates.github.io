// Mark rules: validation and permissions. Pure functions, easy to test.
import type { Location, Mark, MarkType, PositionMeta } from '../types'
import type { HostSession } from './store'

export const TYPES: MarkType[] = ['bookmark', 'highlight', 'remark', 'summary']

export interface MarkInput {
  type?: string
  location?: Partial<Location>
  text?: unknown
  scope?: string
  parentId?: string
  visibility?: string
  fromAssistant?: boolean
}

export function buildMark(input: MarkInput | undefined, authorId: string, authorKind: Mark['authorKind'] = 'participant'): Mark {
  if (!input || !TYPES.includes(input.type as MarkType)) throw new Error('bad mark type')
  const type = input.type as MarkType
  const loc = input.location
  if (!loc || (loc.kind !== 'pdf' && loc.kind !== 'epub' && loc.kind !== 'audio')) throw new Error('bad location')
  const text = String(input.text ?? '').slice(0, 20000)
  if ((type === 'remark' || type === 'summary') && !text.trim()) throw new Error('text required')
  return {
    id: crypto.randomUUID(),
    type,
    location: {
      kind: loc.kind,
      page: loc.page,
      cfi: loc.cfi,
      time: Number.isFinite(loc.time) ? Math.max(0, Math.min(loc.time as number, 1e6)) : undefined,
      label: String(loc.label ?? '').slice(0, 120),
      quote: loc.quote ? String(loc.quote).slice(0, 2000) : undefined,
    },
    text,
    scope: type === 'summary' ? (['page', 'section', 'document'].includes(input.scope ?? '') ? (input.scope as Mark['scope']) : 'page') : undefined,
    parentId: input.parentId || undefined, // reply to a Remark => Thread
    visibility: input.visibility === 'private' || (type === 'bookmark' && input.visibility !== 'shared') ? 'private' : 'shared',
    authorId,
    authorKind,
    createdAt: Date.now(),
  }
}

export const canEdit = (m: Mark, pid: string) => m.authorId === pid && m.authorKind === 'participant'
export const canDelete = (s: HostSession, m: Mark, pid: string) => m.authorId === pid || (s.creatorId === pid && m.type === 'remark')

/** Apply an author's edit (text and/or visibility). */
export function applyEdit(m: Mark, patch: { text?: unknown; visibility?: unknown }) {
  if (typeof patch.text === 'string') m.text = patch.text.slice(0, 20000)
  if (patch.visibility === 'shared' || patch.visibility === 'private') m.visibility = patch.visibility
  m.editedAt = Date.now()
  return m
}

/** Remove a mark; deleting a Remark also removes its replies. Returns removed ids. */
export function removeMark(s: HostSession, id: string): string[] {
  const gone = new Set([id])
  for (const m of s.marks) if (m.parentId === id) gone.add(m.id)
  s.marks = s.marks.filter((m) => !gone.has(m.id))
  return [...gone]
}

/** Any participant may flag a shared mark as discussed (or not). */
export function setDiscussed(m: Mark, value: unknown) {
  if (m.visibility !== 'shared') throw new Error('only shared marks can be discussed')
  m.discussed = !!value
  return m
}

/** Keep only known, well-formed fields of a location a participant sends (the Presenter's location is shown to everyone). */
export function cleanLoc(loc: Partial<Location> | null | undefined): Location | null {
  if (!loc || (loc.kind !== 'pdf' && loc.kind !== 'epub' && loc.kind !== 'audio')) return null
  return {
    kind: loc.kind,
    page: Number.isFinite(loc.page) ? loc.page : undefined,
    cfi: typeof loc.cfi === 'string' ? loc.cfi.slice(0, 500) : undefined,
    time: Number.isFinite(loc.time) ? Math.max(0, Math.min(loc.time as number, 1e6)) : undefined,
    playing: typeof loc.playing === 'boolean' ? loc.playing : undefined,
    label: String(loc.label ?? '').slice(0, 120),
    chapter: loc.chapter ? String(loc.chapter).slice(0, 120) : undefined,
  }
}

/** Position metadata only: what others may see about where someone is reading. */
export function positionMeta(loc: Partial<Location> | null | undefined): PositionMeta | null {
  if (!loc) return null
  return {
    label: String(loc.label ?? '').slice(0, 120),
    chapter: loc.chapter ? String(loc.chapter).slice(0, 120) : undefined,
    page: Number.isFinite(loc.page) ? loc.page : undefined,
    at: Date.now(),
  }
}
