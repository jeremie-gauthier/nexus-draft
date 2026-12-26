import { useEffect, useMemo, useState } from 'react'
import { heroBySlug, type Mode } from '@/features/heroes'
import { useMediaQuery } from '@/shared/hooks/useMediaQuery'
import { engine } from '../api/recommendations'
import type { Preview } from '../types/model'
import { readDraft, writeDraft } from '../utils/draftUrl'
import { intentsOf } from '../utils/intents'
import { currentTurn, isLastTurn, playTurn, putHero, takesPick, undoTurn, type Move } from '../utils/moves'
import { landingSlot, slotSuggestions, targetSlot } from '../utils/slots'
import { stageOf } from '../utils/stage'
import { useDraftOrder } from './useDraftOrder'

export function useDraft() {
  /** The draft found in the page's address, where it is then kept up to date. */
  const [saved] = useState(() => readDraft(location.search))
  const [mode, setMode] = useState<Mode>(saved.mode)
  // In ranked (Icy Veins' general tier list) the map is known before the draft: it is picked first.
  const [map, setMap] = useState(saved.map)
  const ranked = mode === 'ranked'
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
  const draft = { ...order, ranked, team }
  const stage = stageOf({ mode, map, first }, editingMap)
  /** Banned or picked by the enemy: out of the picker and the suggestions. Quick Match has neither. */
  const taken = ranked ? order.taken : []
  const enemy = ranked ? order.enemy : []
  const [pickerSlot, setPickerSlot] = useState<number | null>(null)
  /** The picker follows the ranked draft, turn after turn, instead of one slot. */
  const [drafting, setDrafting] = useState(false)
  const turn = currentTurn(draft)
  const step = drafting ? turn : undefined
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
  /** What each hero brings to the team: its outline on the graph. */
  const brought = useMemo(
    () => (teamKey ? engine.contributions(teamKey.split(','), mode, activeMap, enemyKey.split(',')) : {}),
    [teamKey, mode, activeMap, enemyKey],
  )
  /** The previewed hero as it would be once picked: its gain over the team without the hero it replaces. */
  const previewed =
    preview &&
    engine
      .options(
        team.filter((slug, i) => slug && i !== preview.slot),
        null,
        mode,
        activeMap,
        enemy,
      )
      .find((c) => c.slug === preview.candidate.slug)
  const slots = team.map((slug) => heroBySlug[slug] ?? null)
  const suggestions = slotSuggestions(team, current?.swaps ?? [])

  const intents = ranked ? intentsOf(team, confirmed) : []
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
  const landing = landingSlot(team, intents, pickerSlot)
  const target = targetSlot(step, pickerSlot, landing)

  const score = (next: string[]) => engine.recommend(next.filter(Boolean), mode, activeMap, [], enemy).score
  const save = (move: Move) => {
    if ('drafted' in move) return order.setDrafted(move.drafted)
    setTeam(move.slots)
    order.setPicks(move.picks)
    setPreview(null)
    setPickerSlot(null)
  }
  const put = (slot: number, slug: string) => save(putHero(draft, slot, slug, score))
  const startDrafting = () => {
    setPickerSlot(null)
    setDrafting(true)
  }
  const openSlot = (slot: number) => {
    setDrafting(takesPick(draft, slot))
    setPickerSlot(slot)
  }
  /** Plays the current turn. An open picker stays for the next one, until the last. */
  const play = (slug: string, slot = landing) => {
    const move = playTurn(draft, slot, slug, score)
    if (!move) return
    save(move)
    if (isLastTurn(order.steps)) setDrafting(false)
  }
  /** A suggestion: the pick itself on your turn, an intent before it. */
  const apply = (slot: number, slug: string) => (takesPick(draft, slot) ? play(slug, slot) : put(slot, slug))
  const undo = () => save(undoTurn(draft, score))
  const closePicker = () => {
    setDrafting(false)
    setPickerSlot(null)
    setPreview(null)
  }
  const pickMap = (slug: string) => {
    setMap(slug)
    setEditingMap(false)
  }
  /** Everything goes but the mode. */
  const restart = () => {
    const blank = readDraft('')
    closePicker()
    setMap(blank.map)
    setEditingMap(false)
    setTeam(blank.slots)
    order.setFirst(blank.first)
    order.setDrafted(blank.drafted)
    order.setPicks(blank.picks)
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
    /** Something was entered, which a new draft would clear. */
    started: !!map || first !== null || allSlots.some(Boolean),
    restart,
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
    brought: previewed ? { ...brought, [previewed.slug]: previewed } : brought,
    slots,
    suggestions,
    put,
    apply,
    closePicker,
  }
}
