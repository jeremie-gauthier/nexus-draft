import { WaveclearIcon } from '@/features/heroes'
import { WAVECLEAR_NEEDED } from '../utils/engine'
import './WaveSeal.css'

/** The team's waveclear as a socket shaped like the role seals, filling with water per waveclear hero. */
export default function WaveSeal({ count }: { count: number }) {
  const state = count >= WAVECLEAR_NEEDED ? ' full' : count > 0 ? ' half' : ''
  return (
    <span
      className={`wave-seal${state}`}
      role="img"
      aria-label={`Waveclear : ${count} héros sur ${WAVECLEAR_NEEDED}`}
      title="Héros avec un bon waveclear"
    >
      <span className="glow">
        <span className="gem">
          <span className="inner">
            <span className="water" style={{ height: `${(100 * count) / WAVECLEAR_NEEDED}%` }} />
          </span>
          <WaveclearIcon size={22} />
        </span>
      </span>
      <span>
        Waveclear {count}/{WAVECLEAR_NEEDED}
      </span>
    </span>
  )
}
