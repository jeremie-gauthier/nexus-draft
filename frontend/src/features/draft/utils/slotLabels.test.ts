import { expect, it } from 'vitest'
import { heroBySlug, hotsData, type Hero } from '@/features/heroes'
import type { Candidate } from '../types/model'
import { removeLabel, suggestionLabel, voiceHint, voiceLabel } from './slotLabels'

const { jaina, illidan, valla } = heroBySlug
// Picked by property: the guides may re-rate any hero.
const strong = hotsData.heroes.find((h) => h.waveclear && h.maps?.stronger.length)!
const weak = hotsData.heroes.find((h) => !h.waveclear && h.maps?.weaker.length)!
/** Only the fields a label reads. */
const candidate = ({ slug, name }: Hero, gain: number, beats: string[] = [], fears: string[] = []) =>
  ({ slug, name, gain, beats, fears }) as Candidate
const recorded = { ...jaina, voice: ['Texte'], audio: true }
const written = { ...jaina, voice: ['Texte'], audio: undefined }
const silent = { ...jaina, voice: undefined, audio: undefined }

it('says what a suggestion does, its gain and its reasons', () => {
  expect(suggestionLabel(candidate(weak, 0), null, null)).toBe(`Ajouter ${weak.name}, gain 0`)
  expect(suggestionLabel(candidate(strong, 3, ['illidan'], ['valla']), jaina, strong.maps!.stronger[0])).toBe(
    `Remplacer ${jaina.name} par ${strong.name}, gain +3, fort sur cette carte, bon waveclear, contre ${illidan.name}, craint ${valla.name}`,
  )
  expect(suggestionLabel(candidate(weak, -2), null, weak.maps!.weaker[0])).toBe(
    `Ajouter ${weak.name}, gain −2, faible sur cette carte`,
  )
})

it('gives the voice shortcut only to a hero with a text', () => {
  expect(voiceHint(recorded)).toBe('Appuyer sur E pour écouter')
  expect(voiceHint(written)).toBe('Appuyer sur E pour lire')
  expect(voiceHint(silent)).toBeUndefined()
  expect(voiceHint(null)).toBeUndefined()
})

it('names what the voice button does', () => {
  expect(voiceLabel(recorded, false)).toBe('Écouter Jaina')
  expect(voiceLabel(written, false)).toBe('Lire Jaina')
  expect(voiceLabel(recorded, true)).toBe('Arrêter Jaina')
})

it('names the hero to remove', () => {
  expect(removeLabel(jaina)).toBe('Retirer Jaina')
})
