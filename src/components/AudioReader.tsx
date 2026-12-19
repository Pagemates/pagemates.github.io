import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fmtTime } from '../api'
import type { Location, ReaderProps } from '../types'
import Icon from './Icon'

const RATES = [0.75, 1, 1.25, 1.5, 1.75, 2]
const REPORT_EVERY = 2000 // ms between position reports while playing
const DRIFT = 4 // seconds a follower may differ from the presenter before being pulled back
const MIME: Record<string, string> = { mp3: 'audio/mpeg', m4a: 'audio/mp4', m4b: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg; codecs=opus', wav: 'audio/wav', flac: 'audio/flac' }

const readRate = () => { const r = Number(localStorage.getItem('readmesh.audio.rate')); return RATES.includes(r) ? r : 1 }
const loc = (time: number, duration: number, playing: boolean): Location => ({ kind: 'audio', time, playing, label: `${fmtTime(time)} of ${fmtTime(duration)}` })

/** Audiobook player: play/pause, skip, speed, progress (remembered on this device), marks on the timeline, and following. */
export default function AudioReader({ data, docName, marks, colorOf, target, onPage }: ReaderProps) {
  const el = useRef<HTMLAudioElement>(null)
  const [time, setTime] = useState(0)
  const [dur, setDur] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [rate, setRate] = useState(readRate)
  const [err, setErr] = useState('')
  const [needTap, setNeedTap] = useState(false) // the browser blocked autoplay: ask for one tap
  const targetRef = useRef(target?.loc.kind === 'audio'); targetRef.current = target?.loc.kind === 'audio'
  const quiet = useRef(0) // until this moment, changes came from following, not from the reader
  const lastReport = useRef(0)
  const resumeKey = useMemo(() => `readmesh.audio.at.${docName ?? 'audio'}.${data.byteLength}`, [docName, data.byteLength])

  const url = useMemo(() => {
    const ext = (docName?.match(/\.([a-z0-9]+)$/i)?.[1] ?? '').toLowerCase()
    return URL.createObjectURL(new Blob([data], { type: MIME[ext] ?? '' }))
  }, [data, docName])
  useEffect(() => () => URL.revokeObjectURL(url), [url])

  const report = useCallback((force = false) => {
    const a = el.current
    if (!a || !a.duration) return
    const now = Date.now()
    if (!force && now - lastReport.current < REPORT_EVERY) return
    lastReport.current = now
    onPage({ loc: loc(a.currentTime, a.duration, !a.paused), text: '' }, now > quiet.current)
    localStorage.setItem(resumeKey, String(Math.floor(a.currentTime)))
  }, [onPage, resumeKey])

  useEffect(() => { if (el.current) el.current.playbackRate = rate }, [rate, url])

  // Follow the presenter (or jump to a mark): seek when far apart, and match play/pause when it was shared.
  useEffect(() => {
    const a = el.current
    if (!a || target?.loc.kind !== 'audio' || !a.duration) return
    const t = target.loc
    quiet.current = Date.now() + 1500
    if (typeof t.time === 'number' && Math.abs(a.currentTime - t.time) > (t.playing === undefined ? 0.5 : DRIFT)) a.currentTime = Math.min(t.time, a.duration)
    if (t.playing === true && a.paused) a.play().then(() => setNeedTap(false), () => setNeedTap(true))
    else if (t.playing === false && !a.paused) a.pause()
    report(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target])

  // Runs once per file, whether the metadata event arrives before or after React attached its handler.
  const inited = useRef('')
  const init = useCallback(() => {
    const a = el.current
    if (!a || !a.duration || inited.current === url) return
    inited.current = url
    setDur(a.duration)
    const saved = Number(localStorage.getItem(resumeKey))
    if (saved > 1 && saved < a.duration - 2 && !targetRef.current) a.currentTime = saved // pick up where you left off
    setTime(a.currentTime)
    report(true)
  }, [url, resumeKey, report])
  useEffect(() => { init() }, [init])

  const toggle = useCallback(() => {
    const a = el.current
    if (!a) return
    setNeedTap(false)
    if (a.paused) a.play().catch((e) => setErr(e.message)); else a.pause()
  }, [])
  const seek = useCallback((t: number) => {
    const a = el.current
    if (!a || !a.duration) return
    a.currentTime = Math.max(0, Math.min(t, a.duration))
    setTime(a.currentTime)
    report(true)
  }, [report])
  const skip = useCallback((d: number) => { if (el.current) seek(el.current.currentTime + d) }, [seek])

  // Keyboard: space plays, arrows skip 15 seconds.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, button, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === ' ') { e.preventDefault(); toggle() }
      else if (e.key === 'ArrowRight') skip(15)
      else if (e.key === 'ArrowLeft') skip(-15)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [toggle, skip])

  // Lock-screen and headset controls on phones.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const ms = navigator.mediaSession
    ms.metadata = new MediaMetadata({ title: (docName ?? 'Audiobook').replace(/\.[a-z0-9]+$/i, ''), artist: 'ReadMesh' })
    ms.setActionHandler('play', toggle); ms.setActionHandler('pause', toggle)
    ms.setActionHandler('seekbackward', () => skip(-15)); ms.setActionHandler('seekforward', () => skip(15))
    return () => { for (const k of ['play', 'pause', 'seekbackward', 'seekforward'] as const) ms.setActionHandler(k, null) }
  }, [docName, toggle, skip])

  const ticks = marks.filter((m) => m.location.kind === 'audio' && typeof m.location.time === 'number' && !m.parentId)
  const chooseRate = (r: number) => { setRate(r); localStorage.setItem('readmesh.audio.rate', String(r)) }

  if (err) return <div className="empty">Could not play this audio: {err}</div>
  return (
    <div className="reader audio" role="group" aria-label="Audiobook player">
      <audio ref={el} src={url} preload="metadata"
        onLoadedMetadata={() => init()}
        onTimeUpdate={(e) => { setTime(e.currentTarget.currentTime); if (!e.currentTarget.paused) report() }}
        onPlay={() => { setPlaying(true); report(true) }}
        onPause={() => { setPlaying(false); report(true) }}
        onEnded={() => { setPlaying(false); report(true) }}
        onSeeked={() => report(true)}
        onError={() => setErr('this format may not be supported by your browser')} />
      <div className="audio-card">
        <div className="audio-art" aria-hidden="true"><Icon name="headphones" size={56} /></div>
        <h2 className="audio-title">{(docName ?? 'Audiobook').replace(/\.[a-z0-9]+$/i, '')}</h2>
        <div className="audio-time" aria-live="off"><b>{fmtTime(time)}</b><span>{dur ? `of ${fmtTime(dur)} · ${Math.round((time / dur) * 100)}% done` : 'Loading…'}</span></div>
        <div className="audio-seek">
          <input type="range" min={0} max={dur || 1} step={1} value={Math.min(time, dur || 1)} onChange={(e) => seek(Number(e.target.value))}
            aria-label="Seek" aria-valuetext={`${fmtTime(time)} of ${fmtTime(dur)}`} style={{ ['--p' as string]: dur ? `${(time / dur) * 100}%` : '0%' }} />
          <div className="audio-ticks" aria-hidden={ticks.length === 0}>
            {dur > 0 && ticks.map((m) => (
              <button key={m.id} className="tick" style={{ left: `${((m.location.time ?? 0) / dur) * 100}%`, background: colorOf(m) }}
                onClick={() => seek(m.location.time ?? 0)} title={`${m.type} at ${fmtTime(m.location.time ?? 0)}`} aria-label={`Go to ${m.type} at ${fmtTime(m.location.time ?? 0)}`} />
            ))}
          </div>
        </div>
        <div className="audio-controls">
          <button className="icon-btn big" onClick={() => skip(-15)} aria-label="Back 15 seconds" title="Back 15 seconds (←)"><Icon name="back15" size={30} /></button>
          <button className="play" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'} title="Play or pause (Space)"><Icon name={playing ? 'pause' : 'play'} size={34} /></button>
          <button className="icon-btn big" onClick={() => skip(15)} aria-label="Forward 15 seconds" title="Forward 15 seconds (→)"><Icon name="fwd15" size={30} /></button>
        </div>
        {needTap && <p className="audio-note" role="status">Your browser needs one tap to start playing in step with the presenter. Press play.</p>}
        <div className="audio-rate" role="group" aria-label="Playback speed">
          {RATES.map((r) => <button key={r} className={r === rate ? 'chip on' : 'chip'} onClick={() => chooseRate(r)} aria-pressed={r === rate}>{r}×</button>)}
        </div>
        <p className="audio-help">Use Bookmark or Remark in the Marks tab to save this moment. Present to listen in step with others.</p>
      </div>
    </div>
  )
}
