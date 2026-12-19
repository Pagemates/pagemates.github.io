import { useEffect, useRef, useState } from 'react'
import { inviteLink } from '../core/invite'
import type { TicketInfo } from '../core/tickets'
import type { Participant } from '../types'
import Icon from './Icon'

const WHO = [{ max: 1, label: 'One person' }, { max: 5, label: 'Up to 5 people' }, { max: 25, label: 'Up to 25 people' }]
const FOR = [{ ms: 15 * 60e3, label: '15 minutes' }, { ms: 3600e3, label: '1 hour' }, { ms: 24 * 3600e3, label: '24 hours' }, { ms: 7 * 24 * 3600e3, label: '7 days' }]

const left = (ms: number) => {
  const m = Math.max(0, Math.round(ms / 60000))
  return m < 60 ? `${m} min` : m < 2880 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} days`
}

/** Host only: make, copy and cancel invite links. Each link is a secret that can expire and be limited to one person. */
export default function InvitePanel({ base, invites, people, onNew, onRevoke }: {
  base: string // "CODE~hostId"
  invites: TicketInfo[]
  people: Map<string, Participant>
  onNew: (o: { ttlMs: number; max: number }) => string | null
  onRevoke: () => void
}) {
  const [max, setMax] = useState(1)
  const [ttl, setTtl] = useState(24 * 3600e3)
  const [copied, setCopied] = useState(false)
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t) }, [])

  // The first time a host opens a session that has never had a link, make one so there is something to share.
  const made = useRef(false)
  useEffect(() => {
    if (!made.current && base && invites.length === 0) { made.current = true; onNew({ ttlMs: 24 * 3600e3, max: 1 }) }
  }, [base, invites.length, onNew])

  const active = invites.find((t) => t.status === 'active' && t.exp > now)
  const last = invites[0]
  const nameOf = (pid: string) => people.get(pid)?.label ?? 'someone'
  const lastNote = !last ? '' : last.status === 'revoked' ? 'Your last link was cancelled.'
    : last.used.length >= last.max ? `Your last link was used by ${last.used.map(nameOf).join(', ')}.`
    : 'Your last link expired.'

  const copy = (text: string) => { navigator.clipboard?.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800) }
  const link = active ? inviteLink(`${base}~${active.ticket}`) : ''

  return (
    <div className="invite">
      <h3>Invite someone</h3>
      <p className="hint">Each link is a one-time secret. Only people you let in can read, and an expired or used link is refused.</p>
      {active ? (
        <>
          <div className="row">
            <input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Invite link" />
            <button onClick={() => copy(link)}><Icon name={copied ? 'check' : 'copy'} size={18} />{copied ? 'Copied' : 'Copy link'}</button>
          </div>
          <p className="hint" role="status">
            {active.max === 1 ? 'One person can use it' : `Up to ${active.max} people`}
            {active.used.length > 0 && <> · used by {active.used.map(nameOf).join(', ')}</>}
            {' '}· expires in {left(active.exp - now)}
          </p>
        </>
      ) : (
        <p className="hint" role="status">{lastNote || 'Preparing your link…'} Make a new one to invite someone.</p>
      )}
      <div className="invite-new">
        <label>Who can use it
          <select value={max} onChange={(e) => setMax(Number(e.target.value))}>{WHO.map((w) => <option key={w.max} value={w.max}>{w.label}</option>)}</select>
        </label>
        <label>Expires after
          <select value={ttl} onChange={(e) => setTtl(Number(e.target.value))}>{FOR.map((f) => <option key={f.ms} value={f.ms}>{f.label}</option>)}</select>
        </label>
      </div>
      <div className="row">
        <button className="primary" onClick={() => onNew({ ttlMs: ttl, max })}>Make a new link</button>
        {active && <button onClick={onRevoke}>Cancel open links</button>}
      </div>
      <p className="hint">Cancelling or expiry never removes people who are already in the session.</p>
    </div>
  )
}
