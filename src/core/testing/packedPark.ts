/**
 * R146: parks packed as full as the rules allow, as stranger N filled his: in a round (the Ministry's, s.7's, unless told),
 * pens first-fit edge to edge with their paths and lanes between, then a yard or two where one stands.
 * For tools/core-cover.ts and the licence's test.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { FB_SPECIES, SECTIONS } from '../data/frontBack.ts'
import { act } from '../frontback/actions.ts'
import { KIND, N, TURNS, inParcel, newFbPark, sideOf, squareCells, type FbPark } from '../frontback/park.ts'

const LICENCE = SECTIONS.s7.round

/** A tiny seeded generator for the packer. */
const seeded = (seed: number) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32) }

/** A park in the Ministry's round packed as full as the rules allow: pens first-fit, then yards, until nothing more stands. */
export function packed(seed: number, round = LICENCE): FbPark {
  const roll = seeded(seed * 7919)
  let park: FbPark = { ...newFbPark(seed), round, cashM: Infinity }
  const species = (Object.keys(FB_SPECIES) as SpeciesId[]).filter((s) => FB_SPECIES[s].round <= round)
  const fits = (corner: number, side: number): boolean => {
    const cells = squareCells(corner, side)
    return cells !== null && cells.every((c) => inParcel(park, c) && park.kind[c] === KIND.free)
  }
  for (let placed = true; placed;) {
    placed = false
    const order = species.slice().sort(() => roll() - 0.5)
    const start = Math.floor(roll() * N)
    outer: for (const s of order) {
      for (let k = 0; k < N; k++) {
        const corner = (start + k) % N
        if (!fits(corner, sideOf(s))) continue
        for (const turn of TURNS) {
          const out = act(park, { type: 'pen', species: s, corner, turn, fence: 'wire' })
          if (out.ok) { park = out.park; placed = true; break outer }
        }
      }
    }
  }
  // A yard or two where one still stands, as a player feeding the pens would.
  for (let n = 0; n < 2; n++) {
    let done = false
    for (let corner = 0; corner < N && !done; corner++) {
      if (!fits(corner, 2)) continue
      for (const turn of TURNS) {
        const out = act(park, { type: 'building', kind: 'yard', corner, turn })
        if (out.ok) { park = out.park; done = true; break }
      }
    }
  }
  return park
}

