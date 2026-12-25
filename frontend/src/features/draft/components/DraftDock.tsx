import { useEffect, useRef, type MouseEvent } from 'react'
import { heroBySlug, type Hero } from '@/features/heroes'
import { isOwnPick, PHASES, stepLabel, stepTone, type Step } from '../utils/draftOrder'
import DraftedDisc from './DraftedDisc'
import './DraftDock.css'

type Props = {
  steps: Step[]
  /** The turn being played; -1 once the draft is over. */
  now: number
  /** Your first intent, ready to be confirmed on your turn. */
  intent: Hero | null
  /** Opens the picker on the current turn. */
  onPlay: () => void
  onConfirm: (slug: string) => void
  onUndo: () => void
  /** Offered once the draft is over. */
  onRestart: () => void
  /** Phone: no buttons beside the turns. The current turn is tapped to play it, the last one to undo it. */
  compact: boolean
}

const callToAction = ({ ours, ban }: Step) => {
  if (ours) return ban ? 'Bannir un héros' : 'Choisir mon héros'
  return ban ? 'Saisir le ban adverse' : 'Saisir le choix adverse'
}

/** The same, short enough to fit in the turn's own cell. */
const cellLabel = ({ ours, ban }: Step) => (ours ? (ban ? 'Bannir' : 'Choisir') : ban ? 'Ban adverse' : 'Choix adverse')

/** The ranked draft in a bar at the bottom: its 16 turns in order, and the one thing to do now. */
export default function DraftDock({ steps, now, intent, onPlay, onConfirm, onUndo, onRestart, compact }: Props) {
  const reel = useRef<HTMLDivElement>(null)
  // When the turns do not fit, they scroll sideways: keep the current one at the centre.
  useEffect(() => {
    if (now < 0 && !compact) return
    const centre = () => {
      const spot = reel.current?.querySelector<HTMLElement>('.now, .restart')
      if (spot) reel.current!.scrollLeft = spot.offsetLeft - (reel.current!.clientWidth - spot.offsetWidth) / 2
    }
    centre()
    // The turn's label is wider once its font has loaded.
    void document.fonts.ready.then(centre)
  }, [now, compact])

  /** Not on the second half of a double click on the last hero, whose picker just closed over the button. */
  const restart = (e: MouseEvent) => {
    if (e.detail < 2) onRestart()
  }

  const turn = steps[now]
  const last = (now < 0 ? steps.length : now) - 1
  const spot = (step: Step, i: number) => {
    const shape = `spot ${step.ours ? 'us' : 'them'}${step.ban ? ' ban' : ''}`
    if (i === now)
      return (
        <button
          // Not its index: once played, the button would turn into the one that undoes it, focus included.
          key="now"
          className={`${shape} now`}
          onClick={onPlay}
          aria-label={`${compact ? `${cellLabel(step)} : ` : ''}${stepLabel(step)}, étape ${i + 1}`}
        >
          {compact && cellLabel(step)}
        </button>
      )
    const hero = heroBySlug[step.slug]
    const disc = hero && <DraftedDisc hero={hero} tone={stepTone(step)} />
    if (compact && i === last && hero)
      return (
        <button key={i} className={`${shape} last`} onClick={onUndo}>
          <span className="word">Annuler</span>
          <span className="sr-only"> : </span>
          {disc}
          <svg className="back" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M6 3 3 6l3 3M3 6h6a3.5 3.5 0 0 1 0 7H7" />
          </svg>
        </button>
      )
    return (
      <span key={i} className={shape}>
        {disc}
      </span>
    )
  }

  return (
    <section className={compact ? 'dock compact' : 'dock'} tabIndex={-1} aria-label="Ordre du draft">
      <div className="reel" ref={reel}>
        {PHASES.map((p) => (
          <div key={p.from}>
            <h3>{p.title}</h3>
            <div className="turns">{steps.slice(p.from, p.to).map((step, j) => spot(step, p.from + j))}</div>
          </div>
        ))}
        {compact && now < 0 && (
          <div className="turns">
            <button className="restart" onClick={restart}>
              Nouveau draft
            </button>
          </div>
        )}
      </div>
      {!compact && (
        <div className="action">
          {intent && isOwnPick(turn) ? (
            <>
              <button className="play ours" onClick={() => onConfirm(intent.slug)}>
                Confirmer {intent.name}
              </button>
              <button className="other" onClick={onPlay}>
                Autre héros
              </button>
            </>
          ) : turn ? (
            <button className={`play ${stepTone(turn)}`} onClick={onPlay}>
              {callToAction(turn)}
            </button>
          ) : (
            <>
              <strong>Draft terminé</strong>
              <button className="play ours" onClick={restart}>
                Nouveau draft
              </button>
            </>
          )}
          {now !== 0 && (
            <button className="undo" onClick={onUndo}>
              Annuler
            </button>
          )}
        </div>
      )}
    </section>
  )
}
