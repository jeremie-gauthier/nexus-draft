import { describe, expect, it } from 'vitest'
import { bestCover, createEngine } from './engine'
import type { Hero, Mode } from '@/features/heroes'
import type { Recommendation } from '../types/model'

const ranked = (
  slug: string,
  tier: string | null,
  map_score: number,
  role = 'Ranged Assassin',
  maps: Hero['maps'] = undefined,
): Hero => ({
  slug,
  name: slug.toUpperCase(),
  map_score,
  maps,
  ranks: tier
    ? Object.fromEntries((['quick_match', 'general'] as Mode[]).map((m) => [m, { tier, roles: [role] }]))
    : {},
})

const engine = createEngine({
  heroes: [
    ranked('a', 'B', 0),
    ranked('b', 'B', 0),
    ranked('c', 'B', 0),
    ranked('d', 'D', 0),
    ranked('e', 'B', 2),
    ranked('f', 'S', 0),
    ranked('x', null, 0),
    ranked('s', 'S', 0),
    ranked('h', 'B', 0, 'Healer'),
  ],
  synergies: [
    ['a', 'b'],
    ['b', 'a'],
    ['c', 'a'],
    ['d', 'a'],
    ['d', 'b'],
    ['e', 'a'],
    ['f', 'a'],
    ['h', 'c'],
  ],
})

const bits = (n: number) => n.toString(2).replaceAll('0', '').length
const qm = (team: string[]) => engine.recommend(team, 'quick_match')
const swap = (r: Recommendation, slug: string) => r.swaps.find((s) => s.replace === slug)!
const slugs = (r: Recommendation, slug: string | null) =>
  r.swaps.find((s) => s.replace === slug)!.candidates.map((c) => c.slug)

describe('recommend', () => {
  it('scores synergy and tier', () => {
    const r = qm(['a', 'b', 's'])
    // a, b, s are all Ranged Assassins: 1 required role covered.
    expect([r.synergy, r.tier, r.role, r.score]).toEqual([2, 2, 1, 5])
    expect(r.missing_roles).toEqual(['Tank', 'Offlaner/Bruiser', 'Healer'])
    expect(r.links).toEqual([{ a: 'a', b: 'b', mutual: true }])
  })

  it('reorders candidates by tier', () => {
    const r = qm(['a', 'x'])
    // h fills the missing Healer first; then f: 1 synergy + S (+2) = 3 beats b: 2 synergies.
    expect(slugs(r, 'x')).toEqual(['h', 'f', 'b'])
    const f = swap(r, 'x').candidates.find((c) => c.slug === 'f')!
    expect([f.synergy_gain, f.tier_gain]).toEqual([1, 2])
  })

  it('suggests a hero without synergy when it improves the team', () => {
    // h has no synergy with a or b but fills the Healer role; c, e, s would be a third Ranged Assassin.
    expect(slugs(qm(['a', 'b', 'x']), 'x')).toEqual(['h'])
  })

  it('offers to fill an empty slot first', () => {
    const r = qm(['a'])
    expect(r.swaps[0].replace).toBeNull()
    expect(slugs(r, null)).toEqual(['h', 'f', 'b'])
  })

  it('keeps a hero nobody beats', () => {
    // a brings 2 synergy points with b; d (d->b, D tier) would bring 1 - 2 = -3 net.
    expect(swap(qm(['a', 'b', 'x']), 'a').candidates).toEqual([])
  })

  it('rejects invalid teams', () => {
    expect(() => qm([])).toThrow('at least 1 hero')
    expect(() => qm(['a', 'a'])).toThrow('duplicate hero')
    expect(() => qm(['zzz'])).toThrow('unknown hero: zzz')
    expect(() => qm(['a', 'b', 'c', 'd', 'e', 'x'])).toThrow('at most 5 heroes')
  })

  it('points a one-way link from the guide that lists it', () => {
    // c's guide lists a, not the other way round.
    expect(qm(['a', 'c']).links).toEqual([{ a: 'c', b: 'a', mutual: false }])
  })

  it('counts a missing role', () => {
    // c's partners: a (c->a) and h (h->c, Healer filling a missing role); f (S, no synergy) comes last.
    const r = qm(['c', 'x'])
    expect(swap(r, 'x').candidates.map((c) => [c.slug, c.role_gain, c.gain])).toEqual([
      ['h', 1, 2],
      ['a', 0, 1],
      ['f', 0, 2],
    ])
  })
})

