import { heroes, type Mode } from '@/features/heroes'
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

const slugs = new Set(heroes.map((h) => h.slug))

/** « a..b » as exactly `size` heroes, '' for a gap. Unknown and repeated ones are gaps: the address may be typed by hand. */
function readHeroes(text: string | null, size: number): string[] {
  const list = (text ?? '').split('.')
  return Array.from({ length: size }, (_, i) => (slugs.has(list[i]) && list.indexOf(list[i]) === i ? list[i] : ''))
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
    mode: params.get('mode') === 'ranked' ? 'general' : 'quick_match',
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
  const turns = first === null ? [] : draftSteps(first, picks, drafted).map((s) => s.slug)
  const team = writeHeroes(slots)
  const values = {
    mode: mode === 'general' ? 'ranked' : '',
    map,
    first: first === null ? '' : first ? 'us' : 'them',
    draft: writeHeroes(turns),
    // Left out when the picks alone tell it.
    team: turns.length && team === writeHeroes(seat(Array(TEAM_SIZE).fill(''), picks)) ? '' : team,
  }
  for (const [key, value] of Object.entries(values)) {
    if (value) params.set(key, value)
    else params.delete(key)
  }
  return params.size ? `?${params}` : ''
}
