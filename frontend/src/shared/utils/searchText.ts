/** Lowercase words, without accents nor punctuation: « E.T.C. » reads « etc », « Cœur-Noir » « coeurnoir ». */
export const words = (text: string) =>
  text
    .normalize('NFD')
    .toLowerCase()
    .replaceAll('œ', 'oe')
    .replace(/[^a-z0-9 ]/g, '')
    .split(' ')

/** The same text read in one go: « Sgt. Marteau » reads « sgtmarteau ». */
export const joined = (text: string) => words(text).join('')
