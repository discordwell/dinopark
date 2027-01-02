/**
 * Where one press on CLEAR clears. It had only asked for a second click, on the guests: two strangers did not see that, and a guest died of it (2026-12-29).
 * So it is worked out from what the screen shows: the animal he has just clicked, else the one that will have somebody first; and the place that one stands in, with as many of the others as there is
 * room for. The screen shows the place before he presses, and says by whom it is: it had named the quiet animal over a button that cleared round the other (2026-12-29).
 * What the button says and the ring on the ground are asked here as well, so that the one is never lit, nor the other green, where a press does nothing.
 */
import { CLEAR } from '../data/control.ts'
import { sparedBy, stopIn } from './ahead.ts'
import { inRing, ringOf, type Ring } from './crowd.ts'
import { clearable } from './escape.ts'
import { dangerOf, type Danger } from './forecast.ts'
import { far, type Spot } from './ground.ts'
import { about, loose, type Beast, type Escape } from './state.ts'

/** Of the whole ring, how far from its middle he may stand for whose sake it is called. */
const WELL_IN = 0.75
/** A place, and the animal it is cleared for. */
export interface Clears { readonly at: Spot; readonly beast: number }
/** Why a press does nothing: nobody is near what is out; all in danger are on their way; or what is out hurts nobody, for it runs or is as good as caught. */
export type Grey = 'nobody' | 'leaving' | { readonly harmless: string }
export interface ClearNow {
  /** The place to be cleared next, whether or not the last call was a moment ago; null: nobody is in danger who has not been told. */
  readonly to: Clears | null
  /** Said where there is none. */
  readonly grey: Grey | null
  /** The one ring that is drawn: about the animal he means, else about the one that attacks first. */
  readonly ring: Ring | null
}

/**
 * As good as caught: it is stopped before it can have anybody, by the two numbers that stand over it, and by the escape played on, which has it to the tick. CLEAR was for Leo, who slept in 4 seconds, while Barney had
 * somebody in 27: the animal that was clicked last is the one that is meant, and it still counted with all its darts in it (2027-01-02). One that has somebody before it sleeps is not caught, whatever is in it.
 */
export function asCaught(e: Escape, b: Beast, danger: Danger | null = dangerOf(e, b)): boolean {
  // Asked first, for the playing on takes some hundredths of a second: nobody is after it.
  if (b.downAt < 0 && !e.units.some((u) => u.aim !== null && 'beast' in u.aim && u.aim.beast === b.id) && !e.units.some((u) => u.comesAt > 0)) return false
  const stop = stopIn(e, b)
  return stop !== null && (danger === null || danger.guests.length === 0 || stop.seconds < danger.seconds) && sparedBy(e, b)
}

/** `meant`: the animal he means. */
export function clearNow(e: Escape, meant: number | null = null): ClearNow {
  const guests = e.guests.filter(about), out = e.beasts.filter(loose)
  /** The fullest ring that he is well within. */
  const round = (him: Spot): Spot | null => guests.filter((g) => far(g.at, him) < CLEAR.ringM * WELL_IN && clearable(e, g.at)).map((g) => ({ at: g.at, n: inRing(e, g.at) })).sort((p, q) => q.n - p.n || far(p.at, him) - far(q.at, him))[0]?.at ?? null
  // One that runs hurts nobody.
  const may = out.filter((b) => b.wild.nature !== 'runner').map((b) => ({ b, d: dangerOf(e, b) })).filter(({ b, d }) => !asCaught(e, b, d)).sort((p, q) => Number(q.b.id === meant) - Number(p.b.id === meant) || (p.d?.seconds ?? 999) - (q.d?.seconds ?? 999))
  const rings = may.map(({ b }) => ({ b, ring: ringOf(e, b) })), ring = rings.find((r) => r.ring !== null)?.ring ?? null
  for (const { b, ring: his } of rings) {
    // Only where somebody is in danger who has not been told: there the ring is dashed and has its number. The button had been lit for one man at the far end, and then with no number at all (two players of 2026-12-31).
    if (his?.told !== false) continue
    const at = b.wild.nature === 'grazer' ? (clearable(e, b.at) ? b.at : null) : round(e.guests[b.prey]!.at)
    if (at) return { to: { at, beast: b.id }, grey: null, ring }
  }
  return { to: null, ring, grey: out.length > 0 && !may.length ? { harmless: out[0]!.name } : ring !== null || guests.some((g) => g.told >= 0 && g.mood !== 'stroll') ? 'leaving' : 'nobody' }
}
export const clearsFirst = (e: Escape, meant: number | null = null): Clears | null => clearNow(e, meant).to
