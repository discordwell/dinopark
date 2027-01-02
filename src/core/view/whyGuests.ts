/**
 * Why not more guests come, by the rules' own numbers: what each thing that is wrong costs in guests a month, the largest first, and where a press on it leads. Two of five new people asked
 * the Guests window and had "Daisy is new" and "434 rooms, only 282 guests want to come" (a54, a56, e12 of the fifteen jobs, 2026-12-29). And his pens by their stars, which one of them looked
 * for all over. Here what the zoo has of it; the island's own is core/areas/whyFew.ts.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { ALL_ROUND, FB_FENCE, FB_SPECIES, NOVELTY, STAR_SHARE } from '../data/frontBack.ts'
import { reading } from '../frontback/hand.ts'
import { animalPriceM, type FbPark } from '../frontback/park.ts'
import { unlockedSpecies } from '../frontback/players.ts'
import { hasKeepers, mindsWorks, type Lack, type ParkReading } from '../frontback/rules.ts'
import { mayLeave } from '../frontback/move.ts'
import { WORTH } from '../running/advice.ts'
import { asksKind } from '../running/further.ts'
import { staysOn } from '../running/guests.ts'
import { askOf, dueM } from '../running/rounds.ts'
import { drawsOf, sightsOf, walkTo, wordShare } from '../running/sights.ts'
import { cashOf, type Run } from '../running/state.ts'
import { richOf } from './bestTurn.ts'
import { heldThere, saleSign } from './fbView.ts'
import { animalName } from './fbWords.ts'
import { farEnds, goodSpot, moveSpot } from './goodSpot.ts'
import { LEAST_LINE_M } from '../frontback/lineAct.ts'
import { purseOf, soonM } from './noWords.ts'
import { fedSays, feedWay } from './fedSays.ts'
import type { Way } from './penReason.ts'
import { zooRound, type RoundOffer } from './wayPlates.ts'
import { betweenFor } from '../frontback/screen.ts'
import { tunnelsHide } from '../frontback/serves.ts'
import { WHY_FEW } from './whyWords.ts'
import { roomHelps } from './roomHelps.ts'

/** What ends one of them, as its row has it: its price, or the least it can be (`from`), and the house that a press puts into his hand. */
interface Ends { readonly priceM?: number; readonly from?: true; readonly house?: 'resort' | 'station' | 'planes'; /** He may go to the island: a press asks him that. */ readonly moves?: true }
/** One thing that keeps guests away. `who`: the names of those it is about; `to`: what the game goes to at a press, `tray`: the sign it opens. */
export interface Loss<K extends string = string> extends Ends { readonly why: K; readonly guests: number; readonly who?: string; readonly to?: string; readonly tray?: 'animals' | 'houses' | 'land'; /** Which animal a press puts into his hand. */ readonly species?: SpeciesId }
/** The same as a row of the window: one for each reason, however many it is about. */
/** `to`: every one of those it is about, the worst first. */
export interface Short extends Ends { readonly key: string; readonly says: string; readonly guests: number; readonly to?: readonly string[]; readonly tray?: 'animals' | 'houses' | 'land'; readonly species?: SpeciesId; /** More than he has. */ readonly dear?: true }
/** One pen in the list of them. */
export interface PenLine { readonly to: string; readonly pen: number; readonly name: string; readonly species: SpeciesId; readonly stars: 0 | 1 | 2 | 3; readonly guests: number; readonly lack: Lack }

/** Rows of it at the most, and guests under which nobody needs to be told. */
const ROWS = 3, LEAST = 3
/**
 * The largest of them, and one that he can pay for now where none of those is; first of all what he can pay for (2026-12-31: "No diplodocus yet +197" put $20M into the hand of one who had $7.4M, and the walk round a pen
 * for $2.2M, +23, was not in the list).
 */
