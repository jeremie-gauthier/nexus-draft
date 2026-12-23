import { flushSync } from 'react-dom'

const setName = (el: Element | null | undefined, value: string) => {
  if (el) (el as HTMLElement).style.viewTransitionName = value
}

/** What a step hands over to the next: the clicked picture, and the kind of element it becomes (`data-land`). */
export type Handover = { picked: HTMLElement; land: 'map' | 'initiative' }

/**
 * Moves the ranked wizard one step with the View Transitions API; stepTransition.css animates it.
 * The picked picture flies to its place in the next screen, and the side left out leaves like a gate.
 * Without the API, or with reduced motion, the step just changes.
 */
export function stepTransition(update: () => void, handover?: Handover) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return update()
  const { dataset } = document.documentElement
  const move = handover?.land ?? 'back'
  dataset.move = move
  for (const side of document.querySelectorAll('.shore')) {
    if (move === 'initiative') setName(side, side.classList.contains('us') ? 'gate-us' : 'gate-them')
  }
  setName(handover?.picked, 'pick')
  let landing: Element | null = null
  const run = document.startViewTransition(() => {
    flushSync(update)
    window.scrollTo(0, 0)
    landing = document.querySelector(`[data-land="${move}"]`)
    setName(landing, 'pick')
  })
  // A second click during a transition skips the first: `finished` still settles, and only then are names dropped.
  void run.finished.finally(() => {
    document.removeEventListener('click', hurry)
    setName(landing, '')
    if (!document.activeViewTransition) delete dataset.move
  })
  /** The animation covers the page and swallows clicks: one made meanwhile ends it and goes to the button below. */
  const hurry = ({ target, detail, clientX, clientY }: MouseEvent) => {
    // A double click on a map must not choose a side too.
    if (target !== document.documentElement || detail > 1) return
    run.skipTransition()
    void run.finished.then(() => document.elementFromPoint(clientX, clientY)?.closest('button')?.click())
  }
  document.addEventListener('click', hurry)
}
