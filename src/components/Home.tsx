import { useEffect, useRef, useState } from 'react'
import { createSession, forgetSession, hostedSessions, joinSession } from '../api'
import type { Saved } from '../net/db'
import { getName, setName } from '../identity'
import { THEME_ICON, THEME_LABEL, useTheme } from '../theme'

export default function Home({ onEnter, onSettings }: { onEnter: (code: string) => void; onSettings: () => void }) {
  const [name, setN] = useState(getName())
  const [code, setCode] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const [mine, setMine] = useState<Saved[]>([])
  useEffect(() => { hostedSessions().then(setMine) }, [])
  const { pref, cycle } = useTheme()

  const go = async (fn: () => Promise<{ code: string }>) => {
    if (!name.trim()) return setErr('Enter a display name first.')
    setBusy(true); setErr(''); setName(name.trim())
    try { onEnter((await fn()).code) } catch (e) { setErr((e as Error).message) }
    setBusy(false)
  }

  return (
    <main className="home">
      <header><h1>Pagemates</h1><span><button className="theme-toggle" onClick={cycle} aria-label={`Theme: ${THEME_LABEL[pref]}. Tap to change`} title={`Theme: ${THEME_LABEL[pref]}`}>{THEME_ICON[pref]}</button> <button className="link" onClick={onSettings}>⚙ Settings</button></span></header>
      <p className="lead">Read a document together. Mark it up, discuss it, talk it over. No server: the host's browser is the room.</p>
      <label>Your name<input value={name} onChange={(e) => setN(e.target.value)} placeholder="e.g. Ravi" /></label>
      <section className="card">
        <h2>Start a session</h2>
        <button className="drop" onClick={() => input.current?.click()}>{file ? `📄 ${file.name}` : 'Choose a PDF or EPUB'}</button>
        <input ref={input} type="file" accept=".pdf,.epub,application/pdf,application/epub+zip" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <button className="primary" disabled={!file || busy} onClick={() => go(() => createSession(file!, file!.name.replace(/\.(pdf|epub)$/i, ''), name))}>Create session</button>
      </section>
      <section className="card">
        <h2>Join a session</h2>
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Paste invite link" className="code" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
        <button className="primary" disabled={code.trim().length < 6 || busy} onClick={() => go(() => joinSession(code, name))}>Join</button>
      </section>
      {mine.length > 0 && (
        <section className="card">
          <h2>Your sessions</h2>
          <p className="hint">Saved on this device. Resume one to host it again; guests can join only while you have it open.</p>
          <ul className="people">
            {mine.map((x) => (
              <li key={x.code}>
                <b>{x.state.title}</b> <code>{x.code}</code>
                <button className="link" onClick={() => go(async () => ({ code: x.code }))}>Resume</button>
                <button className="link" onClick={async () => { if (confirm(`Delete "${x.state.title}" from this device?`)) { await forgetSession(x.code); setMine(await hostedSessions()) } }}>Delete</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {err && <p className="error" role="alert">{err}</p>}
    </main>
  )
}
