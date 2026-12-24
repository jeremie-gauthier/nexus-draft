import type { Role, Tier } from '@/features/heroes'

export type Link = { a: string; b: string; mutual: boolean }

export type Candidate = {
  slug: string
  name: string
  tier: Tier | null
  gain: number
  synergy_gain: number
  tier_gain: number
  role_gain: number
  map_gain: number
  waveclear_gain: number
  double_healer_gain: number
  matchup_gain: number
  map_score: number
  /** Which of its roles the team was missing; or, when the swap costs a role, the one the replaced hero filled. */
  role: Role | null
  partners: string[]
  /** Enemy picks it counters, and those that counter it. */
  beats: string[]
  fears: string[]
}

export type Swap = { replace: string | null; candidates: Candidate[] }

export type Recommendation = {
  score: number
  synergy: number
  tier: number
  role: number
  map: number
  waveclear: number
  /** Penalty for two Healers on a 3-lane map, 0 otherwise. */
  double_healer: number
  /** Enemy picks your team counters minus those countering it; 0 while the enemy is unknown. */
  matchup: number
  missing_roles: string[]
  links: Link[]
  swaps: Swap[]
}

/** A hero to deny the enemy, with what makes it a threat. */
export type BanCandidate = {
  slug: string
  tier: Tier | null
  score: number
  map: number
  tier_gain: number
  synergy_gain: number
  /** Heroes of your team it counters, the confirmed ones first. */
  counters: string[]
  /** Enemy picks it has a synergy with. */
  partners: string[]
}
/** Every hero worth a ban score, best first, and the few to suggest. */
export type BanAdvice = { all: BanCandidate[]; top: BanCandidate[] }

/** The ranked steps, in order. Quick Match has only the last. */
export type Stage = 'map' | 'initiative' | 'draft'

export const TEAM_SIZE = 5

/** A hero shown in a slot before being picked: from a bubble or from the picker. */
export type Preview = { slot: number; candidate: Candidate }
