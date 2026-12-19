import { describe, expect, it } from 'vitest'
import type { Hero } from './model'
import { voiceLine } from './voice'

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
  it('is silent without lines', () => {
    expect(voiceLine(hero('Xul'), [])).toBeUndefined()
  })
})
