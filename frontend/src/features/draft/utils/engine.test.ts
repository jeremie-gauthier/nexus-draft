import { describe, expect, it } from 'vitest'
import { bestCover, createEngine } from './engine'
import type { Hero, Mode, Role, Tier } from '@/features/heroes'
import { hotsData } from '@/features/heroes'
import type { Recommendation } from '../types/model'

const ranked = (
  slug: string,
  tier: Tier | null,
  map_score: number,
  role: Role = 'Ranged Assassin',
  maps: Hero['maps'] = undefined,
  waveclear = false,
): Hero => ({
  slug,
  name: slug.toUpperCase(),
  map_score,
  maps,
  waveclear,
  ranks: tier ? Object.fromEntries((['quick_match', 'ranked'] as Mode[]).map((m) => [m, { tier, roles: [role] }])) : {},
})

const multi = (slug: string, roles: Role[]): Hero => ({
  ...ranked(slug, 'B', 0),
  ranks: { ranked: { tier: 'B', roles } },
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
  counters: [],
})

// Ranked points: Tank and Offlaner tie at 2.
const cover = (...heroes: Role[][]) => bestCover(heroes, [2, 2, 2, 3])
const bits = (n: number) => n.toString(2).replaceAll('0', '').length
const qm = (team: string[]) => engine.recommend(team, 'quick_match')
const swap = (r: Recommendation, slug: string) => r.swaps.find((s) => s.replace === slug)!
const slugs = (r: Recommendation, slug: string | null) =>
  r.swaps.find((s) => s.replace === slug)!.candidates.map((c) => c.slug)

describe('contributions', () => {
  it('tells what the team would lose without each hero', () => {
    const brought = engine.contributions(['a', 'b', 's'], 'quick_match')
    // a and b share a mutual synergy; s only brings its S tier. All three are Ranged Assassins: none is alone to cover the role.
    expect(Object.values(brought).map((c) => [c?.slug, c?.synergy_gain, c?.tier_gain, c?.role_gain, c?.gain])).toEqual([
      ['a', 2, 0, 0, 2],
      ['b', 2, 0, 0, 2],
      ['s', 0, 2, 0, 2],
    ])
    // Alone, a hero is the one covering its role.
    expect(engine.contributions(['h'], 'quick_match').h?.role_gain).toBe(2)
  })
})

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
    // h fills the missing Healer (+2 in Quick Match) with a synergy (h->c); f and s are S tier without one.
    const r = qm(['c', 'x'])
    expect(swap(r, 'x').candidates.map((c) => [c.slug, c.role_gain, c.gain])).toEqual([
      ['h', 2, 3],
      ['f', 0, 2],
      ['s', 0, 2],
    ])
  })

  it('weighs roles by mode: halved in Quick Match, the Healer above the others', () => {
    expect(qm(['a', 'h']).role).toBe(1 + 2)
    expect(engine.recommend(['a', 'h'], 'ranked').role).toBe(2 + 3)
  })
})

describe('recommend: multi-role heroes', () => {
  const flexible = createEngine({
    heroes: [multi('t', ['Tank', 'Offlaner']), multi('o', ['Offlaner', 'Tank'])],
    synergies: [],
    counters: [],
  })
  const roles = (team: string[]) => {
    const r = flexible.recommend(team, 'ranked')
    return [r.role, r.missing_roles]
  }

  it('reports the main role as covered', () => {
    expect(roles(['t'])).toEqual([2, ['Offlaner/Bruiser', 'Ranged Assassin', 'Healer']])
    expect(roles(['o'])).toEqual([2, ['Tank', 'Ranged Assassin', 'Healer']])
    expect(roles(['t', 'o'])).toEqual([4, ['Ranged Assassin', 'Healer']])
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
    counters: [],
  })
  const suggested = (team: string[], mode: Mode = 'quick_match', taken: string[] = []) =>
    varied.recommend(team, mode, null, taken).swaps[0].candidates.map((c) => c.slug)

  it('puts heroes filling a missing role first, one per role', () => {
    // t (+2) comes before f (+3, the best gain) because it fills the missing Tank; u is a second Tank.
    expect(suggested(['a'])).toEqual(['g', 't', 'f'])
  })

  it('replaces a banned or enemy hero with the next of its role', () => {
    // t is taken by the other team: u, the other Tank, fills its place.
    expect(suggested(['a'], 'quick_match', ['t'])).toEqual(['g', 'u', 'f'])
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
  const strong = { stronger: ['dragon-shire'], weaker: [] }
  const weak = { stronger: [], weaker: ['dragon-shire'] }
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
    counters: [],
  })
  const order = (map: string | null) => onMap.options(['a'], null, 'ranked', map).map((c) => c.slug)

  it('ranks by gain, the map counting as much as a one-way synergy', () => {
    // Every Tank fills the role (+2). p (+1 map, +1 synergy), w (+2 tier, +1 synergy, -1 map) and n (+2 tier)
    // tie at 4: the synergy breaks it, then the name. r and q tie at 3, z (-1) comes last.
    expect(order('dragon-shire')).toEqual(['p', 'w', 'n', 'r', 'q', 'z'])
  })

  it('runs the same rules without a map', () => {
    expect(order(null)).toEqual(['w', 'n', 'p', 'r', 'q', 'z'])
  })

  it('counts the map in the team score', () => {
    const r = onMap.recommend(['a', 'p'], 'ranked', 'dragon-shire')
    // 1 synergy + 2 roles (Ranged Assassin and Tank, 2 each) + 1 map.
    expect([r.map, r.score]).toEqual([1, 1 + 4 + 1])
    expect(onMap.recommend(['a', 'p'], 'ranked').map).toBe(0)
  })
})

