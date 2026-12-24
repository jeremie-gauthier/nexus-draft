import type { Role, Tier } from '@/features/heroes'
import type { BanCandidate, Candidate } from '../types/model'

/** One part of a hero's score. `label`: the tier or the role; `who`: the heroes behind a synergy or a counter. */
export type Bonus = { points: number; who?: string[] } & (
  | { kind: 'role'; label: Role }
  | { kind: 'tier'; label: Tier | null }
  | { kind: 'waveclear' | 'map' | 'synergy' | 'counter'; label?: undefined }
)

const scoring = (bonuses: Bonus[]) => bonuses.filter((b) => b.points)

/** What a hero's gain is made of: the points always add up to it. */
export const pickBonuses = (c: Candidate) =>
  scoring([
    // A second Healer, brought in or replaced, is a matter of roles too.
    { kind: 'role', points: c.role_gain + c.double_healer_gain, label: c.role ?? 'Healer' },
    { kind: 'waveclear', points: c.waveclear_gain },
    { kind: 'map', points: c.map_gain },
    { kind: 'tier', points: c.tier_gain, label: c.tier },
    // A loss comes from the replaced hero's bonds: the newcomer's partners are not to blame.
    { kind: 'synergy', points: c.synergy_gain, who: c.synergy_gain > 0 ? c.partners : [] },
    {
      kind: 'counter',
      points: c.matchup_gain,
      // Heroes that counter each other cancel out.
      who:
        c.matchup_gain > 0 ? c.beats.filter((e) => !c.fears.includes(e)) : c.fears.filter((e) => !c.beats.includes(e)),
    },
  ])

/** What a hero's threat is made of. */
export const banBonuses = (b: BanCandidate) =>
  scoring([
    { kind: 'map', points: b.map },
    { kind: 'tier', points: b.tier_gain, label: b.tier },
    { kind: 'synergy', points: b.synergy_gain, who: b.partners },
    { kind: 'counter', points: b.score - b.map - b.tier_gain - b.synergy_gain, who: b.counters },
  ])