export function largest<K extends string>(all: readonly Loss<K>[], says: Readonly<Record<K, (who: readonly string[]) => string>>, cashM = Infinity): readonly Short[] {
  const by = new Map<K, Loss<K>[]>()
  for (const l of all) if (l.guests > 0.5) by.set(l.why, [...(by.get(l.why) ?? []), l])
  const sorted = [...by].map(([key, of]): Short => {
    const [worst] = of.sort((a, b) => b.guests - a.guests), who = of.flatMap((l) => l.who ?? []), to = of.flatMap((l) => l.to ?? [])
    const { priceM, from, house, tray, species, moves } = of.find((l) => l.to !== undefined) ?? worst!
    // The price is that of the one a press goes to: the worst of those that something helps.
    return { key, says: says[key](who), guests: Math.round(of.reduce((n, l) => n + l.guests, 0)), ...(to.length ? { to } : {}), ...(tray ? { tray } : {}), ...(species ? { species } : {}), ...(house ? { house } : {}), ...(moves ? { moves } : {}), ...(priceM === undefined ? {} : { priceM, ...(from || of.length > 1 ? { from: true as const } : {}), ...(priceM > cashM + 1e-9 ? { dear: true as const } : {}) }) }
  }).filter((s) => s.guests >= LEAST).sort((a, b) => b.guests - a.guests)
  const can = (s: Short): boolean => s.priceM !== undefined && !s.dear, rows = sorted.slice(0, ROWS), more = rows.some(can) ? undefined : sorted.slice(ROWS).find(can)
  // What he can pay, then what has no price, then what he has not the money for; each by its guests.
  const rank = (s: Short): number => (can(s) ? 0 : s.dear ? 2 : 1)
  return [...rows, ...(more ? [more] : [])].sort((a, b) => rank(a) - rank(b))
}

type PenRead = ParkReading['pens'][number]
/** What a pen would draw at three stars, or at as many as can be had yet, for each guest it draws now; and all of it where it draws nobody. `most`: the stars that can be had. */
export const mostStars = (park: FbPark): 1 | 2 | 3 => (!hasKeepers(park) ? 1 : mindsWorks(park) ? 3 : 2)
export const crowdOf = (species: SpeciesId, nth: number): number => FB_SPECIES[species].crowd * NOVELTY[Math.min(nth, NOVELTY.length) - 1]!
export type PenLoss = 'broken' | 'path' | 'hungry' | 'works' | 'round'
/** What the pen itself lacks, and the share of its guests now that this costs; `whole`: guests outright, of one that draws nobody. */
export function lacksOf(p: PenRead, most: 1 | 2 | 3): { readonly why: Exclude<PenLoss, 'round'>; readonly share?: number; readonly whole?: number } | null {
  const up = (to: 1 | 2 | 3): number => STAR_SHARE[to] / STAR_SHARE[p.stars] - 1
  if (p.broken || !p.seen) return { why: p.broken ? 'broken' : 'path', whole: crowdOf(p.pen.species, p.nth) * FB_FENCE[p.pen.fence].view * STAR_SHARE[most] }
  if (p.lack === 'bowl') return { why: 'hungry', share: up(p.spoiledBy.length ? 2 : most) }
  return p.lack === 'eye' ? { why: 'works', share: up(3) } : null
}

const penTo = (id: number): string => `${id}`
interface More { readonly guests: number; readonly priceM: number; /** Keepers bring its food there, or none come yet: the hand marks no other place. */ readonly fed: boolean }
const nexts = new WeakMap<FbPark, Map<SpeciesId, More | null>>()
/**
 * One more of a kind on its best place, with the ways the hand would lay there: the guests its sign says there. By the bare pen it was "No diplodocus yet +113", and in the hand the same one said +196 (player a,
 * 2026-12-30). Null where it has no ground.
 */
