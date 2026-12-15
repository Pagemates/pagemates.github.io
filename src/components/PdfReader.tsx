import { useCallback, useEffect, useRef, useState } from 'react'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import 'pdfjs-dist/web/pdf_viewer.css'
import type { Location, ReaderProps } from '../types'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase()
const pageLoc = (page: number, total: number): Location => ({ kind: 'pdf', page, label: `Page ${page} of ${total}` })

export default function PdfReader({ data, marks, colorOf, target, onPage, onSelect }: ReaderProps) {
  const [doc, setDoc] = useState<pdfjs.PDFDocumentProxy | null>(null)
  const [page, setPage] = useState(1)
  const [err, setErr] = useState('')
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const textDiv = useRef<HTMLDivElement>(null)
  const byUser = useRef(true)
  const [boxW, setBoxW] = useState(0) // container width: refit the page when the side panel opens/closes
  const lastW = useRef(0) // width the current page was fitted to
  const reported = useRef(0) // last page sent to onPage, so a resize does not look like a page turn
  const [rendered, setRendered] = useState(0) // bumps when the text layer is ready, to redraw highlights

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
    const ro = new ResizeObserver(() => { clearTimeout(t); t = window.setTimeout(() => { if (Math.abs(el.clientWidth - lastW.current) > 4) setBoxW(el.clientWidth) }, 120) })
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

  // Render the current page (canvas + selectable text layer) to fit the container width.
  useEffect(() => {
    if (!doc) return
    let cancelled = false
    let task: pdfjs.RenderTask | undefined
    let layer: pdfjs.TextLayer | undefined
    ;(async () => {
      const p = await doc.getPage(page)
      const box = wrap.current!
      lastW.current = box.clientWidth
      const base = p.getViewport({ scale: 1 })
      const scale = Math.min((box.clientWidth - 16) / base.width, 2.2)
      const vp = p.getViewport({ scale })
      const dpr = window.devicePixelRatio || 1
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
  }, [doc, page, boxW])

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

  const go = (n: number) => doc && setPage(Math.min(Math.max(1, n), doc.numPages))
  if (err) return <div className="empty">Could not open PDF: {err}</div>
  return (
    <div className="reader">
      <div className="reader-scroll" ref={wrap} onMouseUp={reportSelection} onTouchEnd={() => setTimeout(reportSelection, 50)}>
        {!doc && <div className="empty">Loading…</div>}
        <div className="pdf-page">
          <canvas ref={canvas} />
          <div className="textLayer" ref={textDiv} />
        </div>
      </div>
      <div className="pager">
        <button onClick={() => go(page - 1)} disabled={page <= 1} aria-label="Previous page">‹</button>
        <span>
          <input type="number" value={page} min={1} max={doc?.numPages} onChange={(e) => go(Number(e.target.value) || 1)} aria-label="Page number" />
          {' / '}{doc?.numPages ?? '…'}
        </span>
        <button onClick={() => go(page + 1)} disabled={!doc || page >= doc.numPages} aria-label="Next page">›</button>
      </div>
    </div>
  )
}
