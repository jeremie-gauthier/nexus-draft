// Builds src/features/heroes/api/hots.json from the scraped Icy Veins files in ../data.
// Usage: npm run build-data
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
// Type-only import: the Node generator must not load the React/CSS public barrel.
import type { Hero, HotsData, Mode } from '../src/features/heroes/types/model.ts'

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
// The scrape names Quick Match "quick-match"; the app uses Mode keys.
type TierRow = { mode: string; tier: string; role: string; slug: string; position: number }

const root = new URL('../../data/', import.meta.url)
const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(path, root), 'utf8'))

// Pinned: the default collation follows the machine's locale, and CI compares the output byte for byte.
const compare = new Intl.Collator('en').compare

const guides = readdirSync(new URL('heroes/', root))
  .filter((f) => f.endsWith('.json'))
  .map((f) => read<Guide>(`heroes/${f}`))
const slugByName = new Map(guides.map((g) => [g.name, g.slug]))

const heroes: Hero[] = guides
  .map((g) => ({
    slug: g.slug,
    name: g.name,
    name_en: g.name_en,
    // Stronger maps minus weaker maps: a map-agnostic tie-breaker.
    map_score: g.maps.stronger.length - g.maps.weaker.length,
    ranks: {},
    waveclear: g.waveclear || undefined,
    maps: { stronger: g.maps.stronger, weaker: g.maps.weaker },
    voice: g.synergies_and_counters.synergies.immersive_text,
    audio: existsSync(new URL(`../public/voices/${g.slug}.mp3`, import.meta.url)) || undefined,
  }))
  .toSorted((a, b) => compare(a.name, b.name))
const bySlug = new Map(heroes.map((h) => [h.slug, h]))

// Best tier first, so a hero's rank in a mode takes its best tier; roles keep that order.
const TIERS = 'SABCD'
const rows = read<TierRow[]>('tier-lists.json').toSorted(
  (a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || a.position - b.position,
)
for (const { slug, tier, role, ...row } of rows) {
  const mode = row.mode.replace('-', '_') as Mode
  if (row.mode === 'aram' || row.mode === 'master') continue // scraped, but not modes the app offers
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
