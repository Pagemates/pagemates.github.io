import { useState } from 'react'
import { askAssistant, type AssistantTask } from '../assistant'
import { getEndpoint } from '../identity'
import type { Location, PageInfo } from '../types'

interface Props {
  current: PageInfo | null
  onPost: (type: 'summary' | 'remark', text: string, loc: Location) => void
  onOpenSettings: () => void
}

export default function AssistantPanel({ current, onPost, onOpenSettings }: Props) {
  const [question, setQuestion] = useState('')
  const [draft, setDraft] = useState<{ text: string; loc: Location } | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const ep = getEndpoint()
  const ready = ep.provider === 'ollama' ? !!ep.model : !!ep.apiKey

  const run = async (task: AssistantTask) => {
    if (!current) return
    setBusy(true); setErr(''); setDraft(null)
    try {
      const text = await askAssistant(ep, { task, question, pageText: current.text, label: current.loc.label })
      setDraft({ text, loc: current.loc }) // draft stays tied to the page it was made for
    } catch (e) { setErr((e as Error).message) }
    setBusy(false)
  }

  if (!ready) return (
    <div className="panel-body">
      <p>{ep.provider === 'ollama' ? 'Choose an Ollama model to use the Assistant.' : 'The Assistant needs your own model key. It stays on this device.'}</p>
      <button className="primary" onClick={onOpenSettings}>Open settings</button>
    </div>
  )
  return (
    <div className="panel-body">
      <p className="hint">Reads only: <b>{current?.loc.label ?? 'nothing yet'}</b> (the page you are on). Model: <b>{ep.provider === 'ollama' ? `Ollama ${ep.model}` : ep.model || 'claude-sonnet-5-5'}</b></p>
      <div className="quick">
        <button disabled={busy || !current} onClick={() => run('summarize')}>Summarize page</button>
        <button disabled={busy || !current} onClick={() => run('explain')}>Explain with analogy</button>
        <button disabled={busy || !current} onClick={() => run('plain')}>Plain English + titles</button>
      </div>
      <textarea value={question} onChange={(e) => setQuestion(e.target.value)} rows={3}
        placeholder="Type a question, or what you think this page means…" />
      <div className="row">
        <button disabled={busy || !question.trim() || !current} onClick={() => run('check')}>Check my understanding</button>
        <button disabled={busy || !question.trim() || !current} onClick={() => run('ask')}>Ask</button>
      </div>
      {busy && <p className="hint">Thinking… {ep.provider === 'ollama' ? 'local models can take a minute or two.' : ''}</p>}
      {err && <p className="error">{err}</p>}
      {draft && (
        <div className="draft">
          <div className="tag">Draft: not posted yet</div>
          <textarea value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} rows={9} />
          <div className="row">
            <button className="primary" onClick={() => { onPost('summary', draft.text, draft.loc); setDraft(null) }}>Post as Summary</button>
            <button onClick={() => { onPost('remark', draft.text, draft.loc); setDraft(null) }}>Post as Remark</button>
            <button className="link" onClick={() => setDraft(null)}>Discard</button>
          </div>
        </div>
      )}
    </div>
  )
}
