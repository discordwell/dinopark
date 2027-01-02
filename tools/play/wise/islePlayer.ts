/**
 * The island's scripted player (src/core/areas/players.ts) with his habits as switches: a copy, for playing one that wants one thing only.
 * A switch left out is the sensible player's.
 */
/**
 * Scripted players of the island (areas.md, "Played by rule"): each looks at what holds the guests back and at what the
 * hearts ask for, tries a handful of places in its hand as a person does, and takes the best. They see only what the
 * screen's hand shows (`tryAct`). Deterministic: the seed, the player and the day give the same clicks.
 */
import type { SpeciesId } from '../../../src/contract/park.ts'
import { LOAN, PLANES, RANGE, heartOf, type HeartId, type Kind, type WishId } from '../../../src/core/data/areas.ts'
import { useOf } from '../../../src/core/data/squares.ts'
import { FB_BUILDING, FB_SPECIES } from '../../../src/core/data/frontBack.ts'
import { TURNS, cellOf, xOf, yOf } from '../../../src/core/frontback/park.ts'
import { createRng, type Rng } from '../../../src/core/rng.ts'
import { animalPriceM, areaAct, loanMostM, lotPriceM, resortPriceM, tryAct, type AreaAct, type Tried } from '../../../src/core/areas/acts.ts'
import { breederClick, type Breeds } from '../../../src/core/areas/breeders.ts'
import { nestsWorth, nextPen, seeOff } from '../../../src/core/areas/breeder.ts'
import { emptyPens, fitsIn } from '../../../src/core/areas/empty.ts'
import { fills, mayGo } from '../../../src/core/areas/orders.ts'
import { forSale } from '../../../src/core/areas/bred.ts'
import { sentM } from '../../../src/core/areas/acts.ts'
import { youngPriceM } from '../../../src/core/areas/hatchery.ts'
import { fetchM } from '../../../src/core/areas/lost.ts'
import { partyClick } from '../../../src/core/areas/partyPlayers.ts'
import { isHunter } from '../../../src/core/areas/hatchery.ts'
import { skyClick } from '../../../src/core/areas/cliffPlayers.ts'
import { jeepGateCells, rangeLand } from '../../../src/core/areas/range.ts'
import { readIsle } from '../../../src/core/areas/reading.ts'
import { rideGates, rideOn } from '../../../src/core/areas/ride.ts'
import { groundOf } from '../../../src/core/areas/site.ts'
import { landFor, nextLand, type Land } from '../../../src/core/areas/landPlayers.ts'
import { areaOf, firstOf, type Area, type Isle } from '../../../src/core/areas/state.ts'
import { buildingsOf } from '../../../src/core/frontback/park.ts'
import { lent } from '../../../src/core/areas/site.ts'
import { goodLine } from '../../../src/core/running/lineBuilders.ts'
import { goodCoaster } from '../../../src/core/running/coasterBuilders.ts'
import { wishNow } from '../../../src/core/areas/wishes.ts'

/**
 * 'sensible' does what the letters, the wishes and the numbers say; 'zookeeper' only pens and beds and never leaves the
 * landing until its money is idle; 'hasty' takes the first place that fits.
 */
export type IslePlayer = 'sensible' | 'zookeeper' | 'hasty'
export interface Habits {
  /** Beds: when what stands wants them; before anything else; no more than the hotel. */
  readonly beds?: 'held' | 'first' | 'never'
  readonly areas?: 'soon' | 'never' | 'late'
  /** 'beds': for a hotel alone, while nobody finds a bed and the purse does not buy one, as the assistant says. */
  readonly loan?: 'sensible' | 'never' | 'all' | 'beds'
  readonly wishes?: boolean
  /** Those who want something else than guests: answered, or left alone. */
  readonly parties?: boolean
  readonly kinds?: readonly SpeciesId[]
  /** Nothing bought but what the crates hold. */
  readonly buys?: boolean
  readonly fence?: 'wire' | 'hunters' | 'all'
  readonly stations?: 'rating' | 'never' | 'each'
  readonly rides?: number
  readonly coasters?: number
  readonly ridesFirst?: boolean
  /** He serves the board: the egg that fills an order, one he has or one that is for sale, wherever that pays. */
  readonly orders?: boolean
  /** The areas in the order he buys them, before the cheapest. */
  readonly order?: readonly Kind[]
  /** A person's pace: no more than so many clicks a day. */
  readonly aDay?: number
  /** A person's eye: whatever brings a smaller share of those who want to come than this he lets lie. */
  readonly notices?: number
  /** Kinds he buys before any other, and for as long as they bring anybody at all. */
  readonly loves?: readonly SpeciesId[]
  /** From this day on he saves for the town: nothing dearer than a few millions, but for what is asked by letter, and what he owes is paid back first. */
  readonly saves?: number
}
export const ISLE_PLAYERS: readonly IslePlayer[] = ['sensible', 'zookeeper', 'hasty']

