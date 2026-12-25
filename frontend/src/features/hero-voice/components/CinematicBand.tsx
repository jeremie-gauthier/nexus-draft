import { useEffect, useMemo, useRef } from 'react'
import { portrait, roleKey, type Hero, type Role } from '@/features/heroes'
import type { VoiceAudio } from '../hooks/useVoice'
import { spokenWordCount, voiceWords } from '../utils/voice'
import './CinematicBand.css'

type Props = {
  hero: Hero
  role?: Role
  text: string
  audio: VoiceAudio | null
  playing: boolean
  onClose: () => void
}

/** Cinematic subtitles: role-coloured hero medal, name and words lighting up with the recorded voice. */
export default function CinematicBand({ hero, role, text, audio, playing, onClose }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const words = useMemo(() => voiceWords(text), [text])

  useEffect(() => {
    const band = root.current
    if (!band) return
    const said = band.querySelector<HTMLElement>('.said')
    const spans = [...band.querySelectorAll<HTMLElement>('.word')]
    spans.forEach((span) => span.classList.remove('lit'))
    if (said) said.scrollTop = 0
    if (!playing || !audio || audio.slug !== hero.slug) return
    const element = audio.element

    let frame = 0
    let shown = -1
    const update = () => {
      const progress =
        Number.isFinite(element.duration) && element.duration > 0 ? element.currentTime / element.duration : 0
      const count = spokenWordCount(words, text.length, progress)
      if (count !== shown) {
        spans.forEach((span, i) => span.classList.toggle('lit', i < count))
        const current = spans[count - 1]
        if (said && current) {
          const top = current.offsetTop
          if (top < said.scrollTop || top > said.scrollTop + said.clientHeight - 24) {
            said.scrollTop = Math.max(0, top - said.clientHeight / 2)
          }
        }
        shown = count
      }
      frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [audio, hero.slug, playing, text.length, words])

  return (
    <div
      ref={root}
      className={`cinematic-band role-frame ${role ? roleKey(role) : ''}${playing ? ' playing' : ''}`}
      aria-live="polite"
      aria-atomic="true"
    >
      <img className="medal" src={portrait(hero.slug)} alt="" />
      <div>
        <div className="who">{hero.name}</div>
        <p className="said" lang="en">
          <span className="sr-only">{text}</span>
          {words.map((word) => (
            <span key={word.start} className="word" aria-hidden="true">
              {word.text}{' '}
            </span>
          ))}
        </p>
      </div>
      <button
        type="button"
        className="band-close"
        aria-label="Fermer le bandeau"
        aria-keyshortcuts="Escape"
        onClick={onClose}
      >
        ×
      </button>
    </div>
  )
}
