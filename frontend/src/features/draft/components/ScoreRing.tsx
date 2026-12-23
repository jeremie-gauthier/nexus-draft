import { portrait, roleIcon, WaveclearMark } from '@/features/heroes'
import type { Bonus } from '../utils/bonuses'
import './ScoreRing.css'

type Point = [number, number]

/** The ring runs clockwise from the score's left edge to its right edge, in degrees (0 = right, 90 = bottom). */
const START = 130
const SWEEP = 280
/** Half the gap between two bonuses. */
const GAP = 3

/** Drawn in a 24×24 box. The last two stand in when no hero is to be named: a replaced one took its bonus away. */
const GLYPHS: Partial<Record<Bonus['kind'], string>> = {
  map: 'M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20',
  synergy: 'M3 12a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0M10 12a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0',
  counter: 'M4 4l12.5 12.5M20 4 7.5 16.5M13.5 19l5.5-5.5M10.5 19 5 13.5M17 17l3 3M7 17l-3 3',
}

const polar = ([x, y]: Point, r: number, deg: number): Point => [
  x + r * Math.cos((deg * Math.PI) / 180),
  y + r * Math.sin((deg * Math.PI) / 180),
]

function arc(at: Point, r: number, from: number, to: number) {
  const [a, b] = [polar(at, r, from), polar(at, r, to)]
  return `M${a.join(' ')}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${b.join(' ')}`
}

/** A bonus's round badge; a malus carries a minus sign. */
function Badge({ bonus: { kind, points, label, who }, at, r }: { bonus: Bonus; at: Point; r: number }) {
  const [x, y] = at
  const s = (r * 1.45) / 24
  const picture = (href: string, half: number, className: string) => (
    <image className={className} href={href} x={x - half} y={y - half} width={2 * half} height={2 * half} />
  )
  const note = points < 0 ? '−' : who && who.length > 1 ? who.length : null
  return (
    <g className="badge">
      {kind === 'waveclear' ? (
        <WaveclearMark at={at} r={r} />
      ) : kind === 'tier' ? (
        <g className={`tier t-${label}`}>
          <rect
            className="plate"
            x={x - r * 0.84}
            y={y - r * 0.84}
            width={r * 1.68}
            height={r * 1.68}
            rx={r * 0.25}
            strokeWidth={r * 0.17}
            transform={`rotate(45 ${x} ${y})`}
          />
          <text x={x} y={y + r * 0.42} fontSize={r * 1.25}>
            {label ?? '?'}
          </text>
        </g>
      ) : (
        <>
          <circle className="plate" cx={x} cy={y} r={r} strokeWidth={r * 0.17} />
          {kind === 'role' && label && picture(roleIcon(label), r * 0.85, 'role')}
          {who?.length
            ? picture(portrait(who[0]), r * 0.92, 'who')
            : GLYPHS[kind] && (
                <path
                  className="glyph"
                  d={GLYPHS[kind]}
                  transform={`translate(${x - 12 * s} ${y - 12 * s}) scale(${s})`}
                />
              )}
        </>
      )}
      {note !== null && (
        <g className="note">
          <circle cx={x + r * 0.8} cy={y + r * 0.8} r={r * 0.58} />
          <text x={x + r * 0.8} y={y + r * 1.15} fontSize={r}>
            {note}
          </text>
        </g>
      )}
    </g>
  )
}

/** Each bonus with its share of the ring. */
function shares(bonuses: Bonus[]) {
  const total = bonuses.reduce((sum, b) => sum + Math.abs(b.points), 0)
  let end = START
  return bonuses.map((bonus) => {
    const from = end
    end += (Math.abs(bonus.points) / total) * SWEEP
    return { bonus, key: bonus.kind, from, to: end }
  })
}

const tone = ({ kind, points }: Bonus) => `k-${kind}${points < 0 ? ' malus' : ''}`

/**
 * A suggestion's outline, split between what makes its score: each bonus takes the share its points weigh.
 * Decorative: the views' labels say it in words.
 */
export function ScoreRing({ bonuses, at, r }: { bonuses: Bonus[]; at: Point; r: number }) {
  const parts = shares(bonuses)
  return (
    <g className="score-ring" aria-hidden="true">
      <circle className="track" cx={at[0]} cy={at[1]} r={r * 0.96} strokeWidth={r * 0.1} />
      {parts.map(({ bonus, key, from, to }) => (
        <path
          key={key}
          className={`share ${tone(bonus)}`}
          d={arc(at, r * 0.96, from + GAP, to - GAP)}
          strokeWidth={r * 0.1}
        />
      ))}
      {parts.map(({ bonus, key, from, to }) => (
        <g key={key} className={tone(bonus)}>
          <Badge bonus={bonus} at={polar(at, r * 1.04, (from + to) / 2)} r={r * 0.3} />
        </g>
      ))}
    </g>
  )
}

/** The same ring laid over an HTML portrait, whose box it fills. */
export const ScoreRingOverlay = ({ bonuses }: { bonuses: Bonus[] }) => (
  <svg className="score-ring-overlay" viewBox="-50 -50 100 100" aria-hidden="true">
    <ScoreRing bonuses={bonuses} at={[0, 0]} r={50} />
  </svg>
)