/** The habits of him who plays now: one player to a process at a time. */
let H: Habits = {}
const fenceOf = (s: SpeciesId): 'wire' | 'electric' => (H.fence === 'all' || (H.fence === 'hunters' && isHunter(s)) ? 'electric' : 'wire')

/** The next land he buys: for the first use of his own order that he has not, or as the scripted player does. */
export const nextArea = (isle: Isle): Land | null => { const kind = H.order?.find((k) => !firstOf(isle, k)), use = kind ? useOf(kind) : null; return use ? landFor(isle, use, 4) : nextLand(isle, 'squares') }
type Ok = Extract<Tried, { ok: true }>
export interface Choice { readonly act: AreaAct; readonly worth: number; readonly tried: Ok }

/** How many places a hand tries before it settles. */
const TRIES: Readonly<Record<IslePlayer, number>> = { sensible: 40, zookeeper: 40, hasty: 6 }

const best = (rows: readonly (Choice | null)[]): Choice | null => rows.reduce<Choice | null>((a, b) => (b && (!a || b.worth > a.worth) ? b : a), null)

/** `n` places tried for one thing, the best by `worth`. */
function look(isle: Isle, rng: Rng, n: number, make: (corner: number, turn: (typeof TURNS)[number]) => AreaAct, worth: (t: Ok) => number): Choice | null {
  let top: Choice | null = null
  for (let i = 0, tries = 0; i < n && tries < n * 6; tries++) {
    const corner = cellOf(rng.int(28), rng.int(18)), turn = TURNS[rng.int(4)]!
    const act = make(corner, turn)
    const t = tryAct(isle, act)
    if (!t.ok) continue
    i++
    const w = worth(t)
    if (!top || w > top.worth) top = { act, worth: w, tried: t }
  }
  return top
}

const penWorth = (t: Ok): number => t.wanted / (t.priceM + 2)
/** How many more there have to be for him to see it; and one of a kind he loves comes first. */
const noticed = (isle: Isle): number => Math.max(1, (H.notices ?? 0) * readIsle(isle).wanted)
const dear = (t: Ok, s: SpeciesId): number => (H.loves?.includes(s) && t.wanted > 0.5 ? 100 : 0)
/** The same with what it does to the nests of the area it stands in. */
const penWorthIn = (id: HeartId) => (t: Ok): number => (t.wanted + nestsWorth(t, id)) / (t.priceM + 2)

/** The pen, the crate or the yard that brings most guests for the money, over the areas we have, or in the one named. */
export function moreToSee(isle: Isle, rng: Rng, tries: number, spare: number, again = false, only?: HeartId): Choice | null {
  const out: (Choice | null)[] = []
  for (const a of isle.areas) {
    if (only && a.id !== only) continue
    const id = a.id
    // The ground in front of the jeep yard is the range's before it is a pen's.
    if (heartOf(a).jeepGate && !a.ranges.length) continue
    for (const c of isle.crates.slice(0, 2)) out.push(look(isle, rng, tries, (corner, turn) => ({ do: 'uncrate', area: id, crate: c.key, corner, turn }), (t) => penWorthIn(id)(t) * 3))
    const here = new Set(a.site.pens.map((p) => p.species))
    for (const s of (Object.keys(FB_SPECIES) as SpeciesId[]).filter((x) => H.buys !== false && (H.kinds?.includes(x) ?? true) && animalPriceM(isle, x) <= isle.cashM - spare && here.has(x) === (H.kinds || H.loves?.includes(x) ? here.has(x) : again))) {
      out.push(look(isle, rng, tries >> 1, (corner, turn) => ({ do: 'site', area: id, action: { type: 'pen', species: s, corner, turn, fence: fenceOf(s) } }), (t) => penWorthIn(id)(t) + dear(t, s)))
    }
    if (a.site.pens.length >= 2 && FB_BUILDING.yard.priceM <= isle.cashM - spare) out.push(look(isle, rng, tries >> 1, (corner, turn) => ({ do: 'site', area: id, action: { type: 'building', kind: 'yard', corner, turn } }), penWorth))
    // Beds where the walk is long bring the far pens their guests.
    if (H.beds !== 'never' && a.site.pens.length >= 3 && resortPriceM(isle) <= isle.cashM - spare) out.push(look(isle, rng, tries >> 1, (corner, turn) => ({ do: 'resort', area: id, corner, turn }), penWorth))
  }
  const top = best(out)
  return top && top.worth > 0 && (top.worth >= 100 || top.act.do === 'uncrate' ? top.tried.wanted > 0 : top.tried.wanted > noticed(isle)) ? top : null
}

