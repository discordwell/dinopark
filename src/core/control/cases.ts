/**
 * What kinds of small break there are, and the pens of a park that give one. Which one comes, and when, is the animals' own unrest
 * (running/unrest.ts); this is for the scripted commanders' breaks (tools/play/control.ts), the tests, and the page's own (`&escape=`).
 */
import { WILD, type Nature } from '../data/control.ts'
import { buildingsOf, doorOf, type FbPark, type FbPen } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { cellMiddle, far, gateOf, groundOf, wayTo } from './ground.ts'
import type { Case, CaseKind } from './state.ts'

/** From the easiest to the hardest. */
export const ORDER: readonly CaseKind[] = ['first', 'hunter', 'runner', 'pair', 'rain', 'large', 'two']

const nature = (p: FbPen): Nature => WILD[p.species].nature

/** How likely each pen is to be the one, as weights: a pen of no weight stays shut. */
export type Weigh = (pen: number) => number
const alike: Weigh = () => 1

const led = new WeakMap<FbPark, Map<number, boolean>>()
/** Whether a way leads from a pen's gate to the park's own. Two pens and a ridge can shut one off: what gets out there can come to nobody, and an escape had no people to begin with (a page that stopped, 2026-12-22). */
export function leadsOut(park: FbPark, pen: number): boolean {
  let known = led.get(park)
  if (!known) led.set(park, (known = new Map()))
  let out = known.get(pen)
  if (out === undefined) known.set(pen, (out = wayTo(groundOf(park), 'large', gateOf(park, pen).out, cellMiddle(doorOf(buildingsOf(park, 'visitorCenter')[0]!))).length > 0))
  return out
}

/**
 * The pens that give a case of this kind: those of most weight, `seed` choosing between equals (R283: THREAT names the
 * animal that goes, so the likeliest goes). Null when the park has none.
 */
export function pensFor(park: FbPark, kind: CaseKind, seed: number, weigh: Weigh = alike): readonly number[] | null {
  const rng = createRng(seed).fork(`case:${kind}`)
  const of = (n: (p: FbPen) => boolean): FbPen[] => park.pens.filter((p) => weigh(p.id) > 0 && n(p) && leadsOut(park, p.id))
  /** The one of `xs` with most weight. */
  const top = <T>(xs: readonly T[], w: (x: T) => number): T | null => {
    const most = Math.max(...xs.map(w)), alike = xs.filter((x) => w(x) > most * (1 - 1e-9))
    return alike.length ? alike[rng.int(alike.length)]! : null
  }
  const one = (ps: readonly FbPen[]): FbPen | null => top(ps, (p) => weigh(p.id))
  const gap = (a: FbPen, b: FbPen): number => far(gateOf(park, a.id).out, gateOf(park, b.id).out)
  const both = (pairs: readonly { readonly a: FbPen; readonly b: FbPen }[]): readonly number[] | null => {
    const p = top(pairs, (x) => weigh(x.a.id) * weigh(x.b.id))
    return p && [p.a.id, p.b.id]
  }
  const hunters = of((p) => nature(p) === 'hunter'), quiet = of((p) => nature(p) === 'grazer'), runners = of((p) => nature(p) === 'runner')
  const single = (p: FbPen | null): readonly number[] | null => p && [p.id]
  switch (kind) {
    case 'first': return single(one(quiet.filter((x) => x.species !== 'diplodocus')) ?? one(quiet) ?? one(runners))
    case 'hunter': return single(one(hunters))
    // A zoo with nothing that hunts has a quiet one in the rain, whom nobody sees.
    case 'rain': return single(one(hunters) ?? one(quiet))
    case 'runner': return single(one(runners))
    case 'large': return single(one(of((x) => nature(x) === 'tyrant')))
    case 'pair': return both(hunters.flatMap((a, i) => hunters.slice(i + 1).map((b) => ({ a, b, d: gap(a, b) }))).filter((x) => x.d < 330).sort((x, y) => x.d - y.d).slice(0, 3))
    case 'two': {
      const others = [...quiet, ...runners]
      const apart = <T extends { readonly d: number }>(xs: readonly T[]): T[] => xs.filter((x) => x.d > 150 && x.d < 380)
      const pairs = apart(hunters.flatMap((a) => others.map((b) => ({ a, b, d: gap(a, b) }))))
      // Nothing that hunts: two that do not, far apart.
      return both(pairs.length ? pairs : apart(others.flatMap((a, i) => others.slice(i + 1).map((b) => ({ a, b, d: gap(a, b) })))))
    }
  }
}

export function caseOf(park: FbPark, kind: CaseKind, seed: number, weigh: Weigh = alike): Case | null {
  const pens = pensFor(park, kind, seed, weigh)
  return pens && { kind, pens, rain: kind === 'rain', seed }
}
