// Per-user appearance. Stored on this device (no accounts), applied as <html data-theme>.
import { useEffect, useState } from 'react'

export type ThemePref = 'system' | 'light' | 'dark' | 'sepia'
export type Theme = Exclude<ThemePref, 'system'>

export const THEME_LABEL: Record<ThemePref, string> = { system: 'System', light: 'Light', dark: 'Dark', sepia: 'Reading' }
export const THEME_ICON: Record<ThemePref, string> = { system: 'monitor', light: 'sun', dark: 'moon', sepia: 'book' } // Icon names
export const THEME_ORDER: ThemePref[] = ['system', 'light', 'dark', 'sepia']
/** Colors used inside EPUB pages, which live in their own iframe. */
export const EPUB_COLORS: Record<Theme, { bg: string; fg: string }> = {
  light: { bg: '#fdfcfe', fg: '#241b3d' },
  dark: { bg: '#1b1626', fg: '#e4dff0' },
  sepia: { bg: '#f1e8d3', fg: '#3b2f1e' },
}

const KEY = 'pagemates.theme'
const dark = () => window.matchMedia('(prefers-color-scheme: dark)')

export function getThemePref(): ThemePref {
  const v = localStorage.getItem(KEY)
  return THEME_ORDER.includes(v as ThemePref) ? (v as ThemePref) : 'system'
}
export const resolveTheme = (p: ThemePref): Theme => (p === 'system' ? (dark().matches ? 'dark' : 'light') : p)

export function applyTheme(p: ThemePref = getThemePref()) {
  document.documentElement.dataset.theme = resolveTheme(p)
}
export function setThemePref(p: ThemePref) {
  localStorage.setItem(KEY, p)
  applyTheme(p)
  window.dispatchEvent(new Event('pagemates-theme'))
}

/** Current preference and the theme it resolves to (follows the OS when set to System). */
export function useTheme() {
  const [pref, setPref] = useState(getThemePref)
  const [theme, setTheme] = useState(() => resolveTheme(getThemePref()))
  useEffect(() => {
    const sync = () => { const p = getThemePref(); setPref(p); setTheme(resolveTheme(p)); applyTheme(p) }
    const mq = dark()
    window.addEventListener('pagemates-theme', sync)
    mq.addEventListener('change', sync)
    return () => { window.removeEventListener('pagemates-theme', sync); mq.removeEventListener('change', sync) }
  }, [])
  return { pref, theme, cycle: () => setThemePref(THEME_ORDER[(THEME_ORDER.indexOf(pref) + 1) % THEME_ORDER.length]) }
}
