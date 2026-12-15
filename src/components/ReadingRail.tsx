// The reading rail: the document as a thin track, each reader a pin at their current page.
// Tap a pin to go where that person is. Pins glide when someone turns the page.
import type { Location, Participant, PositionMeta } from '../types'

interface Props {
  participants: Participant[]
  online: string[]
  positions: Record<string, PositionMeta>
  presenterId: string | null
  me: string
  total: number | null // page count when known (PDF)
  onJump: (loc: Location) => void
}

const initial = (name: string) => (name.trim()[0] ?? '?').toUpperCase()

export default function ReadingRail({ participants, online, positions, presenterId, me, total, onJump }: Props) {
  const here = participants.filter((p) => (online.includes(p.id) || p.id === me) && positions[p.id]?.page)
  if (!total || total < 2 || !here.length) return null
  // People on the same page fan out sideways so nobody hides behind someone else.
  const seen = new Map<number, number>()
  return (
    <div className="rail" role="group" aria-label="Where everyone is reading">
      <div className="rail-track">
        {here.map((p) => {
          const page = positions[p.id].page!
          const n = seen.get(page) ?? 0
          seen.set(page, n + 1)
          const pct = ((Math.min(Math.max(page, 1), total) - 1) / (total - 1)) * 100
          const you = p.id === me
          const lead = p.id === presenterId
          const label = `${you ? 'You' : p.label}, page ${page}${lead ? ', presenting' : ''}`
          return (
            <button key={p.id} className={`pin${you ? ' you' : ''}${lead ? ' presenting' : ''}`} aria-label={`${label}. Go to this page`}
              style={{ left: `${pct}%`, ['--c' as string]: p.color, ['--n' as string]: n }}
              onClick={() => onJump({ kind: 'pdf', page, label: `Page ${page} of ${total}` })}>
              <span className="pin-dot">{initial(p.name)}</span>
              <span className="pin-tip">{you ? 'You' : p.label}, p.{page}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
