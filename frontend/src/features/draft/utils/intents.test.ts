import { describe, expect, it } from 'vitest'
import { dropTaken, intentsOf, keepConfirmed } from './intents'

describe('intents', () => {
  it('frees the slot of a hero that is banned or picked by the enemy', () => {
    expect(dropTaken(['jaina', 'uther', '', '', ''], ['uther', 'thrall'])).toEqual(['jaina', '', '', '', ''])
  })

  it('confirms twins together, in pick order, and forgets heroes that left', () => {
    const team = ['jaina', 'cho', 'gall', 'uther', '']
    expect(keepConfirmed(['uther', 'gall'], team)).toEqual(['uther', 'gall', 'cho'])
    expect(keepConfirmed(['thrall', 'jaina'], team)).toEqual(['jaina'])
  })

  it('are the heroes of the team no pick confirmed yet', () => {
    expect(intentsOf(['jaina', '', 'uther', 'sonya'], ['uther'])).toEqual(['jaina', 'sonya'])
  })
})
