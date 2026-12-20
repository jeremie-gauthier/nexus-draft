import { describe, expect, it } from 'vitest'
import { voiceAudio } from './heroAssets'

describe('voiceAudio', () => {
  it('uses the English recording by default', () => {
    expect(voiceAudio('varian')).toBe('/voices/varian.mp3')
  })
})
