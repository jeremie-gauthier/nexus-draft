import type { GameMap } from '../types/model.ts'

// scripts/build-data.ts loads this file under plain Node: keep it free of React, CSS and '@/' imports.
// The 15 maps of Icy Veins' map guides, which the hero guides rate as stronger or weaker.
// In the order of their French names, those of Blizzard's French patch notes.
export const MAPS: GameMap[] = [
  { slug: 'blackhearts-bay', name: 'Baie de Cœur-Noir', name_en: "Blackheart's Bay", objective: 'Doublons', lanes: 3 },
  {
    slug: 'battlefield-of-eternity',
    name: 'Champs de l’Éternité',
    name_en: 'Battlefield of Eternity',
    objective: 'Immortels',
    lanes: 2,
  },
  { slug: 'dragon-shire', name: 'Comté du Dragon', name_en: 'Dragon Shire', objective: 'Chevalier dragon', lanes: 3 },
  {
    slug: 'volskaya-foundry',
    name: 'Fonderie Volskaya',
    name_en: 'Volskaya Foundry',
    objective: 'Protecteur',
    lanes: 3,
  },
  {
    slug: 'garden-of-terror',
    name: 'Jardins de terreur',
    name_en: 'Garden of Terror',
    objective: 'Semences',
    lanes: 3,
  },
  { slug: 'braxis-holdout', name: 'Laboratoire de Braxis', name_en: 'Braxis Holdout', objective: 'Balises', lanes: 2 },
  { slug: 'warhead-junction', name: 'Menace nucléaire', name_en: 'Warhead Junction', objective: 'Ogives', lanes: 3 },
  { slug: 'haunted-mines', name: 'Mines hantées', name_en: 'Haunted Mines', objective: 'Golems', lanes: 2 },
  { slug: 'alterac-pass', name: 'Passe d’Alterac', name_en: 'Alterac Pass', objective: 'Prisonniers', lanes: 3 },
  {
    slug: 'infernal-shrines',
    name: 'Sanctuaires infernaux',
    name_en: 'Infernal Shrines',
    objective: 'Punisseurs',
    lanes: 3,
  },
  { slug: 'sky-temple', name: 'Temple céleste', name_en: 'Sky Temple', objective: 'Temples', lanes: 3 },
  { slug: 'hanamura-temple', name: 'Temple d’Hanamura', name_en: 'Hanamura Temple', objective: 'Convois', lanes: 2 },
  {
    slug: 'tomb-of-the-spider-queen',
    name: 'Tombe de la Reine araignée',
    name_en: 'Tomb of the Spider Queen',
    objective: 'Gemmes',
    lanes: 3,
  },
  { slug: 'towers-of-doom', name: 'Tours du destin', name_en: 'Towers of Doom', objective: 'Autels', lanes: 3 },
  { slug: 'cursed-hollow', name: 'Val maudit', name_en: 'Cursed Hollow', objective: 'Tributs', lanes: 3 },
]
