import { useState } from 'react'
import type { SavedDraft } from '../utils/draftUrl'
import { readTurns } from '../utils/turns'

/** The ranked draft's turns: who has the initiative, the bans, the enemy picks and your confirmed picks. */
export function useDraftOrder(slots: string[], saved: SavedDraft) {
  /** Whether your team has the initiative; null until it is known. */
  const [first, setFirst] = useState(saved.first)
  const [drafted, setDrafted] = useState(saved.drafted)
  /** Your picks, in the order they were made; the team's other heroes are intents. */
  const [picks, setPicks] = useState(saved.picks)

  return { first, setFirst, drafted, setDrafted, setPicks, ...readTurns(slots, { first, drafted, picks }) }
}
