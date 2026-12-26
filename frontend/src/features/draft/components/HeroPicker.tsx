import { useEffect, useRef, useState } from 'react'
import { portrait, ROLES, roleIcon, roleLabel, TIERS, waveclearLabel, type Hero, type Mode } from '@/features/heroes'
import { mapVerdict, verdictLabel } from '@/features/maps'
import { engine } from '../api/recommendations'
import { TEAM_SIZE, type BanAdvice, type Candidate } from '../types/model'
import { banReasons } from '../utils/banReasons'
import { isSearch, searchHeroes } from '../utils/heroSearch'
import { matchupLabel } from '../utils/matchupLabel'
import { removeLabel } from '../utils/slotLabels'
import type { Tone } from '../utils/draftOrder'
import { banBonuses, pickBonuses } from '../utils/bonuses'
import { whereTaken } from '../utils/whereTaken'
import { HeroPortraitBox } from './HeroPortrait'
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
  /** Narrow view: the picker covers the page and behaves as a modal dialog. */
  modal: boolean
  onPreview: (c: Candidate | null) => void
  onPick: (slug: string) => void
  /** Frees the slot of the hero being changed. */
  onRemove: () => void
  onClose: () => void
}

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
  modal,
  onPreview,
  onPick,
  onRemove,
  onClose,
}: Props) {
  const [query, setQuery] = useState('')
  const picked = team.filter(Boolean)
  // Not memoized: scoring 91 heroes takes well under a millisecond.
  // The enemy may still pick once your team is full: no slot is left to score for.
  const options =
    replacing || picked.length < TEAM_SIZE ? engine.options(picked, replacing?.slug ?? null, mode, map, enemy) : []
  const bySlug = Object.fromEntries(options.map((c) => [c.slug, c]))
  const threats = bans && Object.fromEntries(bans.all.map((b) => [b.slug, b]))
  // A dialog role is not allowed on an <aside>.
  const Panel = modal ? 'div' : 'aside'
  const panel = useRef<HTMLDivElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const body = useRef<HTMLDivElement>(null)
  /** Ready to type; on a touch screen the keyboard would hide half the heroes, so it waits for a tap. */
  const focusSearch = () => (matchMedia('(hover: hover)').matches ? search : panel).current?.focus()

  // Crossing the narrow width swaps the panel's tag, which drops the focus.
  useEffect(focusSearch, [modal])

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

  /** -1 for a hero unranked in this mode. */
  const tierIndex = (h: Hero) => TIERS.findIndex((t) => t === h.ranks[mode]?.tier)
  const found = searchHeroes(query)
  const searching = isSearch(query)
  const shown = heroes
    .filter((h) => (!picked.includes(h.slug) || intents.includes(h.slug)) && found.has(h.slug))
    .toSorted((a, b) => tierIndex(a) - tierIndex(b) || a.name.localeCompare(b.name))
  const recoSlugs = new Set((bans?.top ?? recommended).map((c) => c.slug))
  const topBans =
    bans?.top.flatMap((ban) => shown.filter((h) => h.slug === ban.slug).map((hero) => ({ ban, hero }))) ?? []
  const groups: { title: string; icon?: string; reco?: boolean; list: Hero[] }[] = [
    { title: 'Vos intentions', list: turn?.tone === 'ours' ? shown.filter((h) => intents.includes(h.slug)) : [] },
    { title: 'Recommandés', reco: true, list: bans ? [] : shown.filter((h) => recoSlugs.has(h.slug)) },
    ...ROLES.map((r) => ({
      title: roleLabel(r),
      icon: roleIcon(r),
      list: shown.filter((h) => h.ranks[mode]?.roles.includes(r)),
    })),
    { title: 'Non classés dans ce mode', list: shown.filter((h) => !h.ranks[mode]) },
  ].filter((g) => g.list.length)

  const chip = (h: Hero, reason?: string) => {
    const c = bySlug[h.slug]
    const threat = threats?.[h.slug]
    const points = threats ? threat?.score : c?.gain
    const bonuses = threats ? threat && banBonuses(threat) : c && pickBonuses(c)
    const verdict = mapVerdict(h, map)
    return (
      <button
        key={h.slug}
        className={`chip${recoSlugs.has(h.slug) ? (bans ? ' reco to-ban' : ' reco') : ''}`}
        title={`${h.name}${h.ranks[mode] ? `, ${h.ranks[mode].roles.map((r) => roleLabel(r)).join(', ')}` : ''}${verdictLabel(verdict)}${waveclearLabel(h)}${c && !bans ? matchupLabel(c) : ''}`}
        onMouseEnter={() => c && onPreview(c)}
        onFocus={() => c && onPreview(c)}
        onClick={() => {
          onPick(h.slug)
          // In a ranked draft the picker stays open: ready to search the next turn's hero.
          setQuery('')
          focusSearch()
        }}
      >
        <HeroPortraitBox
          hero={h}
          mode={mode}
          score={bonuses && points !== undefined ? { points, bonuses } : null}
          tone={recoSlugs.has(h.slug) && bans ? 'ban' : intents.includes(h.slug) ? 'intent' : undefined}
        />
        <span className="n">{h.name}</span>
        {reason && <span className="why">{reason}</span>}
      </button>
    )
  }

  return (
    <Panel
      ref={panel}
      tabIndex={-1}
      className="hero-picker"
      role={modal ? 'dialog' : undefined}
      aria-modal={modal || undefined}
      aria-labelledby="picker-title"
    >
      <div className="head">
        <div className="row">
          <h2 id="picker-title" className={turn?.tone}>
            {turn?.label ?? (replacing ? `Remplacer ${replacing.name}` : 'Choisir un héros')}
          </h2>
          <button className="close" onClick={onClose} aria-label="Fermer">
            ×
          </button>
        </div>
        <form
          className="search"
          onSubmit={(e) => {
            e.preventDefault()
            // Enter picks the first hero shown, once something is typed: a stray one must not play a turn.
            if (searching) body.current?.querySelector<HTMLElement>('.chip')?.click()
          }}
        >
          <input
            ref={search}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              // A list scrolled down would hide the hero Enter picks.
              body.current?.scrollTo(0, 0)
            }}
            placeholder="Rechercher un héros"
            aria-label="Rechercher un héros"
            aria-keyshortcuts="Meta+K Control+K"
          />
        </form>
      </div>
      <div ref={body} className={`body${searching ? ' searching' : ''}`} onMouseLeave={() => onPreview(null)}>
        {/* Not on a draft's turn, which fills a slot; nor in a search, whose first hero Enter picks. */}
        {replacing && !turn && !searching && (
          <button
            className="leave"
            onClick={onRemove}
            onMouseEnter={() => onPreview(null)}
            onFocus={() => onPreview(null)}
          >
            <img src={portrait(replacing.slug)} alt="" />
            <span>
              <b>{removeLabel(replacing)}</b>
              <small>L'emplacement redevient libre</small>
            </span>
          </button>
        )}
        {found.size === 0 && <p className="empty">Aucun héros ne correspond à « {query} ».</p>}
        {shown.length === 0 &&
          [...found].map((slug) => (
            <p key={slug} className="empty">
              {whereTaken(slug, picked, enemy)}
            </p>
          ))}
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
    </Panel>
  )
}
