// TURN relay config. STUN alone fails on strict NATs (corporate Wi-Fi, some mobile carriers);
// a TURN server relays the encrypted traffic when a direct link is impossible.
// Sources, merged: build-time VITE_TURN_* variables (site-wide default) and the user's Settings.
import { getTurn } from '../identity'

export interface TurnServer { urls: string[]; username?: string; credential?: string }

/** "turn:a:3478, turns:a:443?transport=tcp" -> list. Only turn:/turns: URLs are kept. */
export function parseTurn(urls: string, username = '', credential = ''): TurnServer | null {
  const list = urls.split(/[\s,]+/).filter((u) => /^turns?:/i.test(u))
  if (!list.length) return null
  return { urls: list, username: username.trim() || undefined, credential: credential.trim() || undefined }
}

export function turnServers(): TurnServer[] {
  const env = import.meta.env
  const build = parseTurn(env.VITE_TURN_URLS ?? '', env.VITE_TURN_USERNAME ?? '', env.VITE_TURN_CREDENTIAL ?? '')
  const mine = getTurn()
  const user = parseTurn(mine.urls, mine.username, mine.credential)
  return [build, user].filter((x): x is TurnServer => !!x)
}
