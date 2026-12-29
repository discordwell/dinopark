/**
 * What he can get on from where he stands (R444), and where he gets off it: a train or a cabin of his that stands at a station while he is on its deck. He goes in it for as long as he
 * likes, and gets off at whichever of its stations it stands. What it is to sit in it is the front seat's (rideSeat.ts); the step there and back is frontSeat.ts's.
 */
import { Box3, Frustum, Matrix4, Sphere, type PerspectiveCamera } from 'three'
import type { Stand } from '../../core/geom/drawnWorld.ts'
import type { RideHand } from '../running/rideHand.ts'
import type { Stairs } from '../running/stairs.ts'
import type { HisCar } from './fellows.ts'
import type { Carries, Spot } from './perch.ts'
import { rideSeat } from './rideSeat.ts'

/** Metres from a station's middle that are its deck, and how far off its height his feet may be on it; the ticks before it goes in which nobody gets on any more. */
const DECK = { round: 21, high: 0.7, shuts: 2.5 } as const
/** Metres from the car's middle at which he looks for a place beside it, and how far one such place is from the next. */
const BESIDE = { from: 1.6, step: 0.4 } as const

export interface BoardsHost {
  rides(): Pick<RideHand, 'car' | 'next' | 'mine'>
  /** How many trains or cabins a ride has. */
  cars(ride: number): number
  stairs(): readonly Stairs[]
  ground(x: number, z: number): number
  /** Whether there is room for him on a floor so high; null while that is not known. */
  room(x: number, z: number, feet: number): boolean | null
}

type Station = Stairs & { readonly of: NonNullable<Stairs['of']> }
const isStation = (s: Stairs): s is Station => s.of !== undefined
/** The station whose deck he is on, or whose stairs, `under` metres below it at the most. */
export function stationBy(stairs: readonly Stairs[], ground: (x: number, z: number) => number, s: Spot, under: number = DECK.high): Station | null {
  return stairs.filter(isStation).find((q) => Math.abs(s.x - q.of.x) < DECK.round && Math.abs(s.z - q.of.z) < DECK.round && s.feet > deckOf(q, ground) - under && s.feet < deckOf(q, ground) + DECK.high) ?? null
}
/** Its deck over the lawn: a station stands level, on the ground at the foot of its stairs' top. */
const deckOf = (q: Stairs, ground: (x: number, z: number) => number): number => ground(q.on.x, q.on.z) + q.high

/** From what stands there to the way down, the first place on the deck where he has room. */
function besideIt(host: BoardsHost, car: { readonly x: number; readonly z: number }, q: Station): Spot {
  const feet = deckOf(q, host.ground), dx = q.on.x - car.x, dz = q.on.z - car.z, l = Math.hypot(dx, dz) || 1
  for (let d: number = BESIDE.from; d < l; d += BESIDE.step) { const x = car.x + (dx / l) * d, z = car.z + (dz / l) * d; if (host.room(x, z, feet)) return { x, z, feet } }
  return { ...q.on, feet }
}

/** Metres under a station's deck from which he is on his way up to it, and the seconds in which a train is in then. */
export const COMES_IN = { stairs: 4, seconds: 9 } as const
/** Metres round a car, and how far off nobody makes it out; and how high the highest things of a zone stand. */
const CAR = 9, FAR = 700, TALL = 40
/** Whether a car at a place is in this lens. */
export function seesBy(lens: PerspectiveCamera): (x: number, y: number, z: number) => boolean {
  const all = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse)), at = new Sphere(undefined, CAR)
  return (x, y, z) => { at.center.set(x, y, z); return at.center.distanceTo(lens.position) < FAR && all.intersectsSphere(at) }
}

/** Whether some of a square of ground so long, from its north-west corner on, with what stands on it, is in this lens. */
export function seesGround(lens: PerspectiveCamera): (x: number, z: number, side: number) => boolean {
  const all = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse)), box = new Box3()
  return (x, z, side) => { box.min.set(x, 0, z); box.max.set(x + side, TALL, z + side); return all.intersectsBox(box) }
}

export interface Boards {
  /** Null where nothing stands that he could get on. */
  at(s: Stand): (() => Carries | null) | null
  /** The train or the cabin he is in. */
  his(): HisCar | null
}
export function createBoards(host: BoardsHost): Boards {
  let his: HisCar | null = null
  const carries = (ride: number, k: number, at: { readonly x: number; readonly z: number }): Carries | null => {
    const seat = rideSeat(host.rides, ride, { k, at })
    if (!seat) return null
    return {
      ...seat,
      sits() { his = { ride, k }; seat.sits() },
      off() {
        const c = host.rides().car(ride, k), stop = c?.stop, q = stop && host.stairs().filter(isStation).find((p) => p.of.ride === ride && Math.hypot(p.of.x - stop.x, p.of.z - stop.z) < 1)
        if (!c || !q) return null
        const { elements: m } = c.car.matrixWorld
        return besideIt(host, { x: m[12]!, z: m[14]! }, q)
      },
      out() { his = null; seat.out() },
    }
  }
  return {
    at(s) {
      const q = stationBy(host.stairs(), host.ground, s)
      if (!q) return null
      const { ride } = q.of
      for (let k = 0; k < host.cars(ride); k++) {
        const stop = host.rides().car(ride, k)?.stop
        if (stop && stop.ticks > DECK.shuts && Math.hypot(stop.x - q.of.x, stop.z - q.of.z) < 1) return () => carries(ride, k, stop)
      }
      return null
    },
    his: () => his,
  }
}
