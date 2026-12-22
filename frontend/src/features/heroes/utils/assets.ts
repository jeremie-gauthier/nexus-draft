// Images served from public/: Icy Veins portraits and the in-game role icons.
// BASE_URL: the site's root path, should it ever be served under a sub-path again.
const base = import.meta.env.BASE_URL

export const portrait = (slug: string) => `${base}heroes/${slug}.jpg`

/** Key naming a role's icon and frame style, e.g. "ranged-assassin". */
// Icy Veins' "Offlaner" (also the required role "Offlaner/Bruiser") has no in-game icon: it plays as a Bruiser.
export const roleKey = (role: string) =>
  role.startsWith('Offlaner') ? 'bruiser' : role.toLowerCase().replace(' ', '-')

export const roleIcon = (role: string) => `${base}roles/${roleKey(role)}.png`

/** Display order of roles; a mode uses either Offlaner or Bruiser. */
export const ROLES = ['Tank', 'Bruiser', 'Offlaner', 'Healer', 'Support', 'Ranged Assassin', 'Melee Assassin']

/** A hero's recorded voice line, when Hero.audio says it exists. */
export const voiceAudio = (slug: string) => `${base}voices/${slug}.mp3`
