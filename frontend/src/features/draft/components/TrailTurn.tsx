import { stepLabel, type Step } from '../utils/draftOrder'
import './TrailTurn.css'

/** What a phone has room for: the colour already tells the team. */
const shortLabel = ({ ours, ban }: Step) => (ours ? (ban ? 'Bannir' : 'Choisir') : 'Adverse')

type Props = {
  steps: Step[]
  /** The current turn; -1 once the draft is over. */
  now: number
}

/** The ribbon's draft segment: whose turn it is, and how far the draft is. */
export default function TrailTurn({ steps, now }: Props) {
  const step = steps[now]
  if (!step)
    return (
      <strong>
        <span className="full">Draft terminé</span>
        <span className="brief">Terminé</span>
      </strong>
    )
  return (
    <>
      {/* A square bans, a disc picks: the dock's shapes. */}
      <span className={`mark ${step.ban ? 'ban' : 'pick'}`} />
      <strong>
        <span className="full">{stepLabel(step)}</span>
        <span className="brief">{shortLabel(step)}</span>
      </strong>
      <span className="count">
        <span className="sr-only">étape </span>
        {now + 1}/{steps.length}
      </span>
    </>
  )
}
