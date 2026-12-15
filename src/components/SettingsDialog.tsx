import { useEffect, useState } from 'react'
import { ollamaModels } from '../assistant'
import { THEME_ICON, THEME_LABEL, THEME_ORDER, setThemePref, useTheme } from '../theme'
import { getCallHost, getEndpoint, getName, getTurn, setCallHost, setEndpoint, setName, setTurn } from '../identity'
import Icon from './Icon'

export default function SettingsDialog({ onClose }: { onClose: () => void }) {
  const [name, setN] = useState(getName())
  const [ep, setEp] = useState(getEndpoint())
  const { pref } = useTheme()
  const [call, setCall] = useState(getCallHost())
  const [turn, setT] = useState(getTurn())
  const [models, setModels] = useState<string[] | null>(null)
  useEffect(() => {
    if (ep.provider !== 'ollama') return
    ollamaModels(ep.baseUrl).then(setModels)
  }, [ep.provider, ep.baseUrl])
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  const save = () => { setName(name); setCallHost(call); setTurn(turn); setEndpoint(ep); onClose() }
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog">
        <header className="dialog-head">
          <h2 id="settings-title">Settings</h2>
          <button className="link" onClick={onClose}>Cancel</button>
        </header>
        <div className="dialog-body">
          <section className="set" aria-label="You">
            <h3>You</h3>
            <label className="field">Display name<input value={name} onChange={(e) => setN(e.target.value)} /></label>
            <div role="group" aria-label="Appearance">
              <span className="field-label">Appearance</span>
              <div className="themes">
                {THEME_ORDER.map((t) => (
                  <button key={t} className={pref === t ? 'on' : ''} aria-pressed={pref === t} onClick={() => setThemePref(t)}><Icon name={THEME_ICON[t]} />{THEME_LABEL[t]}</button>
                ))}
              </div>
            </div>
          </section>

          <section className="set" aria-label="Assistant">
            <h3>Assistant</h3>
            <div className="seg" role="group" aria-label="Model provider">
              <button className={ep.provider === 'anthropic' ? 'on' : ''} aria-pressed={ep.provider === 'anthropic'} onClick={() => setEp({ ...ep, provider: 'anthropic', baseUrl: '', model: '' })}>Anthropic</button>
              <button className={ep.provider === 'ollama' ? 'on' : ''} aria-pressed={ep.provider === 'ollama'} onClick={() => setEp({ ...ep, provider: 'ollama', baseUrl: '', model: '' })}>Ollama on this device</button>
            </div>
            {ep.provider === 'anthropic' ? (
              <>
                <p className="hint">Your key stays in this browser and goes only to the model address below.</p>
                <label className="field">API key<input type="password" value={ep.apiKey} onChange={(e) => setEp({ ...ep, apiKey: e.target.value })} placeholder="sk-ant-…" autoComplete="off" /></label>
                <label className="field">Model <small>Leave empty for claude-sonnet-5-5</small><input value={ep.model} onChange={(e) => setEp({ ...ep, model: e.target.value })} /></label>
                <label className="field">Endpoint <small>Leave empty for Anthropic</small><input value={ep.baseUrl} onChange={(e) => setEp({ ...ep, baseUrl: e.target.value })} placeholder="https://api.anthropic.com" inputMode="url" /></label>
              </>
            ) : (
              <>
                <p className="hint">Pagemates talks to the Ollama on this device straight from the browser. Start Ollama with <code>OLLAMA_ORIGINS="*" ollama serve</code> so this page may reach it. Local models can take a minute or more per answer.</p>
                <label className="field">Ollama address <small>Leave empty for http://localhost:11434</small><input value={ep.baseUrl} onChange={(e) => setEp({ ...ep, baseUrl: e.target.value })} placeholder="http://localhost:11434" inputMode="url" /></label>
                {models === null ? <p className="hint">Looking for models…</p> : models.length === 0 ? <p className="error">No models found. Check that Ollama is running and was started with OLLAMA_ORIGINS set.</p> : (
                  <label className="field">Model
                    <select value={ep.model} onChange={(e) => setEp({ ...ep, model: e.target.value })}>
                      <option value="">Choose a model</option>
                      {models.map((m) => <option key={m}>{m}</option>)}
                    </select>
                  </label>
                )}
              </>
            )}
          </section>

          <details className="set">
            <summary><h3>Connection and calls</h3></summary>
            <p className="hint">Only change these if friends cannot connect. Office Wi-Fi and some mobile networks block direct links; a relay (TURN) server fixes that. Takes effect the next time you open a session.</p>
            <label className="field">TURN addresses <small>Separate with commas</small><input value={turn.urls} onChange={(e) => setT({ ...turn, urls: e.target.value })} placeholder="turn:turn.example.com:3478" inputMode="url" /></label>
            <div className="two">
              <label className="field">TURN username<input value={turn.username} onChange={(e) => setT({ ...turn, username: e.target.value })} autoComplete="off" /></label>
              <label className="field">TURN credential<input type="password" value={turn.credential} onChange={(e) => setT({ ...turn, credential: e.target.value })} autoComplete="off" /></label>
            </div>
            <label className="field">Call server <small>A Jitsi host. The public meet.jit.si may ask people to sign in; use your own if so.</small>
              <input value={call} onChange={(e) => setCall(e.target.value)} placeholder="meet.jit.si" />
            </label>
          </details>
        </div>
        <footer className="dialog-foot">
          <button onClick={onClose}>Cancel</button>
          <button className="primary" onClick={save}>Save changes</button>
        </footer>
      </div>
    </div>
  )
}
