/** Heroes that are only ever played together: Cho'gall is two heroes sharing one body. */
const TWIN: Record<string, string> = { cho: 'gall', gall: 'cho' }

export const twinOf = (slug: string): string | undefined => TWIN[slug]

/**
 * Puts `slug` in `slot` ('' empties it) and keeps twins together: a twin left alone leaves too,
 * and a new twin brings its other half, into the first empty slot or, in a full team,
 * in place of the hero whose loss `score` rates least.
 */
export function place(team: string[], slot: number, slug: string, score: (team: string[]) => number): string[] {
  const next = team.with(slot, slug)
  const orphan = TWIN[team[slot]]
  if (orphan && orphan !== slug && next.includes(orphan)) next[next.indexOf(orphan)] = ''

  const twin = TWIN[slug]
  if (!twin || next.includes(twin)) return next
  const free = next.indexOf('')
  if (free >= 0) return next.with(free, twin)
  const others = next.map((_, j) => j).filter((j) => j !== slot)
  const best = others.reduce((a, b) => (score(next.with(b, twin)) > score(next.with(a, twin)) ? b : a))
  return next.with(best, twin)
}
