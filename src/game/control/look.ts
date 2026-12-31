/**
 * How the control screen looks (R250): the wide display the player later finds on the wall of the command
 * center (docs/art/looks/brochure/opening/scene-cut.png): black glass, the park as pale lines from the builder's own
 * angle, and four colours that are alive on it: white for the people, amber for whoever answers, red for what is out, and
 * green for what the hand can shut and clear. A number of seconds has a clock beside it, in the colour of whose they are.
 * Drawing only; no rule reads these.
 */
export const LOOK = {
  glass: '#07090b',
  ground: '#0c1113',
  speck: '#1b2427',
  edge: '#38464b',
  path: '#263237',
  water: '#0b1a22',
  rock: '#171d1f',
  rockLine: '#5a686c',
  tree: '#16211e',
  treeLine: '#4d6a61',
  name: '#83949a',
  wall: '#141b1d',
  wallDark: '#0e1315',
  line: '#c9d6d9',
  dim: '#5d6c71',
  people: '#eef6f7',
  crew: '#ffb224',
  crewDark: '#7a4c00',
  out: '#ff4436',
  /** A warning that is not the animal's own: how many stand too near. In the green of the button that sends them away it said that all was well. */
  outSoft: '#ff9d92',
  asleep: '#8fc7d8',
  round: '#fff2c4',
  gate: '#7fe0a4',
  /** A button, or a card, on the bar; and what is written on the crew's amber. */
  key: '#111a1d',
  onCrew: '#140c00',
  panel: '#0b1012',
  panelLine: '#2b373b',
  font: 'ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace',
} as const

/** Seconds as they are said here, with their unit: whole, and tenths of the last two; a dash where there is no way. */
export const saidIn = (seconds: number): string => (!Number.isFinite(seconds) ? '–' : `${seconds < 2 ? Math.max(0, seconds).toFixed(1) : Math.ceil(seconds)} s`)
/** How full a clock's face is with so many seconds to go: a round of it is a minute. */
export const clockOf = (seconds: number): number => Math.min(1, Math.max(0, seconds) / 60)
/** Out by the gate, for good: on the bill, and over the gate itself while one makes for it. */
export const GONE_PATH = 'M3 12h15M13 6l6 6-6 6M22 4v16'

/** A colour ramp a figure is drawn in, by its own light and dark. */
export type Tint = 'out' | 'crew' | 'people' | 'home' | 'asleep'
export const RAMP: Readonly<Record<Tint, readonly [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]]>> = {
  out: [[58, 8, 6], [255, 62, 48], [255, 226, 214]],
  crew: [[54, 32, 0], [255, 170, 30], [255, 244, 210]],
  people: [[70, 86, 92], [214, 228, 232], [255, 255, 255]],
  home: [[26, 34, 37], [92, 108, 114], [150, 166, 171]],
  asleep: [[16, 38, 48], [104, 170, 192], [222, 244, 250]],
}

/** What moves is drawn so much larger than what stands in its pen. */
export const LARGER = 1.4
/** Screen pixels a metre at which figures stand at 720 high: the map's own scale is smaller, so they stay readable. */
export const SIZE = {
  velociraptor: 19.5, dilophosaurus: 10.6, gallimimus: 11.4, stegosaurus: 9.8, triceratops: 9.8, diplodocus: 5.2, tyrannosaurus: 9.2,
  guest: 11.5, team: 1.25, keepers: 1.35, truck: 1.5,
} as const
