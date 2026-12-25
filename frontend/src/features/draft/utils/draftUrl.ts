import { heroBySlug, type Mode } from '@/features/heroes'
import { MAPS } from '@/features/maps'
import { TEAM_SIZE } from '../types/model'
import { draftSteps, isOwnPick, STEP_COUNT } from './draftOrder'

// The draft in the page's address, to come back to it or share it:
// ?mode=ranked&map=cursed-hollow&first=us&draft=yrel.mei.hogger.chen.johanna&team=johanna..jaina

/** What the address holds. `drafted`: bans and enemy picks by turn; `picks`: your own, in order; `slots`: your team. */
export type SavedDraft = {
  mode: Mode
  map: string | null
  first: boolean | null
  drafted: string[]
  picks: string[]
  slots: string[]
}

/** « a..b » as exactly `size` heroes, '' for a gap. Unknown and repeated ones are gaps: the address may be typed by hand. */
function readHeroes(text: string | null, size: number): string[] {
  const list = (text ?? '').split('.')
  return Array.from({ length: size }, (_, i) =>
    Object.hasOwn(heroBySlug, list[i]) && list.indexOf(list[i]) === i ? list[i] : '',
  )
}
const writeHeroes = (list: string[]) => list.join('.').replace(/\.+$/, '')

/** The team with every pick in it: a missing one takes the first empty slot, else the last intent's. */
const seat = (slots: string[], picks: string[]) =>
  picks.reduce((team, pick) => {
    if (team.includes(pick)) return team
    const free = team.indexOf('')
    return team.with(free >= 0 ? free : team.findLastIndex((s) => !picks.includes(s)), pick)
  }, slots)

export function readDraft(search: string): SavedDraft {
  const params = new URLSearchParams(search)
  const map = params.get('map')
  const side = params.get('first')
  const first = side === 'us' ? true : side === 'them' ? false : null
  const turns = readHeroes(first === null ? null : params.get('draft'), STEP_COUNT)
  const steps = draftSteps(first ?? true, [], turns)
  const picks = turns.filter((s, i) => s && isOwnPick(steps[i]))
  return {
    mode: params.get('mode') === 'ranked' ? 'ranked' : 'quick_match',
    map: MAPS.some((m) => m.slug === map) ? map : null,
    first,
    drafted: turns.map((s, i) => (isOwnPick(steps[i]) ? '' : s)),
    picks,
    slots: seat(readHeroes(params.get('team'), TEAM_SIZE), picks),
  }
}

/** `search` with the draft in it; its other parameters stay. */
export function writeDraft(search: string, { mode, map, first, drafted, picks, slots }: SavedDraft): string {
  const params = new URLSearchParams(search)
  // Quick Match has no map and no turns: its address is the team alone, whatever a ranked draft left behind.
  const ranked = mode === 'ranked'
  const side = ranked ? first : null
  const turns = side === null ? [] : draftSteps(side, picks, drafted).map((s) => s.slug)
  const team = writeHeroes(slots)
  const values = {
    mode: ranked ? 'ranked' : '',
    map: ranked ? map : '',
    first: side === null ? '' : side ? 'us' : 'them',
    draft: writeHeroes(turns),
    // Left out when the picks alone tell it.
    team: turns.length && team === writeHeroes(seat(Array(TEAM_SIZE).fill(''), picks)) ? '' : team,
  }
  // Rewritten in this order, after the other parameters: a mode that comes back does not land behind the team.
  for (const [key, value] of Object.entries(values)) {
    params.delete(key)
    if (value) params.append(key, value)
  }
  return params.size ? `?${params}` : ''
}
