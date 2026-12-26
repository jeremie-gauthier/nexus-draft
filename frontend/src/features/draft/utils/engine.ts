// Team scoring, swap and ban recommendations.
// Team score = synergy + tier + role + map + waveclear + double Healer + matchup points,
// for a given game mode and, when known, map and enemy picks.
import { gameRole, type Hero, type HotsData, type Mode, type Role, type Tier } from '@/features/heroes'
import { MAPS, mapVerdict } from '@/features/maps'
import {
  TEAM_SIZE,
  type BanAdvice,
  type BanCandidate,
  type Candidate,
  type Link,
  type Recommendation,
  type Swap,
} from '../types/model'
import { twinOf } from './twins'

const CANDIDATES_PER_SLOT = 3
const BANS_SUGGESTED = 3

/**
 * Icy Veins' well-rounded team: 1 Tank, 1 Offlaner, 1 Ranged Assassin, 1 Healer + 1 flex (any role).
 * Each is named by its game role: compare with `gameRole`.
 */
export const REQUIRED_ROLES: [label: string, role: Role][] = [
  ['Tank', 'Tank'],
  ['Offlaner/Bruiser', 'Bruiser'],
  ['Ranged Assassin', 'Ranged Assassin'],
  ['Healer', 'Healer'],
]

/** At most this many heroes per role (2 otherwise): the flex slot never takes a second Tank, Melee Assassin or Support. */
const ROLE_CAP: Partial<Record<Role, number>> = { Tank: 1, 'Melee Assassin': 1, Support: 1 }

export const REQUIRED_ROLE_LABELS = REQUIRED_ROLES.map(([label]) => label)

/** S=+2 … B=0 … D=-2: one tier step weighs as much as one synergy direction. */
const TIER_POINTS: Record<Tier, number> = { S: 2, A: 1, B: 0, C: -1, D: -2 }

/**
 * Points per required role covered, in REQUIRED_ROLES order: roles predict wins better than synergies or maps,
 * and a team without a Healer facing one falls to ~42% (Blizzard stats). Quick Match halves them: its matchmaker
 * already looks for a Tank and a Healer.
 */
const ROLE_POINTS: Record<Mode, number[]> = { ranked: [2, 2, 2, 3], quick_match: [1, 1, 1, 2] }

/** A hero its guide rates strong on the map weighs as much as a one-way synergy; weak, the opposite. */
const MAP_POINTS: Record<string, number> = { strong: 1, weak: -1 }

/** Experts want at least the Offlaner and one damage dealer clearing waves: 1 point per waveclear hero, up to 2. */
export const WAVECLEAR_NEEDED = 2

/**
 * Two Healers on a 3-lane map: one of them, or the main damage dealer, must then hold a lane alone
 * ("double support is pretty weak on big maps", Dignitas). Weighs as much as a missing Healer in ranked.
 */
const DOUBLE_HEALER_POINTS = -3

/**
 * A counter between two picks, for a team score as for a ban: certain, so it weighs a full S tier.
 * Against an intent, which may still change, it weighs like a synergy.
 */
const COUNTER_POINTS = { confirmed: 2, intent: 1 }

/** The ranked draft as seen when banning. `taken`: heroes already banned or picked by the enemy. */
type BanContext = {
  confirmed: string[]
  intents: string[]
  enemy: string[]
  taken: string[]
  mode: Mode
  map: string | null
}

const tierOf = (h: Hero | undefined, mode: Mode) => h?.ranks[mode]?.tier ?? null

/** The points of the REQUIRED_ROLES a cover bitmask holds. */
const coverPoints = (mask: number, points: number[]) => points.reduce((sum, p, i) => sum + (mask & (1 << i) ? p : 0), 0)

/**
 * Bitmask of REQUIRED_ROLES covered for the most points, each hero filling at most one
 * (multi-role heroes pick the best fit, their main role when points tie). `points` weighs each required role,
 * 1 each by default.
 */
export function bestCover(heroes: Role[][], points = REQUIRED_ROLES.map(() => 1), slot = 0, used = 0): number {
  if (slot === REQUIRED_ROLES.length) return 0
  const fits = (role: Role) => gameRole(role) === REQUIRED_ROLES[slot][1]
  let best = bestCover(heroes, points, slot + 1, used)
  heroes.forEach((roles, i) => {
    if (used & (1 << i) || !roles.some(fits)) return
    const mask = (1 << slot) | bestCover(heroes, points, slot + 1, used | (1 << i))
    const gain = coverPoints(mask, points) - coverPoints(best, points)
    if (gain > 0 || (gain === 0 && fits(roles[0]))) best = mask
  })
  return best
}

