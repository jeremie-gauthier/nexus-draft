import raw from './hots.json'
import type { HotsData } from '../types/model'

// Regenerate with `npm run build-data` after a new scrape.
export const hotsData = raw as HotsData
export const heroes = hotsData.heroes
export const heroBySlug = Object.fromEntries(heroes.map((h) => [h.slug, h]))
