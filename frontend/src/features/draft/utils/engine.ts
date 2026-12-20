// Team scoring and swap recommendations (map and enemy team unknown).
// Team score = synergy points + tier points + role points, for a given game mode.
import type { Hero, HotsData, Mode } from '@/features/heroes'
import { TEAM_SIZE, type Candidate, type Link, type Recommendation, type Swap } from '../types/model'

const CANDIDATES_PER_SLOT = 3

/**
 * Icy Veins' well-rounded team: 1 Tank, 1 Offlaner, 1 Ranged Assassin, 1 Healer + 1 flex (any role).
 * Quick Match and ARAM tier lists call the Offlaner role "Bruiser".
 */
const REQUIRED_ROLES: [label: string, roles: string[]][] = [
  ['Tank', ['Tank']],
  ['Offlaner/Bruiser', ['Offlaner', 'Bruiser']],
  ['Ranged Assassin', ['Ranged Assassin']],
  ['Healer', ['Healer']],
]

/**
 * Points per required role covered. Composition matters most in Master (drafted games);
 * elsewhere it only nudges the ranking; ARAM heroes are imposed, so roles are ignored there.
 * Judgment call: 3 = more than a full synergy pair.
 */
/** At most this many heroes per role (2 otherwise): the flex slot never takes a second Tank, Melee Assassin or Support. */
const ROLE_CAP: Record<string, number> = { Tank: 1, 'Melee Assassin': 1, Support: 1 }

const roleWeight = (mode: Mode) => (mode === 'master' ? 3 : mode === 'aram' ? 0 : 1)

/** Whether the team composition counts in this mode. */
export const countsRoles = (mode: Mode) => roleWeight(mode) > 0

export const REQUIRED_ROLE_LABELS = REQUIRED_ROLES.map(([label]) => label)

/** S=+2 … B=0 … D=-2: one tier step weighs as much as one synergy direction. */
const TIER_POINTS: Record<string, number> = { S: 2, A: 1, C: -1, D: -2 }

const tierOf = (h: Hero | undefined, mode: Mode) => h?.ranks[mode]?.tier ?? null

const bits = (n: number) => n.toString(2).replaceAll('0', '').length

/** Bitmask of REQUIRED_ROLES covered, each hero filling at most one (multi-role heroes pick the best fit). */
export function bestCover(heroes: string[][], slot = 0, used = 0): number {
  if (slot === REQUIRED_ROLES.length) return 0
  let best = bestCover(heroes, slot + 1, used)
  heroes.forEach((roles, i) => {
    if (used & (1 << i) || !roles.some((r) => REQUIRED_ROLES[slot][1].includes(r))) return
    const mask = (1 << slot) | bestCover(heroes, slot + 1, used | (1 << i))
    if (bits(mask) > bits(best)) best = mask
  })
  return best
}

export function createEngine({ heroes, synergies }: HotsData) {
  const bySlug = new Map(heroes.map((h) => [h.slug, h]))
  const pairs = new Set(synergies.map(([a, b]) => `${a}>${b}`))

  const edge = (a: string, b: string) => (pairs.has(`${a}>${b}`) ? 1 : 0)
  /** Synergy points between `hero` and the others: 1 per direction listed in the guides. */
  const bond = (hero: string, others: string[]) =>
    others.reduce((sum, o) => sum + (o === hero ? 0 : edge(hero, o) + edge(o, hero)), 0)
  const tierPoints = (slug: string, mode: Mode) => TIER_POINTS[tierOf(bySlug.get(slug), mode) ?? ''] ?? 0
  const cover = (team: string[], mode: Mode) => bestCover(team.map((s) => bySlug.get(s)?.ranks[mode]?.roles ?? []))
  const rolePoints = (team: string[], mode: Mode) => bits(cover(team, mode)) * roleWeight(mode)
  const mainRole = (slug: string, mode: Mode) => bySlug.get(slug)?.ranks[mode]?.roles[0] ?? ''

  /** Whether a team still fits the well-rounded template: role caps, and a single flex role doubled. */
  function fitsTemplate(team: string[], mode: Mode) {
    const counts = new Map<string, number>()
    for (const s of team) {
      const role = mainRole(s, mode).replace('Offlaner', 'Bruiser')
      if (role) counts.set(role, (counts.get(role) ?? 0) + 1)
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
    const roles = new Set<string>()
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

  /** Every hero outside the team, scored for one slot (`replace`, or an empty slot when null), best first. */
  function candidates(team: string[], replace: string | null, mode: Mode): Candidate[] {
    const rest = team.filter((s) => s !== replace)
    const role = rolePoints(team, mode)
    // Filling an empty slot compares against an unranked (B-tier, no synergy) hero.
    const curSynergy = replace ? bond(replace, rest) : 0
    const curTier = replace ? tierPoints(replace, mode) : 0
    return heroes
      .filter((h) => !team.includes(h.slug))
      .map((h) => {
        const synergy_gain = bond(h.slug, rest) - curSynergy
        const tier_gain = tierPoints(h.slug, mode) - curTier
        const role_gain = rolePoints([...rest, h.slug], mode) - role
        return {
          slug: h.slug,
          name: h.name,
          tier: tierOf(h, mode),
          gain: synergy_gain + tier_gain + role_gain,
          synergy_gain,
          tier_gain,
          role_gain,
          map_score: h.map_score,
          partners: rest.filter((r) => bond(h.slug, [r]) > 0),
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
  function options(team: string[], replace: string | null, mode: Mode): Candidate[] {
    validate(team)
    if (replace !== null && !team.includes(replace)) throw new Error(`${replace} is not in the team`)
    if (replace === null && team.length === TEAM_SIZE) throw new Error('team is full')
    return candidates(team, replace, mode)
  }

  function recommend(team: string[], mode: Mode): Recommendation {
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
    const covered = cover(team, mode)
    // Roles that do not count in this mode are not reported missing.
    const missing_roles = REQUIRED_ROLES.filter((_, i) => countsRoles(mode) && !(covered & (1 << i))).map(
      ([label]) => label,
    )

    const slots: (string | null)[] = team.length < TEAM_SIZE ? [null, ...team] : team
    const swaps: Swap[] = slots.map((replace) => ({
      replace,
      // A swap must improve the team, keep or add at least one synergy and, where roles count, fit the template.
      candidates: pick(
        candidates(team, replace, mode).filter(
          (c) =>
            c.gain > 0 &&
            c.partners.length &&
            (!countsRoles(mode) || fitsTemplate([...team.filter((s) => s !== replace), c.slug], mode)),
        ),
        mode,
      ),
    }))

    return { score: synergy + tier + role, synergy, tier, role, missing_roles, links, swaps }
  }

  return { options, recommend }
}

export type Engine = ReturnType<typeof createEngine>
