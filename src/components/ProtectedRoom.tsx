import { useEffect, useMemo, useState } from 'react'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&apos;')

/**
 * Protected rooms discourage copying; they cannot prevent it. A browser gives a page no way to stop screenshots,
 * screen recording or a phone camera, so this combines deterrents: a per-reader watermark (a leaked capture shows
 * who took it), hiding the page when the window loses focus, and blocking copy, cut, print, save and the context menu.
 */
export function useProtection(on: boolean) {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    if (!on) { setHidden(false); return }
    // Hide the page when this window is not the one in front. Focus inside the Call frame still counts as in front.
    let t: ReturnType<typeof setTimeout>
    const check = () => { clearTimeout(t); t = setTimeout(() => setHidden(document.visibilityState === 'hidden' || (!document.hasFocus() && document.activeElement?.tagName !== 'IFRAME')), 60) }
    const stop = (e: Event) => { e.preventDefault(); if (e.type === 'copy' || e.type === 'cut') (e as ClipboardEvent).clipboardData?.setData('text/plain', '') }
    const keys = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey
      if (mod && ['p', 's', 'c', 'x', 'u'].includes(e.key.toLowerCase()) && !(e.target as Element | null)?.closest?.('input, textarea')) e.preventDefault()
      if (e.key === 'PrintScreen') { navigator.clipboard?.writeText('').catch(() => {}); setHidden(true); setTimeout(check, 600) }
    }
    window.addEventListener('blur', check); window.addEventListener('focus', check); document.addEventListener('visibilitychange', check)
    document.addEventListener('copy', stop); document.addEventListener('cut', stop); document.addEventListener('contextmenu', stop); document.addEventListener('dragstart', stop)
    window.addEventListener('keydown', keys); window.addEventListener('keyup', keys)
    check()
    return () => {
      clearTimeout(t)
      window.removeEventListener('blur', check); window.removeEventListener('focus', check); document.removeEventListener('visibilitychange', check)
      document.removeEventListener('copy', stop); document.removeEventListener('cut', stop); document.removeEventListener('contextmenu', stop); document.removeEventListener('dragstart', stop)
      window.removeEventListener('keydown', keys); window.removeEventListener('keyup', keys)
    }
  }, [on])
  return hidden
}

/** Faint repeated name, room code and date across the page, on top of everything but never in the way of clicks. */
export function Watermark({ who, code }: { who: string; code: string }) {
  const date = useMemo(() => new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }), [])
  const text = esc(`${who} · ${code} · ${date}`)
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='420' height='240'><text transform='translate(24 190) rotate(-24)' font-family='sans-serif' font-size='17' font-weight='600' fill='#808090' fill-opacity='.2'>${text}</text></svg>`
  return <div className="watermark" aria-hidden="true" style={{ backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")` }} />
}
