import { isOwnPick, type Step } from './draftOrder'
import type { SavedDraft } from './draftUrl'
import { keepConfirmed } from './intents'
import { erase, record, type readTurns } from './turns'
import { place } from './twins'

/** The draft a move starts from. In Quick Match `team` holds every slot and no turn is played. */
export type Draft = Pick<ReturnType<typeof readTurns>, 'team' | 'confirmed' | 'steps' | 'now'> &
  Pick<SavedDraft, 'drafted'> & { ranked: boolean }

/** What a move changes: your team and picks, or the bans and enemy picks. */
export type Move = Pick<SavedDraft, 'slots' | 'picks'> | Pick<SavedDraft, 'drafted'>

type Score = (team: string[]) => number

export const currentTurn = ({ ranked, steps, now }: Draft): Step | undefined => (ranked ? steps[now] : undefined)

/** On your turn an empty slot takes the pick itself; otherwise it is an intent, or a correction. */
export const takesPick = (draft: Draft, slot: number) => isOwnPick(currentTurn(draft)) && !draft.team[slot]

export const isLastTurn = (steps: Step[]) => steps.filter((s) => !s.slug).length === 1

/** The team with `slug` in `slot`. A twin looking for room only pushes a confirmed hero out when all others are. */
const placed = ({ ranked, team, confirmed }: Draft, slot: number, slug: string, score: Score) =>
  place(team, slot, slug, (next) =>
    ranked && confirmed.some((c) => c !== team[slot] && !next.includes(c)) ? -Infinity : score(next),
  )

const withPicks = (slots: string[], picks: string[]): Move => ({ slots, picks: keepConfirmed(picks, slots) })

/** Edits a slot: an intent stays one, and what replaces a confirmed hero is confirmed too. */
export const putHero = (draft: Draft, slot: number, slug: string, score: Score): Move =>
  withPicks(
    placed(draft, slot, slug, score),
    draft.confirmed.map((s) => (s === draft.team[slot] ? slug : s)),
  )

/** Plays the current turn, if any. Your pick goes in `slot`, unless it is an intent: it is confirmed where it stands. */
export function playTurn(draft: Draft, slot: number, slug: string, score: Score): Move | null {
  const { team, confirmed, drafted, steps, now } = draft
  const turn = currentTurn(draft)
  if (!turn) return null
  if (!isOwnPick(turn)) return { drafted: record(drafted, steps, now, slug) }
  return withPicks(team.includes(slug) ? team : placed(draft, slot, slug, score), [...confirmed, slug])
}

/** Goes back one turn: your pick leaves the team, any other turn is erased. */
export function undoTurn(draft: Draft, score: Score): Move {
  const { team, drafted, steps, now } = draft
  const last = (now < 0 ? steps.length : now) - 1
  const done = steps[last]
  return isOwnPick(done) ? putHero(draft, team.indexOf(done.slug), '', score) : { drafted: erase(drafted, last) }
}
