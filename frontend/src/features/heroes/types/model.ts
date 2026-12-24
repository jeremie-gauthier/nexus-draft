// Data model shared by the engine and the UI.
export const MODES = {
  quick_match: 'Partie rapide',
  ranked: 'Classée',
} as const
export type Mode = keyof typeof MODES

/** Every role of the tier lists, in display order; a mode uses either Offlaner or Bruiser. */
export const ROLES = ['Tank', 'Bruiser', 'Offlaner', 'Healer', 'Support', 'Ranged Assassin', 'Melee Assassin'] as const
export type Role = (typeof ROLES)[number]

/** Best first. */
export const TIERS = ['S', 'A', 'B', 'C', 'D'] as const
export type Tier = (typeof TIERS)[number]

export type Rank = { tier: Tier; roles: Role[] }

export type Hero = {
  slug: string
  name: string
  /** Its English name, when the French one differs: still searchable, and the name of its cloned voice. */
  name_en?: string
  map_score: number
  ranks: Partial<Record<Mode, Rank>>
  /** The hero's guide rates its waveclear good. */
  waveclear?: boolean
  /** Slugs of the maps where the hero's guide rates it stronger or weaker. */
  maps?: { stronger: string[]; weaker: string[] }
  /** Synergy advice in the hero's own voice, one line per guide paragraph. */
  voice?: string[]
  /** The first voice line is recorded, at public/voices/<slug>.mp3. */
  audio?: boolean
}

/** The dataset the app ships with (src/features/heroes/api/hots.json, from scripts/build-data.ts). */
export type HotsData = {
  heroes: Hero[]
  /** [hero, partner]: hero's guide lists partner as a synergy. */
  synergies: [string, string][]
  /** [hero, counter]: hero's guide lists counter as strong against it. */
  counters: [string, string][]
}
