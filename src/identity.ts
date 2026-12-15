// Device identity and local settings. No accounts: just a stable id and a display name.
const get = (k: string) => localStorage.getItem('pagemates.' + k)
const set = (k: string, v: string) => localStorage.setItem('pagemates.' + k, v)

export function pid(): string {
  let id = get('pid')
  if (!id) { id = crypto.randomUUID(); set('pid', id) }
  return id
}
export const getName = () => get('name') ?? ''
export const setName = (n: string) => set('name', n)

export interface ModelEndpoint { provider: 'anthropic' | 'ollama'; baseUrl: string; apiKey: string; model: string }
export function getEndpoint(): ModelEndpoint {
  return { provider: get('provider') === 'ollama' ? 'ollama' : 'anthropic', baseUrl: get('baseUrl') ?? '', apiKey: get('apiKey') ?? '', model: get('model') ?? '' }
}
export function setEndpoint(e: ModelEndpoint) {
  set('provider', e.provider); set('baseUrl', e.baseUrl.trim()); set('apiKey', e.apiKey.trim()); set('model', e.model.trim())
}

/** Jitsi-compatible host used for the Call. Public meet.jit.si now requires a login to open rooms, so this is configurable. */
export const getCallHost = () => get('callHost') || 'meet.jit.si'
export const setCallHost = (h: string) => set('callHost', h.trim().replace(/^https?:\/\//, '').replace(/\/+$/, ''))
