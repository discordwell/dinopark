/**
 * The list of new pairs (core/areas/newPairs.ts), from the free place in a nursery's window and from the card of an animal that has no mate: his animals two by two, the best first, with what it takes and
 * what that costs. A press begins it (areasGame.ts). It is looked for in small steps, and shown when all of it is known, so that no row moves under the pointer. HTML only.
 */
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import { newPairs, type NewPair } from '../../core/areas/newPairs.ts'
import type { Isle } from '../../core/areas/state.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { unpaid } from '../builder/no.ts'
import { esc, money } from '../builder/panels.ts'

export const PAIR_SAYS = {
  free: 'New pair', mate: 'Find a mate', none: 'No room for another pair.',
  nursery: 'Build a nursery', both: 'Move both', move: (name: string): string => `Move ${name}`, room: (name: string): string => `Make room, move ${name}`, buy: (kind: string): string => `Buy a ${kind}`,
} as const

export const PAIRS_CSS = `
.breed.pairs{left:50%;transform:translateX(-50%);width:400px;padding-bottom:10px}
.pairs .two{display:flex;flex-direction:column;gap:5px;padding:4px 12px 2px}
.breed.pairs .two button{display:flex;align-items:center;gap:9px;width:100%;text-align:left;padding:4px 10px 4px 6px}
.pairs .two i{display:flex;flex:none}.pairs .two i svg{display:block;width:34px;height:34px}.pairs .two i svg+svg{margin-left:-9px}
.pairs .two span:not(.pr){flex:1;line-height:1.2}.pairs .two small{display:block;font-size:12.5px;font-weight:500}
.ar .brood.free{border-style:dashed}.ar .brood.free .ic{opacity:.45;filter:grayscale(1)}
`

/** Rows at the most, and of them with the same one that stays. */
const ROWS = 6, SAME = 3
export const shortList = (all: readonly NewPair[]): readonly NewPair[] => {
  const n = new Map<number | undefined, number>()
  return all.filter((p) => { const k = (n.get(p.two[0]!.who) ?? 0) + 1; n.set(p.two[0]!.who, k); return k <= SAME }).slice(0, ROWS)
}

const what = (p: NewPair): string => {
  const [who] = p.goes
  return !who ? PAIR_SAYS.nursery : 'buys' in who ? PAIR_SAYS.buy(animalName(who.buys).toLowerCase()) : p.goes.length > 1 ? PAIR_SAYS.both : p.makes ? PAIR_SAYS.room(who.name) : PAIR_SAYS.move(who.name)
}
/** A row by who they are, by their numbers among the kin. */
export const keyOf = (p: NewPair): string => p.two.map((o) => o.who).join()
/** `rows`: null while they are looked for. `only`: of one animal, and no list of all. */
export function pairsHtml(rows: readonly NewPair[] | null, only: boolean, cashM: number): string {
  return `<div class="hd"><h3>${only ? PAIR_SAYS.mate : PAIR_SAYS.free}</h3><button class="x" data-b="shut" aria-label="Close">&#10005;</button></div><div class="two">${rows === null ? '<div class="dim">…</div>' : rows.map((p) =>
    `<button data-b="pairGo" data-v="${keyOf(p)}" ${p.priceM > cashM ? unpaid(p.priceM) : ''}><i>${p.two.map((o) => animalHead(o.species, o.coat ?? null, o.genes)).join('')}</i><span>${p.two.map((o) => esc(o.name)).join(', ')}<small>${esc(what(p))}</small></span><span class="pr">${money(p.priceM)}</span></button>`).join('') || `<div class="dim">${PAIR_SAYS.none}</div>`}</div>`
}

/** Something of the island that is looked for while the page draws, a few milliseconds of a frame: what came of it, or null till it is known; anew when anything there has changed, and till then what was known. */
export function createSeek<T>(ms: number, now: () => number = () => performance.now()): { look(isle: Isle, key: string, seeks: () => Generator<void, T>): T | null } {
  let of: { readonly areas: Isle['areas']; readonly crates: Isle['crates']; readonly key: string } | null = null, steps: Generator<void, T> | null = null, found: T | null = null
  return {
    look(isle, key, seeks) {
      if (of?.areas !== isle.areas || of.crates !== isle.crates || of.key !== key) { if (of?.key !== key) found = null; of = { areas: isle.areas, crates: isle.crates, key }; steps = seeks() }
      for (const end = now() + ms; steps; ) { const s = steps.next(); if (s.done) { steps = null; found = s.value } else if (now() >= end) break }
      return found
    },
  }
}
/** Milliseconds of a frame it may take: some hundred in all, while he waits for the list and nothing on the page moves. */
const MS = 20
export interface PairSeek { /** The pairs as they are now, or null while they are looked for: anew when anything on the island has changed. */ look(isle: Isle, only: number | null): readonly NewPair[] | null }
export function createPairSeek(now: () => number = () => performance.now()): PairSeek {
  let of: { readonly areas: Isle['areas']; readonly crates: Isle['crates']; readonly only: number | null } | null = null, steps: ReturnType<typeof newPairs> | null = null, found: readonly NewPair[] | null = null, was: readonly NewPair[] | null = null
  return {
    look(isle, only) {
      if (of?.areas !== isle.areas || of.crates !== isle.crates || of.only !== only) {
        // While the clock runs the last list stands till the next is known.
        was = of?.only === only ? found ?? was : null
        of = { areas: isle.areas, crates: isle.crates, only }
        steps = newPairs(isle, only)
        found = null
      }
      for (const end = now() + MS; steps; ) {
        const s = steps.next()
        if (s.done) { steps = null; found = shortList(s.value) } else if (now() >= end) break
      }
      return found ?? was
    },
  }
}