/** One that got away sent for once it has been seen; and somebody into a pen whose animal is dead, or has got away from those sent for it. */
function homeAgain(isle: Isle): AreaAct | null {
  const lost = isle.lost ?? [], seen = lost.find((l) => l.seen && l.sent === null && fetchM(l.animal.species) + 2 <= isle.cashM)
  if (seen) return { do: 'fetch', lost: seen.key }
  for (const a of isle.areas) for (const g of emptyPens(a.site)) {
    if (lost.some((l) => l.from.area === a.id && l.from.pen === g.id && l.tries === 0)) continue
    const from = isle.crates.filter((c) => fitsIn(g.empty.pen, c)).map((c): AreaAct => ({ do: 'swap', area: a.id, pen: g.id, from: { kind: 'crate', key: c.key } }))
    const all = [...from, ...(Object.keys(FB_SPECIES) as SpeciesId[]).map((species): AreaAct => ({ do: 'refill', area: a.id, pen: g.id, species }))]
    const top = best(all.map((act) => { const t = tryAct(isle, act); return t.ok ? { act, tried: t, worth: penWorth(t) } : null }))
    if (top) return top.act
  }
  return null
}

/** The animal that brings least sold, where something better would stand in its place. */
function swap(isle: Isle, rng: Rng, tries: number): AreaAct | null {
  const read = readIsle(isle)
  const least = read.areas.flatMap((a) => (a.site.pens.length < 6 ? [] : a.pens.filter((p) => !a.area.site.pens.find((q) => q.id === p.pen)!.zoo).map((p) => ({ area: a.area.id, ...p })))).sort((a, b) => a.guests - b.guests)
  for (const p of least.slice(0, 2)) {
    const act: AreaAct = { do: 'site', area: p.area, action: { type: 'sell', id: p.pen } }, out = areaAct(isle, act)
    if (!out.ok) continue
    const next = moreToSee(out.isle, rng, tries, 0) ?? moreToSee(out.isle, rng, tries, 0, true)
    if (next && readIsle(next.tried.isle).wanted > read.wanted + 2.5) return act
  }
  return null
}

/** A resort where the most rooms are let, with the most to look at. */
function beds(isle: Isle, rng: Rng, tries: number, where?: HeartId): Choice | null {
  return best(isle.areas.filter((a) => !where || a.id === where).map((a) =>
    look(isle, rng, tries, (corner, turn) => ({ do: 'resort', area: a.id, corner, turn }), (t) => t.rooms + t.netM - t.priceM * 0.5 + (a.id === 'landing' ? 0 : 1))))
}

/** A loop through a few sights, the best of a handful drawn. */
function loop(isle: Isle, area: Area, rng: Rng, tries: number, worth?: (t: Ok) => number): Choice | null {
  const g = rideGates(area)!
  let top: Choice | null = null
  for (let i = 0; i < tries; i++) {
    let line: number[] | null = [g.out]
    for (let k = 1 + rng.int(3); k >= 0 && line; k--) {
      const to = cellOf(2 + rng.int(27), 10 + rng.int(9))
      const more: number[] | null = rideOn(area, line, to)
      if (more) line = [...line, ...more]
    }
    const home: number[] | null = line && rideOn(area, line, g.home)
    if (!line || !home) continue
    const act: AreaAct = { do: 'ride', area: area.id, line: [...line, ...home] }
    const t = tryAct(isle, act)
    if (!t.ok) continue
    const r = t.after.areas.find((x) => x.area.id === area.id)!.ride!
    const w = worth ? worth(t) : r.wanted * r.feeM * 10 - t.priceM * 0.4
    if (!top || w > top.worth) top = { act, worth: w, tried: t }
  }
  return top
}

