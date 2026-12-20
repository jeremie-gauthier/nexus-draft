import { describe, expect, it } from 'vitest'
import { place } from './twins'

// Test score: the hero 'weak' is the one the team misses least.
const score = (team: string[]) => (team.includes('weak') ? 0 : 1)

describe('place', () => {
  it('places an ordinary hero alone', () => {
    expect(place(['', '', ''], 1, 'a', score)).toEqual(['', 'a', ''])
  })

  it('brings the other twin into the first empty slot', () => {
    expect(place(['a', '', ''], 2, 'cho', score)).toEqual(['a', 'gall', 'cho'])
    expect(place(['', 'a', ''], 0, 'gall', score)).toEqual(['gall', 'a', 'cho'])
  })

  it('in a full team, puts the other twin in place of the hero missed least', () => {
    expect(place(['a', 'weak', 'b'], 0, 'cho', score)).toEqual(['cho', 'gall', 'b'])
  })

  it('removes both twins together', () => {
    expect(place(['cho', 'a', 'gall'], 0, '', score)).toEqual(['', 'a', ''])
    expect(place(['cho', 'a', 'gall'], 2, 'b', score)).toEqual(['', 'a', 'b'])
  })

  it('keeps the pair when one twin replaces the other', () => {
    expect(place(['cho', 'a', ''], 0, 'gall', score)).toEqual(['gall', 'a', 'cho'])
  })
})
