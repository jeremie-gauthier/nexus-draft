import { describe, expect, it } from 'vitest'
import type { Hero } from '@/features/heroes'
import {
  hasImmersiveText,
  hasVoiceAudio,
  isSpeaking,
  shouldDismissOnKey,
  spokenWordCount,
  voiceLine,
  voiceWords,
} from './voice'

const hero = (name: string, voice?: string[]): Hero => ({ slug: name, name, map_score: 0, ranks: {}, voice })

describe('voiceLine', () => {
  const dva = hero('D.Va', ['Boosters are fun.', 'Garrosh throws my Mech!'])

  it('prefers the line naming a teammate', () => {
    expect(voiceLine(dva, [dva, hero('Garrosh'), null])).toBe('Garrosh throws my Mech!')
  })
  it('falls back to the first line', () => {
    expect(voiceLine(dva, [dva, hero('Uther')])).toBe('Boosters are fun.')
  })
  it('says the recorded line, so the text matches the audio', () => {
    expect(voiceLine({ ...dva, audio: true }, [dva, hero('Garrosh')])).toBe('Boosters are fun.')
  })
  it('uses English text even if stale French metadata is present', () => {
    const bilingual = {
      ...dva,
      audio: true,
      audio_fr: true,
      voice_fr: ['Les boosters, c’est parti.'],
    } as Hero & { audio_fr: boolean; voice_fr: string[] }
    expect(voiceLine(bilingual, [dva, hero('Garrosh')])).toBe('Boosters are fun.')
  })
  it('is silent without lines', () => {
    expect(voiceLine(hero('Xul'), [])).toBeUndefined()
  })
})

describe('voice availability', () => {
  it('exposes immersive text without audio', () => {
    const textOnly = hero('Xul', ['Read me'])
    expect(hasImmersiveText(textOnly)).toBe(true)
    expect(hasVoiceAudio(textOnly)).toBe(false)
  })

  it('requires matching text for audio playback', () => {
    expect(hasVoiceAudio({ ...hero('Xul'), audio: true })).toBe(false)
    expect(hasVoiceAudio({ ...hero('Xul', ['Read me']), audio: true })).toBe(true)
  })
})

describe('isSpeaking', () => {
  const jaina = hero('Jaina')
  const varian = hero('Varian')

  it('identifies the hero whose recorded voice is playing', () => {
    expect(isSpeaking(true, jaina, jaina)).toBe(true)
  })
  it('does not identify another hero', () => {
    expect(isSpeaking(true, jaina, varian)).toBe(false)
  })
  it('stops when the audio ends', () => {
    expect(isSpeaking(false, jaina, jaina)).toBe(false)
  })
  it('is false without a current speaker', () => {
    expect(isSpeaking(true, null, jaina)).toBe(false)
  })
  it('is false without a portrait', () => {
    expect(isSpeaking(true, jaina, null)).toBe(false)
  })
})

describe('voiceWords', () => {
  it('keeps each word and its character offset', () => {
    expect(voiceWords('I bind them')).toEqual([
      { text: 'I', start: 0 },
      { text: 'bind', start: 2 },
      { text: 'them', start: 7 },
    ])
  })
  it('returns no words for an empty line', () => {
    expect(voiceWords('')).toEqual([])
  })
})

describe('spokenWordCount', () => {
  const words = voiceWords('I bind them')

  it('lights the first word at the start', () => {
    expect(spokenWordCount(words, 11, 0)).toBe(1)
  })
  it('lights the words reached halfway through', () => {
    expect(spokenWordCount(words, 11, 0.5)).toBe(2)
  })
  it('lights every word at the end', () => {
    expect(spokenWordCount(words, 11, 1)).toBe(3)
  })
  it('clamps negative progress to the start', () => {
    expect(spokenWordCount(words, 11, -1)).toBe(1)
  })
  it('clamps excessive progress to the end', () => {
    expect(spokenWordCount(words, 11, 2)).toBe(3)
  })
  it('treats invalid progress as the start', () => {
    expect(spokenWordCount(words, 11, Number.NaN)).toBe(1)
  })
  it('handles an empty line', () => {
    expect(spokenWordCount([], 0, 1)).toBe(0)
  })
})

describe('shouldDismissOnKey', () => {
  it('accepts Escape while a speaker is active', () => {
    expect(shouldDismissOnKey('Escape', true)).toBe(true)
  })
  it('ignores Escape without an active speaker', () => {
    expect(shouldDismissOnKey('Escape', false)).toBe(false)
  })
  it('ignores other keys', () => {
    expect(shouldDismissOnKey('e', true)).toBe(false)
  })
})