/** What the next range, lot or gun is for the open range's heart. */
function range(isle: Isle, area: Area, rng: Rng): AreaAct | null {
  const gate = jeepGateCells(area)[0]!
  const jeeps = area.ranges.find((r) => groundOf(area, r.id)!.cells.some((c) => jeepGateCells(area).includes(c)))
  if (!jeeps) {
    // The widest rectangle below the gate the money fences, leaving room for a dozen plant-eaters.
    let top: Choice | null = null
    for (let i = 0; i < 40; i++) {
      const w = 7 + rng.int(9), h = 5 + rng.int(8), x = Math.max(0, xOf(gate) - rng.int(w)), y = yOf(gate)
      const act: AreaAct = { do: 'range', area: area.id, range: null, from: cellOf(x, y), to: cellOf(Math.min(29, x + w), Math.min(19, y + h)) }
      const t = tryAct(isle, act)
      if (!t.ok || t.priceM > isle.cashM - lotPriceM('gallimimus')) continue
      const land = rangeLand(areaOf(t.isle, area.id)!, groundOf(areaOf(t.isle, area.id)!, areaOf(t.isle, area.id)!.ranges.at(-1)!.id)!.cells)
      const worth = land.feeds + Math.min(RANGE.roomCells, land.cells) * 0.5 - t.priceM * 3
      if (!top || worth > top.worth) top = { act, worth, tried: t }
    }
    return top?.act ?? null
  }
  if (!jeeps.prey) return { do: 'lot', area: area.id, range: jeeps.id, kind: 'gallimimus' }
  if (!jeeps.pack && jeeps.prey.n >= 22) return { do: 'lot', area: area.id, range: jeeps.id, kind: 'velociraptor' }
  if (jeeps.pack && !jeeps.hunted) return { do: 'hunt', area: area.id, range: jeeps.id, on: true }
  if (jeeps.pack && jeeps.keep === null) return { do: 'keep', area: area.id, range: jeeps.id, n: readIsle(isle).areas.find((a) => a.area.id === area.id)!.ranges.find((r) => r.range.id === jeeps.id)!.suggests }
  return null
}

/** A second range beside the first, for the breeding wish. */
function breeding(isle: Isle, area: Area, rng: Rng): AreaAct | null {
  const other = area.ranges.find((r) => !groundOf(area, r.id)!.cells.some((c) => jeepGateCells(area).includes(c)))
  if (other) {
    if (!other.prey) return { do: 'lot', area: area.id, range: other.id, kind: 'gallimimus' }
    if (!other.pack && other.prey.n >= 20) return { do: 'lot', area: area.id, range: other.id, kind: 'velociraptor' }
    if (other.pack && other.keep === null) return { do: 'keep', area: area.id, range: other.id, n: 4 }
    return null
  }
  let top: Choice | null = null
  for (let i = 0; i < 40; i++) {
    const x = rng.int(22), y = 5 + rng.int(9)
    const act: AreaAct = { do: 'range', area: area.id, range: null, from: cellOf(x, y), to: cellOf(Math.min(29, x + 5 + rng.int(4)), Math.min(19, y + 4 + rng.int(4))) }
    const t = tryAct(isle, act)
    if (!t.ok) continue
    const a = areaOf(t.isle, area.id)!, g = groundOf(a, a.ranges.at(-1)!.id)!
    if (g.cells.length < 24) continue
    const worth = g.cells.length - t.priceM * 2
    if (!top || worth > top.worth) top = { act, worth, tried: t }
  }
  return top?.act ?? null
}

/** How far a click brings what a heart's people ask for: 1 when it is met by it. */
function toward(isle: Isle, heart: HeartId): (t: Ok) => number {
  const was = wishNow(isle, heart)
  return (t) => {
    const is = wishNow(t.isle, heart)
    return !was || is?.id !== was.id ? 0 : is.done ? 1 : is.need ? Math.max(0, ((is.have ?? 0) - (was.have ?? 0)) / is.need) : 0
  }
}

