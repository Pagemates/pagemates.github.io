import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { sameLoc } from '../api'
import { inviteLink } from '../core/invite'
import { getCallHost, getName, pid } from '../identity'
import { useSession } from '../useSession'
import { THEME_ICON, THEME_LABEL, useTheme } from '../theme'
import type { Location, Mark, PageInfo, Target } from '../types'
import MarksPanel from './MarksPanel'
import AssistantPanel from './AssistantPanel'
import ReviewPanel from './ReviewPanel'

const PdfReader = lazy(() => import('./PdfReader'))
const EpubReader = lazy(() => import('./EpubReader'))

type Tab = 'marks' | 'review' | 'assistant' | 'call' | 'people'
const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: 'marks', icon: '💬', label: 'Marks' }, { id: 'review', icon: '📋', label: 'Review' }, { id: 'assistant', icon: '✨', label: 'Assistant' },
  { id: 'call', icon: '📞', label: 'Call' }, { id: 'people', icon: '👥', label: 'People' },
]

export default function SessionView({ code, onLeave, onSettings }: { code: string; onLeave: () => void; onSettings: () => void }) {
  const me = pid()
  const live = useSession(code)
  const { pref, theme, cycle } = useTheme()
  const { session, participants, online, marks, positions } = live
  const [data, setData] = useState<ArrayBuffer | null>(null)
  const [docErr, setDocErr] = useState('')
  const [current, setCurrent] = useState<PageInfo | null>(null)
  const [selection, setSelection] = useState<Location | null>(null)
  const [following, setFollowing] = useState(false)
  const [target, setTarget] = useState<Target | null>(null)
  const [tab, setTab] = useState<Tab>('marks')
  const [open, setOpen] = useState(false) // mobile sheet
  const [inCall, setInCall] = useState(false)
  // Desktop/tablet side panel: collapsed by default so the reader gets the full width; remembered per user.
  const [panelOpen, setPanelOpen] = useState(() => localStorage.getItem('pagemates.panel') === '1')
  const [unseen, setUnseen] = useState(0)
  const setPanel = useCallback((v: boolean) => { localStorage.setItem('pagemates.panel', v ? '1' : '0'); setPanelOpen(v); if (v) setUnseen(0) }, [])
  const nonce = useRef(0)

  useEffect(() => {
    if (live.status === 'open' && !data) live.getDoc().then(setData, (e) => setDocErr(e.message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live.status, live.getDoc, data])

  // Count marks others add while the panel is closed, so nothing goes unnoticed.
  const seen = useRef<Set<string> | null>(null)
  useEffect(() => {
    if (!session) return
    if (!seen.current) { seen.current = new Set(marks.map((m) => m.id)); return }
    let fresh = 0
    for (const m of marks) if (!seen.current.has(m.id)) { seen.current.add(m.id); if (m.authorId !== me && m.visibility === 'shared') fresh++ }
    if (fresh && !panelOpen) setUnseen((n) => n + fresh)
  }, [marks, session, panelOpen, me])

  const people = useMemo(() => new Map(participants.map((p) => [p.id, p])), [participants])
  const colorOf = useCallback((m: Mark) => people.get(m.authorId)?.color ?? '#ffd54a', [people])
  const isPresenter = session?.presenterId === me
  const presenter = session?.presenterId ? people.get(session.presenterId) : undefined

  const jump = useCallback((loc: Location) => setTarget({ loc, nonce: ++nonce.current }), [])

  // Following: track the Presenter's location.
  useEffect(() => {
    if (following && !isPresenter && session?.presenterLoc) jump(session.presenterLoc)
  }, [following, isPresenter, session?.presenterLoc, jump])
  useEffect(() => { if (isPresenter || !session?.presenterId) setFollowing(false) }, [isPresenter, session?.presenterId])

  const presenterLocRef = useRef(session?.presenterLoc ?? null)
  presenterLocRef.current = session?.presenterLoc ?? null
  const onPage = useCallback((p: PageInfo, byUser: boolean) => {
    setCurrent(p)
    setSelection(null)
    live.send({ t: 'position', loc: p.loc }) // everyone shares where they are; only the Presenter drives Following
    if (!isPresenter && byUser && !sameLoc(p.loc, presenterLocRef.current)) setFollowing(false) // reading on your own = Independent
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPresenter, live.send])

  const add: React.ComponentProps<typeof MarksPanel>['onAdd'] = (m) => live.send({ t: 'mark.add', mark: m })
  const readerProps = data && session && {
    data, theme, marks, colorOf, target, onPage, onSelect: setSelection,
  }
  const pick = (t: Tab) => { if (open && tab === t) setOpen(false); else { setTab(t); setOpen(true) } }

  if (live.error && !session) return <div className="empty"><p>{live.error}</p><button onClick={onLeave}>Back</button></div>
  if (!session) return (
    <div className="empty">
      <p>{live.note || 'Connecting…'}</p>
      <p className="hint">Pagemates connects directly to the host's browser. The host must have this session open.</p>
      <button onClick={onLeave}>Back</button>
    </div>
  )

  return (
    <div className="session">
      <header className="bar">
        <button className="link" onClick={onLeave} aria-label="Leave session">←</button>
        <div className="title"><b>{session.title}</b><small>Code <code>{session.code}</code>{live.status !== 'open' && ` · ${live.note || 'reconnecting…'}`}</small></div>
        <div className="presence">
          {inCall && <span className="pill live">● In call</span>}
          <div className="seg" role="group" aria-label="Reading mode">
            <button className={!isPresenter && !following ? 'on' : ''} onClick={() => { setFollowing(false); if (isPresenter) live.send({ t: 'present.stop' }) }}>Own pace</button>
            <button className={following ? 'on' : ''} disabled={isPresenter || !session.presenterId}
              title={session.presenterId ? '' : 'Nobody is presenting'}
              onClick={() => { setFollowing(true); if (session.presenterLoc) jump(session.presenterLoc) }}>
              {following ? '● Following' : 'Follow'}{presenter && !isPresenter ? ` ${presenter.label}` : ''}
            </button>
            <button className={isPresenter ? 'on' : ''} onClick={() => !isPresenter && current && live.send({ t: 'present', loc: current.loc })}>
              {isPresenter ? '● Presenting' : 'Present'}
            </button>
          </div>
        </div>
        <button className="panel-toggle" onClick={() => setPanel(!panelOpen)} aria-pressed={panelOpen} aria-label={panelOpen ? 'Hide side panel' : 'Show side panel'} title={panelOpen ? 'Hide side panel' : 'Show side panel'}>
          <span aria-hidden>{panelOpen ? '⇥' : '⇤'}</span> Panel{unseen > 0 && <span className="badge" aria-label={`${unseen} new`}>{unseen}</span>}
        </button>
        <button className="theme-toggle" onClick={cycle} aria-label={`Theme: ${THEME_LABEL[pref]}. Tap to change`} title={`Theme: ${THEME_LABEL[pref]}`}>{THEME_ICON[pref]}</button>
        <button className="link" onClick={onSettings} aria-label="Settings">⚙</button>
      </header>
      {live.error && <div className="toast" role="alert">{live.error}</div>}

      <div className={`main ${panelOpen ? '' : 'panel-collapsed'}`}>
        <section className="stage">
          <div className="readers" aria-label="Where everyone is reading">
            {participants.filter((p) => online.includes(p.id) || p.id === me).map((p) => {
              const pos = positions[p.id]
              const mode = p.id === session.presenterId ? 'presenting' : p.id === me && following ? 'following' : ''
              return (
                <span key={p.id} className="reader-chip" title={pos?.label}>
                  <i style={{ background: p.color }} /><b>{p.id === me ? 'You' : p.label}</b>
                  <span>{pos ? [pos.chapter, pos.page ? `p.${pos.page}` : pos.chapter ? '' : pos.label].filter(Boolean).join(' · ') || pos.label : '…'}</span>
                  {mode && <em className="tag">{mode}</em>}
                </span>
              )
            })}
          </div>
          {docErr ? <div className="empty">{docErr}</div> : !readerProps ? <div className="empty">Loading document…</div> : (
            <Suspense fallback={<div className="empty">Loading reader…</div>}>
              {session.docType === 'pdf' ? <PdfReader {...readerProps} /> : <EpubReader {...readerProps} />}
            </Suspense>
          )}
          {selection?.quote && (
            <div className="selbar">
              <span>“{selection.quote.slice(0, 60)}”</span>
              <button onClick={() => { add({ type: 'highlight', location: selection, text: '' }); setSelection(null) }}>🖍 Highlight</button>
              <button onClick={() => { setTab('marks'); setOpen(true); setPanel(true) }}>💬 Remark</button>
            </div>
          )}
        </section>

        <aside className={`side ${open ? 'open' : ''}`}>
          <nav className="tabs desktop-tabs">
            {TABS.map((t) => <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>{t.icon} {t.label}</button>)}
          </nav>
          <div className="sheet-handle" onClick={() => setOpen(false)}><span /></div>
          <div hidden={tab !== 'marks'} className="tabpane">
            <MarksPanel marks={marks} people={people} myId={me} creatorId={session.creatorId} current={current} selection={selection}
              isPdf={session.docType === 'pdf'} onAdd={add} onJump={jump}
              onUpdate={(id, patch) => live.send({ t: 'mark.update', id, patch })} onDelete={(id) => live.send({ t: 'mark.delete', id })} />
          </div>
          <div hidden={tab !== 'review'} className="tabpane">
            <ReviewPanel marks={marks} people={people} myId={me} onJump={jump}
              onDiscussed={(id, value) => live.send({ t: 'mark.discussed', id, value })} />
          </div>
          <div hidden={tab !== 'assistant'} className="tabpane">
            <AssistantPanel current={current} onOpenSettings={onSettings}
              onPost={(type, text, loc) => add({ type, location: loc, text, fromAssistant: true, scope: type === 'summary' ? 'page' : undefined })} />
          </div>
          {/* The call frame stays mounted (just hidden) so audio keeps running while you read. */}
          <div className={`tabpane ${tab === 'call' ? '' : 'offscreen'}`}>
            {!inCall
              ? <div className="panel-body"><p>Talk while you read. Opens a shared call room for this session (needs network, camera and mic).</p><button className="primary" onClick={() => setInCall(true)}>Join call</button></div>
              : <>
                  <iframe title="Call" className="call" allow="camera; microphone; display-capture; autoplay; fullscreen"
                    src={`https://${getCallHost()}/pagemates-${session.code}#userInfo.displayName="${encodeURIComponent(getName() || 'Guest')}"&config.prejoinConfig.enabled=false`} />
                  <div className="panel-body"><button onClick={() => setInCall(false)}>Leave call</button></div>
                </>}
          </div>
          <div hidden={tab !== 'people'} className="tabpane">
            <div className="panel-body">
              <ul className="people">
                {participants.map((p) => (
                  <li key={p.id}><i style={{ background: p.color }} />{p.label}{p.id === me && ' (you)'}
                    {p.id === session.creatorId && <em className="tag">creator</em>}
                    {p.id === session.presenterId && <em className="tag">presenter</em>}
                    {positions[p.id] && <small className="hint pos"> {positions[p.id].label}</small>}
                    <span className={online.includes(p.id) ? 'dot on' : 'dot'} title={online.includes(p.id) ? 'online' : 'offline'} />
                  </li>
                ))}
              </ul>
              <p className="hint">Invite others with this link. It carries the host's key, so guests can verify the host.</p>
              {live.invite ? <div className="row"><input readOnly value={inviteLink(live.invite)} onFocus={(e) => e.target.select()} aria-label="Invite link" /><button onClick={() => navigator.clipboard?.writeText(inviteLink(live.invite))}>Copy</button></div> : <p className="hint">Preparing link…</p>}
              {me === session.creatorId && <button className="danger" onClick={async () => { if (confirm('Delete this session and its file for everyone?')) { await live.deleteSession(); onLeave() } }}>Delete session</button>}
              {live.role === 'host' && <p className="hint">You are the host: keep this tab open so others can join and read. Your session is saved on this device.</p>}
            </div>
          </div>
        </aside>
      </div>

      <nav className="tabs mobile-tabs">
        <button className={!open ? 'on' : ''} onClick={() => setOpen(false)}>📖<span>Read</span></button>
        {TABS.map((t) => <button key={t.id} className={open && tab === t.id ? 'on' : ''} onClick={() => pick(t.id)}>{t.icon}<span>{t.label}</span></button>)}
      </nav>
    </div>
  )
}
