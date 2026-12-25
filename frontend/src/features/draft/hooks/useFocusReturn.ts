import { useLayoutEffect, useRef } from 'react'

/** Gives the focus back when the modal picker closes: it leaves with it, and the page was inert meanwhile. */
export function useFocusReturn(modalOpen: boolean) {
  const opener = useRef<HTMLElement | null>(null)
  // Layout effect: it runs before the picker takes the focus, and once the page is no longer inert.
  useLayoutEffect(() => {
    if (modalOpen) opener.current = document.activeElement as HTMLElement
    else if (opener.current) {
      // The turn that opened the picker may be gone: back to the current one. After the last, to the dock itself:
      // on its "Nouveau draft", an Enter still held down would clear the draft.
      const back = opener.current.isConnected
        ? opener.current
        : (document.querySelector<HTMLElement>('.dock .now') ?? document.querySelector<HTMLElement>('.dock'))
      back?.focus({ preventScroll: true })
      opener.current = null
    }
  }, [modalOpen])
}
