// Assistant: one request straight from this browser to a model. The user's own key
// never leaves the device except to the model endpoint they chose.
export type AssistantTask = 'summarize' | 'explain' | 'ask' | 'check' | 'plain'

const DEFAULT_URL = 'https://api.anthropic.com'
const DEFAULT_MODEL = 'claude-sonnet-5-5'
export const DEFAULT_OLLAMA = 'http://localhost:11434'

export const SYSTEM_PROMPT = `You are a book expert reading ONE page of a document together with a reader. Use only the page text you are given; if the page does not contain the answer, say so.

Your job:
- Understand the context of the page and answer the reader's query about it.
- Judge the reader's understanding against what the author actually means. If the reader's idea is drifting from the author's point, say plainly where it drifts and what the author is really conveying.
- Explain with one simple, everyday analogy.

Write as an Air Force plain-language communication expert:
1. Remove bureaucratic jargon, passive voice and padding (no "pertaining to", "utilization of", "guidance for the implementation of").
2. Spell out each acronym on first use, or replace it with what it actually does.
3. Keep the author's real intent and authority level accurate. Easier to read, never changed in meaning.
4. Short sentences. Everyday words. No preamble.`

const TASKS: Record<AssistantTask, (q: string) => string> = {
  summarize: () => 'Summarize this page in a few short sentences or bullets.',
  explain: () => 'Explain this page in plain language, with one simple analogy.',
  ask: (q) => q,
  check: (q) => `The reader says they understood the page like this:\n"${q}"\n\nSay first: "On track", "Partly off" or "Drifting". Then say what the author actually conveys, point out exactly where the reader's idea deviates, and give one simple analogy.`,
  plain: () => `Rewrite this page in clear everyday English, keeping its meaning and authority level.\nThen give 3 options for a simplified name for this page or section:\n- Ultra-Short: 3 to 5 words max\n- Plain English: a clear, conversational title\n- Action-Oriented: what the reader actually has to do`,
}

export function buildRequest(a: { task: AssistantTask; question?: string; pageText: string; label?: string }) {
  if (!(a.task in TASKS)) throw new Error('bad task')
  const text = String(a.pageText || '').slice(0, 20000)
  if (!text.trim()) throw new Error('no page text')
  const q = String(a.question || '').trim()
  if ((a.task === 'ask' || a.task === 'check') && !q) throw new Error('question required')
  return { system: SYSTEM_PROMPT, user: `Page (${a.label || 'current page'}):\n"""\n${text}\n"""\n\n${TASKS[a.task](q)}` }
}

export interface Endpoint { provider: 'anthropic' | 'ollama'; baseUrl: string; apiKey: string; model: string }
const json = (r: Response) => r.json().catch(() => ({}))

async function callAnthropic(e: Endpoint, req: ReturnType<typeof buildRequest>) {
  if (!e.apiKey) throw new Error('API key required')
  const url = new URL('/v1/messages', e.baseUrl || DEFAULT_URL)
  if (!/^https?:$/.test(url.protocol)) throw new Error('bad endpoint URL')
  const r = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json', 'x-api-key': e.apiKey, 'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true', // required for calls made from a browser
    },
    body: JSON.stringify({ model: e.model || DEFAULT_MODEL, max_tokens: 1024, system: req.system, messages: [{ role: 'user', content: req.user }] }),
    signal: AbortSignal.timeout(60000),
  })
  const body = await json(r)
  if (!r.ok) throw new Error(`model endpoint ${r.status}: ${body?.error?.message || 'request failed'}`)
  return ((body.content || []) as { type: string; text: string }[]).filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim()
}

async function callOllama(e: Endpoint, req: ReturnType<typeof buildRequest>) {
  if (!e.model) throw new Error('choose an Ollama model')
  const r = await fetch(new URL('/api/chat', e.baseUrl || DEFAULT_OLLAMA), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: e.model, stream: false, messages: [{ role: 'system', content: req.system }, { role: 'user', content: req.user }] }),
    signal: AbortSignal.timeout(180000), // local models can be slow on CPU
  })
  const body = await json(r)
  if (!r.ok) throw new Error(`ollama ${r.status}: ${body?.error || 'request failed'}`)
  // reasoning models (deepseek-r1) wrap their thinking in <think>…</think>; readers do not need it
  return String(body.message?.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim()
}

export async function askAssistant(e: Endpoint, a: Parameters<typeof buildRequest>[0]): Promise<string> {
  const req = buildRequest(a)
  let out: string
  try { out = e.provider === 'ollama' ? await callOllama(e, req) : await callAnthropic(e, req) }
  catch (err) {
    if (err instanceof TypeError) throw new Error(e.provider === 'ollama'
      ? 'Could not reach Ollama. Is it running, and was it started with OLLAMA_ORIGINS="*" (or this site\'s address)?'
      : 'Could not reach the model endpoint (network or CORS).')
    throw err
  }
  if (!out) throw new Error('empty model response')
  return out
}

/** Chat-capable models on the user's own Ollama (embedding-only models are left out). */
export async function ollamaModels(baseUrl: string): Promise<string[]> {
  try {
    const r = await fetch(new URL('/api/tags', baseUrl || DEFAULT_OLLAMA), { signal: AbortSignal.timeout(3000) })
    const { models = [] } = (await json(r)) as { models?: { name: string; capabilities?: string[] }[] }
    return models
      .filter((m) => !m.capabilities || m.capabilities.includes('completion'))
      .filter((m) => !/embed|minilm|base$/i.test(m.name))
      .map((m) => m.name)
  } catch { return [] }
}
