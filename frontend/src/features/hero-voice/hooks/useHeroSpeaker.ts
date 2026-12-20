import { useCallback, useEffect, useRef, useState } from 'react'
import type { Hero } from '@/features/heroes'
import { hasImmersiveText, shouldDismissOnKey, voiceLine } from '../utils/voice'
import { useVoice } from './useVoice'

const AUTO_HIDE_MS = 2000

/** Shared explicit speech interaction for the desktop graph and the mobile list. */
export function useHeroSpeaker(slots: (Hero | null)[]) {
  const [speaker, setSpeaker] = useState<number | null>(null)
  const { playing, audio, play, stop } = useVoice()
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const wasPlaying = useRef(false)
  const returnFocus = useRef<HTMLElement | SVGElement | null>(null)

  const clearHide = useCallback(() => {
    if (hideTimer.current !== null) clearTimeout(hideTimer.current)
    hideTimer.current = null
  }, [])

  const listen = useCallback(
    (slot: number) => {
      clearHide()
      wasPlaying.current = false
      const active = document.activeElement
      if (active instanceof HTMLElement || active instanceof SVGElement) returnFocus.current = active
      const hero = slots[slot]
      if (!hero || !hasImmersiveText(hero)) {
        setSpeaker(null)
        stop()
        return
      }
      setSpeaker(slot)
      play(hero)
    },
    [slots, play, stop, clearHide],
  )

  const dismiss = useCallback(
    (restoreFocus = false) => {
      clearHide()
      wasPlaying.current = false
      setSpeaker(null)
      stop()
      if (restoreFocus) {
        const target = returnFocus.current
        requestAnimationFrame(() => {
          if (target?.isConnected) target.focus()
        })
      }
    },
    [clearHide, stop],
  )

  const toggle = useCallback(
    (slot: number) => {
      if (speaker === slot) dismiss(true)
      else listen(slot)
    },
    [speaker, dismiss, listen],
  )

  const active = speaker !== null || playing
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !shouldDismissOnKey(event.key, active)) return
      event.preventDefault()
      dismiss(true)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [active, dismiss])

  useEffect(() => {
    if (playing) {
      wasPlaying.current = true
      clearHide()
      return
    }
    if (!wasPlaying.current) return
    wasPlaying.current = false
    hideTimer.current = setTimeout(() => dismiss(true), AUTO_HIDE_MS)
  }, [playing, clearHide, dismiss])

  useEffect(() => () => clearHide(), [clearHide])

  const hero = speaker === null ? null : slots[speaker]
  const heroSlug = hero?.slug
  useEffect(() => {
    if (speaker === null) return
    // A slot replaced during playback must retire the previous hero's audio on that prop change.
    // oxlint-disable-next-line react/set-state-in-effect
    if (!heroSlug || (audio && audio.slug !== heroSlug)) dismiss()
  }, [speaker, heroSlug, audio, dismiss])

  const line = hero ? voiceLine(hero, slots) : undefined
  return { speaker, hero, line, playing, audio, toggle, dismiss }
}
