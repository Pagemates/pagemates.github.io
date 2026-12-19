import { useEffect, useRef, useState } from 'react'
import ePub from 'epubjs'
import type { Book, Rendition } from 'epubjs'
import type { Location, ReaderProps } from '../types'
import { EPUB_COLORS } from '../theme'
import Icon from './Icon'

const SIZES = [80, 90, 100, 110, 125, 140, 160, 185, 210] // text size, percent
const readSize = () => { const n = Number(localStorage.getItem('readmesh.epubSize')); return SIZES.includes(n) ? n : 100 }

export default function EpubReader({ data, theme, marks, colorOf, target, onPage, onSelect, onTap, protect }: ReaderProps) {
  const host = useRef<HTMLDivElement>(null)
  const rend = useRef<Rendition | null>(null)
  const book = useRef<Book | null>(null)
  const byUser = useRef(true)
  const toc = useRef<Array<{ href: string; label: string }>>([])
  const drawn = useRef(new Map<string, string>()) // mark id -> cfiRange
  const cb = useRef({ onPage, onSelect, onTap, protect })
  cb.current = { onPage, onSelect, onTap, protect }
  const [size, setSize] = useState(readSize) // text size is personal: it stays on this device
  const [err, setErr] = useState('')
  const [where, setWhere] = useState('')
  const themeRef = useRef(theme)
  themeRef.current = theme

  useEffect(() => {
    let dead = false
    const b = ePub(data.slice(0))
    book.current = b
    const r = b.renderTo(host.current!, { width: '100%', height: '100%', flow: 'paginated', spread: 'none' })
    rend.current = r
    const applyColors = () => { const c = EPUB_COLORS[themeRef.current]; r.themes.override('color', c.fg); r.themes.override('background', c.bg) }
    applyColors()
    r.themes.fontSize(`${readSize()}%`)
    r.hooks.content.register((c: { document: Document }) => {
      if (!cb.current.protect) return
      // protected room: the book lives in its own frame, so copy, print and the context menu are blocked there too
      const stop = (e: Event) => { e.preventDefault(); (e as ClipboardEvent).clipboardData?.setData('text/plain', '') }
      for (const ev of ['copy', 'cut', 'contextmenu', 'dragstart']) c.document.addEventListener(ev, stop)
      c.document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && ['p', 's', 'c', 'x'].includes(e.key.toLowerCase())) e.preventDefault() })
    })
    r.hooks.content.register(applyColors) // pages loaded later (next chapter) get the colors too
    r.display().catch((e: Error) => !dead && setErr(e.message))

    r.on('relocated', (l: { start: { cfi: string; percentage: number; href: string } }) => {
      const contents = r.getContents() as unknown as Array<{ document: Document }>
      const text = contents[0]?.document?.body?.innerText ?? ''
      const pct = Math.round((b.locations?.percentageFromCfi ? b.locations.percentageFromCfi(l.start.cfi) : l.start.percentage) * 100) || 0
      const href = (l.start.href || '').split('#')[0]
      const chapter = toc.current.find((t) => t.href.split('#')[0] === href)?.label.trim()
      const loc: Location = { kind: 'epub', cfi: l.start.cfi, chapter, label: `${chapter ?? (pct === 0 ? 'Cover' : 'Book')}, ${pct}%` }
      setWhere(loc.label)
      cb.current.onPage({ loc, text }, byUser.current)
      byUser.current = true
    })
    // Touch: tap the outer edges to turn the page, the middle to show or hide the controls.
    r.on('click', (e: MouseEvent) => {
      if (!window.matchMedia('(pointer: coarse)').matches) return
      const w = e.view?.innerWidth || 1
      if (e.view?.getSelection()?.toString()) return
      if ((e.target as HTMLElement | null)?.closest?.('a')) return
      const f = e.clientX / w
      if (f < 0.2) void r.prev(); else if (f > 0.8) void r.next(); else cb.current.onTap?.()
    })
    r.on('selected', (cfiRange: string, contents: { window: Window }) => {
      const q = contents.window.getSelection()?.toString().trim()
      cb.current.onSelect(q ? { kind: 'epub', cfi: cfiRange, label: 'Selected text', quote: q } : null)
    })
    b.loaded.navigation.then((nav: { toc: Array<{ href: string; label: string; subitems?: unknown[] }> }) => {
      const flat = (items: typeof nav.toc): typeof nav.toc => items.flatMap((i) => [i, ...flat((i.subitems as typeof nav.toc) ?? [])])
      toc.current = flat(nav.toc)
    }).catch(() => {})
    b.ready.then(() => b.locations.generate(1200)).catch(() => {})
    return () => { dead = true; drawn.current.clear(); r.destroy(); b.destroy() }
  }, [data])

  useEffect(() => {
    if (target?.loc.kind === 'epub' && target.loc.cfi && rend.current) {
      byUser.current = false
      rend.current.display(target.loc.cfi)
    }
  }, [target])

  // Refit when the container changes size (side panel opens/closes).
  useEffect(() => {
    const el = host.current
    if (!el) return
    let t: number
    // epub.js has no layout manager until the book has opened; resizing earlier throws (large books open slowly).
    const ro = new ResizeObserver(() => {
      clearTimeout(t)
      t = window.setTimeout(() => {
        const r = rend.current as (Rendition & { manager?: unknown }) | null
        if (r?.manager) try { r.resize(el.clientWidth, el.clientHeight) } catch { /* destroyed meanwhile */ }
      }, 150)
    })
    ro.observe(el)
    return () => { clearTimeout(t); ro.disconnect() }
  }, [])

  // Re-color the open pages when the theme changes.
  useEffect(() => {
    const c = EPUB_COLORS[theme]
    rend.current?.themes.override('color', c.fg)
    rend.current?.themes.override('background', c.bg)
  }, [theme])

  const resize = (n: number) => { setSize(n); localStorage.setItem('readmesh.epubSize', String(n)); rend.current?.themes.fontSize(`${n}%`) }
  const step = (d: number) => resize(SIZES[Math.min(SIZES.length - 1, Math.max(0, SIZES.indexOf(size) + d))])

  // Draw highlights via epub.js annotations.
  useEffect(() => {
    const r = rend.current
    if (!r) return
    const want = new Map(marks.filter((m) => m.type === 'highlight' && m.location.cfi).map((m) => [m.id, m]))
    for (const [id, cfi] of drawn.current) if (!want.has(id)) { r.annotations.remove(cfi, 'highlight'); drawn.current.delete(id) }
    for (const [id, m] of want) {
      if (drawn.current.has(id)) continue
      r.annotations.highlight(m.location.cfi!, {}, undefined, 'hl', { fill: colorOf(m), 'fill-opacity': '0.4' })
      drawn.current.set(id, m.location.cfi!)
    }
  }, [marks, colorOf])

  if (err) return <div className="empty">Could not open EPUB: {err}</div>
  return (
    <div className="reader">
      <div className="reader-scroll epub-host" ref={host} />
      <div className="pager">
        <div className="pager-group">
          <button onClick={() => { rend.current?.prev() }} aria-label="Previous page">‹</button>
          <span className="where">{where || 'Use the arrows or tap the page edges'}</span>
          <button onClick={() => { rend.current?.next() }} aria-label="Next page">›</button>
        </div>
        <div className="pager-group zoom" role="group" aria-label="Text size">
          <button className="icon-btn" onClick={() => step(-1)} disabled={size <= SIZES[0]} aria-label="Smaller text" title="Smaller text"><Icon name="textsize" size={16} /></button>
          <button className="zoom-level" onClick={() => resize(100)} aria-label={`Text size ${size} percent. Reset`} title="Reset text size">{size}%</button>
          <button className="icon-btn" onClick={() => step(1)} disabled={size >= SIZES[SIZES.length - 1]} aria-label="Larger text" title="Larger text"><Icon name="textsize" size={24} /></button>
        </div>
      </div>
    </div>
  )
}