/** A click for what the people of a heart ask, as a person makes it: a handful of places in the hand, and the one that serves the wish best. */
function forWish(isle: Isle, area: Area, wish: WishId, rng: Rng, tries: number): Choice | null {
  const id = area.id, gain = toward(isle, id)
  const worth = (t: Ok): number => { const g = gain(t); return g > 0 && t.wanted > -3 ? g * 3 + t.wanted / (t.priceM + 2) - t.priceM * 0.02 : -1 }
  const pens = (kinds: readonly SpeciesId[]): Choice | null => best(kinds.filter((s) => animalPriceM(isle, s) <= isle.cashM).map((s) => look(isle, rng, tries >> 1, (corner, turn) => ({ do: 'site', area: id, action: { type: 'pen', species: s, corner, turn, fence: fenceOf(s) } }), worth)))
  const all = Object.keys(FB_SPECIES) as SpeciesId[]
  const found = ((): Choice | null => {
    switch (wish) {
      case 'quietBeds': case 'roomView': case 'threeViews': case 'lodgeBeds': case 'cliffBeds': {
        const r = readIsle(isle), own = area.resorts.filter((x) => !x.given)
        // One that stands is moved for a million where new rooms are not wanted.
        return best([
          ...(r.rooms < r.wanted * 1.2 && resortPriceM(isle) + 2 <= isle.cashM ? [look(isle, rng, tries, (corner, turn) => ({ do: 'resort', area: id, corner, turn }), worth)] : []),
          ...own.slice(-3).map((x) => look(isle, rng, tries, (corner, turn) => ({ do: 'resort', area: id, corner, turn, moving: x.id }), worth)),
        ])
      }
      case 'threeStars': case 'sixStars': return pens(all)
      case 'tower': {
        const up = (i: Isle, pen: number): Choice | null => { const act: AreaAct = { do: 'site', area: id, action: { type: 'tower', id: pen } }, t = tryAct(i, act); return t.ok && gain(t) > 0 ? { act, tried: t, worth: worth(t) } : null }
        const now = best(area.site.pens.map((p) => up(isle, p.id)))
        if (now) return now
        // None sees three that go together yet: one more animal by the pen that would then.
        for (let k = 0; k < tries * 3 && area.site.pens.length; k++) {
          const p = area.site.pens[rng.int(area.site.pens.length)]!, s = all[rng.int(all.length)]!
          if (animalPriceM(isle, s) > isle.cashM) continue
          const act: AreaAct = { do: 'site', area: id, action: { type: 'pen', species: s, corner: cellOf(xOf(p.corner) + rng.int(15) - 7, yOf(p.corner) + rng.int(15) - 7), turn: TURNS[rng.int(4)]!, fence: fenceOf(s) } }, t = tryAct(isle, act)
          if (t.ok && up({ ...t.isle, cashM: 99 }, p.id)) return { act, tried: t, worth: 1 }
        }
        return null
      }
      case 'saddles': case 'manySaddles': return pens(['triceratops', 'gallimimus', 'stegosaurus', 'diplodocus'])
      case 'loopHunter': return best([loop(isle, area, rng, tries, worth), pens(['velociraptor', 'dilophosaurus'])])
      case 'loop': case 'loopWater': case 'loopClear': case 'grandLoop': return loop(isle, area, rng, tries * 2, worth)
      case 'station': return look(isle, rng, tries, (corner, turn) => ({ do: 'site', area: id, action: { type: 'building', kind: 'station', corner, turn } }), worth)
      case 'greatRange': {
        const jeeps = area.ranges.find((x) => groundOf(area, x.id)!.cells.some((c) => jeepGateCells(area).includes(c)))
        return jeeps ? look(isle, rng, tries, (corner) => ({ do: 'range', area: id, range: jeeps.id, from: corner, to: cellOf(Math.min(29, xOf(corner) + 4 + rng.int(8)), Math.min(19, yOf(corner) + 3 + rng.int(6))) }), worth) : null
      }
      default: return null
    }
  })()
  return found && found.worth > 0 ? found : null
}

/**
 * The next click of a player, or null when it would sooner wait. All but the zookeeper choose with what the bank would
 * lend in their hand, borrow for what they chose, and pay back when money lies idle.
 */
