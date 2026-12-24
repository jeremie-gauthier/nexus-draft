import { heroBySlug, waveclearLabel, type Hero } from '@/features/heroes'
import { hasImmersiveText, hasVoiceAudio } from '@/features/hero-voice'
import { mapVerdict, verdictLabel } from '@/features/maps'
import { signed } from '@/shared/utils/format'
import type { Candidate } from '../types/model'
import { matchupLabel } from './matchupLabel'

// Accessible texts of a team slot, the same in TeamGraph and TeamList.

/** « Remplacer Jaina par Sonya, gain +3, fort sur cette carte, bon waveclear, contre Illidan ». */
export const suggestionLabel = (c: Candidate, replaced: Hero | null, map: string | null) => {
  const hero = heroBySlug[c.slug]
  const action = replaced ? `Remplacer ${replaced.name} par ${c.name}` : `Ajouter ${c.name}`
  return `${action}, gain ${signed(c.gain)}${verdictLabel(mapVerdict(hero, map))}${waveclearLabel(hero)}${matchupLabel(c)}`
}

/** Keyboard shortcut of a slot; none when its hero has nothing to say. */
export const voiceHint = (hero: Hero | null) =>
  hero && hasImmersiveText(hero) ? `Appuyer sur E pour ${hasVoiceAudio(hero) ? 'écouter' : 'lire'}` : undefined

export const voiceLabel = (hero: Hero, listening: boolean) =>
  listening ? `Arrêter ${hero.name}` : `${hasVoiceAudio(hero) ? 'Écouter' : 'Lire'} ${hero.name}`

export const removeLabel = (hero: Hero) => `Retirer ${hero.name}`
