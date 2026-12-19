import { useState } from 'react'
import { sameSpot, shortLoc } from '../api'
import type { Location, Mark, PageInfo, Participant } from '../types'
import Icon from './Icon'

interface Props {
  marks: Mark[]
  people: Map<string, Participant>
  myId: string
  creatorId: string
  current: PageInfo | null
  selection: Location | null
  isPdf: boolean
  onAdd: (m: Partial<Mark> & { type: Mark['type']; location: Location; fromAssistant?: boolean }) => void
  onUpdate: (id: string, patch: { text?: string; visibility?: 'shared' | 'private' }) => void
  onDelete: (id: string) => void
  onJump: (l: Location) => void
}

const ICON: Record<Mark['type'], string> = { bookmark: 'bookmark', highlight: 'highlight', remark: 'remark', summary: 'summary' }
const KIND: Record<Mark['type'], string> = { bookmark: 'Bookmark', highlight: 'Highlight', remark: 'Remark', summary: 'Summary' }

export default function MarksPanel(p: Props) {
  const [scope, setScope] = useState<'here' | 'all'>('here')
  const [kind, setKind] = useState<'remark' | 'summary'>('remark')
  const [sumScope, setSumScope] = useState<'page' | 'section' | 'document'>('page')
  const [text, setText] = useState('')
  const [priv, setPriv] = useState(false)
  const [reply, setReply] = useState<string | null>(null)
  const [replyText, setReplyText] = useState('')

  const here = p.current?.loc
  const top = p.marks.filter((m) => !m.parentId && (scope === 'all' || sameSpot(m.location, here)))
  const replies = (id: string) => p.marks.filter((m) => m.parentId === id).sort((a, b) => a.createdAt - b.createdAt)
  const who = (m: Mark) => (m.authorKind === 'assistant' ? 'Assistant' : p.people.get(m.authorId)?.label ?? 'Someone')
  const unit = here?.kind === 'audio' ? 'moment' : p.isPdf ? 'page' : 'chapter'

  const post = () => {
    if (!here || !text.trim()) return
    p.onAdd({ type: kind, location: { ...here, quote: p.selection?.quote }, text, scope: kind === 'summary' ? sumScope : undefined, visibility: priv ? 'private' : 'shared' })
    setText('')
  }

  const row = (m: Mark, nested = false) => {
    const mine = m.authorId === p.myId
    const color = p.people.get(m.authorId)?.color ?? '#888'
    return (
      <li key={m.id} className={`mark ${nested ? 'nested' : ''}`} style={{ borderLeftColor: color }}>
        <div className="mark-head">
          <span className="mark-who"><span className="mark-ic" title={KIND[m.type]} style={{ color }}><Icon name={ICON[m.type]} size={16} /></span><b>{who(m)}</b>{m.visibility === 'private' && <em className="tag"><Icon name="lock" size={11} />Only you</em>}{m.scope && <em className="tag">{m.scope}</em>}</span>
          <button className="link" onClick={() => p.onJump(m.location)} title="Go to this place">{shortLoc(m.location)}</button>
        </div>
        {m.location.quote && <blockquote style={{ ['--c' as string]: color }}>{m.location.quote}</blockquote>}
        {m.text && <p className="words">{m.text}</p>}
        <div className="mark-actions">
          {m.type === 'remark' && !nested && <button className="link" onClick={() => setReply(reply === m.id ? null : m.id)}>Reply</button>}
          {mine && <button className="link" onClick={() => p.onUpdate(m.id, { visibility: m.visibility === 'shared' ? 'private' : 'shared' })}>{m.visibility === 'shared' ? 'Make private' : 'Share with everyone'}</button>}
          {(mine || (p.myId === p.creatorId && m.type === 'remark')) && <button className="link danger" onClick={() => p.onDelete(m.id)}>Delete</button>}
        </div>
        {reply === m.id && (
          <div className="reply">
            <input value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Write a reply and press Enter" autoFocus aria-label="Reply"
              onKeyDown={(e) => { if (e.key === 'Enter' && replyText.trim()) { p.onAdd({ type: 'remark', location: m.location, text: replyText, parentId: m.id }); setReplyText(''); setReply(null) } }} />
          </div>
        )}
        {!nested && replies(m.id).map((r) => row(r, true))}
      </li>
    )
  }

  return (
    <div className="panel-body">
      <div className="quick">
        <button disabled={!here} onClick={() => here && p.onAdd({ type: 'bookmark', location: here, text: '' })}><Icon name="bookmark" size={18} />Bookmark</button>
        <button disabled={!p.selection} title={p.selection ? '' : here?.kind === 'audio' ? 'Highlights need text: use bookmarks and remarks for audio' : `Select text on the ${unit} first`} aria-label="Highlight selection" onClick={() => p.selection && p.onAdd({ type: 'highlight', location: p.selection, text: '' })}><Icon name="highlight" size={18} />Highlight</button>
      </div>
      {p.selection?.quote && <blockquote className="sel">{p.selection.quote.slice(0, 140)}</blockquote>}
      <div className="composer">
        <div className="chips">
          {(['remark', 'summary'] as const).map((k) => <button key={k} className={kind === k ? 'chip on' : 'chip'} onClick={() => setKind(k)}>{k === 'remark' ? 'Remark' : 'Summary'}</button>)}
          {kind === 'summary' && (
            <select value={sumScope} onChange={(e) => setSumScope(e.target.value as typeof sumScope)} aria-label="Summary scope">
              <option value="page">of this {unit}</option><option value="section">of a section</option><option value="document">of the document</option>
            </select>
          )}
        </div>
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={kind === 'remark' ? `Remark on this ${unit}…` : 'Write a summary…'} rows={3} />
        <div className="row">
          <label className="switch"><input type="checkbox" checked={priv} onChange={(e) => setPriv(e.target.checked)} /> Only me</label>
          <button className="primary" onClick={post} disabled={!text.trim() || !here}>Post</button>
        </div>
      </div>
      <div className="chips">
        <button className={scope === 'here' ? 'chip on' : 'chip'} onClick={() => setScope('here')}>This {unit}</button>
        <button className={scope === 'all' ? 'chip on' : 'chip'} onClick={() => setScope('all')}>Everything</button>
      </div>
      <ul className="marks">{top.length ? top.map((m) => row(m)) : <li className="empty-small">{scope === 'here' ? `No marks on this ${unit} yet. Select some text to highlight it, or write the first remark above.` : 'No marks yet.'}</li>}</ul>
    </div>
  )
}
