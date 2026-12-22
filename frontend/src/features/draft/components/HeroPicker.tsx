import { useEffect, useState } from 'react'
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
import { mapVerdict, MapVerdictOverlay, verdictLabel } from '@/features/maps'
import { signed } from '@/shared/utils/format'
import { engine } from '../api/recommendations'
import type { Candidate } from '../types/model'
import './HeroPicker.css'

type Props = {
  team: string[]
  /** Hero whose slot is being changed; null for an empty slot. */
  replacing: Hero | null
  mode: Mode
  /** Chosen map (ranked only): heroes strong or weak on it are marked. */
  map: string | null
  heroes: Hero[]
  /** The slot's suggestion bubbles, shown first. */
  recommended: Candidate[]
  onPreview: (c: Candidate | null) => void
  onPick: (slug: string) => void
  onClose: () => void
}

const TIERS = 'SABCD'

export default function HeroPicker({
  team,
  replacing,
  mode,
  map,
  heroes,
  recommended,
  onPreview,
  onPick,
  onClose,
}: Props) {
  const [query, setQuery] = useState('')
  const [wavesOnly, setWavesOnly] = useState(false)
  const picked = team.filter(Boolean)
  // Not memoized: scoring 91 heroes takes well under a millisecond.
  const bySlug = Object.fromEntries(engine.options(picked, replacing?.slug ?? null, mode, map).map((c) => [c.slug, c]))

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
    .filter((h) => !picked.includes(h.slug) && h.name.toLowerCase().includes(q) && (!wavesOnly || h.waveclear))
    .toSorted(
      (a, b) =>
        TIERS.indexOf(a.ranks[mode]?.tier ?? 'Z') - TIERS.indexOf(b.ranks[mode]?.tier ?? 'Z') ||
        a.name.localeCompare(b.name),
    )
  const recoSlugs = new Set(recommended.map((c) => c.slug))
  const groups: { title: string; icon?: string; reco?: boolean; list: Hero[] }[] = [
    { title: 'Recommandés', reco: true, list: shown.filter((h) => recoSlugs.has(h.slug)) },
    ...ROLES.map((r) => ({ title: r, icon: roleIcon(r), list: shown.filter((h) => h.ranks[mode]?.roles.includes(r)) })),
    { title: 'Non classés dans ce mode', list: shown.filter((h) => !h.ranks[mode]) },
  ].filter((g) => g.list.length)

  const chip = (h: Hero) => {
    const c = bySlug[h.slug]
    const tier = h.ranks[mode]?.tier
    const verdict = mapVerdict(h, map)
    return (
      <button
        key={h.slug}
        className={`chip${recoSlugs.has(h.slug) ? ' reco' : ''}`}
        title={`${h.name}${h.ranks[mode] ? `, ${h.ranks[mode].roles.join(', ')}` : ''}${verdictLabel(verdict)}${waveclearLabel(h)}`}
        onMouseEnter={() => c && onPreview(c)}
        onFocus={() => c && onPreview(c)}
        onClick={() => onPick(h.slug)}
      >
        <img src={portrait(h.slug)} alt="" />
        {verdict && <MapVerdictOverlay verdict={verdict} className="on-chip" />}
        {h.waveclear && <WaveclearBadge />}
        {tier && (
          <span className={`tier-seal t-${tier}`}>
            <span>{tier}</span>
          </span>
        )}
        {c && <span className={`g${c.gain > 0 ? '' : ' flat'}`}>{signed(c.gain)}</span>}
        <span className="n">{h.name}</span>
      </button>
    )
  }

  return (
    <aside className="hero-picker" aria-labelledby="picker-title">
      <div className="head">
        <div className="row">
          <h2 id="picker-title">{replacing ? `Remplacer ${replacing.name}` : 'Choisir un héros'}</h2>
          <button className="close" onClick={onClose} aria-label="Fermer">
            ×
          </button>
        </div>
        <div className="search">
          <input
            type="search"
            autoFocus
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
        {groups.map((g) => (
          <section key={g.title} className={g.reco ? 'reco' : undefined}>
            <h3>
              {g.icon && <img src={g.icon} alt="" />}
              {g.title} <small>{g.list.length}</small>
            </h3>
            <div className="chips">{g.list.map(chip)}</div>
          </section>
        ))}
      </div>
    </aside>
  )
}
