/**
 * Would he go further (R406)? An ask met before its own date has a second half: its party says what it would come to see by then, for more
 * than it pays now, or for less if it is not there. The money now stays the answer of whoever says nothing; the next letter
 * comes as soon either way. notes/design/round-15/further.md says what each party would like, and why.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { ROUNDS, type PartyId } from '../data/frontBack.ts'
import { FURTHER, RUN_ROUNDS } from '../data/running.ts'
import { attentionOrder } from '../frontback/attention.ts'
import { reading } from '../frontback/hand.ts'
import { kinOf } from '../frontback/looksOver.ts'
import { penById, type FbPark, type FbPen } from '../frontback/park.ts'
import { hasCome } from '../frontback/pieces.ts'
import { fitsAnywhere, unlockedSpecies } from '../frontback/players.ts'
import { readingOf } from '../frontback/rides.ts'
import { closeKinds, railOf } from '../frontback/scenery.ts'
import { tell, type Further, type Run, type Want } from './state.ts'

/** What an animal wants at its rail: they bring it up to the people, too. */
export const COMFORTS = ['pool', 'shade', 'post'] as const
const comfortsOf = (park: FbPark, pen: FbPen): number => { const near = closeKinds(park, pen); return COMFORTS.filter((k) => near.includes(k)).length }

/** The kinds people see here. */
const kindsSeen = (park: FbPark): ReadonlySet<SpeciesId> => new Set(reading(park).pens.filter((p) => p.stars > 0).map((p) => p.pen.species))
/** The kinds one ride shows. */
export const kindsFrom = (park: FbPark, ride: number): number => new Set(readingOf(park, ride)?.marks.flatMap((m) => (m.mark === 'sight' && m.thing.species ? [m.thing.species] : [])) ?? []).size
const ridesOf = (park: FbPark): readonly number[] => [...(park.lines ?? []).filter((l) => l.open), ...(park.coasters ?? []).filter((c) => c.open !== undefined)].map((r) => r.id)
const bestRide = (park: FbPark): number => Math.max(0, ...ridesOf(park).map((id) => kindsFrom(park, id)))
/** The most who were ever here at one moment. */
const mostInside = (run: Run): number => Math.max(run.today.most ?? 0, ...run.past.map((d) => d.most ?? 0))

/** How much of it is there now, and how much it is; `park`: as it would be. */
export function shows(run: Pick<Run, 'park' | 'today'>, want: Want, park: FbPark = run.park): { readonly has: number; readonly of: number } {
  switch (want.kind) {
    case 'kinds': return { has: kindsSeen(park).size, of: want.n }
    case 'close': return { has: Math.max(0, ...park.pens.map((p) => comfortsOf(park, p))), of: COMFORTS.length }
    case 'each': return { has: park.pens.filter((p) => comfortsOf(park, p) === COMFORTS.length).length, of: Math.max(1, park.pens.length) }
    case 'kin': return { has: kinOf(park).has(want.pen) ? 1 : 0, of: 1 }
    case 'ride': return { has: bestRide(park), of: want.n }
    case 'inside': return { has: run.today.most ?? 0, of: want.n }
  }
}
export const isThere = (run: Pick<Run, 'park' | 'today'>, want: Want): boolean => { const { has, of } = shows(run, want); return has >= of }
/** The party he has asked to come, till it has been. */
export const onItsWay = (run: Pick<Run, 'further'>): Further | null => (run.further?.goes && run.further.shown === undefined ? run.further : null)
/** What it would see at this pen and is not there yet, while it is a pen's front that it comes for. */
export function missingAt(run: Pick<Run, 'park' | 'today' | 'further'>, pen: FbPen): readonly (typeof COMFORTS)[number][] {
  const f = onItsWay(run)
  if (!f || (f.want.kind !== 'each' && f.want.kind !== 'close') || isThere(run, f.want)) return []
  const near = closeKinds(run.park, pen)
  return COMFORTS.filter((k) => !near.includes(k))
}
/** The pen where something of it is missing, nearest to a point of the ground; where one pen will do, the one that lacks least. */
export function lacksNearest(run: Pick<Run, 'park' | 'today' | 'further'>, at: { readonly x: number; readonly z: number }): FbPen | undefined {
  const one = run.further?.want.kind === 'close', off = (p: FbPen): number => { const r = railOf(p), x = r.x - at.x, z = r.z - at.z; return x * x + z * z }
  return run.park.pens.map((p) => ({ p, n: missingAt(run, p).length, off: off(p) })).filter((x) => x.n > 0).sort((a, b) => (one ? a.n - b.n : 0) || a.off - b.off)[0]?.p
}
/** A party would come to see more kinds of animal than there are here yet, whether he has asked them to come or not. */
export const asksKind = (run: Pick<Run, 'park' | 'today' | 'further'>): boolean => run.further?.want.kind === 'kinds' && run.further.shown === undefined && !isThere(run, run.further.want)

