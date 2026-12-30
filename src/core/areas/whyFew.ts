/**
 * Why not more guests come to the island, by its own reading (reading.ts): the one thing that holds them all back, rooms or seats, and nothing else while it does, for more who want to come
 * would find none; else what each thing that is wrong costs. The words are the screen's (game/areas/areasWords.ts WHY_FEWER), the rows view/whyGuests.ts's.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { LOUD, PEN, RIDE, type HeartId } from '../data/areas.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { TURNS } from '../frontback/park.ts'
import { animalName } from '../view/fbWords.ts'
import { animalPriceM } from './acts.ts'
import { forSale } from './bred.ts'
import { bestOf, type InHand } from './places.ts'
import { LENT_M } from './site.ts'
import { wordShare } from '../running/sights.ts'
import { byStars, crowdOf, lacksOf, type Loss, type PenLine, type PenLoss } from '../view/whyGuests.ts'
import { readIsle, type AreaReading, type IsleReading, type PenRow } from './reading.ts'
import { inWords, nameOf, type Isle } from './state.ts'
import { fitCorners } from './fits.ts'
import { drawsStill, shownIn } from './variety.ts'

export type IsleWhy = PenLoss | 'kinds' | 'animals' | 'room' | 'far' | 'loud' | 'beds' | 'empty' | 'seats' | 'road' | 'danger' | 'dull' | 'crossed'

/** What a press leads to, as one word: a pen, a house, the trail or the ground of a zone (areasGame.ts). */
export type IsleGoes = { readonly area: HeartId; readonly kind: 'pen' | 'resort' | 'loop' | 'zone'; readonly id: number }
export const goesTo = (g: IsleGoes): string => `${g.kind}|${g.id}|${g.area}`
export function goesFrom(text: string): IsleGoes { const [kind, id, area] = text.split('|') as [IsleGoes['kind'], string, HeartId]; return { area, kind, id: Number(id) } }

/** Guests who come for a pen, of those the island has now: the same number in the list, on its card and in what it lacks. */
const here = (r: IsleReading, a: AreaReading): number => a.comfort * a.road * (r.wanted > 0 ? r.guests / r.wanted : 0)
/** Before they are counted in whole people: of two who come one more or less is half of them. */
export const comesTo = (r: IsleReading, a: AreaReading, p: PenRow): number => p.guests * here(r, a)
export const guestsAt = (r: IsleReading, a: AreaReading, p: PenRow): number => Math.round(comesTo(r, a, p))

