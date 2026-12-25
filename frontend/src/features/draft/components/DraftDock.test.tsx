import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { heroBySlug } from '@/features/heroes'
import { draftSteps, STEP_COUNT } from '../utils/draftOrder'
import DraftDock from './DraftDock'

const dock = (now: number, intent: string | null = null, compact = false) => {
  const drafted = Array.from({ length: STEP_COUNT }, (_, i) => (now < 0 || i < now ? 'jaina' : ''))
  return renderToStaticMarkup(
    <DraftDock
      steps={draftSteps(true, Array(now < 0 ? 5 : now > 4 ? 1 : 0).fill('jaina'), drafted)}
      now={now}
      intent={intent ? heroBySlug[intent] : null}
      onPlay={() => {}}
      onConfirm={() => {}}
      onUndo={() => {}}
      onRestart={() => {}}
      compact={compact}
    />,
  )
}

describe('DraftDock', () => {
  it('names the one thing to do for each kind of turn', () => {
    expect(dock(0)).toContain('Bannir un héros')
    expect(dock(1)).toContain('Saisir le ban adverse')
    expect(dock(4)).toContain('Choisir mon héros')
    expect(dock(5)).toContain('Saisir le choix adverse')
    expect(dock(-1)).toContain('Draft terminé')
  })

  it('offers to confirm an intent on your own pick only', () => {
    expect(dock(4, 'uther')).toContain('Confirmer Uther')
    expect(dock(5, 'uther')).not.toContain('Confirmer')
    expect(dock(0, 'uther')).not.toContain('Confirmer')
  })

  it('turns the cells into the controls on a phone', () => {
    const html = dock(5, 'uther', true)
    expect(html).toContain('>Choix adverse</button>')
    expect(html).not.toContain('class="action"')
    expect(html.match(/Annuler/g)).toHaveLength(1)
    expect(dock(0, null, true)).not.toContain('Annuler')
    expect(dock(-1, null, true)).toContain('Annuler')
  })

  it('offers a new draft once this one is over', () => {
    for (const compact of [false, true]) {
      expect(dock(-1, null, compact)).toContain('Nouveau draft')
      expect(dock(5, null, compact)).not.toContain('Nouveau draft')
    }
  })

  it('has nothing to undo before the first turn', () => {
    expect(dock(0)).not.toContain('Annuler')
    expect(dock(1)).toContain('Annuler')
    expect(dock(-1)).toContain('Annuler')
  })
})