describe('recommend: role variety', () => {
  // Around a (Ranged Assassin): b, f (S) and e (map_score) are Ranged Assassins too,
  // t and u are Tanks and g a Bruiser, all with a synergy.
  const varied = createEngine({
    heroes: [
      ranked('a', 'B', 0),
      ranked('b', 'B', 0),
      ranked('f', 'S', 0),
      ranked('e', 'A', 2),
      ranked('t', 'B', 0, 'Tank'),
      ranked('u', 'B', 0, 'Tank'),
      ranked('g', 'A', 0, 'Bruiser'),
    ],
    synergies: [
      ['f', 'a'],
      ['e', 'a'],
      ['t', 'a'],
      ['g', 'a'],
      ['u', 'a'],
    ],
  })
  const suggested = (team: string[], mode: Mode = 'quick_match') =>
    varied.recommend(team, mode).swaps[0].candidates.map((c) => c.slug)

  it('puts heroes filling a missing role first, one per role', () => {
    // t (+2) comes before f (+3, the best gain) because it fills the missing Tank; u is a second Tank.
    expect(suggested(['a'])).toEqual(['g', 't', 'f'])
  })

  it('caps the roles: one Tank, and a single flex role doubled', () => {
    // f or e would be a third Ranged Assassin; t and u are alternatives for the one Tank place.
    expect(suggested(['a', 'b'])).toEqual(['g', 't', 'u'])
    // With two Tanks, an empty slot gets nothing; the second Tank is offered a replacement, never a Tank.
    const r = varied.recommend(['a', 't', 'u'], 'quick_match')
    expect(r.swaps[0].candidates).toEqual([])
    expect(r.swaps.find((s) => s.replace === 'u')!.candidates.map((c) => c.slug)).toEqual(['g', 'f', 'e'])
  })
})

describe('recommend: map', () => {
  // Around a (Ranged Assassin), on Dragon Shire, five Tanks: strong with a synergy (p), strong alone (q),
  // a synergy on a neutral map (r), S tier but weak with a synergy (w), S tier neutral alone (n), weak alone (z).
  const strong = { stronger: ['Dragon Shire'], weaker: [] }
  const weak = { stronger: [], weaker: ['Dragon Shire'] }
  const onMap = createEngine({
    heroes: [
      ranked('a', 'B', 0),
      ranked('p', 'B', 0, 'Tank', strong),
      ranked('q', 'B', 0, 'Tank', strong),
      ranked('r', 'B', 0, 'Tank'),
      ranked('w', 'S', 0, 'Tank', weak),
      ranked('n', 'S', 0, 'Tank'),
      ranked('z', 'B', 0, 'Tank', weak),
    ],
    synergies: [
      ['p', 'a'],
      ['r', 'a'],
      ['w', 'a'],
    ],
  })
  const order = (map: string | null) => onMap.options(['a'], null, 'general', map).map((c) => c.slug)

  it('ranks strong with a synergy, strong alone, a synergy, then the rest by gain', () => {
    // n (S, +2) beats w: w's synergy (+1) does not make up for its weakness (-2).
    expect(order('dragon-shire')).toEqual(['p', 'q', 'r', 'n', 'w', 'z'])
  })

  it('runs the same rules without a map: synergy first', () => {
    expect(order(null)).toEqual(['w', 'p', 'r', 'n', 'q', 'z'])
  })

  it('counts the map in the team score', () => {
    const r = onMap.recommend(['a', 'p'], 'general', 'dragon-shire')
    expect([r.map, r.score]).toEqual([2, 1 + 2 + 2])
    expect(onMap.recommend(['a', 'p'], 'general').map).toBe(0)
  })
})

describe('bestCover', () => {
  it('lets a multi-role hero fill one role only', () => {
    expect(bits(bestCover([['Tank', 'Healer']]))).toBe(1)
    expect(bits(bestCover([['Tank'], ['Tank', 'Healer']]))).toBe(2)
  })
})

describe('options', () => {
  it('lists every hero outside the team', () => {
    const all = engine.options(['a', 'b'], 'b', 'quick_match')
    // 9 heroes minus the team; s has no synergy but is still listed (the picker shows everything).
    expect(all).toHaveLength(7)
    const s = all.find((c) => c.slug === 's')!
    expect(s.partners).toEqual([])
    // b brought 2 synergy points with a: replacing it by s loses them but gains S tier.
    expect([s.synergy_gain, s.tier_gain]).toEqual([-2, 2])
  })

  it('accepts an empty team but not a full one', () => {
    expect(engine.options([], null, 'quick_match')[0].slug).toBe('f')
    expect(() => engine.options(['a', 'b', 'c', 'd', 'e'], null, 'quick_match')).toThrow('team is full')
    expect(() => engine.options(['a'], 'b', 'quick_match')).toThrow('b is not in the team')
  })
})
