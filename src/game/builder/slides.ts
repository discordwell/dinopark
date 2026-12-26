/**
 * That the map slides, met once and where it is first needed (R387): near by, with a star at the window's edge for ground that is off it, or after going out with
 * the wheel and in again somewhere else, which is the long way round to the same (day-5, 2026-12-26: "could not find how to slide sideways"). Never to somebody who
 * has slid it, and never twice. Pure but for what it is told is known.
 */

/** Seconds a star stands at the edge before it is said, and inside which out and in again is one errand. */
const STAR = 1.5, ERRAND = 9
/** Out by this much of what he saw, and in again to no more than this much of it, that much of it away. */
const OUT = 1.35, BACK = 1.15, AWAY = 0.6

export interface SlideNow {
  readonly seconds: number
  /** Half the height the view shows, metres, and the ground at its middle. */
  readonly half: number
  readonly at: { readonly x: number; readonly z: number } | null
  /** How often he has slid it by himself so far, by pulling, by a key or at the window's edge. */
  readonly slid: number
  /** A star at the window's edge points to ground that is off the window. */
  readonly star: boolean
}
export function createSlides(kept: { known(): boolean; learnt(): void }): { /** True once: now it is said. */ frame(now: SlideNow): boolean } {
  let star = 0, near: { half: number; x: number; z: number } | null = null, out = -1
  return {
    frame({ seconds, half, at, slid, star: shows }) {
      if (kept.known()) return false
      if (slid > 0) { kept.learnt(); return false }
      star = shows ? star + seconds : 0
      let errand = false
      if (at) {
        if (!near || (out < 0 && half <= near.half * OUT)) near = { half, ...at }
        else if (half > near.half * OUT) { if (out < 0) out = 0 }
        else if (out >= 0 && half <= near.half * BACK) {
          errand = Math.hypot(at.x - near.x, at.z - near.z) > AWAY * half
          near = { half, ...at }
          out = -1
        }
        // He stays out: that is where he looks from now.
        if (out >= 0 && (out += seconds) > ERRAND) { near = { half, ...at }; out = -1 }
      }
      if (star < STAR && !errand) return false
      kept.learnt()
      return true
    },
  }
}
