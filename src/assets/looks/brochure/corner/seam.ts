/**
 * What a piece of the walk before a pen wears (R350), as things to draw: the pen's own colours, by its four choices
 * (../pen-look.ts), and what lies on everything there, by its ground. One dress for the platform's roof, the lamps, the stands and
 * the plants, so that they are of a piece; the stones have their own (`STONES`). Sizes in metres, +Y up.
 */
import { readWear, stonesAre, type Wear } from '../../../../core/data/corners.ts'
import { GARDEN_INKS, lampLight } from '../garden/seam.ts'
import { habitats } from '../habitat.ts'
import { blue, gold, ink, paper, red, sea, type Cut } from '../ink.ts'
import { PEN_LOOKS, type PlantLook } from '../pen-look.ts'

/** What lies on the roofs, the lamps and the walk's edge, by the pen's ground: nothing where the ground is as the pen came. */
export type Lies = 'nothing' | 'turf' | 'clay' | 'sand' | 'petals' | 'snow'
const LIES: readonly Lies[] = ['nothing', 'turf', 'clay', 'sand', 'petals', 'snow']

export interface Dress {
  /** The stripes of what is stretched over anything: the fence's colours, or the one chosen by hand. */
  readonly cloth: readonly [string, string]
  /** Its hem, its boards and its pennants: the sign's. */
  readonly board: readonly [field: string, line: string]
  /** Posts and struts, and what is brass on a plain one: the fence's. */
  readonly frame: string
  readonly trim: string
  /** The light of its lamps and the colour of their glass; null: the warm light every lamp has. */
  readonly light: string | null
  readonly lies: Lies
  readonly soil: { readonly floor: string; readonly bed: string; readonly trail: string; readonly dust: string; readonly light: string; readonly shade: string; readonly rock: readonly string[] }
  readonly leaves: readonly string[]
  readonly flower: string
  readonly crown: PlantLook['crown']
}

const CLOTH: readonly (readonly [string, string])[] = [[sea, paper], ['#a85a34', '#ffdd99'], [red, paper], ['#ffffff', '#a9cfe0'], [ink, gold], ['#8f63d9', '#ffc2d8']]
const FRAME: readonly (readonly [string, string])[] = [[sea, gold], ['#7a4126', '#e6a05c'], [paper, red], ['#ffffff', '#b9d3e0'], [ink, gold], ['#5f3fa0', '#ff6fa3']]
const BOARD: readonly (readonly [string, string])[] = [[gold, sea], [red, paper], ['#2f9e4b', '#d9f06a'], ['#8f63d9', '#ff9dc0']]
/** The sign's light first, since its board is what is read from afar; then the fence's; then the ground's. */
const SIGN_LIGHT = [null, '#ff8d7e', '#b4f28a', '#c39bff'] as const
const FENCE_LIGHT = [null, '#ffb46b', '#ff8d7e', null, '#ffd257', '#ffa3c6'] as const
const SOIL_LIGHT = [null, null, '#ffb070', null, '#d3b0ff', '#bfe9ff'] as const

export function dressOf(w: Wear): Dress {
  const home = habitats[w.species], soil = PEN_LOOKS.ground[w.ground] ?? home, plants = PEN_LOOKS.plants[w.plants] ?? home
  const hand = w.ink ? GARDEN_INKS[w.ink - 1]! : null, [frame, trim] = FRAME[w.fence]!
  return {
    cloth: hand ? [hand, hand === paper ? blue : paper] : CLOTH[w.fence]!, board: hand && w.sign === 0 ? [hand, paper] : BOARD[w.sign]!, frame, trim,
    light: hand ? lampLight(hand) : SIGN_LIGHT[w.sign] ?? FENCE_LIGHT[w.fence] ?? SOIL_LIGHT[w.ground] ?? null,
    lies: LIES[w.ground]!, soil, leaves: plants.leaves, flower: plants.flower, crown: plants.crown,
  }
}
export const dressAt = (code: number): Dress | null => { const w = readWear(code); return w && dressOf(w) }

