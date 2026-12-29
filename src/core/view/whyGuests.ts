/**
 * Why not more guests come, by the rules' own numbers: what each thing that is wrong costs in guests a month, the largest first, and where a press on it leads. Two of five new people asked
 * the Guests window and had "Daisy is new" and "434 rooms, only 282 guests want to come" (a54, a56, e12 of the fifteen jobs, 2026-12-29). And his pens by their stars, which one of them looked
 * for all over. Here what the zoo has of it; the island's own is core/areas/whyFew.ts.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { FB_FENCE, FB_SPECIES, NOVELTY, STAR_SHARE } from '../data/frontBack.ts'
import { reading } from '../frontback/hand.ts'
import { animalPriceM, type FbPark } from '../frontback/park.ts'
import { act } from '../frontback/actions.ts'
import { unlockedSpecies } from '../frontback/players.ts'
import { STAR_ROUND, hasKeepers, type Lack, type ParkReading } from '../frontback/rules.ts'
import { fameOf, pull, staysOn } from '../running/guests.ts'
import { drawsOf, sightsOf, walkTo, wordShare } from '../running/sights.ts'
import { cashOf, type Run } from '../running/state.ts'
import { saleSign } from './fbView.ts'
import { animalName } from './fbWords.ts'
import { goodSpot } from './goodSpot.ts'
import { WHY_FEW } from './whyWords.ts'

/** One thing that keeps guests away. `who`: the names of those it is about; `to`: what the game goes to at a press, `tray`: the sign it opens. */
export interface Loss<K extends string = string> { readonly why: K; readonly guests: number; readonly who?: string; readonly to?: string; readonly tray?: 'animals' | 'houses' | 'land'; /** Which animal a press puts into his hand. */ readonly species?: SpeciesId }
/** The same as a row of the window: one for each reason, however many it is about. */
/** `to`: every one of those it is about, the worst first. */
export interface Short { readonly key: string; readonly says: string; readonly guests: number; readonly to?: readonly string[]; readonly tray?: 'animals' | 'houses' | 'land'; readonly species?: SpeciesId }
/** One pen in the list of them. */
export interface PenLine { readonly to: string; readonly pen: number; readonly name: string; readonly species: SpeciesId; readonly stars: 0 | 1 | 2 | 3; readonly guests: number; readonly lack: Lack }

/** Rows of it at the most, and guests under which nobody needs to be told. */
const ROWS = 3, LEAST = 3
export function largest<K extends string>(all: readonly Loss<K>[], says: Readonly<Record<K, (who: readonly string[]) => string>>): readonly Short[] {
  const by = new Map<K, Loss<K>[]>()
  for (const l of all) if (l.guests > 0.5) by.set(l.why, [...(by.get(l.why) ?? []), l])
  return [...by].map(([key, of]): Short => {
    const [worst] = of.sort((a, b) => b.guests - a.guests), who = of.flatMap((l) => l.who ?? []), to = of.flatMap((l) => l.to ?? [])
    return { key, says: says[key](who), guests: Math.round(of.reduce((n, l) => n + l.guests, 0)), ...(to.length ? { to } : {}), ...(worst!.tray ? { tray: worst!.tray } : {}), ...(worst!.species ? { species: worst!.species } : {}) }
  }).filter((s) => s.guests >= LEAST).sort((a, b) => b.guests - a.guests).slice(0, ROWS)
}

type PenRead = ParkReading['pens'][number]
/** What a pen would draw at three stars, or at as many as can be had yet, for each guest it draws now; and all of it where it draws nobody. `most`: the stars that can be had. */
export const mostStars = (park: FbPark): 1 | 2 | 3 => (!hasKeepers(park) ? 1 : park.round < STAR_ROUND.unspoilt ? 2 : 3)
export const crowdOf = (species: SpeciesId, nth: number): number => FB_SPECIES[species].crowd * NOVELTY[Math.min(nth, NOVELTY.length) - 1]!
export type PenLoss = 'broken' | 'path' | 'hungry' | 'works'
/** What the pen itself lacks, and the share of its guests now that this costs; `whole`: guests outright, of one that draws nobody. */
export function lacksOf(p: PenRead, most: 1 | 2 | 3): { readonly why: PenLoss; readonly share?: number; readonly whole?: number } | null {
  const up = (to: 1 | 2 | 3): number => STAR_SHARE[to] / STAR_SHARE[p.stars] - 1
  if (p.broken || !p.seen) return { why: p.broken ? 'broken' : 'path', whole: crowdOf(p.pen.species, p.nth) * FB_FENCE[p.pen.fence].view * STAR_SHARE[most] }
  if (p.lack === 'bowl') return { why: 'hungry', share: up(p.spoiledBy.length ? 2 : most) }
  return p.lack === 'eye' ? { why: 'works', share: up(3) } : null
}

