import { useEffect, useRef, useState } from 'react'
import { cssVars } from '@/shared/utils/cssVars'
import { joined } from '@/shared/utils/searchText'
import { mapArt } from '../utils/assets'
import { searchMaps } from '../utils/mapSearch'
import './MapPicker.css'

type Props = { current?: string; onPick: (slug: string, tile: HTMLElement) => void }

/** Ranked first step: the map, picked from illustrated tiles (a grid on desktop, banners on a phone). */
export default function MapPicker({ current, onPick }: Props) {
  const [query, setQuery] = useState('')
  const tiles = useRef<HTMLDivElement>(null)
  const search = useRef<HTMLInputElement>(null)
  // Ready to type; on a touch screen the keyboard would hide the maps, so it waits for a tap.
  useEffect(() => {
    if (matchMedia('(hover: hover)').matches) search.current?.focus()
  }, [])
  const q = joined(query)
  const shown = searchMaps(query)

  return (
    <section className="map-picker" aria-labelledby="map-picker-title">
      <div className="bar">
        <h2 id="map-picker-title">Sur quelle carte jouez-vous ?</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            // Enter picks the first map shown, once something is typed.
            if (q) tiles.current?.querySelector('button')?.click()
          }}
        >
          <input
            ref={search}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher une carte"
            aria-label="Rechercher une carte"
            aria-keyshortcuts="Meta+K Control+K"
          />
        </form>
      </div>
      {shown.length === 0 && <p className="empty">Aucune carte ne correspond à « {query} ».</p>}
      <div ref={tiles} className={`tiles${q ? ' searching' : ''}`}>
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
