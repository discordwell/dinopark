/**
 * Round eleven, the built world on the compact park (`&world=levels`): which houses stand where, the ground they take, where
 * the pens' keeper's gates and hatches go for them, and the rounds its own pairs walk. World metres.
 */
import type { House, RoundStop } from '../../../contract/levels.ts'
import type { Bounds, Vec2 } from '../../geom/vec2.ts'
import { H } from './build.ts'

const b = (x0: number, x1: number, z0: number, z1: number): Bounds => ({ min: { x: x0, z: z0 }, max: { x: x1, z: z1 } })
const house = (plan: string, x: number, z: number, key = plan, turn: House['turn'] = 0): House => ({ key, plan, at: { x, z }, turn })
const [N, S, E, W] = [0, Math.PI, -Math.PI / 2, Math.PI / 2]
const stop = (x: number, z: number, wait: number, look: readonly number[], feet = 0, calls = false): RoundStop => ({ at: { x, z }, feet, wait, look, ...(calls ? { calls: true as const } : {}) })

export const COMPACT_LEVELS = {
  /** The yard, the walk and the court, the back lane, the heart; and the zone's three pens. */
  area: [b(191, 240, 92, 168), b(120, 192, 144, 264), b(168, 192, 264, 336), b(96, 192, 336, 424), b(96, 168, 264, 336), b(192, 264, 312, 384), b(24, 96, 384, 456)],
  /** Of the river, what the river house and its walk stand on. */
  dry: b(203.4, 228.2, 119, 145),
  /** Where a sensor's box that stood on this ground goes: past the west wall. */
  sensorGoes: { x: 84, z: 220 },
  houses: [
    house('riverHouse', 206, 114), house('riverWalk', 168, 146), house('foodCourt', 130, 178), house('courtYard', 120, 166), house('carousel', 146, 234), house('feedingWalk', 186.4, 174),
    house('overwalk', 150, 200), house('corridor', 168.6, 268), house('backLane', 168, 264), house('greatHouse', 118, 354), house('viewingDeck', 178, 345.5), house('giftShop', 122, 396), house('shed', 96.5, 386), house('heart', 96, 336),
    house('washroom', 122, 210.6), house('kiosk', 178, 170.5, 'kiosk:walk'), house('kiosk', 233, 161, 'kiosk:end', 1), house('kiosk', 176.4, 224, 'kiosk:street', 3), house('kiosk', 133, 254, 'kiosk:court', 2), house('kiosk', 108.5, 340.6, 'kiosk:west'), house('kiosk', 173.4, 349, 'kiosk:heart', 1), house('kiosk', 106, 366.6, 'kiosk:shed', 3),
    house('wallYard', 0, 0), house('wallWalk', 0, 0), house('wallLane', 0, 0), house('wallHeart', 0, 0),
  ],
  /** Each pen's keeper's gate as the houses have it, its hatch, by pen id. `out` is the way out of the pen through it. */
  gates: {
    2: { gate: { x: 168, z: 300 }, out: { x: 1, z: 0 }, hatch: { x: 157, z: 304 } },
    18: { gate: { x: 192, z: 355.5 }, out: { x: -1, z: 0 }, hatch: { x: 200, z: 352 } },
    6: { gate: { x: 96, z: 393 }, out: { x: 1, z: 0 }, hatch: { x: 86, z: 398 } },
  } as Readonly<Record<number, { readonly gate: Vec2; readonly out: Vec2; readonly hatch: Vec2 }>>,
  /** The pairs that walk a round, by the pack the night already has, at metres a second. */
  rounds: [
    /** The raptors by the guard's post: through the river house's south hall, out and along the walk. */
    { pack: 15, speed: 1.6, stops: [
      stop(217, 156, 3, [N, W, S]), stop(224, 148, 0, []), stop(225, 137.6, 3.5, [W, N], 0, true), stop(217, 137.4, 3, [N]), stop(208, 137.6, 0, []), stop(208, 151, 0, []), stop(217, 152, 0, []), stop(217, 158, 0, []), stop(196, 160.4, 4, [W, S, N], 0, true), stop(204, 164, 0, []),
    ] },
    /** The raptors of the court: up the guests' stairs, over the terrace, down, and round the carousel. */
    { pack: 7, speed: 1.75, stops: [
      stop(165.2, 198, 0, []), stop(165.2, 187, 2.5, [S, W], H.floor), stop(146.5, 186.6, 3.5, [N, S], H.floor, true), stop(128.8, 187, 1.5, [N], H.floor), stop(128.8, 198, 3, [S, E]), stop(133, 224, 0, []), stop(146, 246, 4, [E, S, W], 0, true), stop(160, 234, 0, []), stop(168, 212, 3, [E, N]),
    ] },
    /** The dilophosaurs whose own pen stands open: round the great house by its streets. */
    { pack: 1, speed: 1.9, stops: [
      stop(171, 354, 4, [S, E, N], 0, true), stop(146, 345, 3, [S, N]), stop(121, 345.4, 0, []), stop(107, 350, 3, [N, S]), stop(107.4, 374, 0, []), stop(110, 389.6, 4, [E, S], 0, true), stop(142, 389.6, 3, [N, S]), stop(171, 388, 4, [N, S], 0, true),
    ] },
  ],
  /** A pair that does not walk: at its food under the bones, in the great house. */
  feeding: [{ pack: 10, at: { x: 133.4, z: 374.6 } }],
} as const satisfies { readonly area: readonly Bounds[]; readonly dry: Bounds; readonly houses: readonly House[]; readonly [k: string]: unknown }
