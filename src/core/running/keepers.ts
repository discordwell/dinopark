/**
 * The keepers' rounds (R245), and the zoo's bills. At RUN_KEEPERS.rounds a keeper sets out from the lab and from every yard
 * with the feed, walks the lanes to the back gate of each pen it feeds, the nearest first, and home. The rounds are what a
 * player sees of the rule that already stands (a pen is fed when a yard's door is within its reach, frontback/rules.ts);
 * they decide nothing themselves. What it all costs a month runs out tick by tick (R441).
 */
import { ridesOf } from '../frontback/rides.ts'
import { ARMOURY, FB_BUILDING, FB_FENCE, FB_SPECIES } from '../data/frontBack.ts'
import { RUN_KEEPERS } from '../data/running.ts'
import { reading } from '../frontback/hand.ts'
import { doorOf, isLane, keepersAt, penById, type FbBuilding, type FbPark } from '../frontback/park.ts'
import { fedFrom, hasKeepers, stepsTo } from '../frontback/rules.ts'
import { hasMouth, isBelow, nextCell, stepsBelow, stepsFrom } from '../frontback/ways.ts'
import { MONTH_TICKS, isAt } from './clock.ts'
import { spend, type Keeper, type Run } from './state.ts'

const yardsOf = (park: FbPark): FbBuilding[] => park.buildings.filter(hasMouth)

/** The pens each yard feeds: each pen by the yard fewest lane steps from it, the pens in the order of their steps. */
export function feeds(park: FbPark): Map<number, number[]> {
  const out = new Map<number, { pen: number; steps: number }[]>()
  const yards = yardsOf(park).map((y) => ({ id: y.id, steps: fedFrom(park, [doorOf(y)]) }))
  for (const pen of park.pens) {
    let best: { yard: number; steps: number } | null = null
    for (const y of yards) {
      const s = stepsTo(y.steps, pen)
      if (s >= 0 && s <= FB_SPECIES[pen.species].reach && (!best || s < best.steps)) best = { yard: y.id, steps: s }
    }
    if (best) out.set(best.yard, [...(out.get(best.yard) ?? []), { pen: pen.id, steps: best.steps }])
  }
  return new Map([...out].map(([yard, list]) => [yard, list.sort((a, b) => a.steps - b.steps || a.pen - b.pen).map((p) => p.pen)]))
}

type Food = ReadonlyMap<number, readonly number[]>
const goes = new WeakMap<FbPark, { readonly back: Food; readonly below: Food }>()
/** For every square of the back areas, and for every one of the tunnels, the pens whose food comes that way: both may lie on one square, one over the other. */
export function foodOver(park: FbPark): { readonly back: Food; readonly below: Food } {
  let out = goes.get(park)
  if (out) return out
  const back = new Map<number, number[]>(), below = new Map<number, number[]>()
  for (const [yard, pens] of feeds(park)) for (const id of pens) {
    const door = doorOf(park.buildings.find((b) => b.id === yard)!), pen = penById(park, id)!, by = pen.tunnel ? below : back
    for (const c of [door, ...way(park, door, keepersAt(pen))]) by.set(c, [...(by.get(c) ?? []), id])
  }
  goes.set(park, (out = { back, below }))
  return out
}
/** The lane cells from a door to a pen's back gate, for whoever walks there of his own accord (R410). */
export const laneTo = (park: FbPark, from: number, to: number): readonly number[] => way(park, from, to)
/** The cells from `from` to `to`, `from` left out, over the lanes or through the tunnels; empty when neither joins them. */
function way(park: FbPark, from: number, to: number): number[] {
  const over = stepsFrom(park, [to], isLane), f = over[from]! >= 0 ? over : stepsBelow(park, [to])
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
    const back = pen ? keepersAt(pen) : -1
    // From one served over a back area to one served from below, and the other way, he goes through his own yard.
    let cells = back >= 0 ? way(park, at, back) : []
    if (!cells.length && back !== at && at !== from) { const home_ = way(park, at, from), on = way(park, from, back); if (home_.length && on.length) cells = [...home_, ...on] }
    if (!cells.length && back !== at) continue
    for (const c of cells) route.push({ cell: c, feeds: -1 })
    route.push({ cell: back, feeds: id })
    at = back
  }
  for (const c of way(park, at, home)) route.push({ cell: c, feeds: -1 })
  return route
}

