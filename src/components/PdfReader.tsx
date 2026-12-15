import { useCallback, useEffect, useRef, useState } from 'react'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import 'pdfjs-dist/web/pdf_viewer.css'
import type { Location, ReaderProps } from '../types'
import Icon from './Icon'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase()
const pageLoc = (page: number, total: number): Location => ({ kind: 'pdf', page, label: `Page ${page} of ${total}` })

const MIN_ZOOM = 0.5, MAX_ZOOM = 4, STEP = 1.25
const MAX_CANVAS_PIXELS = 16e6 // iOS Safari refuses canvases larger than ~16.7M pixels
const clamp = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z))

// Zoom is personal and stays on this device: it is relative to the fitted page, never shared with the group.
const readZoom = () => { const z = Number(localStorage.getItem('pagemates.zoom')); return z >= MIN_ZOOM && z <= MAX_ZOOM ? z : 1 }
const readFit = (): 'width' | 'page' => (localStorage.getItem('pagemates.fit') === 'page' ? 'page' : 'width')

export default function PdfReader({ data, marks, colorOf, target, onPage, onSelect, onTap }: ReaderProps) {
  const [doc, setDoc] = useState<pdfjs.PDFDocumentProxy | null>(null)
  const [page, setPage] = useState(1)
  const [err, setErr] = useState('')
  const [zoom, setZoomState] = useState(readZoom) // 1 = the fitted size
  const [fit, setFitState] = useState(readFit)
  const wrap = useRef<HTMLDivElement>(null)
  const pageEl = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const textDiv = useRef<HTMLDivElement>(null)
  const byUser = useRef(true)
  const [box, setBox] = useState({ w: 0, h: 0 }) // container size: refit when the panel opens or the controls hide
  const lastBox = useRef({ w: 0, h: 0 }) // size the current page was fitted to
  const reported = useRef(0) // last page sent to onPage, so a resize does not look like a page turn
  const [rendered, setRendered] = useState(0) // bumps when the text layer is ready, to redraw highlights
  const zoomRef = useRef(zoom); zoomRef.current = zoom
  const pageRef = useRef(page); pageRef.current = page
  // Keep the point under the fingers fixed while the zoom changes.
  const anchor = useRef<{ fx: number; fy: number; ox: number; oy: number } | null>(null)
  const live = useRef<{ fx: number; fy: number; ratio: number; z0: number; cx: number; cy: number } | null>(null)

  useEffect(() => {
    let dead = false
    reported.current = 0
    pdfjs.getDocument({ data: data.slice(0) }).promise.then(
      (d) => !dead && setDoc(d),
      (e) => !dead && setErr(String(e.message || e)),
    )
    return () => { dead = true }
  }, [data])

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    let t: number
    const ro = new ResizeObserver(() => {
      clearTimeout(t)
      t = window.setTimeout(() => {
        const n = { w: el.clientWidth, h: el.clientHeight }
        if (Math.abs(n.w - lastBox.current.w) > 4 || Math.abs(n.h - lastBox.current.h) > 4) setBox(n)
      }, 120)
    })
    ro.observe(el)
    return () => { clearTimeout(t); ro.disconnect() }
  }, [])

  // Jump requests from Following / mark clicks.
  useEffect(() => {
    if (target?.loc.kind === 'pdf' && target.loc.page && doc) {
      const n = Math.min(Math.max(1, target.loc.page), doc.numPages)
      setPage((prev) => { if (prev !== n) byUser.current = false; return n }) // same page: no re-render, so keep the flag
    }
  }, [target, doc])

  // A new page starts at its top, unless we arrived by going back past an edge: then it starts where you left off.
  const landing = useRef<'top' | 'bottom' | 'end'>('top')
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const l = landing.current; landing.current = 'top'
    // wait a frame: the page is re-rendered at its size first
    requestAnimationFrame(() => {
      if (l === 'bottom') el.scrollTo({ top: el.scrollHeight })
      else if (l === 'end') el.scrollTo({ left: el.scrollWidth, top: 0 })
      else el.scrollTo({ top: 0, left: 0 })
    })
  }, [page])

  // Turn a page. Going back lands at the end of the previous page (so reading backwards feels continuous).
  const docRef = useRef(doc); docRef.current = doc
  const turn = useCallback((dir: 1 | -1, how: 'v' | 'h' = 'v') => {
    const d = docRef.current
    if (!d) return
    const n = Math.min(Math.max(1, pageRef.current + dir), d.numPages)
    if (n === pageRef.current) return
    landing.current = dir === 1 ? 'top' : how === 'h' ? 'end' : 'bottom'
    setPage(n)
  }, [])

  /** Change zoom, keeping the document point under (cx, cy) fixed on screen. Defaults to the middle of the view. */
  const zoomTo = useCallback((z: number, cx?: number, cy?: number) => {
    const w = wrap.current, pg = pageEl.current
    const next = clamp(z)
    if (w && pg) {
      const wr = w.getBoundingClientRect(), pr = pg.getBoundingClientRect()
      const x = cx ?? wr.left + wr.width / 2, y = cy ?? wr.top + wr.height / 2
      anchor.current = { fx: (x - pr.left) / (pr.width || 1), fy: (y - pr.top) / (pr.height || 1), ox: x - wr.left, oy: y - wr.top }
    }
    localStorage.setItem('pagemates.zoom', String(next))
    setZoomState(next)
  }, [])
  const setFit = (f: 'width' | 'page') => { localStorage.setItem('pagemates.fit', f); localStorage.setItem('pagemates.zoom', '1'); anchor.current = null; setFitState(f); setZoomState(1) }

  // Pinch and ctrl+wheel: scale the page with CSS while the gesture runs (cheap), then re-render sharply once it ends.
  const beginLive = (cx: number, cy: number) => {
    const pg = pageEl.current
    if (!pg || live.current) return
    const pr = pg.getBoundingClientRect()
    live.current = { fx: (cx - pr.left) / (pr.width || 1), fy: (cy - pr.top) / (pr.height || 1), ratio: 1, z0: zoomRef.current, cx, cy }
    pg.style.transformOrigin = `${live.current.fx * 100}% ${live.current.fy * 100}%`
  }
  const moveLive = (ratio: number, cx: number, cy: number) => {
    const l = live.current, pg = pageEl.current
    if (!l || !pg) return
    l.ratio = Math.min(MAX_ZOOM / l.z0, Math.max(MIN_ZOOM / l.z0, ratio)); l.cx = cx; l.cy = cy
    pg.style.transform = `scale(${l.ratio})`
  }
  const endLive = () => {
    const l = live.current, pg = pageEl.current
    if (!l) return
    live.current = null
    if (pg) { pg.style.transform = ''; pg.style.transformOrigin = '' }
    if (Math.abs(l.ratio - 1) > 0.02) {
      const w = wrap.current
      if (w) { const wr = w.getBoundingClientRect(); anchor.current = { fx: l.fx, fy: l.fy, ox: l.cx - wr.left, oy: l.cy - wr.top } }
      const z = clamp(l.z0 * l.ratio)
      localStorage.setItem('pagemates.zoom', String(z))
      setZoomState(z)
    }
  }

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    let idle: number
    let over = 0, overAt = 0, locked = 0
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey) {
        // Keep scrolling past the end of a page and the next one follows (and the same upward), like a continuous document.
        const atEnd = e.deltaY > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 2
        const atStart = e.deltaY < 0 && el.scrollTop <= 1
        const now = Date.now()
        if ((atEnd || atStart) && now > locked) {
          over = now - overAt > 400 ? e.deltaY : over + e.deltaY; overAt = now
          if (Math.abs(over) > 160) { over = 0; locked = now + 600; turn(atEnd ? 1 : -1, 'v') }
        } else if (!atEnd && !atStart) over = 0
        return
      } // trackpad pinch arrives as ctrl+wheel
      e.preventDefault()
      beginLive(e.clientX, e.clientY)
      moveLive((live.current?.ratio ?? 1) * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY)
      clearTimeout(idle); idle = window.setTimeout(endLive, 160)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => { clearTimeout(idle); el.removeEventListener('wheel', wheel) }
  }, [])

  // Keyboard: + - 0 zoom, arrows turn pages. Ignored while typing.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === '+' || e.key === '=') zoomTo(zoomRef.current * STEP)
      else if (e.key === '-') zoomTo(zoomRef.current / STEP)
      else if (e.key === '0') zoomTo(1)
      else if (e.key === 'ArrowRight' || e.key === 'PageDown') setPage((p) => (doc ? Math.min(doc.numPages, p + 1) : p))
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') setPage((p) => Math.max(1, p - 1))
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [doc, zoomTo])

  // Touch: two fingers pinch; at the fitted size a quick horizontal swipe turns the page; a tap on the middle
  // toggles the controls and a tap on the outer edges turns the page.
  const ptrs = useRef(new Map<number, { x: number; y: number }>())
  const start = useRef<{ x: number; y: number; t: number; d0: number; sl: number; atL: boolean; atR: boolean } | null>(null)
  const dist = () => { const [a, b] = [...ptrs.current.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }
  const mid = () => { const [a, b] = [...ptrs.current.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }
  const go = (n: number) => doc && setPage(Math.min(Math.max(1, n), doc.numPages))
  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'touch') return
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (ptrs.current.size === 2) { const m = mid(); beginLive(m.x, m.y); start.current = { x: 0, y: 0, t: 0, d0: dist(), sl: 0, atL: false, atR: false } }
    else if (ptrs.current.size === 1) {
      const w = wrap.current!
      start.current = { x: e.clientX, y: e.clientY, t: Date.now(), d0: 0, sl: w.scrollLeft, atL: w.scrollLeft <= 1, atR: w.scrollLeft + w.clientWidth >= w.scrollWidth - 1 }
    }
  }
  const onMove = (e: React.PointerEvent) => {
    if (!ptrs.current.has(e.pointerId)) return
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (ptrs.current.size === 2 && live.current && start.current?.d0) { const m = mid(); moveLive(dist() / start.current.d0, m.x, m.y) }
  }
  const onUp = (e: React.PointerEvent) => {
    if (!ptrs.current.has(e.pointerId)) return
    ptrs.current.delete(e.pointerId)
    if (live.current) { if (ptrs.current.size < 2) { endLive(); start.current = null } return }
    const s = start.current; start.current = null
    if (!s || !s.t || e.type === 'pointercancel') return
    const dx = e.clientX - s.x, dy = e.clientY - s.y, dt = Date.now() - s.t
    const selecting = !!window.getSelection()?.toString()
    if (selecting || dt > 380) return // a long press is text selection, not a gesture
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
      if ((e.target as HTMLElement).closest('button, a, input')) return
      const r = wrap.current!.getBoundingClientRect(), f = (e.clientX - r.left) / r.width
      // edge taps turn the page at any zoom; the middle toggles the controls
      if (f < 0.14) turn(-1, 'h')
      else if (f > 0.86) turn(1, 'h')
      else onTap?.()
    } else if (Math.abs(dx) > 60 && Math.abs(dy) < 45) {
      // swipe turns the page when the page cannot scroll further that way (always, at fit size)
      if (dx < 0 && s.atR) turn(1, 'h')
      else if (dx > 0 && s.atL) turn(-1, 'h')
    }
  }

  // Render the current page (canvas + selectable text layer) at the fitted size times the zoom.
  const fitH = fit === 'page' ? box.h : 0
  useEffect(() => {
    if (!doc) return
    let cancelled = false
    let task: pdfjs.RenderTask | undefined
    let layer: pdfjs.TextLayer | undefined
    ;(async () => {
      const p = await doc.getPage(page)
      const el = wrap.current!
      lastBox.current = { w: el.clientWidth, h: el.clientHeight }
      const base = p.getViewport({ scale: 1 })
      const pad = el.clientWidth < 600 ? 6 : 16
      const fitW = (el.clientWidth - pad) / base.width
      const fitScale = fit === 'page' ? Math.min(fitW, (el.clientHeight - pad) / base.height) : Math.min(fitW, 2.2)
      const dpr = window.devicePixelRatio || 1
      const cap = Math.sqrt(MAX_CANVAS_PIXELS / (dpr * dpr * base.width * base.height))
      const scale = Math.min(fitScale * zoom, cap)
      const vp = p.getViewport({ scale })
      const c = canvas.current!
      c.width = vp.width * dpr; c.height = vp.height * dpr
      c.style.width = `${vp.width}px`; c.style.height = `${vp.height}px`
      const t = textDiv.current!
      t.replaceChildren()
      t.style.width = `${vp.width}px`; t.style.height = `${vp.height}px`
      t.style.setProperty('--total-scale-factor', String(scale))
      task = p.render({ canvas: c, canvasContext: c.getContext('2d')!, viewport: vp, transform: [dpr, 0, 0, dpr, 0, 0] })
      await task.promise
      if (cancelled) return
      // keep the zoomed-on point where it was
      const a = anchor.current; anchor.current = null
      if (a && pageEl.current) {
        const wr = el.getBoundingClientRect(), pr = pageEl.current.getBoundingClientRect()
        el.scrollLeft += pr.left + a.fx * pr.width - (wr.left + a.ox)
        el.scrollTop += pr.top + a.fy * pr.height - (wr.top + a.oy)
      }
      layer = new pdfjs.TextLayer({ textContentSource: p.streamTextContent(), container: t, viewport: vp })
      await layer.render()
      if (cancelled) return
      const text = (await p.getTextContent()).items.map((i) => ('str' in i ? i.str : '')).join(' ')
      if (reported.current !== page) { reported.current = page; onPage({ loc: pageLoc(page, doc.numPages), text }, byUser.current) }
      byUser.current = true
      setRendered((n) => n + 1)
    })().catch((e) => { if (!cancelled && e?.name !== 'RenderingCancelledException') setErr(String(e.message || e)) })
    return () => { cancelled = true; task?.cancel(); layer?.cancel() } // free the canvas before the next render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, page, box.w, fitH, zoom, fit])

  // Draw highlights: tint text spans that are part of a highlight's quote.
  useEffect(() => {
    const t = textDiv.current
    if (!t) return
    const quotes = marks.filter((m) => m.type === 'highlight' && m.location.page === page && m.location.quote)
    t.querySelectorAll<HTMLElement>('span').forEach((s) => {
      s.style.background = ''
      const txt = norm(s.textContent || '')
      if (txt.length < 2) return
      const hit = quotes.find((m) => norm(m.location.quote!).includes(txt))
      if (hit) s.style.background = colorOf(hit) + '88'
    })
  }, [marks, page, rendered, colorOf])

  const reportSelection = useCallback(() => {
    const sel = window.getSelection()
    const q = sel?.toString().trim()
    if (q && doc && textDiv.current?.contains(sel!.anchorNode)) onSelect({ ...pageLoc(page, doc.numPages), quote: q })
    else onSelect(null)
  }, [doc, page, onSelect])

  if (err) return <div className="empty">Could not open PDF: {err}</div>
  return (
    <div className="reader">
      <div className="reader-scroll pdf-scroll" ref={wrap} onMouseUp={reportSelection} onTouchEnd={() => setTimeout(reportSelection, 50)}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        {!doc && <div className="empty">Loading…</div>}
        <div className="pdf-page" ref={pageEl}>
          <canvas ref={canvas} />
          <div className="textLayer" ref={textDiv} />
        </div>
      </div>
      <div className="pager">
        <div className="pager-group">
          <button onClick={() => go(page - 1)} disabled={page <= 1} aria-label="Previous page">‹</button>
          <span className="pager-page">
            <input type="number" value={page} min={1} max={doc?.numPages} onChange={(e) => go(Number(e.target.value) || 1)} aria-label="Page number" />
            <span>/ {doc?.numPages ?? '…'}</span>
          </span>
          <button onClick={() => go(page + 1)} disabled={!doc || page >= doc.numPages} aria-label="Next page">›</button>
        </div>
        <div className="pager-group zoom" role="group" aria-label="Zoom">
          <button className="icon-btn" onClick={() => zoomTo(zoom / STEP)} disabled={zoom <= MIN_ZOOM} aria-label="Zoom out" title="Zoom out (-)"><Icon name="zoomout" size={20} /></button>
          <button className="zoom-level" onClick={() => zoomTo(1)} aria-label={`Zoom ${Math.round(zoom * 100)} percent. Reset to fit`} title="Reset zoom (0)">{Math.round(zoom * 100)}%</button>
          <button className="icon-btn" onClick={() => zoomTo(zoom * STEP)} disabled={zoom >= MAX_ZOOM} aria-label="Zoom in" title="Zoom in (+)"><Icon name="zoomin" size={20} /></button>
          <button className="icon-btn" onClick={() => setFit(fit === 'width' ? 'page' : 'width')} aria-label={fit === 'width' ? 'Fit whole page' : 'Fit page width'} title={fit === 'width' ? 'Fit whole page' : 'Fit page width'}><Icon name={fit === 'width' ? 'fitpage' : 'fitwidth'} size={20} /></button>
        </div>
      </div>
    </div>
  )
}
