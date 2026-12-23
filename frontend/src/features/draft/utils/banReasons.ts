import type { BanCandidate } from '../types/model'
import { heroNames } from './heroNames'

/** Why to ban a hero, in a few words: « Contre Valla et Uther, fort sur la carte ». */
export function banReasons({ counters, partners, map, tier }: BanCandidate): string {
  const reasons = [
    counters.length && `contre ${heroNames(counters)}`,
    partners.length && `avec ${heroNames(partners)}`,
    map > 0 && 'fort sur la carte',
  ].filter(Boolean)
  const text = reasons.join(', ') || (tier ? `tier ${tier}` : 'non classé')
  return text[0].toUpperCase() + text.slice(1)
}
