import type { Candidate, Swap } from '../types/model'
import { isOwnPick, type Step } from './draftOrder'

/** Where the pick being made lands: the clicked slot, else the first empty one, else over the last intent. */
export const landingSlot = (team: string[], intents: string[], pickerSlot: number | null) => {
  const firstEmpty = team.indexOf('')
  return pickerSlot ?? (firstEmpty >= 0 ? firstEmpty : team.indexOf(intents.at(-1) ?? ''))
}

/** The slot the picker fills; null for a ban or an enemy pick. `step` is the turn it follows, if any. */
export const targetSlot = (step: Step | undefined, pickerSlot: number | null, landing: number) =>
  !step ? pickerSlot : isOwnPick(step) ? landing : null

/** Bubbles: the engine suggests one empty slot (the first one) plus each picked hero. */
export const slotSuggestions = (team: string[], swaps: Swap[]): Candidate[][] => {
  const firstEmpty = team.indexOf('')
  return team.map(
    (slug, i) =>
      swaps.find((s) => (slug ? s.replace === slug : i === firstEmpty && s.replace === null))?.candidates ?? [],
  )
}
