import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { heroes } from '@/features/heroes'
import type { Tone } from '../utils/draftOrder'
import HeroPicker from './HeroPicker'

const team = ['jaina', 'uther', 'raynor', 'muradin', 'thrall']
const picker = (tone: Tone, intents: string[]) =>
  renderToStaticMarkup(
    <HeroPicker
      turn={{ label: 'Le tour', tone }}
      team={team}
      enemy={[]}
      intents={intents}
      replacing={null}
      mode="general"
      map="cursed-hollow"
      heroes={heroes}
      recommended={[]}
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
