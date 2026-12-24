import { heroes, type Hero } from '@/features/heroes'

/** Lowercase words, without accents nor punctuation: « E.T.C. » reads « etc ». */
const words = (text: string) =>
  text
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, '')
    .split(' ')

/** A hero's French and English names, each read from any of its words: « marteau » reaches « Sgt. Marteau ». */
const names = ({ name, name_en }: Hero) =>
  [name, name_en ?? ''].flatMap((n) => words(n).map((_, i, all) => all.slice(i).join('')))

const INDEX = heroes.map((h) => ({ slug: h.slug, names: names(h) }))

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
 * The slugs a search finds: the names containing it or, when there are none, the closest ones.
 * Looks through every hero, so that a banned one's name does not turn up its neighbours instead.
 */
export function searchHeroes(text: string): Set<string> {
  const query = words(text).join('')
  const exact = INDEX.filter((h) => h.names.some((n) => n.includes(query)))
  if (exact.length) return new Set(exact.map((h) => h.slug))
  const close = INDEX.map((h) => ({ slug: h.slug, typos: Math.min(...h.names.map((n) => typos(query, n))) }))
  const best = Math.min(forgiven(query.length), ...close.map((h) => h.typos))
  return new Set(close.filter((h) => h.typos === best).map((h) => h.slug))
}
