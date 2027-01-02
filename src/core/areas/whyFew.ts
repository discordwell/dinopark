/**
 * Why not more guests come to the island, by its own reading (reading.ts): the one thing that holds them all back, rooms or seats, and nothing else while it does, for more who want to come
 * would find none; else what each thing that is wrong costs. The words are the screen's (game/areas/areasWords.ts WHY_FEWER), the rows view/whyGuests.ts's.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { LOUD, PEN, PLANES, RIDE, type HeartId } from '../data/areas.ts'
import { ALL_ROUND, FB_SPECIES } from '../data/frontBack.ts'
import { costsOn, handServed } from './servedOn.ts'
import { animalName } from '../view/fbWords.ts'
import { soonM, type Purse } from '../view/noWords.ts'
import { ratingLost, type RatingLoss } from '../view/ratingView.ts'
import { nameOrGone } from '../view/runView.ts'
import { roomHelps } from '../view/roomHelps.ts'
import { penById } from '../frontback/park.ts'
import { isRide } from '../frontback/rides.ts'
import type { Run } from '../running/state.ts'
import { animalPriceM } from './acts.ts'
import { forSale } from './bred.ts'
import { SOUGHT, bestOf, does, type InHand } from './places.ts'
import { LENT_M, lent } from './site.ts'
import { wordShare } from '../running/sights.ts'
import { bestRound, byStars, crowdOf, endsLack, lacksOf, type Loss, type PenLine, type PenLoss } from '../view/whyGuests.ts'
import { fedSays, feedWay } from '../view/fedSays.ts'
import { roundOffer, takesOf, type RoundOffer } from '../view/wayPlates.ts'
import { resortPriceM } from './acts.ts'
import { readIsle, type AreaReading, type IsleReading, type PenRow } from './reading.ts'
import { areaOf, inWords, nameOf, type Area, type Isle } from './state.ts'
import { drawsStill, shownIn } from './variety.ts'

export type IsleWhy = PenLoss | 'kinds' | 'animals' | 'room' | 'far' | 'loud' | 'beds' | 'empty' | 'seats' | 'road' | 'danger' | 'dull' | 'crossed'

/** What a press leads to, as one word: a pen, a house, the trail or the ground of a zone (areasGame.ts). */
export type IsleGoes = { readonly area: HeartId; readonly kind: 'pen' | 'ride' | 'resort' | 'loop' | 'zone'; readonly id: number }
export const goesTo = (g: IsleGoes): string => `${g.kind}|${g.id}|${g.area}`
export function goesFrom(text: string): IsleGoes { const [kind, id, area] = text.split('|') as [IsleGoes['kind'], string, HeartId]; return { area, kind, id: Number(id) } }

/** Guests who come for a pen, of those the island has now: the same number in the list, on its card and in what it lacks. */
const here = (r: IsleReading, a: AreaReading): number => a.comfort * a.road * (r.wanted > 0 ? r.guests / r.wanted : 0)
/** Before they are counted in whole people: of two who come one more or less is half of them. */
export const comesTo = (r: IsleReading, a: AreaReading, p: PenRow): number => p.guests * here(r, a)
export const guestsAt = (r: IsleReading, a: AreaReading, p: PenRow): number => Math.round(comesTo(r, a, p))

