/** One turn of the ranked draft. */
export type Step = {
  ours: boolean
  ban: boolean
  /** The hero banned or picked; '' while the turn is to come. */
  slug: string
}

// Storm League, A having the initiative: 2 bans each, picks 1-2-2, 1 ban each (B first), picks 2-2-1.
const ORDER = ['Ab', 'Bb', 'Ab', 'Bb', 'Ap', 'Bp', 'Bp', 'Ap', 'Ap', 'Bb', 'Ab', 'Bp', 'Bp', 'Ap', 'Ap', 'Bp']
export const STEP_COUNT = ORDER.length

export const PHASES = [
  { title: 'Bans', from: 0, to: 4 },
  { title: 'Picks', from: 4, to: 9 },
  { title: 'Bans', from: 9, to: 11 },
  { title: 'Picks', from: 11, to: 16 },
]

/**
 * The 16 turns, `first` telling whether your team has the initiative; `confirmed` holds
 * your picks in order, `drafted` the bans and enemy picks by turn.
 */
export function draftSteps(first: boolean, confirmed: string[], drafted: string[]): Step[] {
  let picks = 0
  return ORDER.map((code, i) => {
    const ours = code.startsWith('A') === first
    const ban = code.endsWith('b')
    return { ours, ban, slug: ours && !ban ? (confirmed[picks++] ?? '') : drafted[i] }
  })
}

export const stepLabel = ({ ours, ban }: Step) =>
  ours ? (ban ? 'À vous de bannir' : 'À vous de choisir') : ban ? 'L’adversaire bannit' : 'L’adversaire choisit'

/** Whose colour a turn wears: bans are grey on both sides. */
export const stepTone = ({ ours, ban }: Step) => (ban ? 'ban' : ours ? 'ours' : 'enemy')
export type Tone = ReturnType<typeof stepTone>

/** Whether this turn is one of your picks. */
export const isOwnPick = (step: Step | undefined) => !!step && step.ours && !step.ban
