/**
 * How soon each team that waits would have an animal if he sent it now: what its card says before the click, and what is said over the animal the pointer is on; and how soon the animal is stopped with either gun, which stands
 * on the two buttons before one is pressed (four of seven fresh players asked what LETHAL would do for them, 2026-12-31). Each is played on by the rules (core/control/ahead.ts), some hundredths of a second of work, so it is
 * done a piece a frame, and anew now and then, for the animal goes on.
 */
import { CONTROL_TICKS } from '../../core/data/control.ts'
import { asksIfOrdered, asksIfSent, ifSent } from '../../core/control/ahead.ts'
import { armed, loose, type Arms, type Beast, type Escape, type Order, type Unit } from '../../core/control/state.ts'

/** `runsOn`: it has grown by more than two seconds over the least it was, for the animal goes on. */
export interface Scouted { readonly seconds: number; readonly runsOn: boolean }
/** One gun for one animal: the orders that a press on its button, and where nobody is after the animal yet a click on it, would give. `sent`: somebody is. */
export interface Gun { readonly arms: Arms; readonly beast: Beast; readonly orders: readonly Order[]; readonly sent: boolean }
export interface Scout {
  /** As it was last found out; at once where nobody has asked before. */
  of(u: Unit, b: Beast): Scouted
  /** Seconds till that gun has stopped it; null while that is not known, or where it never does. */
  stops(gun: Gun): number | null
  /** So many milliseconds of the work for these. */
  more(ms: number, asks: readonly (readonly [Unit, Beast])[], guns: readonly Gun[]): void
}
/** Ticks until a team is asked anew, and a gun; seconds more from which it is said why; and ticks for which that is said. */
const ANEW = CONTROL_TICKS, GUN_ANEW = 2 * CONTROL_TICKS, TELLS = 2, SAYS = 5 * CONTROL_TICKS

export function createScout(e: Escape): Scout {
  interface Known { seconds: number; least: number; tick: number; orders: number; grew: number }
  interface Ask { readonly key: string; readonly anew: number; steps(): Generator<void, number> }
  const known = new Map<string, Known>(), keyOf = (u: Unit, b: Beast): string => `${u.id}|${b.id}|${u.arms}`, gunKey = (g: Gun): string => `${g.arms}|${g.beast.id}|${g.sent}|${g.orders.map((o) => ('unit' in o ? o.unit : '')).join()}`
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
    stops(gun) {
      const k = known.get(gunKey(gun))
      // Of one somebody is after already it runs down as he waits; of the other nothing has begun.
      return k && Number.isFinite(k.seconds) ? Math.max(0, k.seconds - (gun.sent ? (e.tick - k.tick) / CONTROL_TICKS : 0)) : null
    },
    more(ms, asks, guns) {
      const until = performance.now() + ms
      do {
        if (!asking) {
          const all: Ask[] = [...asks.filter(([u, b]) => armed(u) && loose(b)).map(([u, b]): Ask => ({ key: keyOf(u, b), anew: ANEW, steps: () => asksIfSent(e, u, b) })), ...guns.map((g): Ask => ({ key: gunKey(g), anew: GUN_ANEW, steps: () => asksIfOrdered(e, g.beast, g.orders) }))]
          // Whoever was asked for longest ago; an order of his may have turned the animal.
          const next = all.map((ask) => ({ ask, k: known.get(ask.key) })).filter(({ ask, k }) => !k || e.tick - k.tick >= ask.anew || k.orders !== e.orders.length).sort((p, q) => (p.k?.tick ?? -1) - (q.k?.tick ?? -1))[0]
          if (!next) return
          asking = { key: next.ask.key, tick: e.tick, orders: e.orders.length, steps: next.ask.steps() }
        }
        const step = asking.steps.next()
        if (step.done) { learns(asking.key, step.value, asking.tick, asking.orders); asking = null }
      } while (performance.now() < until)
    },
  }
}