/** The owner's band, of 10, as it is told everywhere: inside it a zone is neither too dangerous nor too safe (data/areas.ts RATING.comfort), though its ends cost a guest in twenty. The hints said "3 to 7" and the handbook's table "4 to 6" (a newcomer of 2026-12-31). */
export const LIKED = [3, 7] as const
const KINDS = Object.keys(FB_SPECIES) as SpeciesId[]
/** What there is to spend, and what the last whole month left (view/noWords.ts Purse). */
export const islePurse = (isle: Isle): Purse => { const n = isle.nights.at(-1); return { cashM: isle.cashM, monthM: n ? n.inM - n.outM : null } }
/** A kind in a zone, by the most it could draw there. */
interface Would { readonly species: SpeciesId; readonly area: Area; readonly guests: number }
interface Brings { readonly brings: number; readonly priceM: number; /** Keepers bring its food there: the hand offers no other place ("No tyrannosaurus yet +6", and in the hand "Keepers cannot feed a tyrannosaurus here."). */ readonly fed: boolean }
/** The best place in a zone for a new animal of a kind, as the hand looks for it, with the ways it lays there, though not at so many. Null where it has no ground. */
const LOOKS = 6, MORE = 2
function moreOf(isle: Isle, { area, species }: Would, looks = LOOKS): Brings | null {
  const hand = handServed(isle, { part: { pen: species, genes: forSale(isle, species) }, ignore: -1, act: (at, corner, turn) => ({ do: 'site', area: at, action: { type: 'pen', species, corner, turn, fence: 'wire' } }) })
  const steps = bestOf({ ...isle, cashM: LENT_M }, area.id, hand, looks, null, looks > LOOKS)
  for (;;) { const s = steps.next(); if (s.done) return s.value && { brings: s.value.way.tried.wanted, priceM: s.value.way.tried.priceM, fed: does(hand, s.value) } }
}
const HOUSE: Readonly<Record<'resort' | 'station', InHand>> = {
  resort: { part: { resort: true }, ignore: -1, act: (area, corner, turn) => ({ do: 'resort', area, corner, turn }) },
  station: { part: { building: true }, ignore: -1, kind: 'station', act: (area, corner, turn) => ({ do: 'site', area, action: { type: 'building', kind: 'station', corner, turn } }) },
}
const houses = new WeakMap<Isle['areas'], Map<string, Pick<Brings, 'brings' | 'priceM'> | null>>()
/** What one hotel or security station more in a zone brings where the hand is led to with it, and its price there; null where it has no ground or brings nobody. */
function houseIn(isle: Isle, id: HeartId, what: keyof typeof HOUSE): Pick<Brings, 'brings' | 'priceM'> | null {
  let of = houses.get(isle.areas)
  if (!of) houses.set(isle.areas, (of = new Map()))
  const key = `${what}:${id}`
  let out = of.get(key)
  if (out === undefined) {
    const rich: Isle = { ...isle, cashM: LENT_M }, steps = bestOf(rich, id, handServed(rich, HOUSE[what]), SOUGHT, null, true)
    let s = steps.next()
    while (!s.done) s = steps.next()
    const t = s.value?.way.tried
    of.set(key, (out = t && t.wanted > 0 ? { brings: t.wanted, priceM: t.priceM } : null))
  }
  return out
}
const quiets = new WeakMap<Isle['areas'], Map<string, { readonly rooms: number; readonly priceM: number } | null>>()
/** How many more rooms of a house are taken where it is moved to its best place in the zone, and what that costs; null where none are. */
export function quieter(isle: Isle, id: HeartId, resort: number, corner: number): { readonly rooms: number; readonly priceM: number } | null {
  let of = quiets.get(isle.areas)
  if (!of) quiets.set(isle.areas, (of = new Map()))
  const key = `${id}:${resort}`
  let out = of.get(key)
  if (out === undefined) {
    const steps = bestOf({ ...isle, cashM: LENT_M }, id, { part: { resort: true }, ignore: resort, act: (area, c, turn) => ({ do: 'resort', area, corner: c, turn, moving: resort }) }, SOUGHT, corner, true)
    let s = steps.next()
    while (!s.done) s = steps.next()
    const t = s.value?.way.tried
    of.set(key, (out = t && t.rooms >= 1 ? { rooms: t.rooms, priceM: t.priceM } : null))
  }
  return out
}
const mores = new WeakMap<Isle['areas'], { readonly all: readonly Would[]; readonly at: Map<Would, Brings | null>; /** What is said of the one that is named, by its kind and its zone. */ readonly said: Map<string, Brings> }>()
/** One more animal, of the kind and in the zone where it would draw most and has ground to stand on, of those he can pay for within a month (soonM), or of the cheapest while there is none; where none has, land is what is missing. */
function oneMore(isle: Isle, r: IsleReading): Loss<IsleWhy> | null {
  const shown = isle.areas.map((a) => shownIn(a, isle.bred.breeds)), soon = soonM(islePurse(isle)), [cheapest] = [...KINDS].sort((a, b) => animalPriceM(isle, a) - animalPriceM(isle, b))
  let known = mores.get(isle.areas)
  if (!known) mores.set(isle.areas, (known = { at: new Map(), said: new Map(), all: r.areas.flatMap((a, i) => KINDS.map((species) => ({
    species, area: a.area, guests: ((crowdOf(species, a.area.site.pens.filter((p) => p.species === species).length + 1) * (1 + ALL_ROUND.whole)) / PEN.per) * a.comfort * a.road * drawsStill(new Map([[species, shown.slice(0, i).filter((s) => s.has(species)).length]]), species),
  }))).sort((p, q) => q.guests - p.guests) }))
  const { all, at, said } = known, there = (x: Would): Brings | null => { let b = at.get(x); if (b === undefined) at.set(x, (b = moreOf(isle, x))); return b }
  // What its kind draws by itself is about the most it can bring: one that hunts frightens others away, and brought less than nothing where it had been named (2026-12-29); and it may make a dull zone a
  // thrill for all who are there, or a tower's three. So the next are asked till they are MORE short of the best. [tools/areas/nextAnimal.ts isles: with 0, five of 28 named were not the best]
  const best = (of: readonly Would[], purseM: number): (Would & Brings) | null => {
    let top: (Would & Brings) | null = null
    for (const x of of) {
      if (top && top.brings >= x.guests + MORE) break
      const b = there(x)
      if (b?.fed && b.brings > (top?.brings ?? 0) && b.priceM <= purseM) top = { ...x, ...b }
    }
    return top
  }
  const paid = all.filter((x) => animalPriceM(isle, x.species) <= soon), named = best(paid, soon) ?? best(all.filter((x) => x.species === cheapest), Infinity)
  // What is said of it is what its sign says where the hand is led to: that is looked for among as many places (places.ts LOOKS.best).
  const key = named ? `${named.species}:${named.area.id}` : ''
  if (named && !said.has(key)) said.set(key, moreOf(isle, named, SOUGHT) ?? named)
  const top = named && { ...named, ...said.get(key)! }
  if (top) return { why: shown.some((s) => s.has(top.species)) ? 'animals' : 'kinds', who: animalName(top.species).toLowerCase(), species: top.species, guests: top.brings, priceM: top.priceM, to: goesTo({ area: top.area.id, kind: 'zone', id: 0 }), tray: 'animals' }
  return all[0] && all.every((x) => !there(x)) ? { why: 'room', guests: all[0].guests, tray: 'land' } : null
}
/** What an animal lacks where it stands, and the guests each costs it. */
export function lacksAt(a: AreaReading, pen: number): readonly { readonly why: Exclude<PenLoss, 'round'> | 'loud' | 'far'; readonly guests: number }[] {
  const row = a.pens.find((p) => p.pen === pen), p = a.site.pens.find((x) => x.pen.id === pen)
  if (!row || !p) return []
  const k = a.comfort * a.road, no = lacksOf(p, 3), g = row.guests * k
  return [...(no ? [{ why: no.why, guests: no.whole === undefined ? g * no.share! : (no.whole / PEN.per) * k }] : []), ...(row.loud ? [{ why: 'loud' as const, guests: g * (1 / LOUD.penDraw - 1) }] : []), { why: 'far', guests: g * (1 / wordShare(row.walk) - 1) }]
}
/** `hurt`: people talk of somebody killed, and nobody is told then that a zone is too safe (isle-1, isle-3). */
export function lossesOn(isle: Isle, hurt = false): readonly Loss<IsleWhy>[] {
  const r = readIsle(isle), out: Loss<IsleWhy>[] = []
  if (r.heldBy !== 'wanted') {
    const roomy = Math.min(r.wanted, r.seats) - r.rooms, seated = Math.min(r.wanted, r.rooms) - r.seats
    // Rooms nobody takes come before new ones: which house, and what it is, is on its card. Not of the one that came with the land, which can stand nowhere else; nor of one that has no quieter ground: it had led to such a house, and
    // kept a new hotel, which would have helped, out of the list (2027-01-02).
    const empty = r.areas.flatMap((a) => a.resorts.flatMap((h) => { const q = h.resort.given || h.beds - h.rooms <= 0 ? null : quieter(isle, a.area.id, h.resort.id, h.resort.corner); return q ? [{ area: a.area.id, id: h.resort.id, ...q }] : [] })).sort((p, q) => q.rooms - p.rooms)[0]
    if (empty) out.push({ why: 'empty', guests: Math.min(roomy, empty.rooms), to: goesTo({ area: empty.area, kind: 'resort', id: empty.id }), priceM: empty.priceM })
    out.push({ why: 'beds', guests: roomy - (empty?.rooms ?? 0), tray: 'houses', house: 'resort', priceM: resortPriceM(isle), from: true }, { why: 'seats', guests: seated, ...((next) => (next ? { tray: 'houses' as const, house: 'planes' as const, priceM: next.priceM } : {}))(PLANES.bigger[isle.planes]) })
    return out
  }
  const risky: { readonly loss: Loss<IsleWhy>; readonly station: ReturnType<typeof houseIn> }[] = []
  r.areas.forEach((a) => {
    const { id } = a.area, name = inWords(nameOf(a.area)), k = a.comfort * a.road, zone = goesTo({ area: id, kind: 'zone', id: 0 })
    a.site.pens.forEach(({ pen }) => { for (const l of lacksAt(a, pen.id)) out.push({ ...l, who: pen.name, to: goesTo({ area: id, kind: 'pen', id: pen.id }), ...(l.why === 'loud' || l.why === 'far' ? {} : endsLack(lent(a.area), pen.id, l.why, l.why === 'hungry' ? feedWay(fedSays({ park: lent(a.area) }, a.site.pens.find((p) => p.pen.id === pen.id)!, true), Infinity, lent(a.area), pen.id) : null)) }) })
    if (a.rating < LIKED[0]) risky.push({ loss: { why: 'danger', guests: a.wanted * (1 / a.comfort - 1), who: name, to: zone, tray: 'houses' }, station: houseIn(isle, id, 'station') })
    else if (a.rating > LIKED[1] && !hurt) out.push({ why: 'dull', guests: a.wanted * (1 / a.comfort - 1), who: name, to: zone })
    if (a.ride?.crossings) out.push({ why: 'crossed', guests: Math.min(a.ride.wanted / Math.max(0.2, 1 - RIDE.crossing * a.ride.crossings), a.ride.saddles) * k - a.riders * k, to: goesTo({ area: id, kind: 'loop', id: 0 }) })
  })
  // "2 zones are too dangerous, from $8.0M" had led to one in which no station stands (2027-01-02): a press puts it into his hand where it brings somebody, and where no zone has the ground for it he comes to the list, whose tile says what makes room.
  const safer = risky.some((x) => x.station)
  for (const { loss: { to, tray, ...loss }, station } of risky) out.push(station ? { ...loss, guests: station.brings, to: to!, tray: tray!, house: 'station', priceM: station.priceM } : safer ? loss : { ...loss, to: to!, tray: tray! })
  // Of the zones that are far from hotels the one it costs most, by what one hotel on its best place there brings: it had said +10 for three zones, and the one in the hand brought 6 (tools/areas/threeRules.ts numbers).
  const [far] = [...r.areas].filter((a) => a.wanted * (1 / a.road - 1) >= 1).sort((a, b) => b.wanted / b.road - b.wanted - (a.wanted / a.road - a.wanted)), hotel = far ? houseIn(isle, far.area.id, 'resort') : null
  if (far && hotel) out.push({ why: 'road', guests: hotel.brings, who: inWords(nameOf(far.area)), to: goesTo({ area: far.area.id, kind: 'zone', id: 0 }), tray: 'houses', house: 'resort', priceM: hotel.priceM })
  const more = oneMore(isle, r)
  if (more) out.push(more)
  const round = bestRound(pensOn(isle), (p) => { const g = goesFrom(p.to); return roundOn(isle, g.area, g.id) })
  if (round) out.push({ why: 'round', guests: round.offer.guests, who: round.pen.name, to: round.pen.to, priceM: round.offer.priceM })
  return out
}
const rounds = new WeakMap<Isle['areas'], Map<string, ReturnType<typeof costsOn>>>()
/** The walk all the way round a pen, as its card offers it, by what it does to the guests of the island. */
export function roundOn(isle: Isle, area: HeartId, pen: number): RoundOffer | null {
  let of = rounds.get(isle.areas)
  if (!of) rounds.set(isle.areas, (of = new Map()))
  const key = `${area}:${pen}`
  if (!of.has(key)) of.set(key, costsOn(isle, area, { do: 'site', area, action: { type: 'round', id: pen } }, pen))
  const costs = of.get(key)!
  // While rooms or seats hold them back those who find one, and not all who would come.
  return roundOffer(costs && costs.tried.before.heldBy !== 'wanted' ? { ...costs, guests: costs.tried.guests } : costs, isle.cashM, () => takesOf(areaOf(isle, area)!.site, areaOf(costs!.tried.isle, area)!.site))
}

/** Every pen of his, of all his zones. */
export function pensOn(isle: Isle): readonly PenLine[] {
  const r = readIsle(isle)
  return byStars(r.areas.flatMap((a) => a.pens.map((row, i): PenLine => ({ to: goesTo({ area: a.area.id, kind: 'pen', id: row.pen }), pen: row.pen, name: a.site.pens[i]!.pen.name, species: a.site.pens[i]!.pen.species, stars: a.site.pens[i]!.stars, guests: guestsAt(r, a, row), lack: row.lack }))))
}

/** What takes points from the island's rating, over all its zones. */
export const ratingIsle = (runs: ReadonlyMap<HeartId, { readonly run: Run }>): readonly RatingLoss[] => ratingLost([...runs].map(([area, { run }]) => ({ area, run, today: run.today, past: run.past })), ({ area, run }, id, why) => {
  const it = { name: nameOrGone(run, id), ride: isRide(run.park, id) }, to = (kind: 'pen' | 'ride'): string => goesTo({ area, kind, id })
  return why === 'full' && roomHelps(run.park, id) ? { ...it, to: to(it.ride ? 'ride' : 'pen') } : why === 'far' && penById(run.park, id) ? { ...it, to: to('pen') } : it
})