export function nextClick(isle: Isle, player: IslePlayer, breeds: Breeds = 'none', habits: Habits = {}): AreaAct | null {
  H = habits
  if (isle.day === 0 && isle.areas.length === 1 && isle.areas[0]!.site.pens.length === 0) rideFound.clear()
  if (H.aDay !== undefined) {
    if (clicked.seed !== isle.seed || clicked.day !== isle.day) clicked = { seed: isle.seed, day: isle.day, n: 0 }
    if (clicked.n >= H.aDay) return null
  }
  const act = nextOf(isle, player, breeds)
  if (act) clicked = { ...clicked, n: clicked.n + 1 }
  return act
}
let clicked = { seed: -1, day: -1, n: 0 }
/** $M he still spends at one click while he saves. */
const SMALL_CHANGE = 4
function nextOf(isle: Isle, player: IslePlayer, breeds: Breeds): AreaAct | null {
  const said = H.parties === false ? null : partyClick(isle)
  if (said) return said
  if (H.saves !== undefined && isle.day >= H.saves) return isle.loanM > 0 && isle.cashM > LOAN.stepM + IDLE ? { do: 'loan', take: false } : choose({ ...isle, cashM: Math.min(isle.cashM, SMALL_CHANGE) }, player)
  if (H.loan === 'all' && isle.loanM + LOAN.stepM <= loanMostM(isle)) return { do: 'loan', take: true }
  if (H.orders) { const a = orderClick(isle); if (a) return a }
  if (H.loan === 'beds') return readIsle(isle).heldBy === 'beds' && isle.cashM < resortPriceM(isle) + 1 && isle.loanM + LOAN.stepM <= loanMostM(isle) ? { do: 'loan', take: true } : choose(isle, player) ?? (isle.loanM > 0 && isle.cashM > LOAN.stepM + IDLE ? { do: 'loan', take: false } : null)
  if (H.loan === 'never') return choose(isle, player)
  // What the nursery wants comes before anything else a click could do, with what the bank would lend in hand as for the rest.
  if (breeds !== 'none') {
    const act = breederClick({ ...isle, cashM: isle.cashM + loanMostM(isle) - isle.loanM }, breeds, createRng(isle.seed).fork(`breeds:${isle.day}:${isle.bred.clutches}:${isle.bred.kin.length}:${Math.round(isle.cashM)}`), TRIES[player], isle.cashM)
    const out = act && areaAct(isle, act)
    if (act && out && (out.ok || out.refusal.code === 'cash')) return out.ok ? act : { do: 'loan', take: true }
  }
  if (player === 'zookeeper') {
    // He borrows for beds alone, as the assistant says.
    const short = readIsle(isle).heldBy === 'beds' && isle.cashM < resortPriceM(isle) + 1 && isle.loanM + LOAN.stepM <= loanMostM(isle)
    return short ? { do: 'loan', take: true } : choose(isle, player)
  }
  const act = choose({ ...isle, cashM: isle.cashM + loanMostM(isle) - isle.loanM }, player)
  if (!act) return isle.loanM > 0 && H.loan !== 'all' && isle.cashM > LOAN.stepM + IDLE ? { do: 'loan', take: false } : null
  const out = areaAct(isle, act)
  return !out.ok && out.refusal.code === 'cash' ? { do: 'loan', take: true } : act
}
/** Days of its money it will wait for an area. */
const SAVES = 2
/** Money that lies idle with nothing to buy, $M: over it the loan is paid back. */
const IDLE = 20

