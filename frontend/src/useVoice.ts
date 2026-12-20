import { useCallback, useEffect, useRef, useState } from 'react'
import { voiceAudio } from './heroAssets'
import type { Hero } from './model'
import { hasVoiceAudio } from './voice'

export type VoiceAudio = { slug: string; element: HTMLAudioElement }

/** Explicit audio controller: nothing plays until play(hero) is called. */
export function useVoice() {
  const [playing, setPlaying] = useState(false)
  const [audio, setAudio] = useState<VoiceAudio | null>(null)
  const request = useRef(0)
  const current = useRef<VoiceAudio | null>(null)

  const stop = useCallback(() => {
    request.current += 1
    current.current?.element.pause()
    current.current = null
    setAudio(null)
    setPlaying(false)
  }, [])

  const play = useCallback((hero: Hero) => {
    request.current += 1
    const id = request.current
    current.current?.element.pause()
    if (!hasVoiceAudio(hero)) {
      current.current = null
      setAudio(null)
      setPlaying(false)
      return
    }
    const element = new Audio(voiceAudio(hero.slug))
    const next = { slug: hero.slug, element }
    current.current = next
    setAudio(next)
    setPlaying(false)
    element.addEventListener(
      'ended',
      () => {
        if (request.current === id) setPlaying(false)
      },
      { once: true },
    )
    element.play().then(
      () => {
        if (request.current === id) setPlaying(true)
      },
      () => {
        if (request.current === id) setPlaying(false)
      },
    )
  }, [])

  useEffect(
    () => () => {
      request.current += 1
      current.current?.element.pause()
      current.current = null
    },
    [],
  )

  return { playing, audio, play, stop }
}
