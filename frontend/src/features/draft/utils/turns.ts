import { draftSteps, type Step } from './draftOrder'
import type { SavedDraft } from './draftUrl'
import { dropTaken, keepConfirmed } from './intents'
import { twinOf } from './twins'

/** What the ranked draft amounts to so far, from what was entered: whose turn it is, who is out, who is confirmed. */
export function readTurns(slots: string[], { first, drafted, picks }: Pick<SavedDraft, 'first' | 'drafted' | 'picks'>) {
  // Out of reach for your team; a twin is never played without the other.
  const taken = drafted.filter(Boolean).flatMap((s) => [s, twinOf(s) ?? s])
  // Derived rather than erased: undoing a ban brings the intent back.
  const team = dropTaken(slots, taken)
  const confirmed = keepConfirmed(picks, team)

  const steps = first === null ? [] : draftSteps(first, confirmed, drafted)
  /** The enemy's picks so far. */
  const enemy = steps.filter((s) => !s.ours && !s.ban && s.slug).map((s) => s.slug)
  /** The turn being played; -1 once the draft is over. */
  const now = steps.findIndex((s) => !s.slug)

  return { taken, team, confirmed, steps, enemy, now }
}

/** Fills the current ban or enemy pick. Cho'gall takes two of the enemy's picks at once. */
export function record(drafted: string[], steps: Step[], now: number, slug: string): string[] {
  const next = drafted.with(now, slug)
  const twin = twinOf(slug)
  const free = steps.findIndex((s, i) => i > now && !s.ours && !s.ban && !s.slug)
  return twin && !steps[now].ban && free >= 0 ? next.with(free, twin) : next
}

/** Empties a ban or an enemy pick; a twin leaves with the other. */
export function erase(drafted: string[], step: number): string[] {
  const slug = drafted[step]
  return drafted.map((s, i) => (i === step || (s && s === twinOf(slug)) ? '' : s))
}
