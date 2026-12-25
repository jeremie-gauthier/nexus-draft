import { describe, expect, it } from 'vitest'
import { STEP_COUNT } from './draftOrder'
import { readDraft, writeDraft, type SavedDraft } from './draftUrl'

const pad = (list: string[], size: number) => Array.from({ length: size }, (_, i) => list[i] ?? '')
const draft: SavedDraft = {
  mode: 'ranked',
  map: 'cursed-hollow',
  first: true,
  // Our bans at turns 1 and 3; our picks at 5, 8 and 9.
  drafted: pad(['yrel', 'mei', 'hogger', 'chen', '', 'illidan', 'valla'], STEP_COUNT),
  picks: ['johanna', 'jaina'],
  slots: ['johanna', 'jaina', '', '', ''],
}
const START = '?mode=ranked&map=cursed-hollow&first=us&draft=yrel.mei.hogger.chen.johanna.illidan.valla.jaina'

describe('the draft in the address', () => {
  it('lists the turns in order, the team being told by the picks', () => {
    expect(writeDraft('', draft)).toBe(START)
    expect(readDraft(START)).toEqual(draft)
  })

  it('keeps the slots and the intents', () => {
    const moved = { ...draft, slots: ['', 'jaina', 'sonya', 'johanna', ''] }
    expect(writeDraft('', moved)).toBe(`${START}&team=.jaina.sonya.johanna`)
    expect(readDraft(writeDraft('', moved))).toEqual(moved)
  })

  it('reads the turns from the other side when the enemy has the initiative', () => {
    const { drafted, picks } = readDraft('?mode=ranked&first=them&draft=yrel.mei.hogger.chen.johanna.illidan')
    expect(picks).toEqual(['illidan'])
    expect(drafted.slice(0, 6)).toEqual(['yrel', 'mei', 'hogger', 'chen', 'johanna', ''])
  })

  it('keeps a Quick Match team and leaves the other parameters alone', () => {
    const quick = { ...readDraft(''), slots: pad(['uther', '', 'jaina'], 5) }
    expect(writeDraft('?ref=x&map=old', quick)).toBe('?ref=x&team=uther..jaina')
    expect(readDraft('?team=uther..jaina')).toEqual(quick)
    expect(writeDraft('', readDraft(''))).toBe('')
  })

  it('holds only the team in Quick Match, a ranked draft staying out of it', () => {
    expect(writeDraft(START, { ...draft, mode: 'quick_match' })).toBe('?team=johanna.jaina')
    expect(writeDraft('?team=johanna.jaina', draft)).toBe(START)
  })

  it('holds only the mode for a new draft', () => {
    expect(writeDraft(START, { ...readDraft(''), mode: 'ranked' })).toBe('?mode=ranked')
  })

  it('ignores what it does not know, and repeated heroes', () => {
    const { map, first, slots } = readDraft('?map=nowhere&first=me&draft=yrel&team=jaina.nobody.jaina.uther')
    expect([map, first, slots]).toEqual([null, null, ['jaina', '', '', 'uther', '']])
    expect(readDraft('?team=constructor.toString.__proto__.jaina').slots).toEqual(['', '', '', 'jaina', ''])
  })

  it('makes room in a full team for a pick it does not list', () => {
    const { slots } = readDraft('?first=us&draft=....johanna&team=jaina.uther.sonya.valla.illidan')
    expect(slots).toEqual(['jaina', 'uther', 'sonya', 'valla', 'johanna'])
  })
})
