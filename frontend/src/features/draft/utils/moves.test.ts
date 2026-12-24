import { describe, expect, it } from 'vitest'
import { STEP_COUNT } from './draftOrder'
import { intentsOf } from './intents'
import { isLastTurn, playTurn, putHero, takesPick, undoTurn, type Draft } from './moves'
import { landingSlot } from './slots'
import { readTurns } from './turns'

// With the initiative: bans 0-3, your picks 4, 7, 8, 13, 14, the enemy's 5, 6, 11, 12, 15, bans 9 and 10.
type Entered = { first: boolean; drafted: string[]; picks: string[]; slots: string[] }
const start: Entered = { first: true, drafted: Array(STEP_COUNT).fill(''), picks: [], slots: ['', '', '', '', ''] }
const BANS = ['yrel', 'mei', 'hogger', 'chen']

// Test score: the hero 'weak' is the one the team misses least.
const score = (team: string[]) => (team.includes('weak') ? 0 : 1)

const read = (s: Entered, ranked = true): Draft => {
  const turns = readTurns(s.slots, s)
  return { ...turns, ranked, drafted: s.drafted, team: ranked ? turns.team : s.slots }
}
const play = (s: Entered, slug: string): Entered => {
  const draft = read(s)
  const slot = landingSlot(draft.team, intentsOf(draft.team, draft.confirmed), null)
  return { ...s, ...playTurn(draft, slot, slug, score) }
}
const playAll = (slugs: string[], from = start) => slugs.reduce(play, from)
const put = (s: Entered, slot: number, slug: string): Entered => ({ ...s, ...putHero(read(s), slot, slug, score) })
const undo = (s: Entered): Entered => ({ ...s, ...undoTurn(read(s), score) })
const turns = (s: Entered) => read(s).steps.map((step) => step.slug)

const afterBans = playAll(BANS)
/** Your turn 14, four picks confirmed. */
const lastPick = playAll(
  ['jaina', 'illidan', 'valla', 'uther', 'sonya', 'nova', 'zeratul', 'thrall', 'diablo', 'johanna'],
  afterBans,
)
const over = playAll(['muradin', 'raynor'], lastPick)

describe('playTurn', () => {
  it('records a ban or an enemy pick without touching your team', () => {
    expect(afterBans.drafted.slice(0, 4)).toEqual(BANS)
    expect(playAll(['jaina', 'illidan'], afterBans)).toMatchObject({
      drafted: afterBans.drafted.with(5, 'illidan'),
      slots: ['jaina', '', '', '', ''],
    })
  })

  it('puts your pick in the slot and confirms it', () => {
    const move = playTurn(read(afterBans), 2, 'jaina', score)
    expect(move).toEqual({ slots: ['', '', 'jaina', '', ''], picks: ['jaina'] })
  })

  it('confirms an intent where it stands', () => {
    const next = play(put(afterBans, 3, 'jaina'), 'jaina')
    expect([next.slots, next.picks]).toEqual([['', '', '', 'jaina', ''], ['jaina']])
  })

  it('puts your pick over the last intent of a full team', () => {
    const next = play({ ...afterBans, slots: ['a', 'b', 'c', 'd', 'e'] }, 'jaina')
    expect([next.slots, next.picks]).toEqual([['a', 'b', 'c', 'd', 'jaina'], ['jaina']])
  })

  it("confirms both halves of Cho'gall, for two of your turns", () => {
    const next = play(afterBans, 'cho')
    expect([next.slots, next.picks]).toEqual([
      ['cho', 'gall', '', '', ''],
      ['cho', 'gall'],
    ])
    expect(turns(next).slice(4, 9)).toEqual(['cho', '', '', 'gall', ''])
  })

  it("makes room for Cho'gall among the intents, never the confirmed heroes", () => {
    const full = { ...playAll(['weak', 'illidan', 'valla'], afterBans), slots: ['weak', 'b', 'c', 'd', 'e'] }
    const next = play(full, 'cho')
    expect([next.slots, next.picks]).toEqual([
      ['weak', 'gall', 'c', 'd', 'cho'],
      ['weak', 'cho', 'gall'],
    ])
  })

  it('plays nothing once the draft is over, nor in Quick Match', () => {
    expect(playTurn(read(over), 0, 'tyrael', score)).toBeNull()
    expect(playTurn(read(afterBans, false), 0, 'jaina', score)).toBeNull()
  })

  it("today, pushes a confirmed hero out when Cho'gall is your last pick", () => {
    expect(lastPick.picks).toEqual(['jaina', 'uther', 'sonya', 'johanna'])
    const next = play(lastPick, 'cho')
    expect([next.slots, next.picks]).toEqual([
      ['gall', 'uther', 'sonya', 'johanna', 'cho'],
      ['uther', 'sonya', 'johanna', 'cho', 'gall'],
    ])
  })
})

