/**
 * Which escape comes next. They grow with the park and none asks what the one before it asked (R249): the first is one
 * quiet animal and forced; then one that hunts; then, as the park has them, a runner, a pair, one in the rain, a large
 * hunter, two at once. After each has been met the park's own pens and the dice choose.
 */
import { WILD } from '../data/control.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import type { FbPark, FbPen } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { far, gateOf } from './ground.ts'
import type { Case, CaseKind } from './state.ts'

/** The order they are met in. */
export const ORDER: readonly CaseKind[] = ['first', 'hunter', 'runner', 'pair', 'rain', 'large', 'two']

const nature = (p: FbPen) => WILD[p.species].nature

/** The pens that can give a case of this kind, or null when the park has none. */
export function pensFor(park: FbPark, kind: CaseKind, seed: number): readonly number[] | null {
  const rng = createRng(seed).fork(`case:${kind}`)
  const of = (n: (p: FbPen) => boolean): FbPen[] => park.pens.filter(n)
  const pick = (ps: readonly FbPen[]): FbPen | null => (ps.length ? ps[rng.int(ps.length)]! : null)
  const gap = (a: FbPen, b: FbPen): number => far(gateOf(park, a.id).out, gateOf(park, b.id).out)
  const hunters = of((p) => nature(p) === 'hunter'), grazers = of((p) => nature(p) === 'grazer')
  switch (kind) {
    case 'first': {
      const p = pick(grazers.filter((x) => x.species !== 'diplodocus')) ?? pick(grazers) ?? pick(of((x) => nature(x) === 'runner'))
      return p && [p.id]
    }
    case 'hunter':
    case 'rain': {
      const p = pick(hunters)
      return p && [p.id]
    }
    case 'runner': {
      const p = pick(of((x) => nature(x) === 'runner'))
      return p && [p.id]
    }
    case 'large': {
      const p = pick(of((x) => nature(x) === 'tyrant'))
      return p && [p.id]
    }
    case 'pair': {
      const pairs = hunters.flatMap((a, i) => hunters.slice(i + 1).map((b) => ({ a, b, d: gap(a, b) }))).filter((x) => x.d < 330).sort((x, y) => x.d - y.d)
      const p = pairs.length ? pairs[rng.int(Math.min(3, pairs.length))]! : null
      return p && [p.a.id, p.b.id]
    }
    case 'two': {
      const others = [...grazers, ...of((x) => nature(x) === 'runner')]
      const pairs = hunters.flatMap((a) => others.map((b) => ({ a, b, d: gap(a, b) }))).filter((x) => x.d > 150 && x.d < 380)
      const p = pairs.length ? pairs[rng.int(pairs.length)]! : null
      return p && [p.a.id, p.b.id]
    }
  }
}

export function caseOf(park: FbPark, kind: CaseKind, seed: number): Case | null {
  const pens = pensFor(park, kind, seed)
  return pens && { kind, pens, rain: kind === 'rain', seed }
}

const seedOf = (park: FbPark): number => createRng(park.mapSeed).fork(`escape:day:${park.day + 1}:${park.breakouts.length}`).int(2147483648)

/** The next escape of this park: by how many it has had. `pen`: the pen the day's dice chose, when the day has chosen one. */
export function nextCase(park: FbPark, pen?: number): Case | null {
  const seed = seedOf(park)
  const had = park.breakouts.length
  const possible = ORDER.filter((k) => pensFor(park, k, seed) !== null)
  if (had < possible.length) return caseOf(park, possible[had]!, seed)
  const rng = createRng(seed).fork('which')
  // By the dice, the ones a dangerous park can have weighing more.
  const chosen = pen === undefined ? undefined : park.pens.find((p) => p.id === pen)
  if (chosen) return withPen(park, chosen, seed, rng.next())
  const later = possible.filter((k) => k !== 'first')
  return later.length ? caseOf(park, later[rng.int(later.length)]!, seed) : possible.length ? caseOf(park, possible[0]!, seed) : null
}

/** The case a given pen makes of itself. */
function withPen(park: FbPark, pen: FbPen, seed: number, roll: number): Case {
  const n = nature(pen)
  if (n === 'hunter') {
    const near = park.pens.filter((p) => p.id !== pen.id && nature(p) === 'hunter' && far(gateOf(park, p.id).out, gateOf(park, pen.id).out) < 330)
    if (roll < 0.35 && near.length) return { kind: 'pair', pens: [pen.id, near[0]!.id], rain: false, seed }
    return { kind: roll > 0.7 ? 'rain' : 'hunter', pens: [pen.id], rain: roll > 0.7, seed }
  }
  return { kind: n === 'grazer' ? 'first' : n === 'runner' ? 'runner' : 'large', pens: [pen.id], rain: false, seed }
}
/** The animal's price, for what a lost one costs. */
export const priceOf = (pen: FbPen): number => FB_SPECIES[pen.species].priceM
