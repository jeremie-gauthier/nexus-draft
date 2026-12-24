import { describe, expect, it } from 'vitest'
import type { Candidate, Swap } from '../types/model'
import { landingSlot, slotSuggestions, targetSlot } from './slots'

const advice = (slug: string) => [{ slug } as Candidate]

describe('landingSlot', () => {
  it('is the clicked slot, else the first empty one', () => {
    expect(landingSlot(['jaina', '', ''], [], 2)).toBe(2)
    expect(landingSlot(['jaina', '', ''], [], 0)).toBe(0)
    expect(landingSlot(['jaina', '', ''], ['jaina'], null)).toBe(1)
  })

  it('is over the last intent in a full team', () => {
    expect(landingSlot(['jaina', 'uther', 'sonya'], ['jaina', 'uther'], null)).toBe(1)
  })

  it('is nowhere in a full team without intents', () => {
    expect(landingSlot(['jaina', 'uther', 'sonya'], [], null)).toBe(-1)
  })
})

describe('targetSlot', () => {
  it('is the landing slot on your pick', () => {
    expect(targetSlot({ ours: true, ban: false, slug: '' }, null, 3)).toBe(3)
  })

  it('is no slot for a ban or an enemy pick', () => {
    expect(targetSlot({ ours: true, ban: true, slug: '' }, 2, 3)).toBeNull()
    expect(targetSlot({ ours: false, ban: false, slug: '' }, 2, 3)).toBeNull()
  })

  it('is the clicked slot, if any, when the picker follows no turn', () => {
    expect(targetSlot(undefined, 2, 3)).toBe(2)
    expect(targetSlot(undefined, null, 3)).toBeNull()
  })
})

describe('slotSuggestions', () => {
  const swaps: Swap[] = [
    { replace: null, candidates: advice('uther') },
    { replace: 'jaina', candidates: advice('valla') },
  ]

  it('advises each hero and the first empty slot only', () => {
    expect(slotSuggestions(['', 'jaina', ''], swaps)).toEqual([advice('uther'), advice('valla'), []])
  })

  it('advises nothing for an empty team', () => {
    expect(slotSuggestions(['', ''], [])).toEqual([[], []])
  })
})
