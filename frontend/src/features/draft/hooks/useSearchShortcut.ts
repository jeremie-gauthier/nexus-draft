import { useEffect } from 'react'
import { flushSync } from 'react-dom'

type Keys = Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>

/** Cmd+K on a Mac, Ctrl+K elsewhere. AltGr, which types a character, counts as Ctrl+Alt: left out. */
export const isSearchShortcut = ({ key, metaKey, ctrlKey, altKey, shiftKey }: Keys) =>
  key.toLowerCase() === 'k' && metaKey !== ctrlKey && !altKey && !shiftKey

/** The shortcut goes to the page's search field, once `reveal` has shown the picker that holds it. */
export function useSearchShortcut(reveal: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isSearchShortcut(e)) return
      // The browser's own Ctrl+K goes to its address bar.
      e.preventDefault()
      flushSync(reveal)
      // A page shows one search field at a time: the maps' or the hero picker's.
      document.querySelector<HTMLInputElement>('input[type="search"]')?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [reveal])
}
