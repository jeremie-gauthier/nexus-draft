import { useEffect, useState } from 'react'
import { voiceAudio } from './heroAssets'
import type { Hero } from './model'

/** Plays a speaking hero's recorded line until they stop speaking; true while it plays. */
export function useVoice(hero: Hero | null | undefined): boolean {
  const [playing, setPlaying] = useState(false)
  const slug = hero?.audio ? hero.slug : null
  useEffect(() => {
    if (!slug) return
    const audio = new Audio(voiceAudio(slug))
    audio.addEventListener('ended', () => setPlaying(false))
    // A blocked autoplay (no click on the page yet) just leaves the bubble silent.
    audio.play().then(
      () => setPlaying(true),
      () => {},
    )
    return () => {
      audio.pause()
      setPlaying(false)
    }
  }, [slug])
  return playing
}
