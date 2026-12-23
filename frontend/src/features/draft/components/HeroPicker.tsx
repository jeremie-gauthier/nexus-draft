import { useEffect, useRef, useState } from 'react'
import {
  ROLES,
  portrait,
  roleIcon,
  WaveclearBadge,
  WaveclearIcon,
  waveclearLabel,
  type Hero,
  type Mode,
} from '@/features/heroes'
import { mapVerdict, verdictLabel } from '@/features/maps'
import { signed } from '@/shared/utils/format'
import { engine } from '../api/recommendations'
import { TEAM_SIZE, type BanAdvice, type Candidate } from '../types/model'
import { banReasons } from '../utils/banReasons'
import { matchupLabel } from '../utils/matchupLabel'
import type { Tone } from '../utils/draftOrder'
import { banBonuses, pickBonuses } from '../utils/bonuses'
import { ScoreRingOverlay } from './ScoreRing'
import './HeroPicker.css'

type Props = {
  /** The ranked draft's turn, in place of the slot's title. */
  turn?: { label: string; tone: Tone }
  team: string[]
  /** The enemy's picks so far: heroes are also scored against them. */
  enemy: string[]
  /** Heroes of the team still open to a pick or a ban: listed first on your own pick. */
  intents: string[]
  /** Hero whose slot is being changed; null for an empty slot. */
  replacing: Hero | null
  mode: Mode
  /** Chosen map (ranked only): labels say which heroes are strong or weak on it. */
  map: string | null
  heroes: Hero[]
  /** The slot's suggestion bubbles, shown first. */
  recommended: Candidate[]
  /** On your own ban: the scores shown are then the heroes' threat, not their gain for your team. */
  bans: BanAdvice | null
  onPreview: (c: Candidate | null) => void
  onPick: (slug: string) => void
  onClose: () => void
}

const TIERS = 'SABCD'