describe('recommend: waveclear', () => {
  const waves = createEngine({
    heroes: ['a', 'b', 'c']
      .map((s) => ranked(s, 'B', 0, 'Ranged Assassin', undefined, true))
      .concat(ranked('n', 'B', 0)),
    synergies: [],
    counters: [],
  })
  const options = (team: string[]) =>
    Object.fromEntries(waves.options(team, null, 'quick_match').map((c) => [c.slug, c.waveclear_gain]))

  it('counts 1 point per waveclear hero, up to 2', () => {
    expect(waves.recommend(['n'], 'quick_match').waveclear).toBe(0)
    expect(waves.recommend(['a', 'n'], 'quick_match').waveclear).toBe(1)
    expect(waves.recommend(['a', 'b', 'c'], 'quick_match').waveclear).toBe(2)
    expect(options(['a'])).toEqual({ b: 1, c: 1, n: 0 })
    expect(options(['a', 'b'])).toEqual({ c: 0, n: 0 })
  })
})

describe('recommend: double Healer', () => {
  const healers = createEngine({
    heroes: [ranked('a', 'B', 0), ranked('h', 'B', 0, 'Healer'), ranked('k', 'B', 0, 'Healer')],
    synergies: [],
    counters: [],
  })
  const penalty = (map: string | null) => healers.recommend(['a', 'h', 'k'], 'ranked', map).double_healer

  it('penalizes two Healers on a 3-lane map only', () => {
    expect(penalty('dragon-shire')).toBe(-3)
    expect(penalty('haunted-mines')).toBe(0)
    expect(penalty(null)).toBe(0)
    expect(healers.recommend(['a', 'h'], 'ranked', 'dragon-shire').double_healer).toBe(0)
  })

  it('counts it in the gain of a second Healer', () => {
    const k = healers.options(['a', 'h'], null, 'ranked', 'dragon-shire').find((c) => c.slug === 'k')!
    expect([k.double_healer_gain, k.gain]).toEqual([-3, -3])
  })
})

