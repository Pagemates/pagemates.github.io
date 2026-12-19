export type MarkType = 'bookmark' | 'highlight' | 'remark' | 'summary'

export interface Location {
  kind: 'pdf' | 'epub' | 'audio'
  page?: number // pdf
  time?: number // audio: seconds from the start
  playing?: boolean // audio: whether playback is running (shared only while presenting)
  cfi?: string // epub
  label: string
  chapter?: string // epub: chapter title, for position metadata
  quote?: string
}

export interface Mark {
  id: string
  type: MarkType
  location: Location
  text: string
  scope?: 'page' | 'section' | 'document'
  parentId?: string
  visibility: 'shared' | 'private'
  discussed?: boolean
  authorId: string
  authorKind: 'participant' | 'assistant'
  createdAt: number
  editedAt?: number
}

/** What others may know about where someone is reading. */
export interface PositionMeta { label: string; chapter?: string; page?: number; at: number }

export interface Participant { id: string; name: string; label: string; color: string }

export interface SessionInfo {
  code: string
  title: string
  docName: string
  docType: 'pdf' | 'epub' | 'audio'
  creatorId: string
  presenterId: string | null
  presenterLoc: Location | null
  /** protected room: watermark, hide on focus loss, no copy or print (deters, cannot prevent, capture) */
  protected?: boolean
}

/** What a reader reports each time the visible page changes. */
export interface PageInfo { loc: Location; text: string }

/** A reader jumps when this changes (nonce makes repeated jumps to the same place work). */
export interface Target { loc: Location; nonce: number }

export interface ReaderProps {
  data: ArrayBuffer
  docName?: string // file name, used to tell audio formats apart
  theme: 'light' | 'dark' | 'sepia'
  marks: Mark[] // marks to draw (highlights); readers ignore other types
  colorOf: (m: Mark) => string
  target: Target | null
  onPage: (p: PageInfo, byUser: boolean) => void
  onSelect: (loc: Location | null) => void
  /** protected room: keep copy, cut, print and the context menu off inside the reader's own frame */
  protect?: boolean
  /** a deliberate tap on the page itself (touch only): the app uses it to show or hide the controls */
  onTap?: () => void
}
