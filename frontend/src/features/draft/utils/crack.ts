/** The crack between the two sides of the initiative, from one edge to the other: [along, across, half width], in %. */
export const CRACK = [
  [0, 60, 0.3],
  [13, 53, 0.7],
  [19, 57.5, 0.5],
  [36, 48, 1],
  [43, 53.5, 0.9],
  [57, 46, 1.1],
  [64, 51, 0.7],
  [80, 43, 0.8],
  [86, 47, 0.5],
  [100, 40, 0.3],
]

/** `tall` turns the crack a quarter: the sides are stacked on a phone. */
const point = (along: number, across: string, tall: boolean) => (tall ? `${along}% ${across}` : `${across} ${along}%`)
const edge = (dir: number, tall: boolean) =>
  CRACK.map(([a, x, w]) => point(a, `calc(${x}% + var(--push) + ${dir * w}% * var(--open))`, tall))

const cuts = (tall: boolean) => {
  const s = tall ? '-tall' : ''
  return {
    [`--cut-us${s}`]: `polygon(${[point(0, '0%', tall), ...edge(-1, tall), point(100, '0%', tall)].join()})`,
    [`--cut-them${s}`]: `polygon(${[point(0, '100%', tall), ...edge(1, tall), point(100, '100%', tall)].join()})`,
    [`--cut-crack${s}`]: `polygon(${[...edge(-1, tall), ...edge(1, tall).toReversed()].join()})`,
  }
}
/** The clip-path of each side and of the light between them; `--push` moves the crack, `--open` widens it. */
export const CUTS = { ...cuts(false), ...cuts(true) }

/** Lightning leaving the crack: one of its corners, then the bolt's own steps, as SVG points. */
export const BOLTS = [
  '53,13 49,16 50,20 44,23 45,27 39,29',
  '53.5,43 58,41 57,46 63,47 62,51 69,52',
  '46,57 41,55 42,61 36,62 37,66 31,68',
  '51,64 55,67 54,71 60,73 59,78 65,80',
]
export const TALL_BOLTS = BOLTS.map((bolt) =>
  bolt
    .split(' ')
    .map((p) => p.split(',').toReversed().join())
    .join(' '),
)
