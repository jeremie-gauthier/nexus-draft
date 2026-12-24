import { twinOf } from './twins'

// In ranked, a hero placed before its turn is an intent: it holds a slot, but no pick was made yet.

/** The team without the heroes that got banned or picked by the enemy. */
export const dropTaken = (team: string[], taken: string[]) => team.map((s) => (taken.includes(s) ? '' : s))

/** The confirmed heroes still in the team, in pick order; twins are confirmed together. */
export const keepConfirmed = (confirmed: string[], team: string[]) =>
  [...new Set(confirmed.flatMap((s) => [s, twinOf(s) ?? s]))].filter((s) => s && team.includes(s))

/** Heroes placed ahead of their turn, still to be confirmed. */
export const intentsOf = (team: string[], confirmed: string[]) => team.filter((s) => s && !confirmed.includes(s))
