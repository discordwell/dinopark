/**
 * Why not more guests come, by the rules' own numbers: what each thing that is wrong costs in guests a month, the largest first, and where a press on it leads. Two of five new people asked
 * the Guests window and had "Daisy is new" and "434 rooms, only 282 guests want to come" (a54, a56, e12 of the fifteen jobs, 2026-12-29). And his pens by their stars, which one of them looked
 * for all over. Here what the zoo has of it; the island's own is core/areas/whyFew.ts.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { FB_FENCE, FB_SPECIES, NOVELTY, STAR_SHARE } from '../data/frontBack.ts'
import { reading } from '../frontback/hand.ts'
import type { FbPark } from '../frontback/park.ts'
import { act } from '../frontback/actions.ts'
import { penOptions, unlockedSpecies } from '../frontback/players.ts'
import { STAR_ROUND, type Lack, type ParkReading } from '../frontback/rules.ts'
import { fameOf, pull, staysOn } from '../running/guests.ts'
import { drawsOf, sightsOf, walkTo, wordShare } from '../running/sights.ts'
import type { Run } from '../running/state.ts'
import { saleSign } from './fbView.ts'
import { WHY_FEW } from './whyWords.ts'

/** One thing that keeps guests away. `who`: the names of those it is about; `to`: what the game goes to at a press, `tray`: the sign it opens. */
export interface Loss<K extends string = string> { readonly why: K; readonly guests: number; readonly who?: string; readonly to?: string; readonly tray?: 'animals' | 'houses' | 'land' }
/** The same as a row of the window: one for each reason, however many it is about. */
/** `to`: every one of those it is about, the worst first. */
export interface Short { readonly key: string; readonly says: string; readonly guests: number; readonly to?: readonly string[]; readonly tray?: 'animals' | 'houses' | 'land' }
/** One pen in the list of them. */
export interface PenLine { readonly to: string; readonly pen: number; readonly name: string; readonly species: SpeciesId; readonly stars: 0 | 1 | 2 | 3; readonly guests: number; readonly lack: Lack }

/** Rows of it at the most, and guests under which nobody needs to be told. */
const ROWS = 3, LEAST = 3
export function largest<K extends string>(all: readonly Loss<K>[], says: Readonly<Record<K, (who: readonly string[]) => string>>): readonly Short[] {
  const by = new Map<K, Loss<K>[]>()
  for (const l of all) if (l.guests > 0.5) by.set(l.why, [...(by.get(l.why) ?? []), l])
  return [...by].map(([key, of]): Short => {
    const [worst] = of.sort((a, b) => b.guests - a.guests), who = of.flatMap((l) => l.who ?? []), to = of.flatMap((l) => l.to ?? [])
    return { key, says: says[key](who), guests: Math.round(of.reduce((n, l) => n + l.guests, 0)), ...(to.length ? { to } : {}), ...(worst!.tray ? { tray: worst!.tray } : {}) }
  }).filter((s) => s.guests >= LEAST).sort((a, b) => b.guests - a.guests).slice(0, ROWS)
}

type PenRead = ParkReading['pens'][number]
/** What a pen would draw at three stars, or at as many as can be had yet, for each guest it draws now; and all of it where it draws nobody. `most`: the stars that can be had. */
export const mostStars = (round: number): 1 | 2 | 3 => (round < STAR_ROUND.kept ? 1 : round < STAR_ROUND.unspoilt ? 2 : 3)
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
/** Places tried for a kind. */
const TRIES = 12
const nexts = new WeakMap<FbPark, Loss<'kinds' | 'animals' | 'room'> | null>()
/** One more animal, of the kind and at the place that bring most on the ground he has, whatever it costs: what the hand would promise there. Where none fits, land is what is missing. Worked out once for a park. */
function oneMore(park: FbPark): Loss<'kinds' | 'animals' | 'room'> | null {
  let out = nexts.get(park)
  if (out !== undefined) return out
  const rich = { ...park, cashM: 1e6 }, now = drawsOf(park), had = (s: SpeciesId): number => park.pens.filter((p) => p.species === s).length, most = mostStars(park.round)
  // Those that could bring most first, so that a few places answer for all of them.
  const kinds = unlockedSpecies(park).map((s) => ({ s, nth: had(s) + 1, guests: crowdOf(s, had(s) + 1) * STAR_SHARE[most] })).sort((a, b) => b.guests - a.guests)
  let top: { readonly nth: number; readonly guests: number } | null = null, fits = false
  for (const { s, nth, guests } of kinds) {
    if (top && top.guests >= guests) break
    for (const a of penOptions(rich, [s], () => 'wire', TRIES)) { const o = act(rich, a), gain = o.ok ? drawsOf(o.park) - now : 0; fits ||= o.ok; if (gain > (top?.guests ?? 0)) top = { nth, guests: gain } }
  }
  out = top ? { why: top.nth > 1 ? 'animals' : 'kinds', guests: top.guests, tray: 'animals' } : fits || !kinds[0] ? null : { why: 'room', guests: kinds[0].guests, ...(saleSign(park) ? { tray: 'land' as const } : {}) }
  nexts.set(park, out)
  return out
}

export function shortZoo(run: Run): readonly Short[] {
  const { park } = run, most = mostStars(park.round), all: Loss<keyof typeof WHY_FEW>[] = []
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
  const next = run.stage === 'closing' ? null : oneMore(park), stays = staysOn(run)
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
