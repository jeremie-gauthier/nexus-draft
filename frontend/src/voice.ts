import type { Hero } from './model'

/** What a hero says about their team: the recorded line if any, else the synergy line naming a teammate, else their first one. */
export const voiceLine = (hero: Hero, team: (Hero | null)[]): string | undefined =>
  hero.audio
    ? hero.voice?.[0]
    : (hero.voice?.find((line) => team.some((t) => t && t !== hero && line.includes(t.name))) ?? hero.voice?.[0])