function choose(isle: Isle, player: IslePlayer): AreaAct | null {
  const rng = createRng(isle.seed).fork(`${player}:${isle.day}:${Math.round(isle.cashM)}:${isle.areas.map((a) => a.site.nextId).join()}`)
  const tries = TRIES[player]
  const r = readIsle(isle)
  const pays = (c: Choice | null): AreaAct | null => (c && c.tried.priceM <= isle.cashM ? c.act : null)
  // The crates come first: the animals are ours.
  if (isle.crates.length) {
    const c = moreToSee(isle, rng, tries, 0)
    if (c?.act.do === 'uncrate') return pays(c)
  }
  const nowRead = readIsle(isle)
  if (H.beds === 'first' && isle.areas[0]!.resorts.length < 8 && isle.cashM >= resortPriceM(isle) + 1 && nowRead.rooms < nowRead.wanted + 200) { const b = beds(isle, rng, tries); if (b) return pays(b) }
  if (H.stations === 'each') for (const a of isle.areas) if (a.site.pens.length >= 3 && buildingsOf(a.site, 'station').length < 1 && isle.cashM >= FB_BUILDING.station.priceM + 1) { const s = look(isle, rng, tries >> 1, (corner, turn) => ({ do: 'site', area: a.id, action: { type: 'building', kind: 'station', corner, turn } }), (t) => t.wanted - t.priceM * 0.1); if (s) return pays(s) }
  if (H.ridesFirst && !isle.crates.length) { const x = rideClick(isle, rng); if (x) return pays(x) }
  const home = homeAgain(isle)
  if (home) return home
  const nursery = firstOf(isle, 'hatchery')
  if (nursery) { const act = seeOff(isle, nursery, rng, tries >> 2); if (act) return act }
  // With the next area a few days' money off and the last one under way, it saves for that and nothing else.
  const next = nextArea(isle), last = isle.areas.at(-1)!
  const ready = !!next && H.areas !== 'never' && (H.areas !== 'late' || isle.day >= 12) && isle.crates.length < 4 && (last.id === 'landing' ? last.site.pens.length >= 3 : (isle.wishes[last.id] ?? 0) >= 2 || isle.day - last.since >= 4)
  if (player === 'sensible' && ready && isle.cashM < next.priceM + 3 && isle.cashM + SAVES * (r.takesM - r.costsM) >= next.priceM + 3) return null
  if (r.heldBy === 'beds' && H.beds !== 'never') return isle.cashM >= resortPriceM(isle) + 1 ? pays(beds(isle, rng, tries)) : null
  if (r.heldBy === 'seats') { const p = PLANES.bigger[isle.planes]; return p && isle.cashM >= p.priceM ? { do: 'planes' } : null }
  if (player !== 'zookeeper') {
    // The next area as soon as the money buys it and the last is under way, before more of the same.
    if (next && ready && isle.cashM >= next.priceM + 3) return next.act
    // Pairs for the hatchery's three houses before a pen anywhere else.
    const lays = nursery ? r.areas.find((a) => a.area.id === nursery.id)!.brood!.pairs.filter((p) => p.lays) : []
    if (nursery && lays.length < 3) {
      // The third house is for whichever of the two sorts has none yet: the nurse asks for both.
      const all = Object.keys(FB_SPECIES) as SpeciesId[], only = [false, true].map((h) => lays.some((p) => isHunter(p.species) === h))
      const kinds = lays.length === 2 && only[0] !== only[1] ? all.filter((s) => isHunter(s) === only[0]) : lays.length < 2 ? all.filter((s) => !isHunter(s)) : all
      const c = nextPen(isle, nursery, rng, tries >> 1, 0, kinds, (isle.wishes[nursery.id] ?? 0) < 2)
      if (c) return pays(c)
    }
    for (const a of isle.areas) {
      const w = wishNow(isle, a.id)
      if (w && !w.done && H.wishes !== false) {
        const c = forWish(isle, a, w.id, rng, player === 'hasty' ? 4 : tries)
        if (c && c.tried.priceM <= isle.cashM) return c.act
        if (w.id === 'breeding') { const act = breeding(isle, a, rng); if (act) { const t = areaAct(isle, act); if (t.ok) return act } }
      }
      if (a.sky) { const act = skyClick(isle, a, rng, 'even', tries); if (act && areaAct(isle, act).ok) return act }
      if (heartOf(a).jeepGate) { const act = range(isle, a, rng); if (act) { const t = areaAct(isle, act); if (t.ok) return act } }
    }
    if (next && H.areas !== 'never' && (H.areas !== 'late' || isle.day >= 12) && isle.cashM >= next.priceM + (player === 'hasty' ? 0 : 6)) return next.act
    if (next && H.areas !== 'never' && isle.areas.length === 1 && isle.areas[0]!.site.pens.length >= 7) return null
  }
  const c = moreToSee(isle, rng, tries, 0), x = (H.rides ?? 0) + (H.coasters ?? 0) > 0 ? rideClick(isle, rng) : null
  if (x && x.worth > (c?.worth ?? 0)) return pays(x)
  if (c) return pays(c)
  // A station where guests do not feel safe, or a tower where three of a kind are in sight.
  for (const a of r.areas) {
    if (H.stations !== 'never' && a.rating < 3 && isle.cashM >= FB_BUILDING.station.priceM + 1) { const s = look(isle, rng, tries >> 1, (corner, turn) => ({ do: 'site', area: a.area.id, action: { type: 'building', kind: 'station', corner, turn } }), (t) => t.wanted); if (s && s.tried.wanted > 1) return pays(s) }
    for (const p of a.site.pens) if (!p.pen.tower && isle.cashM >= 7) { const t = tryAct(isle, { do: 'site', area: a.area.id, action: { type: 'tower', id: p.pen.id } }); if (t.ok && t.wanted > 2) return { do: 'site', area: a.area.id, action: { type: 'tower', id: p.pen.id } } }
  }
  // Money to spare: a second of a kind, where it still brings some.
  if (isle.cashM > 24) { const more = moreToSee(isle, rng, tries, 12, true); if (more && more.tried.wanted > 1.5) return pays(more) }
  if (player === 'sensible' && isle.cashM > 30) { const act = swap(isle, rng, tries); if (act) return act }
  if (player === 'zookeeper' && isle.cashM > 60) { if (next) return next.act }
  return null
}

