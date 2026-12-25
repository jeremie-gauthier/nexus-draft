import type { Role } from '../types/model'

/** The game's role for a tier list's one: Icy Veins' Offlaner is the game's Bruiser. */
export const gameRole = (role: Role) => (role === 'Offlaner' ? 'Bruiser' : role)

/** The French client's names, but for the Tank (« Guerrier défensif »), which every player calls so. */
const LABELS: Record<ReturnType<typeof gameRole>, { full: string; short?: string }> = {
  Tank: { full: 'Tank' },
  Bruiser: { full: 'Guerrier offensif', short: 'Guerrier' },
  Healer: { full: 'Soigneur' },
  Support: { full: 'Soutien' },
  'Ranged Assassin': { full: 'Assassin à distance', short: 'À distance' },
  'Melee Assassin': { full: 'Assassin en mêlée' },
}

/** A role as displayed; `short` where the room is scarce. */
export const roleLabel = (role: Role, short = false) => {
  const label = LABELS[gameRole(role)]
  return (short && label.short) || label.full
}