const penTo = (id: number): string => `${id}`
interface More { readonly guests: number; readonly priceM: number }
const nexts = new WeakMap<FbPark, Map<SpeciesId, More | null>>()
/** One more of a kind on the gold the hand would show for it: the guests its sign says there. Null where it has no ground. */
function moreOf(park: FbPark, species: SpeciesId): More | null {
  let of = nexts.get(park)
  if (!of) nexts.set(park, (of = new Map()))
  let out = of.get(species)
  if (out === undefined) {
    const at = goodSpot(park, species), stood = at && act({ ...park, cashM: 1e6 }, { type: 'pen', species, corner: at.corner, turn: at.turn, fence: 'wire' })
    of.set(species, (out = stood?.ok ? { guests: drawsOf(stood.park) - drawsOf(park), priceM: stood.priceM } : null))
  }
  return out
}
/** One more animal: of the kinds he has the money for the one that brings most, or the cheapest while he has it for none. Where none fits, land is what is missing. */
function oneMore(park: FbPark, cashM: number): Loss<'kinds' | 'animals' | 'room'> | null {
  const had = (s: SpeciesId): number => park.pens.filter((p) => p.species === s).length, most = mostStars(park)
  // Those that could bring most first, so that the places of a few answer for all of them.
  const kinds = unlockedSpecies(park).map((s) => ({ s, most: crowdOf(s, had(s) + 1) * STAR_SHARE[most] })).sort((a, b) => b.most - a.most)
  let fits = false
  const best = (all: typeof kinds, paid: boolean): (More & { readonly s: SpeciesId }) | null => {
    let top: (More & { readonly s: SpeciesId }) | null = null
    for (const { s, most } of all) {
      if (top && top.guests >= most) break
      const m = moreOf(park, s)
      fits ||= m !== null
      if (m && m.guests > (top?.guests ?? 0) && (!paid || m.priceM <= cashM)) top = { ...m, s }
    }
    return top
  }
  const top = best(kinds.filter(({ s }) => animalPriceM(park, s) <= cashM), true) ?? best([...kinds].sort((a, b) => animalPriceM(park, a.s) - animalPriceM(park, b.s)).slice(0, 1), false)
  return top ? { why: had(top.s) ? 'animals' : 'kinds', who: animalName(top.s).toLowerCase(), guests: top.guests, tray: 'animals', species: top.s } : fits || !kinds[0] ? null : { why: 'room', guests: kinds[0].most, ...(saleSign(park) ? { tray: 'land' as const } : {}) }
}

export function shortZoo(run: Run): readonly Short[] {
  const { park } = run, most = mostStars(park), all: Loss<keyof typeof WHY_FEW>[] = []
  for (const p of reading(park).pens) {
    const { id, name } = p.pen, it = (why: keyof typeof WHY_FEW, guests: number): void => { all.push({ why, guests, who: name, to: penTo(id) }) }
    const no = lacksOf(p, most), s = sightsOf(park).find((x) => x.pen === id)
    if (no) it(no.why, no.whole ?? p.guests * no.share!)
    if (!s) continue
    const walk = walkTo(park, id), d = run.draw.get(id), word = Math.min(walk, d?.word ?? walk), { full, far, shut } = run.today.pens.get(id)?.gaveUp ?? { full: 0, far: 0, shut: 0 }
    it('far', s.guests * (1 - wordShare(walk)))
    if (full > far && full > shut) it('full', s.guests * (wordShare(walk) - wordShare(word)))
    // Word of it is still getting round: they come by themselves.
    if (d) it('news', s.guests * wordShare(word) * pull(run) * fameOf(run, id) - d.now)
  }
  const next = run.stage === 'closing' ? null : oneMore(park, cashOf(run)), stays = staysOn(run)
  if (next) all.push(next)
  if (stays < 1) all.push({ why: 'leaving', guests: drawsOf(park) * (1 - stays) })
  return largest(all, WHY_FEW)
}

/** Fewest stars first, and of as many whoever draws most: there a star more brings most. */
export const byStars = (all: readonly PenLine[]): readonly PenLine[] => [...all].sort((a, b) => a.stars - b.stars || b.guests - a.guests)
/** Guests a month a pen of the zoo draws: what the handbook says of its kind at so many stars, less what a long walk or a crowd costs it. */
export function guestsOf(run: Run, pen: number): number {
  const s = sightsOf(run.park).find((x) => x.pen === pen)
  return s ? Math.round(s.guests * wordShare(Math.min(walkTo(run.park, pen), run.draw.get(pen)?.word ?? 1))) : 0
}
export const pensZoo = (run: Run): readonly PenLine[] => byStars(reading(run.park).pens.map((p) => ({ to: penTo(p.pen.id), pen: p.pen.id, name: p.pen.name, species: p.pen.species, stars: p.stars, guests: guestsOf(run, p.pen.id), lack: p.lack })))