describe('bestCover', () => {
  it('lets a multi-role hero fill one role only', () => {
    expect(bits(bestCover([['Tank', 'Healer']]))).toBe(1)
    expect(bits(bestCover([['Tank'], ['Tank', 'Healer']]))).toBe(2)
  })

  it('prefers the role worth the most points', () => {
    // Required roles: Tank, Offlaner/Bruiser, Ranged Assassin, Healer.
    expect(bestCover([['Tank', 'Healer']], [1, 1, 1, 2])).toBe(0b1000)
  })

  const tank: Role[] = ['Tank', 'Offlaner']
  const offlaner: Role[] = ['Offlaner', 'Tank']
  const varian: Role[] = ['Tank', 'Melee Assassin', 'Offlaner']

  it('gives a hero its main role when points tie', () => {
    expect(cover(tank)).toBe(0b0001)
    expect(cover(varian)).toBe(0b0001)
    expect(cover(offlaner)).toBe(0b0010)
  })

  it('leaves the main role when that covers more points', () => {
    for (const team of [
      [tank, offlaner],
      [tank, tank],
      [offlaner, offlaner],
      [varian, tank],
      [tank, ['Tank']],
      [offlaner, ['Offlaner']],
    ] satisfies Role[][][]) {
      expect(cover(...team)).toBe(0b0011)
      expect(cover(...team.toReversed())).toBe(0b0011)
    }
    // The Healer is worth 3: a main Tank who can heal does so.
    expect(cover(['Tank', 'Healer'])).toBe(0b1000)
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

describe('bans', () => {
  const strongOn = { stronger: ['cursed-hollow'], weaker: [] }
  const threats = createEngine({
    heroes: [
      ranked('mine', 'B', 0),
      ranked('plan', 'B', 0),
      ranked('foe', 'B', 0, 'Tank'),
      ranked('tank', 'S', 0, 'Tank'),
      ranked('top', 'S', 0, 'Healer'),
      ranked('map', 'B', 0, 'Healer', strongOn),
      ranked('nemesis', 'B', 0),
      ranked('rival', 'B', 0),
      ranked('friend', 'B', 0, 'Healer'),
      ranked('plain', 'B', 5),
    ],
    synergies: [
      ['friend', 'foe'],
      ['foe', 'friend'],
    ],
    counters: [
      ['mine', 'nemesis'],
      ['plan', 'rival'],
      ['plan', 'mine'],
    ],
  })
  const draft = { confirmed: ['mine'], intents: ['plan'], enemy: ['foe'], taken: ['foe'], mode: 'ranked' as Mode }
  const advice = threats.bans({ ...draft, map: 'cursed-hollow' })
  const score = Object.fromEntries(advice.all.map((b) => [b.slug, b.score]))

  it('adds tier, map, counters of your team and synergies with the enemy', () => {
    expect(score).toEqual({ tank: 2, top: 2, nemesis: 2, friend: 2, map: 1, rival: 1, plain: 0 })
    expect(advice.all.find((b) => b.slug === 'nemesis')?.counters).toEqual(['mine'])
    expect(advice.all.find((b) => b.slug === 'friend')?.partners).toEqual(['foe'])
  })

  it('suggests 3 heroes that still fit the enemy team, the most feared first', () => {
    // tank would be their second Tank; nemesis is a counter in one guide, top and friend in none.
    expect(advice.top.map((b) => b.slug)).toEqual(['nemesis', 'friend', 'top'])
  })

  it('puts the counter of the whole team first with the real guides, and leaves out heroes out of reach', () => {
    const real = createEngine(hotsData)
    const confirmed = ['illidan', 'rehgar', 'johanna']
    const enemy = ['falstad', 'blaze']
    const { all, top } = real.bans({
      confirmed,
      intents: [],
      enemy,
      taken: [...enemy, 'yrel'],
      mode: 'ranked',
      map: 'cursed-hollow',
    })
    expect(top[0]).toMatchObject({ slug: 'varian', score: 7, counters: confirmed })
    expect(all.filter((b) => [...confirmed, ...enemy, 'yrel'].includes(b.slug))).toEqual([])
  })
})

describe('recommend: enemy picks', () => {
  const duel = createEngine({
    heroes: [
      ranked('a', 'B', 0),
      ranked('killer', 'B', 0, 'Tank'),
      ranked('prey', 'B', 0, 'Tank'),
      ranked('even', 'B', 0, 'Tank'),
      ranked('foe', 'B', 0),
      ranked('other', 'B', 0),
    ],
    synergies: [],
    counters: [
      ['foe', 'killer'],
      ['prey', 'foe'],
      ['even', 'foe'],
      ['foe', 'even'],
    ],
  })
  const gains = (enemy: string[], replace: string | null = null) =>
    Object.fromEntries(
      duel
        .options(replace ? ['a', replace] : ['a'], replace, 'ranked', null, enemy)
        .map((c) => [c.slug, c.matchup_gain]),
    )
  const against = (enemy: string[]) => duel.recommend(['a', 'prey'], 'ranked', null, enemy, enemy)

  it('rewards the counters of an enemy pick and penalizes its preys', () => {
    expect(gains(['foe'])).toMatchObject({ killer: 2, prey: -2, even: 0, other: 0 })
    expect(gains(['other'])).toMatchObject({ killer: 0, prey: 0 })
  })

  it('counts leaving a bad matchup as a gain', () => {
    expect(gains(['foe'], 'prey')).toMatchObject({ killer: 4, even: 2 })
  })

  it('counts in the team score and orders the suggestions', () => {
    expect([against(['foe']).matchup, against([]).matchup]).toEqual([-2, 0])
    expect(against(['foe']).score).toBe(against([]).score - 2)
    expect(swap(against([]), 'prey').candidates).toEqual([])
    const best = swap(against(['foe']), 'prey').candidates
    expect(best.map((c) => [c.slug, c.gain])).toEqual([
      ['killer', 4],
      ['even', 2],
    ])
    expect(best[0].beats).toEqual(['foe'])
  })
})
