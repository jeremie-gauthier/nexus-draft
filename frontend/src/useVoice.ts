import { useEffect, useState, type RefObject } from 'react'
import { voiceAudio } from './heroAssets'
import type { Hero } from './model'

export type VoiceAudio = { slug: string; element: HTMLAudioElement }

/** Plays a speaking hero's recorded line until they stop speaking; true while it plays. */
export function useVoice(hero: Hero | null | undefined, audioRef?: RefObject<VoiceAudio | null>): boolean {
  const [playing, setPlaying] = useState(false)
  const slug = hero?.audio ? hero.slug : null
  useEffect(() => {
    if (!slug) return
    let active = true
    const next = new Audio(voiceAudio(slug))
    const ended = () => {
      if (active) setPlaying(false)
    }
    if (audioRef) audioRef.current = { slug, element: next }
    next.addEventListener('ended', ended)
    // A blocked autoplay (no click on the page yet) just leaves the captions silent.
    next.play().then(
      () => {
        if (active) setPlaying(true)
      },
      () => {},
    )
    return () => {
      active = false
      next.pause()
      next.removeEventListener('ended', ended)
      if (audioRef?.current?.element === next) audioRef.current = null
      setPlaying(false)
    }
  }, [slug, audioRef])
  return playing
}
