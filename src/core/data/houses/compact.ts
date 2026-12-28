/**
 * The compact park's ready-built heart (R255; docs/design/round-13/night-rules.md): which houses stand where, the ground they take,
 * the ways through its wall, where its pens' keeper's gates and hatches go and how each pen spends the night, and the rounds
 * the park's pairs walk through it. World metres. An area of the island gets its own table like this one.
 */
import type { Heart } from '../../../contract/houses.ts'
import type { House } from '../../../contract/houses.ts'
import type { GivenStop } from '../../../contract/prowl.ts'
import type { Bounds } from '../../geom/vec2.ts'
import { H } from './build.ts'

const b = (x0: number, x1: number, z0: number, z1: number): Bounds => ({ min: { x: x0, z: z0 }, max: { x: x1, z: z1 } })
const house = (plan: string, x: number, z: number, key = plan, turn: House['turn'] = 0): House => ({ key, plan, at: { x, z }, turn })
const [N, S, E, W] = [0, Math.PI, -Math.PI / 2, Math.PI / 2]
const stop = (x: number, z: number, wait: number, looks: readonly number[], y = 0): GivenStop => ({ at: { x, z, y }, wait, looks })

export const COMPACT_HEART: Heart = {
  /** The three pens it is laid round, by their first cells: a park without them is another park. */
  pens: { 2: { x: 96, z: 264 }, 18: { x: 192, z: 312 }, 6: { x: 24, z: 384 } },
  /** The yard, the walk and the court, the back lane, the heart; and the zone's three pens. */
  area: [b(191, 240, 92, 168), b(120, 192, 144, 264), b(168, 192, 264, 336), b(96, 192, 336, 424), b(96, 168, 264, 336), b(192, 264, 312, 384), b(24, 96, 384, 456)],
  /** Of the river, what the river house and its walk stand on. */
  dry: b(203.4, 228.2, 119, 145),
  /** The ways through its wall (the openings of the four wall plans): from the post's yard on to the airfield's road, off the river walk, out of the back lane, before the town's gate, and west. */
  doors: [
    { at: { x: 240, z: 108 }, out: { x: 1, z: 0 } }, { at: { x: 240, z: 156 }, out: { x: 1, z: 0 } }, { at: { x: 192, z: 301 }, out: { x: 1, z: 0 } },
    { at: { x: 192, z: 412 }, out: { x: 1, z: 0 } }, { at: { x: 120, z: 252 }, out: { x: -1, z: 0 } },
  ],
  houses: [
    house('riverHouse', 206, 114), house('riverWalk', 168, 146), house('foodCourt', 130, 178), house('courtYard', 120, 166), house('carousel', 146, 234), house('feedingWalk', 186.4, 174),
    house('overwalk', 150, 200), house('corridor', 168.6, 268), house('backLane', 168, 264), house('greatHouse', 118, 354), house('viewingDeck', 178, 345.5), house('giftShop', 122, 396), house('shed', 96.5, 386), house('heart', 96, 336),
    house('washroom', 122, 210.6), house('kiosk', 178, 170.5, 'kiosk:walk'), house('kiosk', 233, 161, 'kiosk:end', 1), house('kiosk', 176.4, 224, 'kiosk:street', 3), house('kiosk', 133, 254, 'kiosk:court', 2), house('kiosk', 108.5, 340.6, 'kiosk:west'), house('kiosk', 173.4, 349, 'kiosk:heart', 1), house('kiosk', 106, 366.6, 'kiosk:shed', 3),
    house('wallYard', 0, 0), house('wallWalk', 0, 0), house('wallLane', 0, 0), house('wallHeart', 0, 0),
  ],
  /**
   * Each pen's keeper's gate as the houses have it, its hatch, and how it spends the night, by pen id; `out` is the way out of the pen
   * through it. Four ways in that differ: the staff's corridor into the flock's; under the deck by the gate its animals bent, or over
   * the deck's broken rail; through the shed past a pair; and the long-neck's, its gate outside the back lane's door, as its zone draws it.
   */
  gates: {
    2: { gate: { x: 168, z: 300 }, out: { x: 1, z: 0 }, hatch: { x: 157, z: 304 }, hold: 'kept' },
    // In the bay beside the big gate's, which stands at the pen's front, where the day has it (R445; at 355.5 till 2026-12-28, and in that gate's own bay since it moved there).
    18: { gate: { x: 192, z: 366 }, out: { x: -1, z: 0 }, hatch: { x: 200, z: 366 }, hold: 'out' },
    6: { gate: { x: 96, z: 393 }, out: { x: 1, z: 0 }, hatch: { x: 86, z: 398 }, hold: 'held' },
  },
  /** The rounds, each for the nearest pair that fits it. */
  rounds: [
    /** The raptors by the guard's post: through the river house's south hall, out and along the walk. */
    { fit: 'small', stops: [
      stop(217, 156, 3, [N, W, S]), stop(224, 148, 0, []), stop(225, 137.6, 3.5, [W, N]), stop(217, 137.4, 3, [N]), stop(208, 137.6, 0, []), stop(208, 151, 0, []), stop(217, 152, 0, []), stop(217, 158, 0, []), stop(196, 160.4, 4, [W, S, N]), stop(204, 164, 0, []),
    ] },
    /** The raptors of the court: up the guests' stairs, over the terrace, down, round the carousel, and back along the long-neck's boards. */
    { fit: 'small', stops: [
      stop(165.2, 198, 0, []), stop(165.2, 187, 2.5, [S, W], H.floor), stop(146.5, 186.6, 3, [N, S], H.floor), stop(128.8, 187, 1.5, [N], H.floor), stop(128.8, 198, 2.5, [S, E]), stop(133, 224, 0, []), stop(146, 244.4, 3.5, [N, E, W]), stop(160, 234, 0, []), stop(184, 215, 4, [E, N]), stop(184, 190, 2.5, [N, W]),
    ] },
    /** The dilophosaurs whose own pen stands open: the back lane's end, the front of the deck, the great house's east and north sides. */
    { fit: 'big', stops: [
      stop(177, 314, 3.5, [N, S]), stop(172, 340, 0, []), stop(175.4, 359.4, 4, [E, N, S]), stop(171, 388, 4, [W, N]), stop(169.6, 366, 0, []), stop(146, 345, 3.5, [S, W, E]), stop(168, 340.6, 0, []),
    ] },
    /** Raptors: the great house's west side, the shop, the ground before the town's gate. */
    { fit: 'small', stops: [
      stop(107, 350, 3, [S, E]), stop(107.4, 374, 0, []), stop(110, 389.6, 3, [E, S]), stop(131.6, 393, 0, []), stop(131.4, 399.4, 3.5, [W, E]), stop(120.6, 404.2, 0, []), stop(112, 411, 4, [N, E]), stop(107.6, 399, 0, []),
    ] },
  ],
  /** A pair that does not walk: at its food under the bones, in the great house. */
  feeds: [{ x: 133.4, z: 374.6, y: 0 }],
}