function moreOf(park: FbPark, species: SpeciesId): More | null {
  let of = nexts.get(park)
  if (!of) nexts.set(park, (of = new Map()))
  const key = species
  let out = of.get(key)
  if (out === undefined) {
    const at = goodSpot(park, species), held = { kind: 'part', part: { type: 'pen', species, fence: 'wire' }, hand: true } as const
    const now = at && heldThere(park, held, at.corner, at.turn).preview, stood = at && (now!.ok ? now! : heldThere(richOf(park), held, at.corner, at.turn).preview)
    of.set(key, (out = stood?.ok ? { guests: drawsOf(stood.after) - drawsOf(park), priceM: stood.priceM, fed: at!.fed } : null))
  }
  return out
}
const hadOf = (park: FbPark, s: SpeciesId): number => park.pens.filter((p) => p.species === s).length
/** What one more of a kind could draw at the most. */
const mostOf = (park: FbPark, s: SpeciesId): number => crowdOf(s, hadOf(park, s) + 1) * STAR_SHARE[mostStars(park)] * (hasKeepers(park) ? 1 + ALL_ROUND.whole : 1)
/** The animal that is named, by the row here and by the line of the bar: they had said two (player a, 2026-12-30). */
export interface Next extends More { readonly species: SpeciesId }
/** While a goal asks for more kinds the best of those he has not got is named, if it brings this share of what the best of all does. A second of a kind draws half at the most (NOVELTY), so only poor ground keeps a new one under it. */
const ABOUT = 0.75
/**
 * One more animal: of the kinds for sale that he can pay for within a month (soonM) the one that brings most, or the cheapest while there is none. Of those he had the money for that very day it was "One more
 * gallimimus +46" the day a goal was met, beside a party that asked for a third kind, with $28M half a month off (player a, 2026-12-30).
 */
export function nextAnimal(run: Run): Next | null {
  const { park } = run, soon = soonM(purseOf(run), dueM(run))
  // Those that could bring most first, so that the places of a few answer for all of them.
  const kinds = unlockedSpecies(park).map((s) => ({ s, most: mostOf(park, s) })).sort((a, b) => b.most - a.most)
  const best = (all: typeof kinds, purseM: number): Next | null => {
    let top: Next | null = null
    for (const { s, most } of all) {
      if (top && top.guests >= most) break
      const m = animalPriceM(park, s) <= purseM ? moreOf(park, s) : null
      if (m?.fed && m.guests > (top?.guests ?? 0) && m.priceM <= purseM) top = { ...m, species: s }
    }
    return top
  }
  const top = best(kinds, soon) ?? best([...kinds].sort((a, b) => animalPriceM(park, a.s) - animalPriceM(park, b.s)).slice(0, 1), Infinity)
  const fresh = top && hadOf(park, top.species) && asksKind(run) ? best(kinds.filter(({ s }) => !hadOf(park, s)), soon) : null
  return top && fresh && fresh.guests >= ABOUT * top.guests ? fresh : top
}
/** The same for the bar while the advisor has nothing else to ask for and the pens fall short of the goal ("Buy a ...: +196 guests"): once there is the money for it, and where it is worth a word. */
export function buyNow(run: Run): Next | null {
  const ask = askOf(run), next = ask !== null && drawsOf(run.park) < ask ? nextAnimal(run) : null
  return next && next.guests >= WORTH && next.priceM <= cashOf(run) ? next : null
}
/** Pens whose walk all round is worked out for the list: those most come for, for it brings a share of these. */
const ROUNDS_ASKED = 3
/** The walk all round that brings most, of the pens most come for. `offer`: what it costs and brings at one of them (wayPlates.ts), null where there is none to be had. */
export function bestRound<T extends { readonly guests: number }>(pens: readonly T[], offer: (p: T) => RoundOffer | null): { readonly pen: T; readonly offer: RoundOffer } | null {
  const all = [...pens].sort((a, b) => b.guests - a.guests).slice(0, ROUNDS_ASKED).flatMap((pen) => { const o = offer(pen); return o && o.guests > 0 ? [{ pen, offer: o }] : [] })
  return all.sort((a, b) => b.offer.guests - a.offer.guests)[0] ?? null
}
/** Who is told to press that a pen is too far to walk to had read no price, and had a gondola for $12.5M in his hand with $4.5M (2027-01-02). */
const endsFar = (park: FbPark, id: number): Ends & { readonly to?: string } => {
  const by = farEnds(park, id)
  return by === null ? {} : { to: penTo(id), ...(by === 'gondola' ? { priceM: LEAST_LINE_M, from: true } : { priceM: moveSpot(park, id)!.priceM }) }
}
/** What ends a lack of a pen costs, by its card's own line. */
export const endsLack = (park: FbPark, pen: number, why: PenLoss, feeds: Way | null): Ends => {
  if (why === 'hungry') return feeds ? { priceM: feeds.priceM, ...(feeds.from ? { from: true } : {}) } : {}
  const priceM = why === 'works' ? betweenFor(park, pen)?.priceM ?? tunnelsHide(park, pen)?.priceM : undefined
  return priceM === undefined ? {} : { priceM }
}
/** The same as a row; where none of them has ground, land is what is missing. */
function oneMore(run: Run): Loss<'kinds' | 'animals' | 'room'> | null {
  const { park } = run, next = nextAnimal(run)
  if (next) return { why: hadOf(park, next.species) ? 'animals' : 'kinds', who: animalName(next.species).toLowerCase(), guests: next.guests, tray: 'animals', species: next.species, priceM: next.priceM }
  const kinds = unlockedSpecies(park)
  return kinds.some((s) => moreOf(park, s)) ? null : { why: 'room', guests: Math.max(...kinds.map((s) => mostOf(park, s))), ...(saleSign(park) ? { tray: 'land' as const } : {}) }
}

