import { useEffect, useMemo, useState } from 'react'
import { heroes, type Mode } from '@/features/heroes'
import { useMediaQuery } from '@/shared/hooks/useMediaQuery'
import { engine } from '../api/recommendations'
import type { Preview, Stage } from '../types/model'
import { readDraft, writeDraft } from '../utils/draftUrl'
import { isOwnPick } from '../utils/draftOrder'
import { keepConfirmed } from '../utils/intents'
import { place } from '../utils/twins'
import { useDraftOrder } from './useDraftOrder'

export function useDraft() {
  /** The draft found in the page's address, where it is then kept up to date. */
  const [saved] = useState(() => readDraft(location.search))
  const [mode, setMode] = useState<Mode>(saved.mode)
  // In ranked (Icy Veins' general tier list) the map is known before the draft: it is picked first.
  const [map, setMap] = useState(saved.map)
  const ranked = mode === 'general'
  /** Back on the map step with the draft kept, until a map is picked again. */
  const [editingMap, setEditingMap] = useState(false)
  /** The map heroes are rated on: only in ranked. */
  const activeMap = ranked ? map : null
  const [allSlots, setTeam] = useState(saved.slots)
  const order = useDraftOrder(allSlots, saved)
  const { first, drafted, confirmed } = order
  const search = writeDraft(location.search, { mode, map, first, drafted, picks: confirmed, slots: allSlots })
  // Replaced rather than pushed: the back button leaves the page instead of undoing turns.
  useEffect(() => history.replaceState(null, '', `${location.pathname}${search}${location.hash}`), [search])
  const team = ranked ? order.team : allSlots
  const stage: Stage = !ranked ? 'draft' : !map || editingMap ? 'map' : order.first === null ? 'initiative' : 'draft'
  /** Banned or picked by the enemy: out of the picker and the suggestions. Quick Match has neither. */
  const taken = ranked ? order.taken : []
  const enemy = ranked ? order.enemy : []
  const [pickerSlot, setPickerSlot] = useState<number | null>(null)
  /** The picker follows the ranked draft, turn after turn, instead of one slot. */
  const [drafting, setDrafting] = useState(false)
  const turn = ranked ? order.steps[order.now] : undefined
  const step = drafting ? turn : undefined
  const myPick = isOwnPick(turn)
  const [preview, setPreview] = useState<Preview | null>(null)
  const narrow = useMediaQuery('(max-width: 640px)')

  const teamKey = team.filter(Boolean).join(',')
  const takenKey = taken.join(',')
  const enemyKey = enemy.join(',')
  // Memoized: hovering re-renders often, the team rarely changes.
  const current = useMemo(
    () =>
      teamKey ? engine.recommend(teamKey.split(','), mode, activeMap, takenKey.split(','), enemyKey.split(',')) : null,
    [teamKey, mode, activeMap, takenKey, enemyKey],
  )
  const heroBySlug = Object.fromEntries(heroes.map((h) => [h.slug, h]))
  const slots = team.map((slug) => heroBySlug[slug] ?? null)
  // Bubbles: the engine suggests one empty slot (the first one) plus each picked hero.
  const firstEmpty = team.indexOf('')
  const suggestions = team.map(
    (slug, i) =>
      current?.swaps.find((s) => (slug ? s.replace === slug : i === firstEmpty && s.replace === null))?.candidates ??
      [],
  )

  /** Heroes placed ahead of their turn, still to be confirmed. */
  const intents = ranked ? team.filter((s) => s && !order.confirmed.includes(s)) : []
  /** Whom to ban, on your own ban turns only. */
  const bans =
    step?.ours && step.ban
      ? engine.bans({
          confirmed: order.confirmed,
          intents,
          enemy,
          taken,
          mode,
          map: activeMap,
        })
      : null
  /** Where the pick being made lands: the clicked slot, else the first empty one, else over the last intent. */
  const landing = pickerSlot ?? (firstEmpty >= 0 ? firstEmpty : team.indexOf(intents.at(-1) ?? ''))
  /** The slot the picker fills; null for a ban or an enemy pick. */
  const target = !step ? pickerSlot : myPick ? landing : null

  /** The team with `slug` in `slot`. A twin looking for room never pushes a confirmed hero out. */
  const placed = (slot: number, slug: string) =>
    place(team, slot, slug, (next) =>
      ranked && order.confirmed.some((c) => c !== team[slot] && !next.includes(c))
        ? -Infinity
        : engine.recommend(next.filter(Boolean), mode, activeMap, [], enemy).score,
    )
  const save = (next: string[], picks: string[]) => {
    setTeam(next)
    order.setPicks(keepConfirmed(picks, next))
    setPreview(null)
    setPickerSlot(null)
  }
  /** Edits a slot: an intent stays one, and what replaces a confirmed hero is confirmed too. */
  const put = (slot: number, slug: string) =>
    save(
      placed(slot, slug),
      order.confirmed.map((s) => (s === team[slot] ? slug : s)),
    )
  const startDrafting = () => {
    setPickerSlot(null)
    setDrafting(true)
  }
  const openSlot = (slot: number) => {
    // On your turn an empty slot takes the pick itself; otherwise it is an intent, or a correction.
    setDrafting(myPick && !team[slot])
    setPickerSlot(slot)
  }
  /** Plays the current turn. An open picker stays for the next one, until the last. */
  const play = (slug: string, slot = landing) => {
    if (!turn) return
    if (myPick) save(team.includes(slug) ? team : placed(slot, slug), [...order.confirmed, slug])
    else order.record(slug)
    if (order.steps.filter((s) => !s.slug).length === 1) setDrafting(false)
  }
  /** A suggestion: the pick itself on your turn, an intent before it. */
  const apply = (slot: number, slug: string) => (myPick && !team[slot] ? play(slug, slot) : put(slot, slug))
  /** Goes back one turn. */
  const undo = () => {
    const last = (order.now < 0 ? order.steps.length : order.now) - 1
    const done = order.steps[last]
    if (isOwnPick(done)) put(team.indexOf(done.slug), '')
    else order.erase(last)
  }
  const closePicker = () => {
    setDrafting(false)
    setPickerSlot(null)
    setPreview(null)
  }
  const pickMap = (slug: string) => {
    setMap(slug)
    setEditingMap(false)
  }
  const editMap = () => {
    closePicker()
    setEditingMap(true)
  }

  return {
    mode,
    setMode,
    map,
    pickMap,
    editMap,
    ranked,
    stage,
    activeMap,
    team,
    taken,
    enemy,
    order,
    step,
    startDrafting,
    play,
    undo,
    target,
    intents,
    bans,
    openSlot,
    preview,
    setPreview,
    narrow,
    current,
    heroBySlug,
    slots,
    suggestions,
    put,
    apply,
    closePicker,
  }
}