describe('putHero', () => {
  it('places an intent, and keeps it one when replaced', () => {
    const next = put(put(start, 1, 'jaina'), 1, 'uther')
    expect([next.slots, next.picks]).toEqual([['', 'uther', '', '', ''], []])
  })

  it('confirms what replaces a confirmed hero, on the same turn', () => {
    const next = put(playAll(['jaina', 'illidan', 'valla', 'uther'], afterBans), 0, 'sonya')
    expect(next.picks).toEqual(['sonya', 'uther'])
  })

  it('edits any slot in Quick Match', () => {
    const quick = read({ ...start, slots: ['weak', 'b', 'c', 'd', 'e'] }, false)
    expect(putHero(quick, 4, 'cho', score)).toEqual({ slots: ['gall', 'b', 'c', 'd', 'cho'], picks: [] })
  })

  it('today, removing an earlier pick moves the later ones up a turn', () => {
    const next = put(playAll(['jaina', 'illidan', 'valla', 'uther'], afterBans), 0, '')
    expect(turns(next).slice(4, 9)).toEqual(['uther', 'illidan', 'valla', '', ''])
  })

  it("today, pushes a confirmed hero out when Cho'gall replaces one in a confirmed team", () => {
    expect(put(over, 0, 'cho').picks).toEqual(['cho', 'gall', 'sonya', 'johanna', 'muradin'])
  })

  it('today, a Quick Match edit can empty a turn of the ranked draft', () => {
    const ranked = play(afterBans, 'jaina')
    // Yrel is banned in the ranked draft, not in Quick Match.
    const edited = { ...ranked, ...putHero(read(ranked, false), 0, 'yrel', score) }
    expect(turns(ranked)[4]).toBe('jaina')
    expect(turns(edited)[4]).toBe('')
  })
})

describe('undoTurn', () => {
  it('erases a ban or an enemy pick', () => {
    expect(undo(afterBans)).toEqual(playAll(BANS.slice(0, 3)))
    const picked = play(afterBans, 'jaina')
    expect(undo(play(picked, 'illidan'))).toEqual(picked)
  })

  it('takes your pick out of the team', () => {
    expect(undo(play(afterBans, 'jaina'))).toEqual(afterBans)
  })

  it("gives back both halves of Cho'gall, picked by you or by the enemy", () => {
    expect(undo(play(afterBans, 'cho'))).toEqual(afterBans)
    const picked = play(afterBans, 'jaina')
    expect(undo(play(picked, 'cho'))).toEqual(picked)
  })

  it('goes back from the end of the draft', () => {
    expect(read(over).now).toBe(-1)
    expect(undo(over)).toEqual(play(lastPick, 'muradin'))
    const second = { ...over, first: false, drafted: [...BANS, 'a', '', '', 'b', 'c', 'd', 'e', '', '', 'f', 'g', ''] }
    expect(undo(second)).toMatchObject({ slots: over.slots.with(4, ''), picks: over.picks.slice(0, 4) })
  })

  it('changes nothing on the first turn', () => {
    expect(undo(start)).toEqual(start)
  })

  it('brings back an intent once its ban is undone', () => {
    const intent = put(start, 0, 'jaina')
    expect(undo(play(intent, 'jaina'))).toEqual(intent)
  })

  it('today, forgets the intent a pick confirmed or replaced', () => {
    expect(undo(play(put(afterBans, 0, 'jaina'), 'jaina'))).toEqual(afterBans)
    const full = { ...afterBans, slots: ['a', 'b', 'c', 'd', 'e'] }
    expect(undo(play(full, 'jaina')).slots).toEqual(['a', 'b', 'c', 'd', ''])
  })

  it('today, forgets a banned intent once your team changed', () => {
    const banned = play(put(playAll(BANS.slice(0, 3)), 0, 'jaina'), 'jaina')
    expect(undo(undo(play(banned, 'uther'))).slots).toEqual(['', '', '', '', ''])
  })

  it("today, takes your Cho'gall back before the enemy picks made since", () => {
    const next = undo(playAll(['cho', 'illidan', 'valla'], afterBans))
    expect(turns(next).slice(4, 9)).toEqual(['', 'illidan', 'valla', '', ''])
    // Back on the first turn, they are still there.
    expect(turns(BANS.reduce(undo, next)).filter(Boolean)).toEqual(['illidan', 'valla'])
  })

  it("today, takes the enemy's Cho'gall back before your picks made since", () => {
    const next = undo(playAll([...BANS, 'cho', 'jaina', 'uther'], { ...start, first: false }))
    expect(turns(next).slice(4, 9)).toEqual(['', 'jaina', 'uther', '', ''])
  })
})

describe('takesPick', () => {
  it('is for an empty slot, on your pick only', () => {
    const intent = put(afterBans, 0, 'jaina')
    expect([takesPick(read(intent), 0), takesPick(read(intent), 1)]).toEqual([false, true])
    expect(takesPick(read(start), 1)).toBe(false)
    expect(takesPick(read(play(afterBans, 'jaina')), 1)).toBe(false)
    expect(takesPick(read(afterBans, false), 1)).toBe(false)
  })
})

describe('isLastTurn', () => {
  it('is true with one turn left', () => {
    const left = [lastPick, play(lastPick, 'muradin'), over].map((s) => isLastTurn(read(s).steps))
    expect(left).toEqual([false, true, false])
  })
})
