import { MAPS } from '@/features/maps'
import type { Stage } from '../types/model'
import type { Step } from '../utils/draftOrder'
import TrailTurn from './TrailTurn'
import './WizardTrail.css'

type Props = {
  stage: Stage
  map: string | null
  /** Whether your team has the initiative; null until it is known. */
  first: boolean | null
  /** The draft's current turn; -1 once it is over. */
  now: number
  turns: Step[]
  onEditMap: () => void
  onEditInitiative: () => void
}

/** The ranked steps as a ribbon: what is done and how it was answered, where you are, what comes next. */
export default function WizardTrail({ stage, map, first, now, turns, onEditMap, onEditInitiative }: Props) {
  const steps = [
    { key: 'map', title: 'Carte', answer: MAPS.find((m) => m.slug === map)?.name, onEdit: onEditMap },
    {
      key: 'initiative',
      title: 'Initiative',
      answer: first === null ? undefined : first ? 'Mon équipe' : 'L’adversaire',
      // Once a hero is banned the turns are settled.
      onEdit: stage === 'draft' && now === 0 ? onEditInitiative : undefined,
    },
    {
      key: 'draft',
      title: 'Draft',
      answer: first === null ? undefined : now < 0 ? 'Terminé' : `${now + 1} sur ${turns.length}`,
    },
  ]

  return (
    <nav className={stage === 'draft' ? 'wizard-trail slim' : 'wizard-trail'} aria-label="Étapes de la partie classée">
      <ol>
        {steps.map(({ key, title, answer, onEdit }) => {
          const current = key === stage
          const done = !current && key !== 'draft' && answer !== undefined
          const playing = key === 'draft' && current
          const ours = playing ? turns[now]?.ours : key === 'initiative' ? first : undefined
          const side = ours === true ? ' us' : ours === false ? ' them' : ''
          const body = (
            <>
              <span className="seal">
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M3 8.5l3.5 3.5L13 4.5" />
                </svg>
              </span>
              <span className="words">
                <small className={stage === 'draft' ? 'sr-only' : undefined}>
                  {title}
                  {done && <span className="sr-only"> (fait)</span>}
                </small>
                <strong>{answer ?? (current ? 'À choisir' : 'À venir')}</strong>
              </span>
            </>
          )
          return (
            <li
              key={key}
              className={`at-${key}${done ? ' done' : ''}${side}`}
              aria-current={current ? 'step' : undefined}
              // The side you chose folds into its segment (stepTransition).
              data-land={key === 'initiative' ? key : undefined}
            >
              {done && onEdit ? (
                <button onClick={onEdit}>
                  {body}
                  <span className="edit">Modifier</span>
                </button>
              ) : (
                <div>{playing ? <TrailTurn steps={turns} now={now} /> : body}</div>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
