import { useState } from 'react'
import { cssVars } from '@/shared/utils/cssVars'
import { mapArt } from '../utils/assets'
import { searchMaps } from '../utils/mapSearch'
import './MapPicker.css'

type Props = { current?: string; onPick: (slug: string, tile: HTMLElement) => void }

/** Ranked first step: the map, picked from illustrated tiles (a grid on desktop, banners on a phone). */
export default function MapPicker({ current, onPick }: Props) {
  const [query, setQuery] = useState('')
  const shown = searchMaps(query)

  return (
    <section className="map-picker" aria-labelledby="map-picker-title">
      <div className="bar">
        <h2 id="map-picker-title">Sur quelle carte jouez-vous ?</h2>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher une carte"
          aria-label="Rechercher une carte"
        />
      </div>
      {shown.length === 0 && <p className="empty">Aucune carte ne correspond à « {query} ».</p>}
      <div className="tiles">
        {shown.map((m) => (
          <button
            key={m.slug}
            className="map-tile"
            aria-current={m.slug === current || undefined}
            style={cssVars({ '--art': `url(${mapArt(m.slug)})` })}
            onClick={(e) => onPick(m.slug, e.currentTarget)}
          >
            {m.name}
            <small>{m.objective}</small>
          </button>
        ))}
      </div>
    </section>
  )
}
