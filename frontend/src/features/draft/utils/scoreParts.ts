import type { Recommendation } from '../types/model'
import type { Bonus } from './bonuses'

/** One line of the score's detail, with the bonus that pictures it. */
export type ScorePart = { label: string; bonus: Bonus }

/** What a team's score is made of: the points always add up to it. */
export const scoreParts = (r: Recommendation): ScorePart[] => {
  const parts: ScorePart[] = [
    { label: 'Synergies', bonus: { kind: 'synergy', points: r.synergy } },
    { label: 'Tiers', bonus: { kind: 'tier', points: r.tier, label: 'S' } },
    { label: 'Rôles', bonus: { kind: 'role', points: r.role, label: 'Tank' } },
    { label: 'Double soigneur', bonus: { kind: 'role', points: r.double_healer, label: 'Healer' } },
    { label: 'Waveclear', bonus: { kind: 'waveclear', points: r.waveclear } },
    { label: 'Carte', bonus: { kind: 'map', points: r.map } },
    { label: 'Contres', bonus: { kind: 'counter', points: r.matchup } },
  ]
  return parts.filter((p) => p.bonus.points)
}
