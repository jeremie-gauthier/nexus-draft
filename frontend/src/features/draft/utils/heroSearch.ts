import { heroes, type Hero } from '@/features/heroes'
import { joined, words } from '@/shared/utils/searchText'

/** A hero's French and English names. */
const fullNames = ({ name, name_en = name }: Hero) => [name, name_en]

/** Those names, each read from any of its words: « marteau » reaches « Sgt. Marteau ». */
const names = (hero: Hero) => fullNames(hero).flatMap((n) => words(n).map((_, i, all) => all.slice(i).join('')))

const INDEX = heroes.map((h) => ({ slug: h.slug, full: fullNames(h).map(joined), names: names(h) }))

/** Whether there is anything to search for: spaces or punctuation alone match every hero. */
export const isSearch = (text: string) => joined(text) !== ''

/** Fewest typos (letter added, missing, wrong, or two swapped) that turn `query` into the start of `name`. */
function typos(query: string, name: string) {
  let before: number[] = []
  let row = Array.from({ length: name.length + 1 }, (_, j) => j)
  for (let i = 1; i <= query.length; i++) {
    const next = [i]
    for (let j = 1; j <= name.length; j++) {
      const wrong = query[i - 1] === name[j - 1] ? 0 : 1
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + wrong)
      if (i > 1 && j > 1 && query[i - 1] === name[j - 2] && query[i - 2] === name[j - 1])
        next[j] = Math.min(next[j], before[j - 2] + 1)
    }
    before = row
    row = next
  }
  return Math.min(...row)
}

/** Typos forgiven: none in a short query, which would match anything. */
const forgiven = (length: number) => (length < 4 ? 0 : length < 7 ? 1 : 2)

/**
 * The slugs a search finds: the hero so named, else the names containing it, else the closest ones.
 * Looks through every hero, so that a banned one's name does not turn up its neighbours instead.
 */
export function searchHeroes(text: string): Set<string> {
  const query = joined(text)
  // « ana » is Ana, not Sylvanas: Enter picks the first hero found.
  const named = INDEX.filter((h) => h.full.includes(query))
  if (named.length) return new Set(named.map((h) => h.slug))
  const containing = INDEX.filter((h) => h.names.some((n) => n.includes(query)))
  if (containing.length) return new Set(containing.map((h) => h.slug))
  const close = INDEX.map((h) => ({ slug: h.slug, typos: Math.min(...h.names.map((n) => typos(query, n))) }))
  const best = Math.min(forgiven(query.length), ...close.map((h) => h.typos))
  return new Set(close.filter((h) => h.typos === best).map((h) => h.slug))
}
