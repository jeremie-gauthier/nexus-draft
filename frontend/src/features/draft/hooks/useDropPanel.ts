import { useEffect, useRef, useState, type PointerEvent } from 'react'

/** Long enough to cross the opener, or go from it to its panel, without a flicker. */
const HOVER_MS = 150

/**
 * A panel opened by its button, closed by it, by Escape, or by a press or a focus anywhere else.
 * `id` is the panel's; its openers point to it with aria-controls.
 */
export function useDropPanel(id: string) {
  /** `peek`: only while hovered. */
  const [state, setState] = useState<'closed' | 'peek' | 'open'>('closed')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const shown = state !== 'closed'

  const set = (next: typeof state) => {
    clearTimeout(timer.current)
    setState(next)
  }
  const hover = (from: typeof state, to: typeof state) => (e: PointerEvent) => {
    // A touch also "hovers": its click decides.
    if (e.pointerType !== 'mouse') return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setState((s) => (s === from ? to : s)), HOVER_MS)
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  useEffect(() => {
    if (!shown) return
    const close = () => {
      clearTimeout(timer.current)
      setState('closed')
    }
    const onOutside = (e: Event) => {
      if (!(e.target as Element).closest?.(`#${id}, [aria-controls="${id}"], [data-opens="${id}"]`)) close()
    }
    // Captured before the voice band's: one Escape closes one thing.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopImmediatePropagation()
      if (document.activeElement?.closest(`#${id}`)) {
        document.querySelector<HTMLElement>(`[aria-controls="${id}"]`)?.focus()
      }
      close()
    }
    document.addEventListener('pointerdown', onOutside)
    document.addEventListener('focusin', onOutside)
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onOutside)
      document.removeEventListener('focusin', onOutside)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [shown, id])

  const hoverProps = { onPointerEnter: hover('closed', 'peek'), onPointerLeave: hover('peek', 'closed') }
  /** A click keeps open what the hover only showed. */
  const toggle = () => set(state === 'open' ? 'closed' : 'open')

  return {
    id,
    shown,
    open: () => set('open'),
    toggle,
    /** For the opener and the panel, when a hover is enough to show it. */
    hoverProps,
    /** For a decoration that opens it too, hovered or pressed: it is no button, a keyboard does not reach it. */
    areaProps: { 'data-opens': id, onClick: toggle, ...hoverProps },
  }
}

export type DropPanel = ReturnType<typeof useDropPanel>
