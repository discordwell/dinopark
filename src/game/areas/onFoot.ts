/**
 * On his own feet in the park he built, by day (R444), as a place to look from (perch.ts): his eyes as high as by night and his pace the night's, on the ground as it is
 * drawn (core/geom/drawnWorld.ts). By day he is never out of breath.
 */
import { FEET } from '../../core/areas/frontSeat.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { goes, standNear, type DrawnWorld, type Round, type Stand } from '../../core/geom/drawnWorld.ts'
import type { Perch, Spot } from './perch.ts'

/** What he walks on and among. */
export interface Underfoot {
  /** Null while it is being read (underfoot.ts); `now`: read to its end at once. */
  world(now?: boolean): DrawnWorld | null
  /** Metres the lawn, or the bank on it, stands over the lawn's level. */
  ground(x: number, z: number): number
  /** Whoever else is about there and is no part of what is drawn standing. */
  rounds(): readonly Round[]
  /** Whether he may be set down there: in nobody's pen and in no house. */
  may(x: number, z: number): boolean
}
export interface OnFoot extends Perch {
  readonly afoot: true
  where(): Stand
  /** A key of his goes down, or up. True where it is one of his. */
  hold(code: string, down: boolean): boolean
  /** The share of the way down to here that is behind him: he is set down where there is room, which is known a little before he comes. */
  comes(down: number): void
  /** He stands there: he has got off what carried him. The keys that are down count again. */
  put(to: Spot): void
  /** Everything is told by metres from another corner from now on: he stands where he stood. */
  moved(x: number, z: number): void
}

/** Half the view's height on the place as the view goes down to it. */
const DOWN_TO = 40
/** How fast his eyes follow his feet up a step, shares a second; faster than this many metres a second his feet fall, and his eyes with them. */
const FOLLOWS = 13
/** How fast he comes to his pace and to a stand, metres a second a second. */
const GAINS = 22
const WAYS: Readonly<Record<string, readonly [number, number]>> = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }
const RUNS: ReadonlySet<string> = new Set(['ShiftLeft', 'ShiftRight'])

export function onFoot(at: { readonly x: number; readonly z: number }, yaw: number, under: Underfoot): OnFoot {
  const keys = new Set<string>(), ground = under.ground(at.x, at.z)
  let s: Stand = { x: at.x, z: at.z, feet: ground, falls: 0 }, eyes = ground, vx = 0, vz = 0, sits = false, walked = 0, stepped = 0
  /** Where he clicked, where he will stand, and when that was known. */
  let set: { readonly to: Stand; readonly at: number } | null = null, share = 0
  const settle = (now: boolean): void => {
    const w = under.world(now)
    if (!w || set) return
    set = { to: standNear(w, at.x, at.z, under.ground, under.may) ?? s, at: share }
  }
  return {
    afoot: true, at, half: DOWN_TO, waits: FEET.pace, ahead: { yaw, pitch: 0 }, up: PLAYER.pitchLimit, down: -PLAYER.pitchLimit,
    now: () => 'open',
    sits() { settle(true); s = set!.to; eyes = s.feet; sits = true },
    slow: () => 1,
    where: () => s,
    hold(code, down) {
      if (!(code in WAYS) && !RUNS.has(code)) return false
      if (down) keys.add(code); else keys.delete(code)
      return true
    },
    comes(down) {
      share = down
      settle(false)
      if (!set) return
      const k = set.at >= 1 ? 1 : (down - set.at) / (1 - set.at), e = k * k * (3 - 2 * k), { to } = set, from = ground
      s = { x: at.x + (to.x - at.x) * e, z: at.z + (to.z - at.z) * e, feet: from + (to.feet - from) * e, falls: 0 }
      eyes = s.feet
    },
    eyes(face, _pitch, seconds, eye, turn) {
      if (sits && seconds > 0) {
        let across = 0, ahead = 0
        for (const k of keys) { const w = WAYS[k]; if (w) { across += w[0]; ahead += w[1] } }
        across = Math.sign(across); ahead = Math.sign(ahead)
        // He faces (sin, cos) of his yaw; his right hand is at (-cos, sin).
        const l = Math.hypot(across, ahead) || 1, pace = [...keys].some((k) => RUNS.has(k)) ? PLAYER.sprint : PLAYER.walk, sin = Math.sin(face), cos = Math.cos(face)
        const wx = ((sin * ahead - cos * across) / l) * pace, wz = ((cos * ahead + sin * across) / l) * pace, dx = wx - vx, dz = wz - vz, d = Math.hypot(dx, dz), by = d > 1e-6 ? Math.min(1, (GAINS * seconds) / d) : 0
        vx += dx * by; vz += dz * by
        const w = under.world()
        if (w && (vx !== 0 || vz !== 0 || s.falls > 0)) {
          const next = goes(w, s, vx * seconds, vz * seconds, seconds, under.rounds())
          walked += Math.hypot(next.x - s.x, next.z - s.z)
          s = next
        }
        eyes = s.falls > 0 ? Math.min(eyes, s.feet + 0.45) : eyes + (s.feet - eyes) * (1 - Math.exp(-FOLLOWS * seconds))
      }
      eye.set(s.x, eyes + PLAYER.eyeHeight, s.z)
      turn.identity()
      return 0
    },
    hears(sound) {
      if (Math.floor(walked / PLAYER.strideMetres) === stepped) return
      stepped = Math.floor(walked / PLAYER.strideMetres)
      sound(Math.hypot(vx, vz) > PLAYER.walk + 1 ? 'step.sprint' : 'step.walk', 0.3)
    },
    put({ x, z, feet }) { s = { x, z, feet, falls: 0 }; eyes = feet; vx = vz = 0 },
    moved(x, z) { s = { ...s, x: s.x + x, z: s.z + z } },
    out() { keys.clear() },
  }
}