/** The one of his that he has done most with, of those that are alone of their kind and whose like would find ground here. */
function alone(park: FbPark): FbPen | undefined {
  const fits = new Map<SpeciesId, boolean>(), room = (s: SpeciesId): boolean => { if (!fits.has(s)) fits.set(s, fitsAnywhere(park, s, false)); return fits.get(s)! }
  return attentionOrder(park).flatMap((a) => penById(park, a.pen) ?? []).find((p) => park.pens.every((q) => q === p || q.species !== p.species) && room(p.species))
}

/** What each party would like, the first first: what he has not got yet, and could have. */
const WISHES: Readonly<Partial<Record<PartyId, (run: Run) => readonly Want[]>>> = {
  founders({ park }) {
    const all = unlockedSpecies(park), missing = all.filter((s) => !park.pens.some((p) => p.species === s))
    return [...(missing.length && missing.every((s) => fitsAnywhere(park, s, false)) ? [{ kind: 'kinds', n: all.length } as const] : []), { kind: 'close' }]
  },
  welfare({ park }) {
    const lonely = alone(park)
    return [{ kind: 'each' }, ...(lonely ? [{ kind: 'kin', pen: lonely.id } as const] : [])]
  },
  investors(run) {
    const { park } = run, n = Math.max(2, bestRide(park) + 1), most = mostInside(run)
    return [...(kindsSeen(park).size >= n ? [{ kind: 'ride', n } as const] : []), ...(most > 0 ? [{ kind: 'inside', n: Math.round((most * FURTHER.inside.times) / 10) * 10 } as const] : [])]
  },
}
const could = (park: FbPark, want: Want): boolean => (want.kind !== 'close' && want.kind !== 'each') || COMFORTS.every((k) => hasCome(park, k))
/** All that the party of the round would like and he has not got, the first first. */
export const wishesOf = (run: Run): readonly Want[] => (WISHES[ROUNDS[run.park.round]?.partyId as PartyId]?.(run) ?? []).filter((w) => could(run.park, w) && !isThere(run, w))

/** What the party whose ask has just been met would come to see, the first of its wishes; null on the letter's own day, and where it has none. */
export function furtherFor(run: Run, want: Want | undefined = wishesOf(run)[0]): Further | null {
  const { park } = run, spec = ROUNDS[park.round]
  if (!spec || park.bridged || park.late || park.day + 1 >= park.deadline) return null
  const terms = FURTHER.pays[spec.partyId]
  if (!want || !terms) return null
  const nowM = RUN_ROUNDS[park.round]!.grantM * park.grantShare
  return { round: park.round, by: park.deadline, want, nowM, moreM: Math.round(nowM * (FURTHER.wish[want.kind] ?? terms.more)), elseM: Math.round(nowM * terms.less), goes: false }
}

/** He asks them to come, or takes the money after all: until the next post, which brings it. */
export function answerFurther(run: Run, go: boolean): boolean {
  const { further } = run
  if (!further || further.goes === go || run.letterAt === null || run.stage !== 'rounds' || further.round !== run.park.round) return false
  run.further = { ...further, goes: go }
  return true
}
/** The end of the letter's own month: they have been round. */
export function theyLook(run: Run): void {
  const { further } = run
  if (!further?.goes || further.shown !== undefined || run.park.day + 1 < further.by) return
  run.further = { ...further, shown: isThere(run, further.want) }
  tell(run, { kind: 'further', further: run.further })
}
/** What they pay for it, a while after (RUN_WHEN.party); and then it is over. Null while there is nothing to pay. */
export function furtherPays(run: Run): { readonly round: number; readonly m: number; readonly again: Further } | null {
  const { further } = run
  if (further?.shown === undefined) return null
  run.further = undefined
  return { round: further.round, m: further.shown ? further.moreM : further.elseM, again: further }
}
