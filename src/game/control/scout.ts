/**
 * How soon each team that waits would have an animal if he sent it now: what its card says before the click, and what is said over the animal the pointer is on. Each is played on by the rules (core/control/ahead.ts), some
 * hundredths of a second of work, so it is done a piece a frame, and anew about once a second, for the animal goes on.
 */
import { CONTROL_TICKS } from '../../core/data/control.ts'
import { asksIfSent, ifSent } from '../../core/control/ahead.ts'
import { armed, loose, type Beast, type Escape, type Unit } from '../../core/control/state.ts'

/** `runsOn`: it has grown by more than two seconds over the least it was, for the animal goes on. */
export interface Scouted { readonly seconds: number; readonly runsOn: boolean }
export interface Scout {
  /** As it was last found out; at once where nobody has asked before. */
  of(u: Unit, b: Beast): Scouted
  /** So many milliseconds of the work for these. */
  more(ms: number, asks: readonly (readonly [Unit, Beast])[]): void
}
/** Ticks until it is asked anew; seconds more from which it is said why; and ticks for which that is said. */
const ANEW = CONTROL_TICKS, TELLS = 2, SAYS = 5 * CONTROL_TICKS

export function createScout(e: Escape): Scout {
  interface Known { seconds: number; least: number; tick: number; orders: number; grew: number }
  const known = new Map<string, Known>(), keyOf = (u: Unit, b: Beast): string => `${u.id}|${b.id}|${u.arms}`
  let asking: { readonly key: string; readonly tick: number; readonly orders: number; readonly steps: Generator<void, number> } | null = null
  const learns = (key: string, seconds: number, tick: number, orders: number): Known => {
    const was = known.get(key), grew = was !== undefined && seconds > was.least + TELLS, now = { seconds, least: grew ? seconds : Math.min(was?.least ?? Infinity, seconds), tick, orders, grew: grew ? e.tick : was?.grew ?? -Infinity }
    known.set(key, now)
    return now
  }
  return {
    of(u, b) {
      const key = keyOf(u, b), k = known.get(key) ?? learns(key, ifSent(e, u, b), e.tick, e.orders.length)
      return { seconds: k.seconds, runsOn: e.tick - k.grew < SAYS }
    },
    more(ms, asks) {
      const until = performance.now() + ms
      do {
        if (!asking) {
          // Whoever was asked for longest ago; an order of his may have turned the animal.
          const next = asks.filter(([u, b]) => armed(u) && loose(b)).map(([u, b]) => ({ u, b, k: known.get(keyOf(u, b)) })).filter(({ k }) => !k || e.tick - k.tick >= ANEW || k.orders !== e.orders.length).sort((p, q) => (p.k?.tick ?? -1) - (q.k?.tick ?? -1))[0]
          if (!next) return
          asking = { key: keyOf(next.u, next.b), tick: e.tick, orders: e.orders.length, steps: asksIfSent(e, next.u, next.b) }
        }
        const step = asking.steps.next()
        if (step.done) { learns(asking.key, step.value, asking.tick, asking.orders); asking = null }
      } while (performance.now() < until)
    },
  }
}
