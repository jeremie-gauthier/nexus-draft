import type { Hero } from '@/features/heroes'

/** How a hero's guide rates it on a map; neutral heroes get no verdict. */
export type MapVerdict = 'strong' | 'weak'

export function mapVerdict(hero: Hero | undefined, map: string | null): MapVerdict | null {
  if (!map || !hero?.maps) return null
  if (hero.maps.stronger.includes(map)) return 'strong'
  if (hero.maps.weaker.includes(map)) return 'weak'
  return null
}

/** Suffix for an accessible label, e.g. "Ajouter Jaina, fort sur cette carte". */
export const verdictLabel = (v: MapVerdict | null) =>
  v === 'strong' ? ', fort sur cette carte' : v === 'weak' ? ', faible sur cette carte' : ''
