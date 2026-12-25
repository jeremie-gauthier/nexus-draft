import type { Bonus } from '../utils/bonuses'
import { ScoreRing } from './ScoreRing'
import './BonusIcon.css'

/** One of the score ring's badges among HTML, with the ring's own colours and pictures. */
export const BonusIcon = ({ bonus }: { bonus: Bonus }) => (
  // A ring of one bonus has its badge at the top: the box frames it, the CSS hides the ring.
  <svg className="bonus-icon" viewBox="-18 -60 36 36" aria-hidden="true">
    <ScoreRing bonuses={[bonus]} at={[0, 0]} r={40} />
  </svg>
)