export function createEngine({ heroes, synergies, counters }: HotsData) {
  const bySlug = new Map(heroes.map((h) => [h.slug, h]))
  const pairs = new Set(synergies.map(([a, b]) => `${a}>${b}`))

  const counterPairs = new Set(counters.map(([hero, counter]) => `${hero}>${counter}`))
  /** How many guides fear each hero: a team-agnostic nuisance, to break ties between bans. */
  const fearedBy = new Map<string, number>()
  for (const [, counter] of counters) fearedBy.set(counter, (fearedBy.get(counter) ?? 0) + 1)
  const feared = (slug: string) => fearedBy.get(slug) ?? 0

  /** Whether `hero`'s guide lists `other` as a counter. */
  const losesTo = (hero: string, other: string) => counterPairs.has(`${hero}>${other}`)
  /** The enemies a hero counters, and those that counter it. */
  const beats = (slug: string, enemy: string[]) => enemy.filter((e) => losesTo(e, slug))
  const fears = (slug: string, enemy: string[]) => enemy.filter((e) => losesTo(slug, e))
  const matchupPoints = (slug: string, enemy: string[]) =>
    (beats(slug, enemy).length - fears(slug, enemy).length) * COUNTER_POINTS.confirmed

  const edge = (a: string, b: string) => (pairs.has(`${a}>${b}`) ? 1 : 0)
  /** Synergy points between `hero` and the others: 1 per direction listed in the guides. */
  const bond = (hero: string, others: string[]) =>
    others.reduce((sum, o) => sum + (o === hero ? 0 : edge(hero, o) + edge(o, hero)), 0)
  /** An unranked hero scores as a B tier. */
  const tierPoints = (slug: string, mode: Mode) => TIER_POINTS[tierOf(bySlug.get(slug), mode) ?? 'B']
  /** map: a map slug, or null when unknown (Quick Match): every hero is then neutral. */
  const mapPoints = (slug: string, map: string | null) => MAP_POINTS[mapVerdict(bySlug.get(slug), map) ?? ''] ?? 0
  const cover = (team: string[], mode: Mode) =>
    bestCover(
      team.map((s) => bySlug.get(s)?.ranks[mode]?.roles ?? []),
      ROLE_POINTS[mode],
    )
  const rolePoints = (team: string[], mode: Mode) => coverPoints(cover(team, mode), ROLE_POINTS[mode])
  /** The role a hero plays next to `others` for the team to cover the most: a multi-role hero leaves its main one if taken. */
  const fills = (slug: string, others: string[], mode: Mode) => {
    const roles = (s: string) => bySlug.get(s)?.ranks[mode]?.roles ?? []
    const points = (own: Role[]) =>
      coverPoints(bestCover([...others.map(roles), own], ROLE_POINTS[mode]), ROLE_POINTS[mode])
    return roles(slug).find((r) => points([r]) === points(roles(slug))) ?? null
  }
  const wavePoints = (team: string[]) => Math.min(team.filter((s) => bySlug.get(s)?.waveclear).length, WAVECLEAR_NEEDED)
  const mainRole = (slug: string, mode: Mode) => bySlug.get(slug)?.ranks[mode]?.roles[0]
  /** map: a map slug, or null when unknown (Quick Match): no lane count, no penalty. */
  const doubleHealerPoints = (team: string[], mode: Mode, map: string | null) =>
    MAPS.find((m) => m.slug === map)?.lanes === 3 && team.filter((s) => mainRole(s, mode) === 'Healer').length >= 2
      ? DOUBLE_HEALER_POINTS
      : 0

  /** Whether a team still fits the well-rounded template: role caps, and a single flex role doubled. */
  function fitsTemplate(team: string[], mode: Mode) {
    const counts = new Map<Role, number>()
    for (const s of team) {
      const main = mainRole(s, mode)
      if (!main) continue
      const role = gameRole(main)
      counts.set(role, (counts.get(role) ?? 0) + 1)
    }
    const counted = [...counts]
    return counted.every(([role, n]) => n <= (ROLE_CAP[role] ?? 2)) && counted.filter(([, n]) => n > 1).length <= 1
  }

  /**
   * The suggestions for one slot, best first: heroes filling a missing role, then the best of other roles,
   * one per role, then the best left.
   */
  function pick(eligible: Candidate[], mode: Mode): Candidate[] {
    const chosen: Candidate[] = []
    const roles = new Set<Role | undefined>()
    const take = (ok: (c: Candidate) => boolean) => {
      for (const c of eligible) {
        if (chosen.length === CANDIDATES_PER_SLOT) return
        if (chosen.includes(c) || !ok(c)) continue
        chosen.push(c)
        roles.add(mainRole(c.slug, mode))
      }
    }
    const newRole = (c: Candidate) => !roles.has(mainRole(c.slug, mode))
    take((c) => c.role_gain > 0 && newRole(c))
    take(newRole)
    take(() => true)
    return chosen
  }

  /** Checks a team: 0 to 5 known, distinct heroes. */
  function validate(team: string[]) {
    if (team.length > TEAM_SIZE) throw new Error(`team must have at most ${TEAM_SIZE} heroes`)
    const bad = team.find((s) => !bySlug.has(s))
    if (bad) throw new Error(`unknown hero: ${bad}`)
    if (new Set(team).size !== team.length) throw new Error('duplicate hero in team')
  }

  /**
   * Every hero outside the team and not `taken` (banned or picked by the other team),
   * scored for one slot (`replace`, or an empty slot when null) against the `enemy` picks, best first.
   */
  function candidates(
    team: string[],
    replace: string | null,
    mode: Mode,
    map: string | null,
    enemy: string[],
    taken: string[] = [],
  ): Candidate[] {
    const rest = team.filter((s) => s !== replace)
    const role = rolePoints(team, mode)
    const wave = wavePoints(team)
    const healers = doubleHealerPoints(team, mode, map)
    // Filling an empty slot compares against an unranked (B-tier, no synergy) hero.
    const curSynergy = replace ? bond(replace, rest) : 0
    const curTier = replace ? tierPoints(replace, mode) : 0
    const curMap = replace ? mapPoints(replace, map) : 0
    const curMatchup = replace ? matchupPoints(replace, enemy) : 0
    return heroes
      .filter((h) => !team.includes(h.slug) && !taken.includes(h.slug))
      .map((h) => {
        const synergy_gain = bond(h.slug, rest) - curSynergy
        const tier_gain = tierPoints(h.slug, mode) - curTier
        const role_gain = rolePoints([...rest, h.slug], mode) - role
        const map_gain = mapPoints(h.slug, map) - curMap
        const waveclear_gain = wavePoints([...rest, h.slug]) - wave
        const double_healer_gain = doubleHealerPoints([...rest, h.slug], mode, map) - healers
        const matchup_gain = matchupPoints(h.slug, enemy) - curMatchup
        return {
          slug: h.slug,
          name: h.name,
          tier: tierOf(h, mode),
          gain: synergy_gain + tier_gain + role_gain + map_gain + waveclear_gain + double_healer_gain + matchup_gain,
          synergy_gain,
          tier_gain,
          role_gain,
          map_gain,
          waveclear_gain,
          double_healer_gain,
          matchup_gain,
          map_score: h.map_score,
          role:
            role_gain > 0 ? fills(h.slug, rest, mode) : role_gain < 0 && replace ? fills(replace, rest, mode) : null,
          partners: rest.filter((r) => bond(h.slug, [r]) > 0),
          beats: beats(h.slug, enemy),
          fears: fears(h.slug, enemy),
        }
      })
      .toSorted(
        (x, y) =>
          y.gain - x.gain ||
          y.synergy_gain - x.synergy_gain ||
          y.map_score - x.map_score ||
          (x.name < y.name ? -1 : x.name > y.name ? 1 : 0),
      )
  }

  /** All heroes that could take one slot, with their effect on the team (the hero picker). */
  function options(
    team: string[],
    replace: string | null,
    mode: Mode,
    map: string | null = null,
    enemy: string[] = [],
  ): Candidate[] {
    validate(team)
    if (replace !== null && !team.includes(replace)) throw new Error(`${replace} is not in the team`)
    if (replace === null && team.length === TEAM_SIZE) throw new Error('team is full')
    return candidates(team, replace, mode, map, enemy)
  }

  /** What each hero of the team brings to it, by slug: its gain over the same team without it. */
  function contributions(team: string[], mode: Mode, map: string | null = null, enemy: string[] = []) {
    validate(team)
    const brought = (slug: string) =>
      candidates(
        team.filter((s) => s !== slug),
        null,
        mode,
        map,
        enemy,
      ).find((c) => c.slug === slug)
    return Object.fromEntries(team.map((slug) => [slug, brought(slug)]))
  }

  /** The same rules in every mode: only the map and the enemy picks, when known, change the result. `taken` heroes are never suggested. */
  function recommend(
    team: string[],
    mode: Mode,
    map: string | null = null,
    taken: string[] = [],
    enemy: string[] = [],
  ): Recommendation {
    validate(team)
    if (!team.length) throw new Error('team must have at least 1 hero')

    const links: Link[] = []
    let synergy = 0
    team.forEach((a, i) =>
      team.slice(i + 1).forEach((b) => {
        const [ab, ba] = [edge(a, b), edge(b, a)]
        // When not mutual, the link points from the hero whose guide lists the other.
        if (ab + ba > 0) links.push(ab ? { a, b, mutual: ab + ba === 2 } : { a: b, b: a, mutual: false })
        synergy += ab + ba
      }),
    )
    const tier = team.reduce((sum, s) => sum + tierPoints(s, mode), 0)
    const role = rolePoints(team, mode)
    const mapTotal = team.reduce((sum, s) => sum + mapPoints(s, map), 0)
    const waveclear = wavePoints(team)
    const double_healer = doubleHealerPoints(team, mode, map)
    const matchup = team.reduce((sum, s) => sum + matchupPoints(s, enemy), 0)
    const covered = cover(team, mode)
    const missing_roles = REQUIRED_ROLES.filter((_, i) => !(covered & (1 << i))).map(([label]) => label)

    const slots: (string | null)[] = team.length < TEAM_SIZE ? [null, ...team] : team
    const swaps: Swap[] = slots.map((replace) => ({
      replace,
      // A swap must improve the team and fit the template.
      candidates: pick(
        candidates(team, replace, mode, map, enemy, taken).filter(
          (c) => c.gain > 0 && fitsTemplate([...team.filter((s) => s !== replace), c.slug], mode),
        ),
        mode,
      ),
    }))

    return {
      score: synergy + tier + role + mapTotal + waveclear + double_healer + matchup,
      synergy,
      tier,
      role,
      map: mapTotal,
      waveclear,
      double_healer,
      matchup,
      missing_roles,
      links,
      swaps,
    }
  }

  /** What each free hero would bring the enemy: its strength, its threat to your team, its synergies with their picks. */
  function bans({ confirmed, intents, enemy, taken, mode, map }: BanContext): BanAdvice {
    const out = new Set([...confirmed, ...intents, ...enemy, ...taken])
    const all = heroes
      .filter((h) => !out.has(h.slug))
      .map((h) => {
        const [picks, plans] = [beats(h.slug, confirmed), beats(h.slug, intents)]
        const mapScore = mapPoints(h.slug, map)
        const tier_gain = tierPoints(h.slug, mode)
        const synergy_gain = bond(h.slug, enemy)
        const ban: BanCandidate = {
          slug: h.slug,
          tier: tierOf(h, mode),
          score:
            tier_gain +
            mapScore +
            picks.length * COUNTER_POINTS.confirmed +
            plans.length * COUNTER_POINTS.intent +
            synergy_gain,
          map: mapScore,
          tier_gain,
          synergy_gain,
          counters: [...picks, ...plans],
          partners: enemy.filter((e) => bond(h.slug, [e]) > 0),
        }
        return { ban, hero: h }
      })
      .toSorted(
        (x, y) =>
          y.ban.score - x.ban.score ||
          feared(y.hero.slug) - feared(x.hero.slug) ||
          y.hero.map_score - x.hero.map_score ||
          (x.hero.name < y.hero.name ? -1 : 1),
      )
      .map(({ ban }) => ban)

    const top: BanCandidate[] = []
    for (const ban of all) {
      if (top.length === BANS_SUGGESTED) break
      // The enemy hardly wants a second Tank; and one ban takes both halves of Cho'gall.
      if (!fitsTemplate([...enemy, ban.slug], mode) || top.some((t) => t.slug === twinOf(ban.slug))) continue
      top.push(ban)
    }
    return { all, top }
  }

  return { options, contributions, recommend, bans }
}

export type Engine = ReturnType<typeof createEngine>
