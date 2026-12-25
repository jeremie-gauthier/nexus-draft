/** A Storm League battleground; its art is public/maps/<slug>.jpg. */
export type GameMap = {
  slug: string
  name: string
  /** Its English name: still searchable, and the one the hero guides use. */
  name_en: string
  objective: string
  /** 2-lane maps play small: one group, no lane held alone. */
  lanes: 2 | 3
}