/** One kind of stone: how it is laid, its three inks light to dark, the joint between, the walk's edge, and what the ground beside it is. */
export interface Stones { readonly lies: Lies; readonly inks: readonly [string, string, string]; readonly joint: string; readonly edge: readonly [string, string]; readonly soil: Dress['soil'] }
/** The walk as walks come, in the same words (assets/ground.path.ts). */
const COMES: Stones = { lies: 'nothing', inks: [paper, '#fbecc6', '#f3dfb2'], joint: '#e3cf9f', edge: ['#da8856', '#ffbe67'], soil: habitats.compy }
const LAID: readonly Pick<Stones, 'inks' | 'joint' | 'edge'>[] = [
  { inks: [paper, '#fbecc6', '#f3dfb2'], joint: '#e3cf9f', edge: ['#da8856', '#ffbe67'] },
  { inks: ['#f0e6c8', '#ddd0a8', '#c9bd94'], joint: '#74c04a', edge: ['#5fae47', '#8fd44f'] },
  { inks: ['#f0905a', '#d9713f', '#c25c33'], joint: '#8c3f28', edge: ['#7e3f34', '#f2a067'] },
  { inks: ['#e3b878', '#d3a262', '#bf8c4e'], joint: '#8f6338', edge: ['#dcb870', '#fff7dc'] },
  { inks: ['#cdb9ea', '#b49bdc', '#9a80c8'], joint: '#6a569a', edge: ['#7d63b4', '#ff9dc0'] },
  { inks: ['#eaf5fa', '#cfe3ed', '#b3cfdd'], joint: '#8fb3c6', edge: ['#ffffff', '#d6e9f2'] },
]
export function stonesOfCode(code: number): Stones {
  const of = stonesAre(code)
  if (!of) return COMES
  if (of.ground) return { lies: LIES[of.ground]!, ...LAID[of.ground]!, soil: PEN_LOOKS.ground[of.ground]! }
  const h = habitats[of.species]
  return { lies: 'nothing', inks: [h.dust, h.trail, h.light], joint: h.bed, edge: [h.rock[1]!, h.rock[2]!], soil: h }
}

/** A roof of two slopes, its ridge along X: from `slot` to `half` metres to either side, `deep` to front and back. */
export interface Gable { readonly ridge: number; readonly eave: number; readonly half: number; readonly deep: number; readonly slot: number; readonly stripe: number }

export interface CornerHand {
  /** Cloth over a frame that is there already, its hem, and what lies on it. The platform's: ridge 6.63, eave 5.93, half 6.5, deep 2.4, slot 0.78 (a beacon stands in it); a stand's is a third of that. */
  roof(m: Cut, d: Dress, g: Gable): void
  /** The walk's lamp: a post 0 to 5.5 m, a lantern round its glass (r 0.4 to 0.65, y 5.65 to 6.5), a hat to 7 m, a board 1.6 m wide under it; no wider than 0.95 m off its middle. */
  lamp(m: Cut, d: Dress): void
  lampGlass(m: Cut, d: Dress): void
  /** What grows along the edge: 0 to 3 low, up to 1.8 m high and 1.7 m off its middle; 4 a bush or a small tree, up to 4.6 m high and 2.2 m off. */
  plant(m: Cut, d: Dress, form: number): void
  /** One stone with its joints, `w` by `l` metres round x, z, its top at y 0; `roll` 0 to 1, its own. */
  stone(m: Cut, s: Stones, x: number, z: number, w: number, l: number, roll: number): void
  /** The ground beside the walk, from x 3.95 out to at most 7.6 m, z from -12 to -4 (an arm's) or -3.4 to 3.4 (`short`, the closed side of the middle); flat, under y 0. */
  verge(m: Cut, s: Stones, short: boolean, roll: () => number): void
}
