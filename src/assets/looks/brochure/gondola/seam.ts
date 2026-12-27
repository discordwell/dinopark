// The gondola (R288): what is drawn for it, and the sizes every piece agrees on. Metres, +Y up, a square of the plan is
// 24 m. A piece stands at the middle of its footprint. The rules' own heights are src/core/data/gondola.ts's LINE; the
// numbers here are the same ones, and the game's test holds them together.
import type { AssetInstance } from '../../../../contract/assets.ts'
import type { SpeciesId } from '../../../../contract/park.ts'
import type { Cut, Press } from '../ink.ts'

export const GONDOLA = {
  /** The cable over the ground: in a station, at a low tower, at a high one. */
  headM: { station: 10, low: 15, high: 27 },
  /** A cabin's floor under the cable. */
  hangM: 4,
  /** Two cables side by side, one out and one home: each this far from the line's middle. */
  gaugeM: 3.2,
  /** A station's footprint, two squares by two; its floor, where a cabin's floor comes to rest. */
  station: { side: 48, deckM: 6 },
} as const

export type CabinLook = 'closed' | 'chair' | 'glass'
/** The player's own colours, each an ink ('#rrggbb'). */
export interface LineInks { readonly cabins: string; readonly towers: string; readonly lamps: string }

export interface GondolaHand {
  /** A station, 48 by 48: guests come up its stairs from the path at its front (+Z, the middle of it) to a deck at 6 m. Cabins come and go at any side, so between y 6 and y 13 the deck stands open all round but for thin posts. One can stand under the deck. */
  station(m: Cut, ink: LineInks, /** Whether a post or a rail may stand at a place of it, from so high to so high. */ clear?: (x: number, z: number, low: number, top: number) => boolean): void
  /** What turns the cable round in a station: a wheel lying flat at y 10, 6.4 m across, hung from the roof, its cable going off to +Z. The game turns it to where the line goes. */
  wheel(m: Cut, ink: LineInks): void
  /** A tower whose cable runs along Z over its arms at x -3.2 and +3.2, y 15 (low) or 27 (high); its foot within 7 by 7 m, a ladder up one side. */
  tower(m: Cut, high: boolean, ink: LineInks, /** Metres from its middle to each cable, where it is more: a tower at a bend. */ gauge?: number): void
  /** A cabin, its grip on the cable at y 0, its floor at y -4, the way it goes +Z: about 3.6 wide and 5 long. At most three meshes, 500 triangles. */
  cabin(press: Press, look: CabinLook, ink: LineInks, /** Of a line on the posters: who is on its sides (themed.ts). */ crest?: SpeciesId): AssetInstance
  /** Where the `k`th of its people is, from the cable over it, and the way he looks (0 is +Z), in one that looks `facing` and is drawn `scale` times its size. */
  seat(look: CabinLook, k: number, facing: number, scale: number): { readonly x: number; readonly y: number; readonly z: number; readonly facing: number }
  /** The cable's ink and how thick it is drawn, close in. */
  readonly cable: { readonly ink: string; readonly wide: number }
}
