import { describe, expect, it } from 'vitest'
import { stageOf } from './stage'

const ranked = { mode: 'ranked', map: 'cursed-hollow', first: false } as const

describe('stageOf', () => {
  it('asks for the map, then the initiative, then opens the draft', () => {
    expect(stageOf({ ...ranked, map: null, first: null }, false)).toBe('map')
    expect(stageOf({ ...ranked, first: null }, false)).toBe('initiative')
    expect(stageOf(ranked, false)).toBe('draft')
  })

  it('goes back to the map while it is edited', () => {
    expect(stageOf(ranked, true)).toBe('map')
  })

  it('has only the draft in Quick Match', () => {
    expect(stageOf({ mode: 'quick_match', map: null, first: null }, true)).toBe('draft')
  })
})
