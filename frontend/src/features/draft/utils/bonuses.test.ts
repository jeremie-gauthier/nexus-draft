import { expect, it } from 'vitest'
import { hotsData } from '@/features/heroes'
import { banBonuses, pickBonuses, type Bonus } from './bonuses'
import { createEngine } from './engine'

const engine = createEngine(hotsData)
const enemy = ['illidan', 'falstad']
const total = (bonuses: Bonus[]) => bonuses.reduce((sum, b) => sum + b.points, 0)

it('adds up to the gain of every hero, on an empty slot or in place of another', () => {
  const team = ['johanna', 'jaina', 'uther']
  for (const replace of [null, 'uther'])
    for (const c of engine.options(team, replace, 'general', 'cursed-hollow', enemy))
      expect([c.slug, total(pickBonuses(c))]).toEqual([c.slug, c.gain])
})

it('adds up to the score of every ban, intents included', () => {
  const draft = { confirmed: ['johanna'], intents: ['jaina', 'uther'], enemy, taken: enemy }
  for (const b of engine.bans({ ...draft, mode: 'general', map: 'cursed-hollow' }).all)
    expect([b.slug, total(banBonuses(b))]).toEqual([b.slug, b.score])
})

it('names the role filled and the heroes behind a bonus', () => {
  const options = engine.options(['johanna'], null, 'general', 'cursed-hollow', ['illidan'])
  const brightwing = pickBonuses(options.find((c) => c.slug === 'brightwing')!)
  expect(brightwing).toContainEqual({ kind: 'role', points: 3, label: 'Healer' })
  // Johanna may play Tank or Offlaner: next to her, Sonya is still the Offlaner.
  expect(pickBonuses(options.find((c) => c.slug === 'sonya')!)).toContainEqual({
    kind: 'role',
    points: 2,
    label: 'Offlaner',
  })
  expect(brightwing).toContainEqual({ kind: 'counter', points: 2, who: ['illidan'] })
})
