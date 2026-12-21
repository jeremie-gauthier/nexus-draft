import { MAPS } from '../api/maps'
import { cssVars } from '@/shared/utils/cssVars'
import { mapArt } from '../utils/assets'
import './MapBanner.css'

type Props = { slug: string; onChange: () => void }

/** The chosen map, as a strip of its art above the team. */
export default function MapBanner({ slug, onChange }: Props) {
  const map = MAPS.find((m) => m.slug === slug)
  if (!map) return null
  return (
    <div className="map-banner" style={cssVars({ '--art': `url(${mapArt(map.slug)})` })}>
      <div>
        {/* The art and the name say it is the map; the word "Carte" is left to screen readers. */}
        <p>
          <span className="sr-only">Carte : </span>
          {map.name}
        </p>
      </div>
      <button onClick={onChange}>Changer</button>
    </div>
  )
}
