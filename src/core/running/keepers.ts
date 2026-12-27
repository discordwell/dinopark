/**
 * The keepers' rounds (R245): at RUN_KEEPERS.rounds a keeper sets out from the lab and from every yard with the feed,
 * walks the lanes to the back gate of each pen it feeds, the nearest first, and home. What a yard costs a day is paid
 * as they go. The rounds are what a player sees of the rule that already stands (a pen is fed when a yard's door is
 * within its reach, frontback/rules.ts); they decide nothing themselves.
 */
import { ridesOf } from '../frontback/rides.ts'
import { ARMOURY, FB_BUILDING, FB_FENCE, FB_SPECIES } from '../data/frontBack.ts'
import { RUN_KEEPERS } from '../data/running.ts'
import { reading } from '../frontback/hand.ts'
import { doorOf, isLane, penById, penEnds, type FbBuilding, type FbPark } from '../frontback/park.ts'
import { STAR_ROUND } from '../frontback/rules.ts'
import { nextCell, stepsFrom } from '../frontback/ways.ts'
import { ofDay, tickAt } from './clock.ts'
import { spend, type Keeper, type Run } from './state.ts'

const yardsOf = (park: FbPark): FbBuilding[] => park.buildings.filter((b) => b.kind === 'lab' || b.kind === 'yard')

/** The pens each yard feeds: each pen by the yard fewest lane steps from it, the pens in the order of their steps. */
export function feeds(park: FbPark): Map<number, number[]> {
  const out = new Map<number, { pen: number; steps: number }[]>()
  const yards = yardsOf(park).map((y) => ({ id: y.id, steps: stepsFrom(park, [doorOf(y)], isLane) }))
  for (const pen of park.pens) {
    const back = penEnds(pen).back
    let best: { yard: number; steps: number } | null = null
    for (const y of yards) {
      const s = back >= 0 ? y.steps[back]! : -1
      if (s >= 0 && s <= FB_SPECIES[pen.species].reach && (!best || s < best.steps)) best = { yard: y.id, steps: s }
    }
    if (best) out.set(best.yard, [...(out.get(best.yard) ?? []), { pen: pen.id, steps: best.steps }])
  }
  return new Map([...out].map(([yard, list]) => [yard, list.sort((a, b) => a.steps - b.steps || a.pen - b.pen).map((p) => p.pen)]))
}

/** The lane cells from a door to a pen's back gate, for whoever walks there of his own accord (R410). */
export const laneTo = (park: FbPark, from: number, to: number): readonly number[] => way(park, from, to)
/** The lane cells from `from` to `to`, `from` left out; empty when no lane joins them. */
function way(park: FbPark, from: number, to: number): number[] {
  const f = stepsFrom(park, [to], isLane)
  const out: number[] = []
  if (f[from]! < 0) return out
  for (let c = from; c !== to; ) {
    c = nextCell(f, c, 0)
    if (c < 0) return []
    out.push(c)
  }
  return out
}

function roundOf(park: FbPark, from: number, home: number, pens: readonly number[]): Keeper['route'] {
  const route: { cell: number; feeds: number }[] = []
  let at = from
  for (const id of pens) {
    const pen = park.pens.find((p) => p.id === id)
    const back = pen ? penEnds(pen).back : -1
    const cells = back >= 0 ? way(park, at, back) : []
    if (!cells.length && back !== at) continue
    for (const c of cells) route.push({ cell: c, feeds: -1 })
    route.push({ cell: back, feeds: id })
    at = back
  }
  for (const c of way(park, at, home)) route.push({ cell: c, feeds: -1 })
  return route
}

/** One thing the day's bills pay for: $M, and the cell its sum rises from. */
export interface BillItem { readonly m: number; readonly cell: number; /** A gondola or a coaster, by the day. */ readonly ride?: true; /** A strong fence. */ readonly fence?: true }
/**
 * What one of the day's rounds costs the zoo by the clock alone, item by item (R327): the yards' feed and wages, the vet for
 * whom no round reaches, and with the first round the other houses and the gondolas. The clock takes these and nothing else,
 * and what stands under it names the same sum before it goes. (An area of the island has an account of its own: areas/run.ts.)
 */
