/**
 * A stranger, 2026-12-29, on his first gondola: "Click the gold squares instead.", and every one he tried was refused as too far; and where one was taken at last, the station stood four squares from his
 * pointer. So: whatever is lit for the thing in the hand is taken where he clicks, for every post, in one zone and on into the next, and the whole line by the act; and what he sets down stands under the
 * pointer, or within two squares of it and says so.
 */
import { describe, expect, it } from 'vitest'
import type { HeartId } from '../data/areas.ts'
import { postAt } from '../frontback/line.ts'
import { postCells } from '../frontback/lineAct.ts'
import { isPath, xOf, yOf, type FbPark, type LinePost } from '../frontback/park.ts'
import { createRng, type Rng } from '../rng.ts'
import { FITS_ASIDE } from '../view/refusals.ts'
import { aimAt, lineSays, litFor, withAim, type Aim, type Hold } from '../view/lineView.ts'
import { tryAct } from './acts.ts'
import { holdOver, rideAct, rideGround } from './farWay.ts'
import { playIsle } from './play.ts'
import { lent } from './site.ts'
import { waysOn, type Area, type Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

/** The twenty that throughStations.test.ts and throughArches.test.ts go over, as old as there: whoever comes first plays them for the rest. */
const ISLANDS = Array.from({ length: 20 }, (_, i) => i + 1), DAYS = 10
/** How many of the lit squares are clicked, of each post. */
const CLICKS = 14
const middle = (c: number): { x: number; y: number } => ({ x: xOf(c) + 0.5, y: yOf(c) + 0.5 })
const some = (rng: Rng, of: readonly number[]): readonly number[] => (of.length <= CLICKS ? of : Array.from({ length: CLICKS }, () => of[rng.int(of.length)]!))
const DOES_NOTHING = { guests: 0, loses: [] }

interface Count { lit: number; ends: number; aside: number }
/** What is wrong with a click on a lit square, or null. */
function wrong(park: FbPark, hold: Hold, cell: number, n: Count): { readonly aim: Aim | null; readonly why: string | null } {
  const at = middle(cell), aim = aimAt(park, hold, at), post = aim?.add.at(-1)
  n.lit++
  if (!aim || aim.fault || !post) return { aim, why: `refused: ${aim?.fault?.code}` }
  // On a path the stairs are what stands under the pointer.
  const under = postCells(post).includes(cell) || (post.what === 'station' && isPath(park.kind[cell]!) && post.door === cell), q = postAt(post), off = Math.hypot(q.x - at.x, q.y - at.y)
  if (!under) {
    n.aside++
    if (off > 2 + 1e-9) return { aim, why: `${off.toFixed(1)} squares from the pointer` }
    if (!lineSays(park, hold, aim, null, null, DOES_NOTHING, 1e6).some((r) => r.text === FITS_ASIDE)) return { aim, why: 'beside the pointer without a word' }
  }
  return { aim, why: null }
}

/** One line drawn over a zone and, where there is one, on into the next, every post of it asked; the faults, as they are found. */
function drawn(isle: Isle, area: Area, next: HeartId | null, rng: Rng, n: Count): string[] {
  const faults: string[] = [], ground = (id: HeartId): FbPark => rideGround(() => isle, id, lent(isle.areas.find((a) => a.id === id)!, isle.day))
  let hold: Hold = { posts: [], next: 'station' }, at = area.id
  const ask = (what: string): Aim[] => {
    const park = ground(at), took: Aim[] = []
    for (const cell of some(rng, litFor(park, hold))) { const { aim, why } = wrong(park, hold, cell, n); if (why) faults.push(`island ${isle.seed}, ${at}, ${what} on ${cell}: ${why}`); else took.push(aim!) }
    return took
  }
  const set = (aims: readonly Aim[], then: Hold['next']): boolean => { const a = aims[rng.int(Math.max(1, aims.length))]; if (!a) return false; hold = { posts: withAim(hold.posts, a), next: then }; return true }
  const ends = (what: string): void => {
    hold = { ...hold, next: 'station' }
    for (const a of ask(what)) {
      if (a.closes !== 'station') { faults.push(`island ${isle.seed}, ${at}, ${what}: a lit square ends nothing`); continue }
      const posts = withAim(hold.posts, a), t = tryAct({ ...isle, cashM: 1e4 }, rideAct(isle, at, { type: 'line', do: 'lay', id: null, posts, ring: false, set: { open: true } }))
      n.ends++
      if (!t.ok) faults.push(`island ${isle.seed}, ${at}, ${what}: the act says ${JSON.stringify(t.refusal)} to ${JSON.stringify(posts.map((p: LinePost) => (p.what === 'station' ? `s${p.corner}` : p.what === 'mast' ? `${p.high ? 'h' : 'l'}${p.cell}` : 'm')))}`)
    }
  }
  if (!set(ask('the first station'), 'low')) return faults
  ends('the last station, straight away')
  for (const kind of ['low', 'high', 'high'] as const) { hold = { ...hold, next: kind }; if (!set(ask(`a ${kind} pylon`), kind)) break }
  ends('the last station')
  const over = next && holdOver(isle, { ...hold, next: 'high' }, at, next)
  if (!over) return faults
  hold = over
  at = next
  if (set(ask('a pylon in the next zone'), 'high')) ends('the last station, in the next zone')
  return faults
}

describe('whatever is gold for the thing in the hand', () => {
  it('is taken where he clicks, stands under his pointer, and makes a line the act lays', () => {
    const n: Count = { lit: 0, ends: 0, aside: 0 }, faults: string[] = []
    for (const seed of ISLANDS) {
      const { isle } = playIsle(seed, landingZoo(seed), 'squares', DAYS), rng = createRng(seed), { steps } = waysOn(isle)
      for (const area of isle.areas.slice(0, 4)) faults.push(...drawn(isle, area, isle.areas.find((a) => a.id !== area.id && steps(a.id, area.id) === 1)?.id ?? null, rng, n))
    }
    expect(faults.slice(0, 12)).toEqual([])
    // And there was something to ask.
    expect(n.lit).toBeGreaterThan(3000)
    expect(n.ends).toBeGreaterThan(800)
  }, 600_000)
})
