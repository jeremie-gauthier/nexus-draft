import type { Hero } from './model'

/** What a hero says about their team: the recorded line if any, else the synergy line naming a teammate, else their first one. */
export const voiceLine = (hero: Hero, team: (Hero | null)[]): string | undefined =>
  hero.audio
    ? hero.voice?.[0]
    : (hero.voice?.find((line) => team.some((t) => t && t !== hero && line.includes(t.name))) ?? hero.voice?.[0])

/** Whether this portrait belongs to the hero whose recorded voice is currently playing. */
export const isSpeaking = (voiced: boolean, speaker: Hero | null | undefined, hero: Hero | null | undefined): boolean =>
  voiced && !!speaker && speaker.slug === hero?.slug

/** Escape only dismisses speech when a speaker or caption is active. */
export const shouldDismissOnKey = (key: string, active: boolean): boolean => active && key === 'Escape'

export type VoiceWord = { text: string; start: number }

/** Words and their character offsets, used both as stable keys and as approximate speech timestamps. */
export const voiceWords = (text: string): VoiceWord[] => {
  if (!text) return []
  let start = 0
  return text.split(' ').map((word) => {
    const current = { text: word, start }
    start += word.length + 1
    return current
  })
}

/** How many words have started at this fraction of the recorded line. Mockup timing stands in for word timestamps. */
export const spokenWordCount = (words: VoiceWord[], textLength: number, progress: number): number => {
  const clamped = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0
  const position = Math.floor(clamped * textLength)
  return words.filter((word) => word.start <= position).length
}