export function shortZoo(run: Run): readonly Short[] {
  const { park } = run, most = mostStars(park), all: Loss<keyof typeof WHY_FEW>[] = []
  for (const p of reading(park).pens) {
    const { id, name } = p.pen, it = (why: keyof typeof WHY_FEW, guests: number, ends: Ends = {}): void => { all.push({ why, guests, who: name, to: penTo(id), ...ends }) }
    const no = lacksOf(p, most), s = sightsOf(park).find((x) => x.pen === id)
    if (no) it(no.why, no.whole ?? p.guests * no.share!, endsLack(park, id, no.why, no.why === 'hungry' ? feedWay(fedSays(run, p, run.offers !== null), Infinity, park, id) : null))
    if (!s) continue
    const walk = walkTo(park, id), word = Math.min(walk, run.draw.get(id)?.word ?? walk), { full, far, shut } = run.today.pens.get(id)?.gaveUp ?? { full: 0, far: 0, shut: 0 }
    // A gondola is what spares them the walk, once there is one: the seven pens too far from one gate cost 303 guests, and the row led to a card with not a word of it (2026-12-31).
    const lost = s.guests * (1 - wordShare(walk))
    if (lost > 0.5) all.push({ why: 'far', guests: lost, who: name, ...endsFar(park, id) })
    // A button only where there is room to be made, as under the rating: "Too crowded: 2 pens +123" led to one that had its tower, and a card with nothing to press (2027-01-02).
    if (full > far && full > shut) all.push({ why: 'full', guests: s.guests * (wordShare(walk) - wordShare(word)), who: name, ...(roomHelps(park, id) ? { to: penTo(id) } : {}) })
  }
  const next = run.stage === 'closing' ? null : oneMore(run), stays = staysOn(run)
  if (next) all.push(next)
  const round = bestRound(pensZoo(run), (p) => zooRound(park, p.pen, Infinity))
  if (round) all.push({ why: 'round', guests: round.offer.guests, who: round.pen.name, to: round.pen.to, priceM: round.offer.priceM })
  if (stays < 1) all.push({ why: 'leaving', guests: drawsOf(park) * (1 - stays), ...(run.move && mayLeave(run.move) ? { moves: true as const } : {}) })
  return largest(all, WHY_FEW, cashOf(run))
}

/** Fewest stars first, and of as many whoever draws most: there a star more brings most. */
export const byStars = (all: readonly PenLine[]): readonly PenLine[] => [...all].sort((a, b) => a.stars - b.stars || b.guests - a.guests)
/** Guests a month a pen of the zoo draws: what the handbook says of its kind at so many stars, less what a long walk or a crowd costs it. */
export function guestsOf(run: Run, pen: number): number {
  const s = sightsOf(run.park).find((x) => x.pen === pen)
  return s ? Math.round(s.guests * wordShare(Math.min(walkTo(run.park, pen), run.draw.get(pen)?.word ?? 1))) : 0
}
export const pensZoo = (run: Run): readonly PenLine[] => byStars(reading(run.park).pens.map((p) => ({ to: penTo(p.pen.id), pen: p.pen.id, name: p.pen.name, species: p.pen.species, stars: p.stars, guests: guestsOf(run, p.pen.id), lack: p.lack })))
