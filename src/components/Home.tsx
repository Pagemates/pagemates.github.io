import { useEffect, useRef, useState } from 'react'
import { createSession, forgetSession, hostedSessions, joinSession } from '../api'
import type { Saved } from '../net/db'
import { getName, setName } from '../identity'
import { THEME_ICON, THEME_LABEL, useTheme } from '../theme'
import HeroSheet from './HeroSheet'
import Icon from './Icon'

export default function Home({ onEnter, onSettings, invite = '' }: { onEnter: (code: string) => void; onSettings: () => void; invite?: string }) {
  const [name, setN] = useState(getName())
  const [link, setLink] = useState(invite)
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const [mine, setMine] = useState<Saved[]>([])
  useEffect(() => { hostedSessions().then(setMine) }, [])
  const { pref, cycle } = useTheme()

  const go = async (fn: () => Promise<{ code: string }>) => {
    if (!name.trim()) return setErr('Enter your name first, so the others know who is reading.')
    setBusy(true); setErr(''); setName(name.trim())
    try { onEnter((await fn()).code) } catch (e) { setErr((e as Error).message) }
    setBusy(false)
  }
  const pick = (f: File | null | undefined) => { if (f) setFile(f) }

  return (
    <main className="home">
      <header className="home-bar">
        <span className="brand"><svg viewBox="0 0 64 64" width="28" height="28" aria-hidden="true"><rect width="64" height="64" rx="14" fill="currentColor" /><path d="M14 14h20a4 4 0 014 4v32l-14-6-14 6V18a4 4 0 014-4z" fill="#E26B9C" /><path d="M30 14h20a4 4 0 014 4v32l-14-6-6 2.6V18a4 4 0 00-4-4z" fill="#2F6FDE" fillOpacity=".92" /></svg>Pagemates</span>
        <span className="bar-actions">
          <button className="icon-btn" onClick={cycle} aria-label={`Theme: ${THEME_LABEL[pref]}. Click to change`} title={`Theme: ${THEME_LABEL[pref]}`}><Icon name={THEME_ICON[pref]} /></button>
          <button className="icon-btn" onClick={onSettings} aria-label="Settings" title="Settings"><Icon name="settings" /></button>
        </span>
      </header>

      <section className="hero">
        <div className="hero-copy">
          {invite && (
            <div className="invited" role="status">
              <b>You have been invited to read together.</b>
              <span>Enter your name and join. The host's browser will send you the document.</span>
              <input value={name} onChange={(e) => setN(e.target.value)} placeholder="Your name" aria-label="Your name" autoComplete="nickname" autoFocus />
              <button className="primary" disabled={busy} onClick={() => go(() => joinSession(invite, name))}>Join session</button>
            </div>
          )}
          <h1>Read the same page, together.</h1>
          <p className="lead">Open a PDF or EPUB, share a link, and read at the same moment. Mark what matters, reply in the margin, and ask the Assistant when a passage is hard. Nothing is uploaded to a server: the file goes straight from your browser to theirs.</p>
          {!invite && <label className="field">Your name
            <input value={name} onChange={(e) => setN(e.target.value)} placeholder="How should others see you?" autoComplete="nickname" />
          </label>}
        </div>
        <HeroSheet />
      </section>

      <section className="actions">
        <div className="action">
          <h2>Start a session</h2>
          <p className="hint">You host it: keep the tab open while others read. Up to 100 MB.</p>
          <button className={`drop${file ? ' has' : ''}`} onClick={() => input.current?.click()}
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]) }}>
            <Icon name="doc" size={22} />
            <span>{file ? file.name : 'Choose a PDF or EPUB'}</span>
            <small>{file ? `${(file.size / 1048576).toFixed(1)} MB. Click to change.` : 'or drop it here'}</small>
          </button>
          <input ref={input} type="file" accept=".pdf,.epub,application/pdf,application/epub+zip" hidden onChange={(e) => pick(e.target.files?.[0])} />
          <button className="primary" disabled={!file || busy} onClick={() => go(() => createSession(file!, file!.name.replace(/\.(pdf|epub)$/i, ''), name))}>{busy ? 'Creating…' : 'Create session'}</button>
        </div>
        <div className="action">
          <h2>Join a session</h2>
          <p className="hint">Paste the invite link your host sent you. It includes their key, so you know it is really them.</p>
          <label className="field">Invite link
            <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://pagemates.github.io/#/s/…" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
          </label>
          <button className="primary" disabled={link.trim().length < 6 || busy} onClick={() => go(() => joinSession(link, name))}>Join session</button>
        </div>
      </section>

      {err && <p className="error banner" role="alert">{err}</p>}

      {mine.length > 0 && (
        <section className="mine">
          <h2>Your sessions</h2>
          <p className="hint">Saved in this browser. Resume one to host it again; guests can join only while it is open.</p>
          <ul className="session-list">
            {mine.map((x) => (
              <li key={x.code}>
                <Icon name="book" size={20} />
                <span className="sl-title"><b>{x.state.title}</b><small>{Object.keys(x.state.participants).length} {Object.keys(x.state.participants).length === 1 ? 'reader' : 'readers'}, {x.state.marks.length} {x.state.marks.length === 1 ? 'mark' : 'marks'}</small></span>
                <button className="primary small" onClick={() => go(async () => ({ code: x.code }))}>Resume</button>
                <button className="icon-btn" aria-label={`Delete ${x.state.title}`} title="Delete" onClick={async () => { if (confirm(`Delete "${x.state.title}" from this browser?`)) { await forgetSession(x.code); setMine(await hostedSessions()) } }}><Icon name="trash" size={18} /></button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
