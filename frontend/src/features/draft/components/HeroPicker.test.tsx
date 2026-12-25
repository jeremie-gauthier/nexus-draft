import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { heroes } from '@/features/heroes'
import type { BanAdvice } from '../types/model'
import type { Tone } from '../utils/draftOrder'
import HeroPicker from './HeroPicker'

const team = ['jaina', 'uther', 'raynor', 'muradin', 'thrall']
const picker = (tone: Tone, intents: string[], bans: BanAdvice | null = null, modal = false) =>
  renderToStaticMarkup(
    <HeroPicker
      turn={{ label: 'Le tour', tone }}
      team={team}
      enemy={[]}
      intents={intents}
      replacing={null}
      mode="ranked"
      map="cursed-hollow"
      heroes={heroes.filter((h) => h.slug !== 'blaze')}
      recommended={[]}
      bans={bans}
      modal={modal}
      onPreview={() => {}}
      onPick={() => {}}
      onClose={() => {}}
    />,
  )

it('opens for the last enemy pick, your team being full', () => {
  const html = picker('enemy', [])
  expect(html).toContain('Arthas')
  expect(html).not.toContain('Jaina')
})

it('offers intents to every turn, and first on your own pick', () => {
  expect(picker('enemy', ['jaina'])).toContain('Jaina')
  expect(picker('enemy', ['jaina'])).not.toContain('Vos intentions')
  expect(picker('ours', ['jaina'])).toContain('Vos intentions')
  expect(picker('ours', ['jaina'])).not.toContain('Uther')
})

it('suggests bans with their reasons, scored as threats', () => {
  const ban = {
    slug: 'varian',
    tier: 'B' as const,
    score: 7,
    map: 1,
    tier_gain: 0,
    synergy_gain: 2,
    counters: ['jaina', 'uther'],
    partners: ['blaze'],
  }
  const html = picker('ban', [], { all: [ban], top: [ban] })
  expect(html).toContain('Bans recommandés')
  expect(html).toContain('Contre Jaina et Uther, avec Blaze, fort sur la carte')
  expect(html).toContain('+7')
  expect(picker('ban', [])).not.toContain('Bans recommandés')
})

it('is a named modal dialog only when it covers the page', () => {
  expect(picker('ours', [], null, true)).toMatch(
    /<div[^>]* role="dialog" aria-modal="true" aria-labelledby="picker-title"/,
  )
  expect(picker('ours', [], null, true)).not.toContain('<aside')
  expect(picker('ours', [])).toMatch(/<aside[^>]* aria-labelledby="picker-title"/)
  expect(picker('ours', [])).not.toMatch(/role="dialog"|aria-modal/)
})
