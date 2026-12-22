import { useMemo, useState } from 'react'
import { heroes, type Mode } from '@/features/heroes'
import { useMediaQuery } from '@/shared/hooks/useMediaQuery'
import { engine } from '../api/recommendations'
import { TEAM_SIZE, type Preview } from '../types/model'
import { place } from '../utils/twins'

export function useDraft() {
  const [mode, setMode] = useState<Mode>('quick_match')
  // In ranked (Icy Veins' general tier list) the map is known before the draft: it is picked first.
  const [map, setMap] = useState<string | null>(null)
  const ranked = mode === 'general'
  const choosingMap = ranked && !map
  /** The map heroes are rated on: only in ranked. */
  const activeMap = ranked ? map : null
  const [team, setTeam] = useState<string[]>(Array(TEAM_SIZE).fill(''))
  const [pickerSlot, setPickerSlot] = useState<number | null>(null)
  const [preview, setPreview] = useState<Preview | null>(null)
  const narrow = useMediaQuery('(max-width: 640px)')

  const teamKey = team.filter(Boolean).join(',')
  // Memoized: hovering re-renders often, the team rarely changes.
  const current = useMemo(
    () => (teamKey ? engine.recommend(teamKey.split(','), mode, activeMap) : null),
    [teamKey, mode, activeMap],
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

  const put = (slot: number, slug: string) => {
    setTeam((t) => place(t, slot, slug, (next) => engine.recommend(next.filter(Boolean), mode, activeMap).score))
    setPreview(null)
    setPickerSlot(null)
  }
  const closePicker = () => {
    setPickerSlot(null)
    setPreview(null)
  }

  return {
    mode,
    setMode,
    map,
    setMap,
    ranked,
    choosingMap,
    activeMap,
    team,
    pickerSlot,
    setPickerSlot,
    preview,
    setPreview,
    narrow,
    current,
    heroBySlug,
    slots,
    suggestions,
    put,
    closePicker,
  }
}