export default function HeroPicker({
  turn,
  team,
  enemy,
  intents,
  replacing,
  mode,
  map,
  heroes,
  recommended,
  bans,
  onPreview,
  onPick,
  onClose,
}: Props) {
  const [query, setQuery] = useState('')
  const [wavesOnly, setWavesOnly] = useState(false)
  const picked = team.filter(Boolean)
  // Not memoized: scoring 91 heroes takes well under a millisecond.
  // The enemy may still pick once your team is full: no slot is left to score for.
  const options =
    replacing || picked.length < TEAM_SIZE ? engine.options(picked, replacing?.slug ?? null, mode, map, enemy) : []
  const bySlug = Object.fromEntries(options.map((c) => [c.slug, c]))
  const threats = bans && Object.fromEntries(bans.all.map((b) => [b.slug, b]))
  const panel = useRef<HTMLElement>(null)
  const search = useRef<HTMLInputElement>(null)
  /** Ready to type; on a touch screen the keyboard would hide half the heroes, so it waits for a tap. */
  const focusSearch = () => (matchMedia('(hover: hover)').matches ? search : panel).current?.focus()

  useEffect(focusSearch, [])

  useEffect(() => {
    // Capture Escape before the speech hook: the picker closes first, the band on the next press.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopImmediatePropagation()
      onClose()
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [onClose])

  const q = query.trim().toLowerCase()
  const shown = heroes
    .filter(
      (h) =>
        (!picked.includes(h.slug) || intents.includes(h.slug)) &&
        h.name.toLowerCase().includes(q) &&
        (!wavesOnly || h.waveclear),
    )
    .toSorted(
      (a, b) =>
        TIERS.indexOf(a.ranks[mode]?.tier ?? 'Z') - TIERS.indexOf(b.ranks[mode]?.tier ?? 'Z') ||
        a.name.localeCompare(b.name),
    )
  const recoSlugs = new Set((bans?.top ?? recommended).map((c) => c.slug))
  const topBans =
    bans?.top.flatMap((ban) => shown.filter((h) => h.slug === ban.slug).map((hero) => ({ ban, hero }))) ?? []
  const groups: { title: string; icon?: string; reco?: boolean; list: Hero[] }[] = [
    { title: 'Vos intentions', list: turn?.tone === 'ours' ? shown.filter((h) => intents.includes(h.slug)) : [] },
    { title: 'Recommandés', reco: true, list: bans ? [] : shown.filter((h) => recoSlugs.has(h.slug)) },
    ...ROLES.map((r) => ({ title: r, icon: roleIcon(r), list: shown.filter((h) => h.ranks[mode]?.roles.includes(r)) })),
    { title: 'Non classés dans ce mode', list: shown.filter((h) => !h.ranks[mode]) },
  ].filter((g) => g.list.length)

  const chip = (h: Hero, reason?: string) => {
    const c = bySlug[h.slug]
    const threat = threats?.[h.slug]
    const points = threats ? threat?.score : c?.gain
    /** A scored hero wears its score's ring in place of its tier and waveclear badges. */
    const bonuses = threats ? threat && banBonuses(threat) : c && pickBonuses(c)
    const tier = h.ranks[mode]?.tier
    const verdict = mapVerdict(h, map)
    return (
      <button
        key={h.slug}
        className={`chip${bonuses ? ' ringed' : ''}${recoSlugs.has(h.slug) ? (bans ? ' reco to-ban' : ' reco') : ''}`}
        title={`${h.name}${h.ranks[mode] ? `, ${h.ranks[mode].roles.join(', ')}` : ''}${verdictLabel(verdict)}${waveclearLabel(h)}${c && !bans ? matchupLabel(c) : ''}`}
        onMouseEnter={() => c && onPreview(c)}
        onFocus={() => c && onPreview(c)}
        onClick={() => {
          onPick(h.slug)
          // In a ranked draft the picker stays open: ready to search the next turn's hero.
          setQuery('')
          focusSearch()
        }}
      >
        <img src={portrait(h.slug)} alt="" />
        {bonuses && <ScoreRingOverlay bonuses={bonuses} />}
        {!bonuses && h.waveclear && <WaveclearBadge />}
        {!bonuses && tier && (
          <span className={`tier-seal t-${tier}`}>
            <span>{tier}</span>
          </span>
        )}
        {points !== undefined && <span className={`g${points > 0 ? '' : ' flat'}`}>{signed(points)}</span>}
        <span className="n">{h.name}</span>
        {reason && <span className="why">{reason}</span>}
      </button>
    )
  }

  return (
    <aside ref={panel} tabIndex={-1} className="hero-picker" aria-labelledby="picker-title">
      <div className="head">
        <div className="row">
          <h2 id="picker-title" className={turn?.tone}>
            {turn?.label ?? (replacing ? `Remplacer ${replacing.name}` : 'Choisir un héros')}
          </h2>
          <button className="close" onClick={onClose} aria-label="Fermer">
            ×
          </button>
        </div>
        <div className="search">
          <input
            ref={search}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un héros"
            aria-label="Rechercher un héros"
          />
          <button className="waves-filter" aria-pressed={wavesOnly} onClick={() => setWavesOnly(!wavesOnly)}>
            <WaveclearIcon />
            Waveclear
          </button>
        </div>
      </div>
      <div className="body" onMouseLeave={() => onPreview(null)}>
        {groups.length === 0 && (
          <p className="empty">
            {wavesOnly ? 'Aucun héros avec un bon waveclear' : 'Aucun héros'} ne correspond à « {query} ».
          </p>
        )}
        {topBans.length > 0 && (
          <section className="reco bans">
            <h3>Bans recommandés</h3>
            <div className="chips">{topBans.map(({ ban, hero }) => chip(hero, banReasons(ban)))}</div>
          </section>
        )}
        {groups.map((g) => (
          <section key={g.title} className={g.reco ? 'reco' : undefined}>
            <h3>
              {g.icon && <img src={g.icon} alt="" />}
              {g.title} <small>{g.list.length}</small>
            </h3>
            <div className="chips">{g.list.map((h) => chip(h))}</div>
          </section>
        ))}
      </div>
    </aside>
  )
}
