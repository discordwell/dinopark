/**
 * Scripted players of the island (areas.md, "Played by rule"): each looks at what holds the guests back and at what the
 * hearts ask for, tries a handful of places in its hand as a person does, and takes the best. They see only what the
 * screen's hand shows (`tryAct`). Deterministic: the seed, the player and the day give the same clicks.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { HOST, LOAN, PLANES, RANGE, RESORT, heartOf, kindOf, type HeartId, type WishId } from '../data/areas.ts'
import { FB_BUILDING, FB_SPECIES } from '../data/frontBack.ts'
import { TURNS, cellOf, xOf, yOf } from '../frontback/park.ts'
import { createRng, type Rng } from '../rng.ts'
import { animalPriceM, areaAct, loanMostM, lotPriceM, resortPriceM, tryAct, type AreaAct, type Tried } from './acts.ts'
import { breederClick, type Breeds } from './breeders.ts'
import { nestsWorth, nextPen, seeOff } from './breeder.ts'
import { emptyPens, fitsIn } from './empty.ts'
import { hostKeepsM, hostSees, planesWanted } from './host.ts'
import { bedsWanting, maySpeakOfBeds, newResort, offerNow } from './hostOffer.ts'
import { fetchM } from './lost.ts'
import { partyClick } from './partyPlayers.ts'
import { isHunter } from './hatchery.ts'
import { skyClick } from './cliffPlayers.ts'
import { jeepGateCells, rangeLand } from './range.ts'
import { readIsle } from './reading.ts'
import { rideGates, rideOn } from './ride.ts'
import { isLandPlayer, nextLand, type LandPlayer } from './landPlayers.ts'
import { groundOf } from './site.ts'
import { areaOf, firstOf, waysOn, type Area, type Isle } from './state.ts'
import { wishNow } from './wishes.ts'

/**
 * 'sensible' does what the letters, the wishes and the numbers say; 'zookeeper' only pens and beds and never leaves the
 * landing until its money is idle; 'hasty' takes the first place that fits. All of them buy land by the square, as 'squares' does (landPlayers.ts).
 */
export type IslePlayer = 'sensible' | 'zookeeper' | 'hasty' | LandPlayer
export const ISLE_PLAYERS: readonly IslePlayer[] = ['sensible', 'zookeeper', 'hasty']
/**
 * Where he puts his hotels: in the landing and in zones for hotels, bought as near it as there is ground, and in no zone people come to see; or one in every zone or in one beside it. Absent: wherever the
 * most rooms are let, as he always has. [tools/areas/hotels-table.ts] (Nearly every zone touches the landing: one who might build in all that do had one in nearly every zone, 2026-12-29.)
 */
export type Hotels = 'landing' | 'beside'
/** The next land for him, squares of his own choosing: something of each, but for those who are out for zoos or for breeding. */
const nextFor = (isle: Isle, player: IslePlayer, hotels?: Hotels): { readonly act: AreaAct; readonly priceM: number } | undefined => nextLand(isle, isLandPlayer(player) ? player : 'squares', hotels === 'landing') ?? undefined
/** Whether he would have a hotel there. */
const mayHave = (id: HeartId, hotels?: Hotels): boolean => hotels !== 'landing' || id === 'landing' || kindOf(id) === 'resort'

type Ok = Extract<Tried, { ok: true }>
export interface Choice { readonly act: AreaAct; readonly worth: number; readonly tried: Ok }

/** How many places a hand tries before it settles. */
const TRIES: Readonly<Record<IslePlayer, number>> = { sensible: 40, zookeeper: 40, hasty: 6, squares: 40, zoos: 40, breeder: 40 }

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
/** The same with what it does to the nests of the area it stands in. */
const penWorthIn = (id: HeartId) => (t: Ok): number => (t.wanted + nestsWorth(t, id)) / (t.priceM + 2)