/** What a month costs the zoo by the clock alone, $M (R327): the keepers' and the houses' feed and wages with the vet for whom no round reaches, the strong fences, and the rides. */
export interface Bills { readonly keepersM: number; readonly fencesM: number; readonly ridesM: number }
const bills = new WeakMap<FbPark, Bills>()
/** As the zoo stands. The clock takes these and nothing else. (An area of the island has an account of its own, its rides in it: areas/run.ts.) */
export function billsOf(park: FbPark): Bills {
  let out = bills.get(park)
  if (!out) {
    let keepersM = 0
    if (hasKeepers(park)) {
      for (const b of park.buildings) keepersM += FB_BUILDING[b.kind].upkeepM + (b.armoury ? ARMOURY.upkeepM : 0)
      for (const p of reading(park).pens) if (p.lack === 'bowl') keepersM += RUN_KEEPERS.vetM
    }
    bills.set(park, (out = {
      keepersM, fencesM: park.pens.reduce((n, p) => n + FB_FENCE[p.fence].dayM, 0), ridesM: ridesOf(park).reduce((n, r) => n + (r.open ? r.upkeepM : 0), 0),
    }))
  }
  return out
}
/** All of it, $M a month. */
export const billsM = (park: FbPark): number => { const b = billsOf(park); return b.keepersM + b.fencesM + b.ridesM }

export function keepersTick(run: Run): void {
  const { park } = run
  if (!run.offers) { const { keepersM, fencesM, ridesM } = billsOf(park); spend(run, billsM(park) / MONTH_TICKS, { wages: keepersM / MONTH_TICKS, guards: fencesM / MONTH_TICKS, upkeep: ridesM / MONTH_TICKS }) }
  if (hasKeepers(park) && RUN_KEEPERS.rounds.some((share) => isAt(run.tick, share))) {
    const fed = feeds(park), whose = (id: number): number | undefined => penById(park, id)?.carer
    const his = (yard: number, who: number): number => (fed.get(yard) ?? []).filter((id) => whose(id) === who).length
    // Each is one man and sets out from one yard, the one that feeds most of his: of two at once the page drew first the one and then the other, 273 m off (zoo 8, 2027-01-01).
    const from = (who: number): number => yardsOf(park).reduce((best, y) => (his(y.id, who) > his(best, who) ? y.id : best), -1)
    for (const y of yardsOf(park)) {
      const door = doorOf(y), pens = fed.get(y.id) ?? []
      // Each to his own, one after another out of the door (R410); as long as nobody has one of his own, one goes to all of them.
      for (const [n, who] of [...new Set(pens.map(whose))].entries()) {
        const route = roundOf(park, door, door, pens.filter((id) => whose(id) === who))
        if (route.length) run.keepers.push({ id: run.nextKeeper++, yard: y.id, ...(who === undefined || from(who) !== y.id ? {} : { who }), route: [{ cell: door, feeds: -1 }, ...route], i: 0, step: 0, feedUntil: n ? run.tick + n * RUN_KEEPERS.apart : 0 })
      }
    }
  }
  let gone = false
  for (const k of run.keepers) {
    if (run.tick < k.feedUntil) continue
    if (k.i + 1 >= k.route.length) { k.i = -1; gone = true; continue }
    const next = k.route[k.i + 1]!
    if (next.cell !== k.route[k.i]!.cell && !isLane(park.kind[next.cell]!) && !isBelow(park, next.cell)) {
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
