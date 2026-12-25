import { describe, expect, it } from 'vitest'
import type { Mode } from '@/features/heroes'
import { engine } from '../api/recommendations'
import { scoreParts } from './scoreParts'

const parts = (team: string[], mode: Mode, map: string | null = null, enemy: string[] = []) => {
  const r = engine.recommend(team, mode, map, enemy, enemy)
  return { score: r.score, list: scoreParts(r).map((p) => [p.label, p.bonus.points] as const) }
}
const team = ['johanna', 'jaina', 'malfurion']

describe('scoreParts', () => {
  it.each([
    ['Quick Match', parts(team, 'quick_match'), 'Synergies'],
    [
      'ranked with a map',
      parts(['johanna', 'jaina', 'malfurion', 'genji', 'tracer'], 'ranked', 'cursed-hollow'),
      'Carte',
    ],
    ['ranked with enemies', parts(team, 'ranked', 'cursed-hollow', ['chen', 'garrosh', 'tracer']), 'Contres'],
    ['two Healers on 3 lanes', parts([...team, 'uther'], 'ranked', 'cursed-hollow'), 'Double soigneur'],
  ])('adds up to the score: %s', (_, { score, list }, expected) => {
    expect(list.map(([label]) => label)).toContain(expected)
    expect(list.reduce((sum, [, points]) => sum + points, 0)).toBe(score)
  })

  it('keeps one order and leaves out what brings nothing', () => {
    const { list } = parts(team, 'quick_match')
    expect(list.map(([label]) => label)).toEqual(['Synergies', 'Rôles', 'Waveclear'])
  })
})
