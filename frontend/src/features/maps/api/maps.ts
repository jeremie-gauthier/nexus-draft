import type { GameMap } from '../types/model'

// The 15 maps of Icy Veins' map guides, which the hero guides rate as stronger or weaker.
export const MAPS: GameMap[] = [
  { slug: 'alterac-pass', name: 'Alterac Pass', objective: 'Prisonniers' },
  { slug: 'battlefield-of-eternity', name: 'Battlefield of Eternity', objective: 'Immortels' },
  { slug: 'blackhearts-bay', name: "Blackheart's Bay", objective: 'Doublons' },
  { slug: 'braxis-holdout', name: 'Braxis Holdout', objective: 'Balises' },
  { slug: 'cursed-hollow', name: 'Cursed Hollow', objective: 'Tributs' },
  { slug: 'dragon-shire', name: 'Dragon Shire', objective: 'Chevalier dragon' },
  { slug: 'garden-of-terror', name: 'Garden of Terror', objective: 'Semences' },
  { slug: 'hanamura-temple', name: 'Hanamura Temple', objective: 'Convois' },
  { slug: 'haunted-mines', name: 'Haunted Mines', objective: 'Golems' },
  { slug: 'infernal-shrines', name: 'Infernal Shrines', objective: 'Punisseurs' },
  { slug: 'sky-temple', name: 'Sky Temple', objective: 'Temples' },
  { slug: 'tomb-of-the-spider-queen', name: 'Tomb of the Spider Queen', objective: 'Gemmes' },
  { slug: 'towers-of-doom', name: 'Towers of Doom', objective: 'Autels' },
  { slug: 'volskaya-foundry', name: 'Volskaya Foundry', objective: 'Protecteur' },
  { slug: 'warhead-junction', name: 'Warhead Junction', objective: 'Ogives' },
]