export function billOf(run: Pick<Run, 'park' | 'offers'>, round: number): BillItem[] {
  const { park } = run, out: BillItem[] = [], first = round === 0
  if (park.round >= STAR_ROUND.kept && !run.offers) {
    for (const y of yardsOf(park)) out.push({ m: FB_BUILDING[y.kind].upkeepM / RUN_KEEPERS.rounds.length, cell: doorOf(y) })
    for (const p of reading(park).pens) if (p.lack === 'bowl') out.push({ m: RUN_KEEPERS.vetM / RUN_KEEPERS.rounds.length, cell: penEnds(p.pen).front >= 0 ? penEnds(p.pen).front : p.pen.corner })
    if (first) for (const b of park.buildings) if (b.kind !== 'yard' && b.kind !== 'lab') out.push({ m: FB_BUILDING[b.kind].upkeepM + (b.armoury ? ARMOURY.upkeepM : 0), cell: doorOf(b) })
  }
  if (first && !run.offers) for (const p of park.pens) if (FB_FENCE[p.fence].dayM > 0) out.push({ m: FB_FENCE[p.fence].dayM, cell: penEnds(p).front >= 0 ? penEnds(p).front : p.corner, fence: true })
  // A ride's motor and its men, once a day while it runs.
  if (first) for (const r of ridesOf(park)) if (r.open) out.push({ m: r.upkeepM, cell: r.stops[0]!.door, ride: true })
  return out.filter((b) => b.m > 0)
}
/** The next of the day's bills to come and its hour, as the zoo stands; tomorrow's first once today's are paid. Null while there is none. */
export function nextBill(run: Pick<Run, 'park' | 'offers' | 'tick'>): { readonly hour: number; readonly m: number; /** What the rides cost to run is in it. */ readonly rides: boolean; /** And so much of it for strong fences. */ readonly fencesM: number } | null {
  const t = ofDay(run.tick), at = RUN_KEEPERS.rounds.findIndex((h) => tickAt(h) > t)
  // One that comes to nothing (the afternoon's before there is a yard) is passed over.
  for (const round of at < 0 ? RUN_KEEPERS.rounds.keys() : [...RUN_KEEPERS.rounds.keys()].slice(at).concat(0)) {
    const items = billOf(run, round), m = items.reduce((n, b) => n + b.m, 0)
    if (m > 0) return { hour: RUN_KEEPERS.rounds[round]!, m, rides: items.some((b) => b.ride), fencesM: items.reduce((n, b) => n + (b.fence ? b.m : 0), 0) }
  }
  return null
}

export function keepersTick(run: Run): void {
  const { park } = run
  const t = ofDay(run.tick), round = RUN_KEEPERS.rounds.findIndex((h) => tickAt(h) === t)
  if (round >= 0) {
    if (park.round >= STAR_ROUND.kept) {
      const fed = feeds(park)
      for (const y of yardsOf(park)) {
        const door = doorOf(y), pens = fed.get(y.id) ?? [], whose = (id: number): number | undefined => penById(park, id)?.carer
        // Each to his own, one after another out of the door (R410); as long as nobody has one of his own, one goes to all of them.
        for (const [n, who] of [...new Set(pens.map(whose))].entries()) {
          const route = roundOf(park, door, door, pens.filter((id) => whose(id) === who))
          if (route.length) run.keepers.push({ id: run.nextKeeper++, yard: y.id, ...(who === undefined ? {} : { who }), route: [{ cell: door, feeds: -1 }, ...route], i: 0, step: 0, feedUntil: n ? run.tick + n * RUN_KEEPERS.apart : 0 })
        }
      }
    }
    for (const b of billOf(run, round)) spend(run, b.m, b.cell)
  }
  let gone = false
  for (const k of run.keepers) {
    if (run.tick < k.feedUntil) continue
    if (k.i + 1 >= k.route.length) { k.i = -1; gone = true; continue }
    const next = k.route[k.i + 1]!
    if (next.cell !== k.route[k.i]!.cell && !isLane(park.kind[next.cell]!)) {
      // The lane ahead was taken up: home from here, or off the round where no lane is left.
      const here = k.route[k.i]!.cell
      const yard = park.buildings.find((b) => b.id === k.yard)
      const home = yard ? way(park, here, doorOf(yard)) : []
      k.route = [{ cell: here, feeds: -1 }, ...home.map((cell) => ({ cell, feeds: -1 }))]
      k.i = 0
      k.step = 0
      continue
    }
    if (next.cell !== k.route[k.i]!.cell && ++k.step < RUN_KEEPERS.ticksACell) continue
    k.step = 0
    k.i++
    if (next.feeds >= 0) k.feedUntil = run.tick + RUN_KEEPERS.feedTicks
  }
  if (gone) run.keepers = run.keepers.filter((k) => k.i >= 0)
}
