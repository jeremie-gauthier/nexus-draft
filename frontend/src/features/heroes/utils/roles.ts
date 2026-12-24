import type { Role } from '../types/model'

/** The game's role for a tier list's one: Icy Veins' Offlaner is the game's Bruiser. */
export const gameRole = (role: Role) => (role === 'Offlaner' ? 'Bruiser' : role)
