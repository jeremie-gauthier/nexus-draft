import type { Role } from '../types/model'
import { gameRole } from './roles'

// Images served from public/: the game's draft portraits and role icons.
// A portrait is a 180 px square in AVIF (`avifenc -q 42 -a tune=iq`): about a quarter lighter than WebP for the same look.
// BASE_URL: the site's root path, should it ever be served under a sub-path again.
const base = import.meta.env.BASE_URL

export const portrait = (slug: string) => `${base}heroes/${slug}.avif`

/** Key naming a role's icon and frame style, e.g. "ranged-assassin". */
export const roleKey = (role: Role) => gameRole(role).toLowerCase().replace(' ', '-')

export const roleIcon = (role: Role) => `${base}roles/${roleKey(role)}.png`

/** A hero's recorded voice line, when Hero.audio says it exists. */
export const voiceAudio = (slug: string) => `${base}voices/${slug}.mp3`
