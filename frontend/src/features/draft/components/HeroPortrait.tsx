import { portrait, roleIcon, RoleFrame, roleLabel, WaveclearMark, type Hero, type Mode } from '@/features/heroes'
import { cssVars } from '@/shared/utils/cssVars'
import { signed } from '@/shared/utils/format'
import type { Bonus } from '../utils/bonuses'
import { BADGE, ScoreRing } from './ScoreRing'
import TierGem from './TierGem'
import './HeroPortrait.css'

export type Score = { points: number; bonuses: Bonus[] }

type Look = {
  hero: Hero
  mode: Mode
  /** A hero on offer: its outline and pill tell its score. Without one, they tell its role, tier and waveclear. */
  score?: Score | null
  /** A picked hero's part in the team's score, on the graph: the ring and badges of a hero on offer, without the pill. */
  brings?: Bonus[]
  /** On the graph the name pill carries the role's icon: none by the portrait. */
  named?: boolean
  /** `ban`: scored as a threat to ban. `intent`: placed ahead of its turn, still to be confirmed. */
  tone?: 'ban' | 'intent'
}

/**
 * Every hero's portrait, on the graph, in the mobile list and in the picker. Sizes follow `r`.
 * Decorative: the views' labels say it in words.
 */
export function HeroPortrait({
  hero,
  mode,
  score,
  brings,
  named,
  tone,
  at,
  r,
}: Look & { at: [number, number]; r: number }) {
  const [x, y] = at
  const rank = hero.ranks[mode]
  const role = rank?.roles[0]
  return (
    <g className={`hero-portrait${tone ? ` ${tone}` : ''}`} style={cssVars({ '--r': r })} aria-hidden="true">
      <circle className="back" cx={x} cy={y} r={r} />
      <image className="portrait" href={portrait(hero.slug)} x={x - r} y={y - r} width={2 * r} height={2 * r} />
      {score ? (
        <>
          <ScoreRing bonuses={score.bonuses} at={at} r={r} />
          <g className={`points${score.points > 0 ? '' : ' flat'}`}>
            <rect x={x - r * 0.55} y={y + r * 0.66} width={r * 1.1} height={r * 0.62} rx={r * 0.31} />
            <text x={x} y={y + r * 1.13} fontSize={r * 0.45}>
              {signed(score.points)}
            </text>
          </g>
        </>
      ) : brings ? (
        <ScoreRing bonuses={brings} at={at} r={r} />
      ) : (
        <>
          <RoleFrame role={role} at={at} r={r} />
          {hero.waveclear && <WaveclearMark at={[x - r * 0.94, y + r * 0.34]} r={r * BADGE} />}
          {role && !named && (
            <image href={roleIcon(role)} x={x - r * 1.19} y={y - r * 1.19} width={r * 0.8} height={r * 0.8}>
              <title>{roleLabel(role)}</title>
            </image>
          )}
          {rank && <TierGem tier={rank.tier} at={[x + r * 0.81, y - r * 0.85]} r={r * BADGE} />}
        </>
      )}
    </g>
  )
}

/** The same portrait among HTML: its box is the portrait, the badges reach past it. */
export const HeroPortraitBox = (look: Look) => (
  <svg className="hero-portrait-box" viewBox="-52 -52 104 104" aria-hidden="true">
    <HeroPortrait {...look} at={[0, 0]} r={52} />
  </svg>
)
