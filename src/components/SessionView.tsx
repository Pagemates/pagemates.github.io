import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { sameLoc } from '../api'
import { getCallHost, getName, pid } from '../identity'
import { useSession } from '../useSession'
import { THEME_ICON, THEME_LABEL, useTheme } from '../theme'
import type { Location, Mark, PageInfo, Target } from '../types'
import MarksPanel from './MarksPanel'
import AssistantPanel from './AssistantPanel'
import ReviewPanel from './ReviewPanel'
import ReadingRail from './ReadingRail'
import InvitePanel from './InvitePanel'
import { useProtection, Watermark } from './ProtectedRoom'
import Icon from './Icon'

const PdfReader = lazy(() => import('./PdfReader'))
const EpubReader = lazy(() => import('./EpubReader'))
const AudioReader = lazy(() => import('./AudioReader'))

type Tab = 'marks' | 'review' | 'assistant' | 'call' | 'people'
const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: 'marks', icon: 'remark', label: 'Marks' }, { id: 'review', icon: 'review', label: 'Review' }, { id: 'assistant', icon: 'sparkle', label: 'Assistant' },
  { id: 'call', icon: 'call', label: 'Call' }, { id: 'people', icon: 'people', label: 'People' },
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
  const [panelOpen, setPanelOpen] = useState(() => localStorage.getItem('readmesh.panel') === '1')
  const [unseen, setUnseen] = useState(0)
  const setPanel = useCallback((v: boolean) => { localStorage.setItem('readmesh.panel', v ? '1' : '0'); setPanelOpen(v); if (v) setUnseen(0) }, [])
  const nonce = useRef(0)
  // Reading mode: controls step aside so the document gets the whole screen. Tap the page (touch) or press F.
  const [immersive, setImmersive] = useState(() => localStorage.getItem('readmesh.immersive') === '1') // remembered per device
  const [hint, setHint] = useState(false)
  const toggleImmersive = useCallback(() => {
    setImmersive((v) => {
      localStorage.setItem('readmesh.immersive', v ? '0' : '1')
      if (!v && !localStorage.getItem('readmesh.hinted')) { localStorage.setItem('readmesh.hinted', '1'); setHint(true); window.setTimeout(() => setHint(false), 4500) }
      return !v
    })
  }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'f' || e.key === 'F') toggleImmersive()
      else if (e.key === 'Escape') { localStorage.setItem('readmesh.immersive', '0'); setImmersive(false) }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [toggleImmersive])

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
  const guarded = !!session?.protected
  const shielded = useProtection(guarded)
  const presenter = session?.presenterId ? people.get(session.presenterId) : undefined

  const total = Number((current?.loc.label ?? '').match(/of (\d+)/)?.[1]) || null // page count, known once the PDF is open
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
    data, docName: session.docName, protect: guarded, theme, marks, colorOf, target, onPage, onSelect: setSelection, onTap: toggleImmersive,
  }
  const pick = (t: Tab) => { if (open && tab === t) setOpen(false); else { setTab(t); setOpen(true) } }

  if (live.error && !session) return (
    <div className="empty state">
      <h2>Can't open this session</h2>
      <p>{live.error}</p>
      <button className="primary" onClick={onLeave}>Back to start</button>
    </div>
  )
  if (!session) return (
    <div className="empty state">
      <span className="spinner" aria-hidden="true" />
      <h2>{live.note || 'Connecting…'}</h2>
      <p>ReadMesh connects straight to the host's browser, so the host needs to have this session open. This can take up to half a minute.</p>
      <button onClick={onLeave}>Back to start</button>
    </div>
  )

  return (
    <div className={`session${immersive ? ' immersive' : ''}${guarded ? ' protected' : ''}`}>
      <header className="bar">
        <button className="icon-btn" onClick={onLeave} aria-label="Leave session" title="Leave session"><Icon name="back" /></button>
        <div className="title">
          <b>{session.title}{guarded && <span className="pill guard" title="The host turned on a protected room: your name is watermarked on the page, the page hides when this window loses focus, and copy and print are blocked. This discourages copying; it cannot stop screenshots.">Protected</span>}</b>
          <small>
            <span>{online.length || 1} reading</span>
            <span>Code <code>{session.code}</code></span>
            {live.status !== 'open' && <span className="warn">{live.note || 'Reconnecting…'}</span>}
          </small>
        </div>
        <div className="mode" role="group" aria-label="Reading mode">
          <button className={!isPresenter && !following ? 'on' : ''} onClick={() => { setFollowing(false); if (isPresenter) live.send({ t: 'present.stop' }) }}>Own pace</button>
          <button className={following ? 'on' : ''} disabled={isPresenter || !session.presenterId}
            title={session.presenterId ? 'Keep your page in step with the presenter' : 'Nobody is presenting yet'}
            onClick={() => { setFollowing(true); if (session.presenterLoc) jump(session.presenterLoc) }}>
            {following && <i className="live-dot" />}{following ? 'Following' : 'Follow'}{presenter && !isPresenter ? ` ${presenter.label}` : ''}
          </button>
          <button className={isPresenter ? 'on' : ''} title="Everyone who follows will turn pages with you" onClick={() => !isPresenter && current && live.send({ t: 'present', loc: current.loc })}>
            {isPresenter && <i className="live-dot" />}{isPresenter ? 'Presenting' : 'Present'}
          </button>
        </div>
        <span className="bar-actions">
          {inCall && <span className="pill live"><i className="live-dot" />In call</span>}
          <button className="icon-btn" onClick={toggleImmersive} aria-pressed={immersive} aria-label="Reading mode" title="Reading mode: hide the controls (F)"><Icon name="expand" /></button>
          <button className="icon-btn panel-toggle" onClick={() => setPanel(!panelOpen)} aria-pressed={panelOpen} aria-label={panelOpen ? 'Hide side panel' : 'Show side panel'} title={panelOpen ? 'Hide side panel' : 'Show side panel'}>
            <Icon name="panel" />{unseen > 0 && <span className="badge" aria-label={`${unseen} new`}>{unseen}</span>}
          </button>
          <button className="icon-btn" onClick={cycle} aria-label={`Theme: ${THEME_LABEL[pref]}. Click to change`} title={`Theme: ${THEME_LABEL[pref]}`}><Icon name={THEME_ICON[pref]} /></button>
          <button className="icon-btn" onClick={onSettings} aria-label="Settings" title="Settings"><Icon name="settings" /></button>
        </span>
      </header>
      {live.error && <div className="toast" role="alert">{live.error}</div>}

      <div className={`main ${panelOpen ? '' : 'panel-collapsed'}`}>
        <section className="stage">
          {guarded && <Watermark who={people.get(me)?.label ?? 'Reader'} code={session.code} />}
          {immersive && (
            <>
              <button className="immersive-exit" onClick={toggleImmersive} aria-label="Show controls" title="Show controls (F)"><Icon name="compress" size={18} /></button>
              <div className="hud" aria-hidden="true">{current?.loc.label}</div>
            </>
          )}
          {hint && <div className="hint-toast" role="status">Controls hidden. Tap the page, or press F, to bring them back.</div>}
          {session.docType === 'pdf'
            ? <ReadingRail participants={participants} online={online} positions={positions} presenterId={session.presenterId} me={me} total={total} onJump={jump} />
            : (
              <div className="readers" aria-label="Where everyone is reading">
                {participants.filter((p) => online.includes(p.id) || p.id === me).map((p) => {
                  const pos = positions[p.id]
                  const mode = p.id === session.presenterId ? 'presenting' : p.id === me && following ? 'following' : ''
                  return (
                    <span key={p.id} className="reader-chip" title={pos?.label} style={{ ['--c' as string]: p.color }}>
                      <i /><b>{p.id === me ? 'You' : p.label}</b>
                      <span>{pos?.label || '…'}</span>
                      {mode && <em className="tag">{mode}</em>}
                    </span>
                  )
                })}
              </div>
            )}
          {docErr ? <div className="empty">{docErr}</div> : !readerProps ? <div className="empty state"><span className="spinner" aria-hidden="true" /><p>{live.role === 'guest' ? 'Receiving the document from the host…' : 'Opening the document…'}</p></div> : (
            <Suspense fallback={<div className="empty">Loading reader…</div>}>
              {session.docType === 'pdf' ? <PdfReader {...readerProps} /> : session.docType === 'audio' ? <AudioReader {...readerProps} /> : <EpubReader {...readerProps} />}
            </Suspense>
          )}
          {selection?.quote && (
            <div className="selbar">
              <span>“{selection.quote.slice(0, 60)}”</span>
              <button onClick={() => { add({ type: 'highlight', location: selection, text: '' }); setSelection(null) }}><Icon name="highlight" size={18} />Highlight</button>
              <button onClick={() => { localStorage.setItem('readmesh.immersive', '0'); setImmersive(false); setTab('marks'); setOpen(true); setPanel(true) }}><Icon name="remark" size={18} />Remark</button>
            </div>
          )}
        </section>

        <aside className={`side ${open ? 'open' : ''}`}>
          <nav className="tabs desktop-tabs">
            {TABS.map((t) => <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}><Icon name={t.icon} size={18} /><span>{t.label}</span></button>)}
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
              ? <div className="panel-body"><h3>Talk while you read</h3><p className="hint">Opens a voice and video room just for this session. Your browser will ask for camera and microphone access.</p><button className="primary" onClick={() => setInCall(true)}><Icon name="call" size={18} />Join call</button></div>
              : <>
                  <iframe title="Call" className="call" allow="camera; microphone; display-capture; autoplay; fullscreen"
                    src={`https://${getCallHost()}/readmesh-${session.code}#userInfo.displayName="${encodeURIComponent(getName() || 'Guest')}"&config.prejoinConfig.enabled=false`} />
                  <div className="panel-body"><button onClick={() => setInCall(false)}>Leave call</button></div>
                </>}
          </div>
          <div hidden={tab !== 'people'} className="tabpane">
            <div className="panel-body">
              <ul className="people">
                {participants.map((p) => (
                  <li key={p.id} style={{ ['--c' as string]: p.color }}>
                    <span className="avatar">{(p.name.trim()[0] ?? '?').toUpperCase()}<span className={online.includes(p.id) ? 'presence on' : 'presence'} title={online.includes(p.id) ? 'Online' : 'Offline'} /></span>
                    <span className="who"><b>{p.label}{p.id === me && ' (you)'}</b><small>{positions[p.id]?.label ?? (online.includes(p.id) ? 'Just arrived' : 'Offline')}</small></span>
                    {p.id === session.creatorId && <em className="tag">host</em>}
                    {p.id === session.presenterId && <em className="tag live">presenting</em>}
                  </li>
                ))}
              </ul>
              {live.role === 'host' && <InvitePanel base={live.invite} invites={live.invites} people={people} onNew={live.newInvite} onRevoke={live.revokeInvites} />}
              {me === session.creatorId && (
                <label className="check-row guard-switch">
                  <input type="checkbox" checked={guarded} onChange={(e) => live.send({ t: 'protect.set', value: e.target.checked })} />
                  <span><b>Protected room</b> <small>Puts each reader's name over the page, hides the page when a window loses focus, and blocks copy and print for everyone. It discourages copying; it cannot stop screenshots or a phone camera.</small></span>
                </label>
              )}
              {me === session.creatorId && <button className="danger" onClick={async () => { if (confirm('Delete this session and its file for everyone?')) { await live.deleteSession(); onLeave() } }}>Delete session for everyone</button>}
              {live.role === 'host' && <p className="hint">You are the host. Keep this tab open so others can join and read. The session is saved in this browser, so you can resume it later.</p>}
            </div>
          </div>
        </aside>
      </div>

      {guarded && shielded && <div className="shield" role="status"><b>Hidden while this window is not in front</b><span>This is a protected room. Click here to continue reading.</span></div>}

      <nav className="tabs mobile-tabs" aria-label="Sections">
        <button className={!open ? 'on' : ''} onClick={() => setOpen(false)}><Icon name="book" /><span>Read</span></button>
        {TABS.map((t) => <button key={t.id} className={open && tab === t.id ? 'on' : ''} onClick={() => pick(t.id)}><Icon name={t.icon} /><span>{t.label}</span></button>)}
      </nav>
    </div>
  )
}
