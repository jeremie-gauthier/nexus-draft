import { describe, expect, it } from 'vitest'
import { hotsData } from '../api/hots'
import { voiceAudio } from './assets'

describe('portrait', () => {
  it('has the portrait of every hero in public/heroes', () => {
    const art = Object.keys(import.meta.glob('../../../../public/heroes/*.avif'))
    const missing = hotsData.heroes.filter((h) => !art.some((path) => path.endsWith(`/${h.slug}.avif`)))
    expect(missing).toEqual([])
  })
})

describe('voiceAudio', () => {
  it('uses the English recording by default', () => {
    expect(voiceAudio('varian')).toBe('/voices/varian.mp3')
  })
})
