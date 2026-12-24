import type { GameMap } from '../types/model.ts'

// scripts/build-data.ts loads this file under plain Node: keep it free of React, CSS and '@/' imports.
// The 15 maps of Icy Veins' map guides, which the hero guides rate as stronger or weaker.
export const MAPS: GameMap[] = [
  { slug: 'alterac-pass', name: 'Alterac Pass', objective: 'Prisonniers', lanes: 3 },
  { slug: 'battlefield-of-eternity', name: 'Battlefield of Eternity', objective: 'Immortels', lanes: 2 },
  { slug: 'blackhearts-bay', name: "Blackheart's Bay", objective: 'Doublons', lanes: 3 },
  { slug: 'braxis-holdout', name: 'Braxis Holdout', objective: 'Balises', lanes: 2 },
  { slug: 'cursed-hollow', name: 'Cursed Hollow', objective: 'Tributs', lanes: 3 },
  { slug: 'dragon-shire', name: 'Dragon Shire', objective: 'Chevalier dragon', lanes: 3 },
  { slug: 'garden-of-terror', name: 'Garden of Terror', objective: 'Semences', lanes: 3 },
  { slug: 'hanamura-temple', name: 'Hanamura Temple', objective: 'Convois', lanes: 2 },
  { slug: 'haunted-mines', name: 'Haunted Mines', objective: 'Golems', lanes: 2 },
  { slug: 'infernal-shrines', name: 'Infernal Shrines', objective: 'Punisseurs', lanes: 3 },
  { slug: 'sky-temple', name: 'Sky Temple', objective: 'Temples', lanes: 3 },
  { slug: 'tomb-of-the-spider-queen', name: 'Tomb of the Spider Queen', objective: 'Gemmes', lanes: 3 },
  { slug: 'towers-of-doom', name: 'Towers of Doom', objective: 'Autels', lanes: 3 },
  { slug: 'volskaya-foundry', name: 'Volskaya Foundry', objective: 'Protecteur', lanes: 3 },
  { slug: 'warhead-junction', name: 'Warhead Junction', objective: 'Ogives', lanes: 3 },
]
