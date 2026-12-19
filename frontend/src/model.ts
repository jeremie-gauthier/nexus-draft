// Data model shared by the engine and the UI.
export const MODES = {
  quick_match: 'Partie rapide',
  master: 'Master',
  general: 'Général',
  aram: 'ARAM',
} as const
export type Mode = keyof typeof MODES

export type Rank = { tier: string; roles: string[] }

export type Hero = {
  slug: string
  name: string
  map_score: number
  ranks: Partial<Record<Mode, Rank>>
  /** Synergy advice in the hero's own voice, one line per guide paragraph. */
  voice?: string[]
  /** The first voice line is recorded, at public/voices/<slug>.mp3. */
  audio?: boolean
}

export type Link = { a: string; b: string; mutual: boolean }

export type Candidate = {
  slug: string
  name: string
  tier: string | null
  gain: number
  synergy_gain: number
  tier_gain: number
  role_gain: number
  map_score: number
  partners: string[]
}

export type Swap = { replace: string | null; candidates: Candidate[] }

export type Recommendation = {
  score: number
  synergy: number
  tier: number
  role: number
  missing_roles: string[]
  links: Link[]
  swaps: Swap[]
}

export const TEAM_SIZE = 5

/** The dataset the app ships with (src/data/hots.json, from scripts/build-data.ts). */
export type HotsData = {
  heroes: Hero[]
  /** [hero, partner]: hero's guide lists partner as a synergy. */
  synergies: [string, string][]
}
