import { useEffect, useRef, useState } from 'react'
import { MAPS } from '../api/maps'
import { cssVars } from '@/shared/utils/cssVars'
import { mapArt } from '../utils/assets'
import MapPicker from './MapPicker'
import { MapVerdictOverlay } from './MapVerdictMark'
import './MapBanner.css'

type Props = { slug: string; onPick: (slug: string) => void }

/** The chosen map, as a strip of its art above the team; the whole strip opens the map picker over the draft. */
export default function MapBanner({ slug, onPick }: Props) {
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  // The guard: StrictMode runs this twice, and showModal() throws on a dialog already open.
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal()
  }, [open])

  const map = MAPS.find((m) => m.slug === slug)
  if (!map) return null
  const close = () => dialog.current?.close()

  return (
    <>
      <button
        className="map-banner"
        style={cssVars({ '--art': `url(${mapArt(map.slug)})` })}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <span>
          {/* The art and the name say it is the map; the word "Carte" is left to screen readers. */}
          <span className="name">
            <span className="sr-only">Carte : </span>
            {map.name}
          </span>
          {/* Hidden from screen readers: each hero's label already says whether it is strong or weak here. */}
          <span className="legend" aria-hidden="true">
            <span>
              <i className="swatch strong">
                <MapVerdictOverlay verdict="strong" />
              </i>
              Fort
            </span>
            <span>
              <i className="swatch weak">
                <MapVerdictOverlay verdict="weak" />
              </i>
              Faible
            </span>
          </span>
        </span>
        <span className="change">
          Changer de carte <span aria-hidden="true">›</span>
        </span>
      </button>

      {/* Escape and the native close both land in onClose; a click on the backdrop hits the dialog itself. */}
      <dialog
        ref={dialog}
        className="map-dialog"
        aria-label="Changer de carte"
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        {open && (
          <div className="inner">
            <button className="close" aria-label="Fermer" onClick={close}>
              ✕
            </button>
            <MapPicker
              current={slug}
              onPick={(s) => {
                close()
                onPick(s)
              }}
            />
          </div>
        )}
      </dialog>
    </>
  )
}
