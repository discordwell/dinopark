/**
 * Which escape comes next. They grow with the park and none asks what the one before it asked (R249): the first is one
 * quiet animal and forced; then one that hunts; then, as the park has them, a runner, a pair, one in the rain, a large
 * hunter, two at once. After each has been met the park's own pens and the dice choose.
 */
import { WILD, type Nature } from '../data/control.ts'
import type { FbPark, FbPen } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { far, gateOf } from './ground.ts'
import type { Case, CaseKind } from './state.ts'

/** The order they are met in. */
export const ORDER: readonly CaseKind[] = ['first', 'hunter', 'runner', 'pair', 'rain', 'large', 'two']

const nature = (p: FbPen): Nature => WILD[p.species].nature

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

/** The next escape of this park, by how many it has had: each kind it has the animals for once, in their order, then by the dice. */
export function nextCase(park: FbPark): Case | null {
  const seed = seedOf(park)
  const had = park.breakouts.length
  const possible = ORDER.filter((k) => pensFor(park, k, seed) !== null)
  if (had < possible.length) return caseOf(park, possible[had]!, seed)
  const later = possible.filter((k) => k !== 'first')
  if (later.length) return caseOf(park, later[createRng(seed).fork('which').int(later.length)]!, seed)
  return possible.length ? caseOf(park, possible[0]!, seed) : null
}

/** What a pen's animal can be part of, by its nature, in the order they are met. */
const PARTS: Readonly<Record<Nature, readonly CaseKind[]>> = { grazer: ['first', 'two'], hunter: ['hunter', 'pair', 'rain', 'two'], runner: ['runner', 'two'], tyrant: ['large'] }

/**
 * The escape a given pen's animal makes: for a day whose own dice chose the pen (the running zoo). The pen is the case's
 * first, so the result is that pen's. What it is part of grows with how often its like has been out before.
 */
export function caseFrom(park: FbPark, penId: number): Case {
  const pen = park.pens.find((p) => p.id === penId)
  if (!pen) throw new Error(`no pen ${penId} to get out of`)
  const seed = seedOf(park), rng = createRng(seed).fork(`from:${penId}`), mine = nature(pen)
  const before = park.breakouts.filter((b) => { const p = park.pens.find((q) => q.id === b.pen); return p !== undefined && nature(p) === mine }).length
  const parts = PARTS[mine]
  const kind = before < parts.length ? parts[before]! : parts[rng.int(parts.length)]!
  const gap = (p: FbPen): number => far(gateOf(park, p.id).out, gateOf(park, penId).out)
  const others = (want: (n: Nature) => boolean, least: number, most: number): FbPen[] => park.pens.filter((p) => p.id !== penId && want(nature(p)) && gap(p) >= least && gap(p) < most).sort((p, q) => gap(p) - gap(q))
  const mate = kind === 'pair' ? others((n) => n === 'hunter', 0, 330)[0] : kind === 'two' ? others((n) => (mine === 'hunter' ? n === 'grazer' || n === 'runner' : n === 'hunter'), 150, 380)[0] : undefined
  if ((kind === 'pair' || kind === 'two') && !mate) return { kind: parts[0]!, pens: [penId], rain: false, seed }
  return { kind, pens: mate ? [penId, mate.id] : [penId], rain: kind === 'rain', seed }
}
