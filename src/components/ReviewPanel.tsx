import { useEffect, useMemo, useState } from 'react'
import { shortLoc } from '../api'
import type { Location, Mark, Participant } from '../types'
import Icon from './Icon'

interface Props {
  marks: Mark[]
  people: Map<string, Participant>
  myId: string
  onJump: (l: Location) => void
  onDiscussed: (id: string, value: boolean) => void
}

const ICON: Record<Mark['type'], string> = { bookmark: 'bookmark', highlight: 'highlight', remark: 'remark', summary: 'summary' }

/** Document order: PDF by page, EPUB by spine position in the CFI, then by time. */
function order(m: Mark): [number, number] {
  const l = m.location
  if (l.kind === 'pdf') return [l.page ?? 0, m.createdAt]
  if (l.kind === 'audio') return [l.time ?? 0, m.createdAt]
  const spine = l.cfi?.match(/^epubcfi\(\/\d+\/(\d+)/)?.[1]
  return [Number(spine ?? 0), m.createdAt]
}

export default function ReviewPanel({ marks, people, myId, onJump, onDiscussed }: Props) {
  const [show, setShow] = useState<'todo' | 'done' | 'all'>('todo')
  const [who, setWho] = useState<'everyone' | 'mine'>('everyone')
  const [copied, setCopied] = useState(false)
  const [optimistic, setOptimistic] = useState<Record<string, boolean>>({}) // tick instantly, server confirms
  useEffect(() => setOptimistic({}), [marks])
  const isDone = (m: Mark) => optimistic[m.id] ?? !!m.discussed

  // Review lists shared marks only, top level (replies are counted on their remark).
  const items = useMemo(
    () => marks.filter((m) => m.visibility === 'shared' && !m.parentId).sort((a, b) => {
      const [x, y] = [order(a), order(b)]
      return x[0] - y[0] || x[1] - y[1]
    }),
    [marks],
  )
  const replies = (id: string) => marks.filter((m) => m.parentId === id).length
  const todo = items.filter((m) => !isDone(m)).length
  const shown = items.filter((m) => (show === 'all' || (show === 'done') === isDone(m)) && (who === 'everyone' || m.authorId === myId))
  const who_ = (m: Mark) => (m.authorKind === 'assistant' ? 'Assistant' : people.get(m.authorId)?.label ?? 'Someone')

  const copy = async () => {
    const lines = shown.map((m) => `${isDone(m) ? '[x]' : '[ ]'} ${m.location.label} - ${who_(m)}, ${m.type}${m.location.quote ? ` “${m.location.quote}”` : ''}${m.text ? `: ${m.text}` : ''}`)
    try { await navigator.clipboard.writeText(lines.join('\n')); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* clipboard blocked */ }
  }

  let lastGroup = ''
  return (
    <div className="panel-body">
      <p className="hint"><b>{todo}</b> to discuss, {items.length - todo} done. Everyone sees the same list, so tick items off as you talk.</p>
      <div className="chips">
        {([['todo', `To discuss (${todo})`], ['done', 'Discussed'], ['all', 'All']] as const).map(([k, l]) => (
          <button key={k} className={show === k ? 'chip on' : 'chip'} onClick={() => setShow(k)}>{l}</button>
        ))}
        <button className={who === 'mine' ? 'chip on' : 'chip'} onClick={() => setWho(who === 'mine' ? 'everyone' : 'mine')}>Mine only</button>
      </div>
      <ul className="marks">
        {shown.length === 0 && <li className="empty-small">{show === 'todo' ? 'Nothing left to discuss. New shared marks will appear here.' : 'No marks here yet.'}</li>}
        {shown.map((m) => {
          const group = m.location.kind === 'pdf' ? `Page ${m.location.page}` : m.location.kind === 'audio' ? `Around ${shortLoc(m.location)}` : m.location.chapter ?? m.location.label
          const head = group !== lastGroup ? <li key={`g-${m.id}`} className="group">{group}</li> : null
          lastGroup = group
          const color = people.get(m.authorId)?.color ?? '#888'
          return [head, (
            <li key={m.id} className={`mark ${isDone(m) ? 'done' : ''}`} style={{ borderLeftColor: color }}>
              <div className="mark-head">
                <span className="mark-who"><span className="mark-ic" style={{ color }}><Icon name={ICON[m.type]} size={16} /></span><b>{who_(m)}</b></span>
                <button className="link" onClick={() => onJump(m.location)}>Go to {shortLoc(m.location)}</button>
              </div>
              {m.location.quote && <blockquote style={{ ['--c' as string]: color }}>{m.location.quote}</blockquote>}
              {m.text && <p className="words">{m.text}</p>}
              <div className="mark-actions">
                <label className="check"><input type="checkbox" checked={isDone(m)} onChange={(e) => { setOptimistic((o) => ({ ...o, [m.id]: e.target.checked })); onDiscussed(m.id, e.target.checked) }} /> Discussed</label>
                {replies(m.id) > 0 && <span className="hint">{replies(m.id)} repl{replies(m.id) === 1 ? 'y' : 'ies'}</span>}
              </div>
            </li>
          )]
        })}
      </ul>
      <button onClick={copy} disabled={!shown.length}><Icon name={copied ? 'check' : 'copy'} size={18} />{copied ? 'Copied' : 'Copy this list as text'}</button>
    </div>
  )
}
