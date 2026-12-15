import { useEffect, useState } from 'react'
import { ollamaModels } from '../assistant'
import { THEME_ICON, THEME_LABEL, THEME_ORDER, setThemePref, useTheme } from '../theme'
import { getCallHost, getEndpoint, getName, getTurn, setCallHost, setEndpoint, setName, setTurn } from '../identity'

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
  const save = () => { setName(name); setCallHost(call); setTurn(turn); setEndpoint(ep); onClose() }
  return (
    <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card">
        <h2>Settings</h2>
        <div role="group" aria-label="Appearance">
          <b>Appearance</b> <small className="hint">(saved on this device)</small>
          <div className="themes">
            {THEME_ORDER.map((t) => (
              <button key={t} className={pref === t ? 'on' : ''} onClick={() => setThemePref(t)}><span>{THEME_ICON[t]}</span>{THEME_LABEL[t]}</button>
            ))}
          </div>
        </div>
        <label>Display name<input value={name} onChange={(e) => setN(e.target.value)} /></label>
        <label>Call server <small>(Jitsi host. Public meet.jit.si may ask for a login; use your own host if so)</small>
          <input value={call} onChange={(e) => setCall(e.target.value)} placeholder="meet.jit.si" />
        </label>
        <h3>Connection relay (TURN)</h3>
        <p className="hint">Only needed if friends cannot connect on strict networks (office Wi-Fi, some mobile data). Takes effect the next time you open a session. Credentials stay on this device.</p>
        <label>TURN URLs <small>(comma separated)</small><input value={turn.urls} onChange={(e) => setT({ ...turn, urls: e.target.value })} placeholder="turn:turn.example.com:3478, turns:turn.example.com:443?transport=tcp" inputMode="url" /></label>
        <label>Username<input value={turn.username} onChange={(e) => setT({ ...turn, username: e.target.value })} autoComplete="off" /></label>
        <label>Credential<input type="password" value={turn.credential} onChange={(e) => setT({ ...turn, credential: e.target.value })} autoComplete="off" /></label>
        <h3>Assistant model</h3>
        <div className="seg" role="group" aria-label="Model provider">
          <button className={ep.provider === 'anthropic' ? 'on' : ''} onClick={() => setEp({ ...ep, provider: 'anthropic', baseUrl: '', model: '' })}>Anthropic</button>
          <button className={ep.provider === 'ollama' ? 'on' : ''} onClick={() => setEp({ ...ep, provider: 'ollama', baseUrl: '', model: '' })}>Ollama (local)</button>
        </div>
        {ep.provider === 'anthropic' ? (
          <>
            <p className="hint">Your key is kept on this device and sent only with your own Assistant requests.</p>
            <label>API key<input type="password" value={ep.apiKey} onChange={(e) => setEp({ ...ep, apiKey: e.target.value })} placeholder="sk-ant-…" autoComplete="off" /></label>
            <label>Endpoint URL <small>(empty = Anthropic)</small><input value={ep.baseUrl} onChange={(e) => setEp({ ...ep, baseUrl: e.target.value })} placeholder="https://api.anthropic.com" inputMode="url" /></label>
            <label>Model <small>(empty = claude-sonnet-5-5)</small><input value={ep.model} onChange={(e) => setEp({ ...ep, model: e.target.value })} /></label>
          </>
        ) : (
          <>
            <p className="hint">Uses the Ollama on <b>this device</b>, called straight from the browser. Start it with <code>OLLAMA_ORIGINS="*" ollama serve</code> so the page may reach it. Local models can take a minute or more per answer.</p>
            <label>Ollama address <small>(empty = http://localhost:11434)</small><input value={ep.baseUrl} onChange={(e) => setEp({ ...ep, baseUrl: e.target.value })} placeholder="http://localhost:11434" inputMode="url" /></label>
            {models === null ? <p className="hint">Loading models…</p> : models.length === 0 ? <p className="error">No Ollama models found. Is Ollama running with OLLAMA_ORIGINS set?</p> : (
              <label>Model
                <select value={ep.model} onChange={(e) => setEp({ ...ep, model: e.target.value })}>
                  <option value="">Choose…</option>
                  {models.map((m) => <option key={m}>{m}</option>)}
                </select>
              </label>
            )}
          </>
        )}
        <div className="row"><button onClick={onClose}>Cancel</button><button className="primary" onClick={save}>Save</button></div>
      </div>
    </div>
  )
}
