// The coaster (R324): what is drawn for it, and the sizes every piece agrees on. Metres, +Y up, a square of the plan is 24 m.
// The rules' own heights are src/core/data/coaster.ts's; where the track runs, how it leans and where it can be held up is
// worked out by src/game/builder/coasterScene.ts and handed in, so a hand draws rails, wood and steel and decides no place.
import type { AssetInstance } from '../../../../contract/assets.ts'
import type { Cut, Press, V } from '../ink.ts'

export const COASTER_ART = {
  /** From the middle of the track to each rail. */
  gaugeM: 1.5,
  /** The rails over the ground in the station, and its deck. */
  station: { side: 48, railM: 4, deckM: 4.6 },
  /** The track's middle in a station: so far behind the middle of its footprint, along X. */
  trackZ: -12,
  /** From one car's middle to the next. */
  carM: 5.4,
} as const

export type CoasterStyle = 'timber' | 'steel'
/** The player's own colours, each an ink ('#rrggbb'). */
export interface CoasterInks { readonly train: string; readonly rails: string; readonly posts: string }

/** A place on the track: between the rails, at their tops; which way is ahead, which way is to the right of it (both a metre long, the right leaning with the track), and which way is up from it. */
export interface TrackSpot { readonly at: V; readonly ahead: V; readonly right: V; readonly up: V }

export interface CoasterHand {
  /** A station, 48 by 48, at the middle of its footprint: guests come up its stairs from the path at +Z (the middle of it) to a deck at `deckM`; the track runs through it along X at z `trackZ`, its rails (not drawn here) at `railM`. Nothing between y 3 and y 10 within 3 m of the track's middle. */
  station(m: Cut, style: CoasterStyle, ink: CoasterInks, /** Whether a post may stand at a place of it, from so high to so high. */ clear?: (x: number, z: number, low: number, top: number) => boolean): void
  /** The rails and what they lie on, from the first place to the last, about 3 m apart; closed where the first is the last. */
  track(m: Cut, style: CoasterStyle, spots: readonly TrackSpot[], ink: CoasterInks): void
  /** A band between the rails, over what `track` has drawn: the chalk's, in the ink of the train's speed there. */
  band(m: Cut, spots: readonly TrackSpot[], ink: string, half: number): void
  /** The chain between the rails, over what `track` has drawn. */
  chain(m: Cut, spots: readonly TrackSpot[]): void
  /** The brake's two red shoes along the inside of the rails, over what `track` has drawn (D380). */
  brake(m: Cut, spots: readonly TrackSpot[]): void
  /** What holds the track up at a place, from under it to the ground at `ground`: across it, within 7 m to each side however high it is. */
  bent(m: Cut, style: CoasterStyle, spot: TrackSpot, ground: number, ink: CoasterInks): void
  /** What carries the rails from one bent to the next where nothing may stand under them, along all those places, over ground at `ground`. `free`: metres under its top at each place that no ride goes through. */
  girder(m: Cut, style: CoasterStyle, spots: readonly TrackSpot[], ground: number, ink: CoasterInks, free: readonly number[]): void
  /** One car, its wheels on the rails at y 0, +Z ahead, 4.8 m long and 3 m wide, four seats in two rows. `front`: the first, which has a place for a head to stand on at `nose`. At most two meshes and 300 triangles. */
  car(press: Press, front: boolean, ink: CoasterInks): AssetInstance
  /** The front car as whoever sits in its front row sees it (R405): the same, its bow lower. */
  seat(press: Press, ink: CoasterInks, /** R438: without the bar over its front row, which the night draws by itself. */ barless?: boolean): AssetInstance
  /** Where the `k`th of a car's four people sits, in the car's own metres: his feet. */
  readonly seats: readonly V[]
  /** Where the animal's head stands on the front car. */
  readonly nose: V
}