/** He looks once a day in each area for the best gondola and the best coaster there: the hand tries dozens of ways for one. */
const rideFound = new Map<string, Extract<AreaAct, { do: 'site' }>['action'] | null>()
/** The next ride he wants: a gondola or a coaster, where it brings most of the areas he has. */
function rideClick(isle: Isle, rng: Rng): Choice | null {
  const lines = isle.areas.reduce((n, a) => n + (a.site.lines?.length ?? 0), 0), coasters = isle.areas.reduce((n, a) => n + (a.site.coasters?.length ?? 0), 0), out: Choice[] = []
  for (const a of isle.areas) {
    if (a.site.pens.length < 3) continue
    const found = (what: string, make: () => Extract<AreaAct, { do: 'site' }>['action'] | null): void => {
      const id = `${what}${a.id}:${isle.seed}:${isle.day}`
      if (!rideFound.has(id)) rideFound.set(id, make())
      const action = rideFound.get(id), act: AreaAct | null = action ? { do: 'site', area: a.id, action } : null, t = act && tryAct({ ...isle, cashM: 999 }, act)
      if (act && t?.ok && t.wanted > noticed(isle)) out.push({ act, tried: t, worth: penWorth(t) })
    }
    if (lines < (H.rides ?? 0)) found('line', () => goodLine(lent(a, isle.day), rng.fork(`line${a.id}`), 20))
    if (coasters < (H.coasters ?? 0)) found('coaster', () => goodCoaster(lent(a, isle.day), rng.fork(`coaster${a.id}`), 45, 40))
  }
  return out.sort((x, y) => y.worth - x.worth)[0] ?? null
}

/** What the board pays him most for, over what he gives for it. */
function orderClick(isle: Isle): AreaAct | null {
  const { orders } = isle.bred
  if (!orders.length) return null
  let top: { act: AreaAct; gain: number } | null = null
  const add = (act: AreaAct, gain: number, least: number): void => { if (gain > least && (!top || gain > top.gain)) top = { act, gain } }
  for (const o of orders) {
    for (const g of mayGo(isle, o).slice(0, 6)) {
      const s = g.who.species, gives = g.who.at.kind === 'pen' ? animalPriceM(isle, s) + 1.5 : g.who.at.kind === 'crate' ? FB_SPECIES[s].priceM * 0.5 : youngPriceM(isle.areas.find((a) => a.brood)?.brood ?? { sold: [] } as never, s, g.who.genes)
      add({ do: 'send', order: o.key, from: g.who.at }, sentM(o, g.who, g.share) - gives, 1)
    }
    for (const s of Object.keys(FB_SPECIES) as SpeciesId[]) {
      const genes = forSale(isle, s), share = fills(o, { species: s, genes }), priceM = animalPriceM(isle, s)
      if (share === 0 || priceM + 3 > isle.cashM) continue
      const gain = sentM(o, { species: s, genes }, share) - priceM - 1.5
      if (gain <= 3 || (top && gain <= (top as { gain: number }).gain)) continue
      const at = look(isle, createRng(isle.seed).fork(`order:${o.key}:${s}:${isle.day}`), 12, (corner, turn) => ({ do: 'site', area: 'landing', action: { type: 'pen', species: s, corner, turn, fence: 'wire' } }), (t) => -t.priceM)
      if (at) add(at.act, gain - (at.tried.priceM - priceM), 3)
    }
  }
  // Of a clutch on the lamp the one somebody has asked for.
  for (const a of isle.areas) for (const c of a.brood?.clutches ?? []) if (!c.settled && c.days > 0) {
    const worth = (i: number): number => Math.max(0, ...orders.map((o) => { const share = fills(o, { species: c.species, genes: c.eggs[i]!.genes }); return share > 0 ? sentM(o, { species: c.species, genes: c.eggs[i]!.genes }, share) : 0 }))
    const i = c.eggs.map((_, k) => k).filter((k) => !c.kept.includes(k)).sort((x, y) => worth(y) - worth(x))[0]
    if (i !== undefined && worth(i) > 0) add({ do: 'egg', area: a.id, clutch: c.key, egg: i }, 0.5, 0)
  }
  return (top as { act: AreaAct } | null)?.act ?? null
}