/** The pen, the crate or the yard that brings most guests for the money, over the areas we have, or in the one named. */
export function moreToSee(isle: Isle, rng: Rng, tries: number, spare: number, again = false, only?: HeartId, hotels?: Hotels): Choice | null {
  const out: (Choice | null)[] = []
  for (const a of isle.areas) {
    if (only && a.id !== only) continue
    const id = a.id
    // The ground in front of the jeep yard is the range's before it is a pen's.
    if (heartOf(a).jeepGate && !a.ranges.length) continue
    for (const c of isle.crates.slice(0, 2)) out.push(look(isle, rng, tries, (corner, turn) => ({ do: 'uncrate', area: id, crate: c.key, corner, turn }), (t) => penWorthIn(id)(t) * 3))
    const here = new Set(a.site.pens.map((p) => p.species))
    for (const s of (Object.keys(FB_SPECIES) as SpeciesId[]).filter((x) => animalPriceM(isle, x) <= isle.cashM - spare && here.has(x) === again)) {
      out.push(look(isle, rng, tries >> 1, (corner, turn) => ({ do: 'site', area: id, action: { type: 'pen', species: s, corner, turn, fence: 'wire' } }), penWorthIn(id)))
    }
    if (a.site.pens.length >= 2 && FB_BUILDING.yard.priceM <= isle.cashM - spare) out.push(look(isle, rng, tries >> 1, (corner, turn) => ({ do: 'site', area: id, action: { type: 'building', kind: 'yard', corner, turn } }), penWorth))
    // Beds where the walk is long bring the far pens their guests.
    if (a.site.pens.length >= 3 && resortPriceM(isle) <= isle.cashM - spare && mayHave(id, hotels)) out.push(look(isle, rng, tries >> 1, (corner, turn) => ({ do: 'resort', area: id, corner, turn }), penWorth))
  }
  const top = best(out)
  return top && top.tried.wanted > 1 && top.worth > 0 ? top : null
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
function swap(isle: Isle, rng: Rng, tries: number, hotels?: Hotels): AreaAct | null {
  const read = readIsle(isle)
  const least = read.areas.flatMap((a) => (a.site.pens.length < 6 ? [] : a.pens.filter((p) => !a.area.site.pens.find((q) => q.id === p.pen)!.zoo).map((p) => ({ area: a.area.id, ...p })))).sort((a, b) => a.guests - b.guests)
  for (const p of least.slice(0, 2)) {
    const act: AreaAct = { do: 'site', area: p.area, action: { type: 'sell', id: p.pen } }, out = areaAct(isle, act)
    if (!out.ok) continue
    const next = moreToSee(out.isle, rng, tries, 0, false, undefined, hotels) ?? moreToSee(out.isle, rng, tries, 0, true, undefined, hotels)
    if (next && readIsle(next.tried.isle).wanted > read.wanted + 2.5) return act
  }
  return null
}

/** A resort where the most rooms are let, with the most to look at. */
function beds(isle: Isle, rng: Rng, tries: number, hotels?: Hotels, where: readonly Area[] = isle.areas): Choice | null {
  const of = (areas: readonly Area[]): Choice | null => best(areas.map((a) =>
    look(isle, rng, tries, (corner, turn) => ({ do: 'resort', area: a.id, corner, turn }), (t) => t.rooms + t.netM - t.priceM * 0.5 + (a.id === 'landing' ? 0 : 1))))
  if (hotels !== 'landing') return of(where)
  const { steps } = waysOn(isle), his = where.filter((a) => mayHave(a.id, hotels)), far = [...new Set(his.map((a) => steps('landing', a.id)))].sort((a, b) => a - b)
  for (const n of far) { const c = of(his.filter((a) => steps('landing', a.id) === n)); if (c) return c }
  return null
}
/** For one who has a hotel beside every zone: the next, in the first zone with three pens or a range that has none in it or in a zone it touches. */
function bedsBeside(isle: Isle, rng: Rng, tries: number): Choice | null {
  const { steps } = waysOn(isle), bare = isle.areas.find((a) => (a.site.pens.length >= 3 || a.ranges.length > 0) && !isle.areas.some((b) => b.resorts.length && steps(a.id, b.id) <= 1))
  return bare ? beds(isle, rng, tries, undefined, [bare]) ?? beds(isle, rng, tries, undefined, isle.areas.filter((b) => steps(bare.id, b.id) === 1)) : null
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
function forWish(isle: Isle, area: Area, wish: WishId, rng: Rng, tries: number, hotels?: Hotels): Choice | null {
  const id = area.id, gain = toward(isle, id)
  const worth = (t: Ok): number => { const g = gain(t); return g > 0 && t.wanted > -3 ? g * 3 + t.wanted / (t.priceM + 2) - t.priceM * 0.02 : -1 }
  const pens = (kinds: readonly SpeciesId[]): Choice | null => best(kinds.filter((s) => animalPriceM(isle, s) <= isle.cashM).map((s) => look(isle, rng, tries >> 1, (corner, turn) => ({ do: 'site', area: id, action: { type: 'pen', species: s, corner, turn, fence: 'wire' } }), worth)))
  const all = Object.keys(FB_SPECIES) as SpeciesId[]
  const found = ((): Choice | null => {
    switch (wish) {
      case 'quietBeds': case 'roomView': case 'threeViews': case 'lodgeBeds': case 'cliffBeds': {
        const r = readIsle(isle), own = area.resorts.filter((x) => !x.given)
        // One that stands is moved for a million where new rooms are not wanted.
        return best([
          ...(r.rooms < r.wanted * 1.2 && resortPriceM(isle) + 2 <= isle.cashM && mayHave(id, hotels) ? [look(isle, rng, tries, (corner, turn) => ({ do: 'resort', area: id, corner, turn }), worth)] : []),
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
          const act: AreaAct = { do: 'site', area: id, action: { type: 'pen', species: s, corner: cellOf(xOf(p.corner) + rng.int(15) - 7, yOf(p.corner) + rng.int(15) - 7), turn: TURNS[rng.int(4)]!, fence: 'wire' } }, t = tryAct(isle, act)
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
export function nextClick(isle: Isle, player: IslePlayer, breeds: Breeds = 'none', hotels?: Hotels): AreaAct | null {
  const said = partyClick(isle)
  if (said) return said
  // Where the hotel manager sees to the beds (R422) the resort is the one he offers, on the ground he shows.
  if (hostSees(isle)) {
    // He borrows for it as he did when he counted himself; the hotel manager never does, so for planes he borrows first and lets him order them.
    const lentM = loanMostM(isle) - isle.loanM, borrows = isle.loanM + LOAN.stepM <= loanMostM(isle), larger = planesWanted(isle)
    if (larger && borrows && isle.cashM < larger.priceM + hostKeepsM(isle)) return { do: 'loan', take: true }
    const offer = offerNow({ ...isle, cashM: isle.cashM + lentM }), act = offer && newResort().act(offer.area, offer.place.corner, offer.place.turn)
    if (act) return areaAct(isle, act).ok ? act : { do: 'loan', take: true }
  }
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
  // Nothing is borrowed while the hotel manager saves for planes: he pays out of what is there.
  const act = choose(savesForPlanes(isle) ? isle : { ...isle, cashM: isle.cashM + loanMostM(isle) - isle.loanM }, player, hotels)
  if (!act) return isle.loanM > 0 && isle.cashM > LOAN.stepM + IDLE ? { do: 'loan', take: false } : null
  const out = areaAct(isle, act)
  return !out.ok && out.refusal.code === 'cash' ? { do: 'loan', take: true } : act
}
/** Days of its money it will wait for an area. */
const SAVES = 2
/** Money that lies idle with nothing to buy, $M: over it the loan is paid back. */
const IDLE = 20

/** The seats hold people back, and the hotel manager sees to them. */
const savesForPlanes = (isle: Isle): boolean => hostSees(isle) && planesWanted(isle) !== null

function choose(purse: Isle, player: IslePlayer, hotels?: Hotels): AreaAct | null {
  const sees = hostSees(purse), r = readIsle(purse)
  // What the hotel manager is about to spend on planes is not his to spend.
  const isle = savesForPlanes(purse) ? { ...purse, cashM: purse.cashM - planesWanted(purse)!.priceM - hostKeepsM(purse) } : purse
  const rng = createRng(isle.seed).fork(`${player === 'sensible' ? 'squares' : player}:${isle.day}:${Math.round(isle.cashM)}:${isle.areas.map((a) => a.site.nextId).join()}`)
  const tries = TRIES[player]
  const pays = (c: Choice | null): AreaAct | null => (c && c.tried.priceM <= isle.cashM ? c.act : null)
  // The crates come first: the animals are ours.
  if (isle.crates.length) {
    const c = moreToSee(isle, rng, tries, 0, false, undefined, hotels)
    if (c?.act.do === 'uncrate') return pays(c)
  }
  const home = homeAgain(isle)
  if (home) return home
  const nursery = firstOf(isle, 'hatchery')
  if (nursery) { const act = seeOff(isle, nursery, rng, tries >> 2); if (act) return act }
  // With the next area a few days' money off and the last one under way, it saves for that and nothing else.
  const next = nextFor(isle, player, hotels), last = isle.areas.at(-1)!, saves = player === 'sensible' || isLandPlayer(player)
  const ready = !!next && isle.crates.length < 4 && (last.id === 'landing' ? last.site.pens.length >= 3 : (isle.wishes[last.id] ?? 0) >= 2 || isle.day - last.since >= 4)
  if (saves && ready && isle.cashM < next.priceM + 3 && isle.cashM + SAVES * (r.takesM - r.costsM) >= next.priceM + 3) return null
  if (r.heldBy === 'beds' && !sees) return isle.cashM >= resortPriceM(isle) + 1 ? pays(beds(isle, rng, tries, hotels)) : null
  if (hotels === 'beside' && isle.cashM >= resortPriceM(isle) + 1) { const c = bedsBeside(isle, rng, tries); if (c) return pays(c) }
  // Beds wanting, and not the money for them yet: he saves for them all the same.
  if (r.heldBy === 'beds' && bedsWanting(isle) >= RESORT.beds * HOST.fills && !maySpeakOfBeds(isle)) return null
  if (r.heldBy === 'seats' && !sees) { const p = PLANES.bigger[isle.planes]; return p && isle.cashM >= p.priceM ? { do: 'planes' } : null }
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
      if (w && !w.done) {
        const c = forWish(isle, a, w.id, rng, player === 'hasty' ? 4 : tries, hotels)
        if (c && c.tried.priceM <= isle.cashM) return c.act
        if (w.id === 'breeding') { const act = breeding(isle, a, rng); if (act) { const t = areaAct(isle, act); if (t.ok) return act } }
      }
      if (a.sky) { const act = skyClick(isle, a, rng, 'even', tries); if (act && areaAct(isle, act).ok) return act }
      if (heartOf(a).jeepGate) { const act = range(isle, a, rng); if (act) { const t = areaAct(isle, act); if (t.ok) return act } }
    }
    if (next && isle.cashM >= next.priceM + (player === 'hasty' ? 0 : 6)) return next.act
    if (next && isle.areas.length === 1 && isle.areas[0]!.site.pens.length >= 7) return null
  }
  const c = moreToSee(isle, rng, tries, 0, false, undefined, hotels)
  if (c) return pays(c)
  // A station where guests do not feel safe, or a tower where three of a kind are in sight.
  for (const a of r.areas) {
    if (a.rating < 3 && isle.cashM >= FB_BUILDING.station.priceM + 1) { const s = look(isle, rng, tries >> 1, (corner, turn) => ({ do: 'site', area: a.area.id, action: { type: 'building', kind: 'station', corner, turn } }), (t) => t.wanted); if (s && s.tried.wanted > 1) return pays(s) }
    for (const p of a.site.pens) if (!p.pen.tower && isle.cashM >= 7) { const t = tryAct(isle, { do: 'site', area: a.area.id, action: { type: 'tower', id: p.pen.id } }); if (t.ok && t.wanted > 2) return { do: 'site', area: a.area.id, action: { type: 'tower', id: p.pen.id } } }
  }
  // Money to spare: a second of a kind, where it still brings some.
  if (isle.cashM > 24) { const more = moreToSee(isle, rng, tries, 12, true, undefined, hotels); if (more && more.tried.wanted > 1.5) return pays(more) }
  if (saves && isle.cashM > 30) { const act = swap(isle, rng, tries, hotels); if (act) return act }
  if (player === 'zookeeper' && isle.cashM > 60) { if (next) return next.act }
  return null
}
