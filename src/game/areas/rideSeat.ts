/** The front seat of a ride of his own (R405) as a place to look from: the next train or cabin that comes in is his, and he goes round with it once. */
import { Matrix4, Quaternion, Vector3 } from 'three'
import { SEAT } from '../../core/areas/frontSeat.ts'
import { COMFORT } from '../../core/view/comfort.ts'
import type { CarNow, RideHand } from '../running/rideHand.ts'
import { eased, type Perch } from './perch.ts'

/** Metres his eyes are at in the car: a little higher than sitting, so that he sees the rails before the bow. */
const EYES = { train: [0, 2.45, -0.25], closed: [0, -2.02, 0], glass: [0, -2.02, 0], chair: [0, -2.2, -0.2] } as const
/** How far he leans to the window he looks out of, across and along; in a train he sits. */
const LEANS = { train: [0, 0], closed: [0.95, 1.75], glass: [0.95, 1.75], chair: [0, 0] } as const
/** How much of the track's lean his head goes along with; seconds in which it follows the car. */
const ROLLS = 0.5, FOLLOWS = 0.085
/** Half the view's height on the station he waits at. */
const STATION = 58
/** The rattle of the rails: metres and radians at this many metres a second. */
const RATTLE = { m: 0.016, turn: 0.0028, v: 24 }
/** Seconds from one pull of the chain to the next, one rush of the wheels to the next, and one tick of a cabin's grip to the next. */
const HEARS = { chain: 0.95, rush: 1.1, grip: 2.6 }
/** How much louder the ride is to one who sits in it than to one who looks at it from above, for whom its voices were made. */
const IN_IT = 2.5

/** Null where no train or cabin of it comes. `one`: that very one, which stands before him (R444); else the next that comes in. */
export function rideSeat(rides: () => Pick<RideHand, 'car' | 'next' | 'mine' | 'waits'>, ride: number, one?: { readonly k: number; readonly at: { readonly x: number; readonly z: number } }): Perch | null {
  if (!one) rides().waits(ride)
  const next = one ?? rides().next(ride)
  if (!next) { rides().waits(null); return null }
  const { k, at } = next
  let clock = 0, c: CarNow | null = null, inIt = false, left = false, home = false, since = 0, leaves = false, settled = false
  const heard = { chainAt: -9, rushAt: -9, fell: false, clack: -9 }
  const ahead = new Vector3(), up = new Vector3(), right = new Vector3(), top = new Vector3(), basis = new Matrix4(), aim = new Quaternion(), level = new Vector3(0, 1, 0), was = new Quaternion()
  return {
    at, half: STATION, waits: SEAT.waits, ahead: { yaw: 0, pitch: -0.1 }, up: 1.25, down: -0.95,
    now(seconds) {
      clock += seconds
      since += seconds
      leaves = false
      c = rides().car(ride, k)
      // Gone from under him: it cannot be, and he is set down all the same.
      if (!c) return null
      if (!inIt) return c.stands ? 'open' : 'waits'
      if (!c.stands && !left) { left = leaves = true; since = 0 } else if (left && c.stands && !home) { home = true; since = 0 }
      return home && since > SEAT.stays ? 'over' : 'open'
    },
    sits() { inIt = true; since = 0; rides().mine({ ride, k }) },
    // While it stands the clock is the first speed's; eased from there as it leaves, and back as it comes to a stand.
    slow: () => (home ? 1 - eased(since / SEAT.eases) : left ? eased(since / SEAT.eases) : 0),
    eyes(yaw, _pitch, seconds, eye, turn) {
      const { car, kind, v } = c!
      car.updateWorldMatrix(true, false)
      const m = car.matrixWorld, train = kind === 'train', calm = COMFORT.shake
      // The way the car looks, its lean taken as far as he likes.
      ahead.set(0, 0, 1).transformDirection(m)
      up.set(0, 1, 0).transformDirection(m).lerp(level, 1 - (train ? ROLLS * calm : 0)).normalize()
      if (!train) { ahead.y = 0; ahead.normalize() }
      right.crossVectors(ahead, up).normalize()
      top.crossVectors(right, ahead)
      aim.setFromRotationMatrix(basis.makeBasis(right.clone().negate(), top, ahead))
      if (settled) was.slerp(aim, 1 - Math.exp(-seconds / FOLLOWS)); else was.copy(aim)
      settled = true
      turn.copy(was)
      const [x, y, z] = EYES[kind], [dx, dz] = LEANS[kind]
      eye.set(x + Math.sin(yaw) * dx, y, z + Math.cos(yaw) * dz).applyMatrix4(m)
      const shakes = train ? RATTLE.m * calm * Math.min(1.2, v / RATTLE.v) ** 2 : 0
      if (shakes <= 0) return 0
      eye.y += shakes * (Math.sin(clock * 71) + 0.6 * Math.sin(clock * 113 + 1))
      eye.addScaledVector(right, shakes * 0.5 * Math.sin(clock * 53 + 2))
      return RATTLE.turn * calm * Math.min(1, v / RATTLE.v) * Math.sin(clock * 61)
    },
    hears(says) {
      const { kind, stands, slope, v, falls: fall, chain, riders } = c!, sound: typeof says = (name, volume, more) => says(name, volume * IN_IT, more)
      if (leaves) says(kind === 'train' ? 'coaster.piece' : 'line.tower', 0.7)
      if (stands) { heard.fell = false; return }
      if (kind === 'train') {
        if (chain && clock - heard.chainAt > HEARS.chain) { heard.chainAt = clock; sound('coaster.chain', 0.85) }
        const falls = slope < -0.25 && v > 6
        if (falls && !heard.fell && fall >= 6) {
          heard.rushAt = clock
          sound('ride.dive', Math.min(1, 0.45 + fall / 40), { count: Math.round(1 + Math.min(4, (fall / 24) * 4)) })
          if (riders > 0) sound('coaster.scream', 0.6)
        }
        heard.fell = falls || (heard.fell && slope < -0.05)
        if (!chain && v > 5 && clock - heard.rushAt > HEARS.rush) { heard.rushAt = clock; sound('coaster.rush', 0.35 + 0.5 * Math.min(1, v / 24), { count: Math.max(1, Math.round((v - 4) / 4)) }) }
      } else {
        const falls = slope < -0.16
        if (falls && !heard.fell && fall >= 8) sound('ride.dive', 0.4, { count: 1 })
        heard.fell = falls
        if (clock - heard.clack > HEARS.grip) { heard.clack = clock; sound('coaster.chain', 0.1) }
      }
    },
    out() { rides().mine(null); rides().waits(null) },
  }
}