/** The owner's band, of 10: inside it a zone is neither too dangerous nor too safe (data/areas.ts RATING.comfort), though its ends cost a guest in twenty. */
const LIKED = [3, 7] as const
const KINDS = Object.keys(FB_SPECIES) as SpeciesId[]
/** The best place in a zone for a new animal of a kind, as the hand looks for it, though not at so many: what is said of it is what its sign says there. */
const LOOKS = 12, TRIED = 10
function moreOf(isle: Isle, area: HeartId, species: SpeciesId): number {
  const hand: InHand = { part: { pen: species, genes: forSale(isle, species) }, ignore: -1, act: (at, corner, turn) => ({ do: 'site', area: at, action: { type: 'pen', species, corner, turn, fence: 'wire' } }) }
  const steps = bestOf({ ...isle, cashM: LENT_M }, area, hand, LOOKS)
  for (;;) { const s = steps.next(); if (s.done) return s.value?.way.tried.wanted ?? 0 }
}
const mores = new WeakMap<Isle['areas'], Map<string, Loss<IsleWhy> | null>>()
/** One more animal, of the kind and in the zone where it would draw most and has ground to stand on, of those he has the money for, or of the cheapest while he has it for none; where none has, land is what is missing. */
function oneMore(isle: Isle, r: IsleReading): Loss<IsleWhy> | null {
  const hasM = Math.max(isle.cashM, Math.min(...KINDS.map((s) => animalPriceM(isle, s)))), of = KINDS.filter((s) => animalPriceM(isle, s) <= hasM), key = of.join()
  let known = mores.get(isle.areas)
  if (!known) mores.set(isle.areas, (known = new Map()))
  const was = known.get(key)
  if (was !== undefined) return was
  const shown = isle.areas.map((a) => shownIn(a, isle.bred.breeds))
  const all = r.areas.flatMap((a, i) => of.map((species) => ({
    species, area: a.area, guests: (crowdOf(species, a.area.site.pens.filter((p) => p.species === species).length + 1) / PEN.per) * a.comfort * a.road * drawsStill(new Map([[species, shown.slice(0, i).filter((s) => s.has(species)).length]]), species),
  }))).sort((p, q) => q.guests - p.guests)
  const fit = all.filter((x) => TURNS.some((turn) => fitCorners(x.area, { pen: x.species }, turn).length > 0))
  // What its kind draws by itself is the most it can bring: one that hunts frightens others away, and brought less than nothing where it had been named (2026-12-29).
  let best: ((typeof fit)[number] & { readonly brings: number }) | null = null
  for (const x of fit.slice(0, TRIED)) {
    if (best && best.brings >= x.guests) break
    const brings = moreOf(isle, x.area.id, x.species)
    if (brings > (best?.brings ?? 0)) best = { ...x, brings }
  }
  const out: Loss<IsleWhy> | null = best ? { why: shown.some((s) => s.has(best.species)) ? 'animals' : 'kinds', who: animalName(best.species).toLowerCase(), species: best.species, guests: best.brings, to: goesTo({ area: best.area.id, kind: 'zone', id: 0 }), tray: 'animals' } : all[0] && !fit.length ? { why: 'room', guests: all[0].guests, tray: 'land' } : null
  known.set(key, out)
  return out
}
/** What an animal lacks where it stands, and the guests each costs it. */
export function lacksAt(a: AreaReading, pen: number): readonly { readonly why: PenLoss | 'loud' | 'far'; readonly guests: number }[] {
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
    // Rooms nobody takes come before new ones: which house, and what it is, is on its card.
    const empty = r.areas.flatMap((a) => a.resorts.map((h) => ({ area: a.area.id, id: h.resort.id, n: h.beds - h.rooms }))).sort((p, q) => q.n - p.n)[0]
    if (empty && empty.n > 0) out.push({ why: 'empty', guests: Math.min(roomy, r.beds - r.rooms), to: goesTo({ area: empty.area, kind: 'resort', id: empty.id }) })
    out.push({ why: 'beds', guests: roomy - (r.beds - r.rooms), tray: 'houses' }, { why: 'seats', guests: seated, tray: 'houses' })
    return out
  }
  r.areas.forEach((a) => {
    const { id } = a.area, name = inWords(nameOf(a.area)), k = a.comfort * a.road, zone = goesTo({ area: id, kind: 'zone', id: 0 })
    a.site.pens.forEach(({ pen }) => { for (const l of lacksAt(a, pen.id)) out.push({ ...l, who: pen.name, to: goesTo({ area: id, kind: 'pen', id: pen.id }) }) })
    out.push({ why: 'road', guests: a.wanted * (1 / a.road - 1), who: name, to: zone, tray: 'houses' }, ...((a.rating >= LIKED[0] && a.rating <= LIKED[1]) || (hurt && a.rating > LIKED[1]) ? [] : [{ why: a.rating < LIKED[0] ? 'danger' as const : 'dull' as const, guests: a.wanted * (1 / a.comfort - 1), who: name, to: zone, ...(a.rating < LIKED[0] ? { tray: 'houses' as const } : {}) }]))
    if (a.ride?.crossings) out.push({ why: 'crossed', guests: Math.min(a.ride.wanted / Math.max(0.2, 1 - RIDE.crossing * a.ride.crossings), a.ride.saddles) * k - a.riders * k, to: goesTo({ area: id, kind: 'loop', id: 0 }) })
  })
  const more = oneMore(isle, r)
  if (more) out.push(more)
  return out
}

/** Every pen of his, of all his zones. */
export function pensOn(isle: Isle): readonly PenLine[] {
  const r = readIsle(isle)
  return byStars(r.areas.flatMap((a) => a.pens.map((row, i): PenLine => ({ to: goesTo({ area: a.area.id, kind: 'pen', id: row.pen }), pen: row.pen, name: a.site.pens[i]!.pen.name, species: a.site.pens[i]!.pen.species, stars: a.site.pens[i]!.stars, guests: guestsAt(r, a, row), lack: row.lack }))))
}
