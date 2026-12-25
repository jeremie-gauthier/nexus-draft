// Builds src/features/heroes/api/hots.json from the scraped Icy Veins files in ../data.
// Usage: npm run build-data
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
// Not the public barrels: Node cannot load their React/CSS. These files import neither.
import { MODES, ROLES, TIERS, type Hero, type HotsData, type Mode } from '../src/features/heroes/types/model.ts'
import { MAPS } from '../src/features/maps/api/maps.ts'

type Guide = {
  slug: string
  name: string
  name_en?: string
  waveclear: boolean
  synergies_and_counters: {
    synergies: { heroes: string[]; immersive_text?: string[] }
    counters: { heroes: string[] }
  }
  maps: { stronger: string[]; weaker: string[] }
}
// The scrape names Quick Match "quick-match" and ranked "general"; the app uses Mode keys.
type TierRow = { mode: string; tier: string; role: string; slug: string; position: number }

const root = new URL('../../data/', import.meta.url)
const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(path, root), 'utf8'))

// Pinned: the default collation follows the machine's locale, and CI compares the output byte for byte.
const compare = new Intl.Collator('en').compare

const guides = readdirSync(new URL('heroes/', root))
  .filter((f) => f.endsWith('.json'))
  .map((f) => read<Guide>(`heroes/${f}`))
const slugByName = new Map(guides.map((g) => [g.name, g.slug]))

const mapSlugs = new Set(MAPS.map((m) => m.slug))
/** The guides name the maps in English, and a map's slug is its English name: GameMap.name is the French one. */
const toMapSlugs = (hero: string, names: string[]) =>
  names.map((name) => {
    const slug = name.toLowerCase().replace(/['’]/g, '').replaceAll(' ', '-')
    if (!mapSlugs.has(slug)) throw new Error(`${hero}: unknown map ${name}`)
    return slug
  })

const heroes: Hero[] = guides
  .map((g) => ({
    slug: g.slug,
    name: g.name,
    name_en: g.name_en,
    // Stronger maps minus weaker maps: a map-agnostic tie-breaker.
    map_score: g.maps.stronger.length - g.maps.weaker.length,
    ranks: {},
    waveclear: g.waveclear || undefined,
    maps: { stronger: toMapSlugs(g.slug, g.maps.stronger), weaker: toMapSlugs(g.slug, g.maps.weaker) },
    voice: g.synergies_and_counters.synergies.immersive_text,
    audio: existsSync(new URL(`../public/voices/${g.slug}.mp3`, import.meta.url)) || undefined,
  }))
  .toSorted((a, b) => compare(a.name, b.name))
const bySlug = new Map(heroes.map((h) => [h.slug, h]))

const isOneOf = <T extends string>(known: readonly T[], value: string): value is T =>
  (known as readonly string[]).includes(value)

const rows = read<TierRow[]>('tier-lists.json')
  .filter((row) => row.mode !== 'aram' && row.mode !== 'master') // scraped, but not modes the app offers
  .map(({ slug, tier, role, position, ...row }) => {
    const mode = row.mode === 'general' ? 'ranked' : row.mode.replace('-', '_')
    // A name the app does not know would silently score 0.
    if (!isOneOf(Object.keys(MODES) as Mode[], mode))
      throw new Error(`tier-lists.json: ${slug}: unknown mode ${row.mode}`)
    if (!isOneOf(TIERS, tier)) throw new Error(`tier-lists.json: ${slug}: unknown tier ${tier}`)
    if (!isOneOf(ROLES, role)) throw new Error(`tier-lists.json: ${slug}: unknown role ${role}`)
    return { slug, mode, tier, role, position }
  })
  // Best tier first, so a hero's rank in a mode takes its best tier; roles keep that order.
  .toSorted((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || a.position - b.position)
for (const { slug, mode, tier, role } of rows) {
  const hero = bySlug.get(slug)
  if (!hero) throw new Error(`tier-lists.json: unknown hero ${slug}`)
  const rank = (hero.ranks[mode] ??= { tier, roles: [] })
  if (!rank.roles.includes(role)) rank.roles.push(role)
}

type Relation = keyof Guide['synergies_and_counters']
/** [hero, other] for each hero its guide names as a synergy or a counter. */
const pairs = (relation: Relation) =>
  guides
    .flatMap((g) =>
      g.synergies_and_counters[relation].heroes.map((name): [string, string] => {
        const other = slugByName.get(name)
        if (!other) throw new Error(`${g.slug}: unknown hero ${name} in ${relation}`)
        return [g.slug, other]
      }),
    )
    .toSorted(([a1, b1], [a2, b2]) => compare(a1, a2) || compare(b1, b2))
const synergies = pairs('synergies')
const counters = pairs('counters')

const data: HotsData = { heroes, synergies, counters }
writeFileSync(new URL('../src/features/heroes/api/hots.json', import.meta.url), `${JSON.stringify(data, null, 2)}\n`)
console.log(
  `src/features/heroes/api/hots.json: ${heroes.length} heroes, ${synergies.length} synergies, ${counters.length} counters`,
)
