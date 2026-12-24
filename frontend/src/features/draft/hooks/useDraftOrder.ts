import { useState } from 'react'
import { draftSteps } from '../utils/draftOrder'
import type { SavedDraft } from '../utils/draftUrl'
import { dropTaken, keepConfirmed } from '../utils/intents'
import { twinOf } from '../utils/twins'

/** The ranked draft's turns: who has the initiative, the bans, the enemy picks and your confirmed picks. */
export function useDraftOrder(slots: string[], saved: SavedDraft) {
  /** Whether your team has the initiative; null until it is known. */
  const [first, setFirst] = useState(saved.first)
  const [drafted, setDrafted] = useState(saved.drafted)
  /** Your picks, in the order they were made; the team's other heroes are intents. */
  const [picks, setPicks] = useState(saved.picks)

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

  /** Fills the current ban or enemy pick. Cho'gall takes two of the enemy's picks at once. */
  const record = (slug: string) => {
    const next = drafted.with(now, slug)
    const twin = twinOf(slug)
    const free = steps.findIndex((s, i) => i > now && !s.ours && !s.ban && !s.slug)
    setDrafted(twin && !steps[now].ban && free >= 0 ? next.with(free, twin) : next)
  }
  const erase = (step: number) => {
    const slug = drafted[step]
    setDrafted(drafted.map((s, i) => (i === step || (s && s === twinOf(slug)) ? '' : s)))
  }

  return { first, setFirst, drafted, steps, now, taken, enemy, team, confirmed, setPicks, record, erase }
}
