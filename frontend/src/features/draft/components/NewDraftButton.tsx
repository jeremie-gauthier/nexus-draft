import { useEffect, useState } from 'react'
import './NewDraftButton.css'

const DISARM_MS = 5000

type Props = {
  /** A draft in progress cannot be brought back: a second click confirms. */
  confirm: boolean
  onRestart: () => void
}

/** Clears the draft to start the next one. */
export default function NewDraftButton({ confirm, onRestart }: Props) {
  const [armed, setArmed] = useState(false)
  const asking = armed && confirm

  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), DISARM_MS)
    return () => clearTimeout(timer)
  }, [armed])

  return (
    <button
      className={`new-draft${asking ? ' asking' : ''}`}
      onBlur={() => setArmed(false)}
      onClick={(e) => {
        if (!confirm) return onRestart()
        // The second half of a double click confirms nothing.
        if (e.detail > 1) return
        if (armed) onRestart()
        else setArmed(true)
      }}
    >
      {asking ? 'Tout effacer ?' : 'Nouveau draft'}
    </button>
  )
}
