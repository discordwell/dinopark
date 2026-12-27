/**
 * Which sentence one of the six has for the player today (R417), wherever he is gone to: on his lane, where he sits, or on his animal's card. The first of his animal is what R410 has him say of it; after that
 * what the player did for it and his own thread, turn about while there is something of both. One a day: gone to again he says the same. Where he has nothing new he says what is true of his animal, as before.
 * Of an animal that has not been two nights with him he says what he said as it was given to him, and no more (D316); but that it has been out everybody saw, and he may say that at once
 * (day-7: "'Bramble has been out. I count it twice a day now.' It KNOWS"; day-3b, after its night: "gave Bramble to Reyes: BEST so far").
 * What has been heard is the rules' (running/keeperTalk.ts), the words are talkWords.ts's and carerWords.ts's.
 */
import { bornCoat } from '../data/genes.ts'
import { ROSTER } from '../data/risk.ts'
import { cellOfSpot } from '../frontback/pieces.ts'
import { kinOf } from '../frontback/looksOver.ts'
import { cheb, penById, penEnds, type FbPark, type FbPen } from '../frontback/park.ts'
import { DAY_TICKS, hourAt } from '../running/clock.ts'
import { USUAL, hasHeard, heardOn, isUsual, type Heard, type Told, type Where } from '../running/keeperTalk.ts'
import type { Run } from '../running/state.ts'
import { aboutOf, aboutSays, carerSelf, carerTakes, type About, type Loosely } from './carerWords.ts'
import { AFTER, ANSWERS, NIGHTS, THREADS, VISIT, afterId, nextAfter, nextOf, nightsSince, type Deed, type Of } from './talkWords.ts'

/** What the player did: the words a sentence needs of it (his plate, or the name of the one that calls), and how many nights ago; Infinity: nobody knows any more. */
interface Did { readonly w: string; readonly nights: number }
export type Dids = Readonly<Partial<Record<Deed, Did>>>
/** One of his animals: where it stands, what is so of it, and how many nights it has been with him. */
export interface Stands { readonly on: Where; readonly pen: FbPen; readonly nights: number; readonly about: readonly { readonly what: About | Loosely; readonly when: string }[]; readonly did: Dids }
export interface Talk {
  readonly heard: readonly Heard[]
  readonly day: number
  readonly hour: number
  /** His animals, the first first. */
  readonly of: (who: number) => readonly Stands[]
  /** His line of himself (R410). */
  readonly self: (who: number) => string
  /** The island's night has been: whether it is long enough ago for this, who did not come back, and an animal of that one's that is here still. */
  readonly after?: { readonly speaks: boolean; readonly lost: readonly number[]; readonly theirs: (who: number) => string | null }
}
/** `told`: what is kept of it once it has been heard; null where there is nothing to keep. */
export interface Sentence { readonly who: string; readonly text: string; readonly told: Told | null }
/** An animal's card with what its keeper has to say today in place of what is always true. Where he is quiet, for his word on its fence stands in the notes, he stays so. */
export const withTalk = <C extends { readonly text: string }, V extends { readonly carer?: C }>(v: V, says: Sentence | null): V => (v.carer?.text && says ? { ...v, carer: { ...v.carer, text: says.text } } : v)

/** In which order what is so of an animal is spoken of. */
const FIRST: readonly (Deed | About | Loosely)[] = ['plate', 'home', 'out', 'held', 'lamps', 'page', 'egg', 'dress', 'painted', 'walk', 'moved', 'statue', 'loose', 'looser', 'film', 'class', 'calls']
/** Squares from its rail within which a plate is his to have read. */
const NEAR = 3
const isDeed = (line: string): line is Deed => line in ANSWERS[0]!
const ABOUTS: readonly string[] = ['out', 'held', 'lamps', 'statue', 'none', 'loose', 'looser'] satisfies readonly (About | Loosely)[]
const isAbout = (line: string): line is About | Loosely => ABOUTS.includes(line)

/** Nights from a day to this one. */
const ago = (day: number, since: number | undefined): number => (since === undefined ? Infinity : day - since)
/** How long an animal has been with whoever looks after it. */
export const nightsWith = (pen: Pick<FbPen, 'lately'>, day: number): number => ago(day, pen.lately?.carer)

/** What the player did for an animal that stands in a park, but for what only the zoo or the island knows (`more`). */
export function deedsOf(park: FbPark, pen: FbPen, on: Where, heard: readonly Heard[], day: number, more: Dids = {}): Dids {
  const front = penEnds(pen).front, who = pen.carer ?? -1, { look, lately } = pen
  const plate = park.decor?.findLast((d) => d.plate && (d.of ? d.of.pen === pen.id : front >= 0 && cheb(cellOfSpot(d.spot), front) <= NEAR))
  const b = kinOf(park).get(pen.id)?.map((id) => penById(park, id)).find((p) => p !== undefined), was = heard.findLast((h) => h.who === who && h.on === on && h.pen === pen.id)
  return {
    ...(plate?.plate ? { plate: { w: plate.plate, nights: ago(day, plate.plated) } } : {}), ...(pen.had?.some((h) => h.what === 'out') && hasHeard(heard, who, 'out') ? { home: { w: '', nights: Infinity } } : {}),
    ...(look && look.ground > 0 ? { dress: { w: '', nights: ago(day, lately?.look) } } : {}), ...(look?.walk ? { walk: { w: '', nights: ago(day, look.walk.day) } } : {}),
    ...(pen.coat !== undefined && pen.coat !== bornCoat(pen.genes) ? { painted: { w: '', nights: ago(day, lately?.coat) } } : {}),
    ...(was?.at !== undefined && was.at !== pen.corner ? { moved: { w: '', nights: ago(day, pen.stands) } } : {}), ...(b ? { calls: { w: b.name, nights: Math.min(ago(day, b.stands), ago(day, pen.stands)) } } : {}), ...more,
  }
}

/** The zoo's. */
export function zooTalk(run: Run): Talk {
  const { park } = run, { day } = park, heard = run.heard ?? []
  /** Whoever had its rail for a month has gone again. */
  const month = (kind: 'film' | 'class', pen: number): Dids => { const o = run.offered.findLast((x) => x.kind === kind && x.pen === pen && x.taken !== undefined && run.tick >= x.until && (kind === 'class' || x.nth === 0)); return o ? { [kind]: { w: '', nights: Math.floor((run.tick - o.until) / DAY_TICKS) + 1 } } : {} }
  return {
    heard, day, hour: hourAt(run.tick), self: (who) => carerSelf(who, park),
    of: (who) => park.pens.filter((p) => p.carer === who && !run.escape?.case.pens.includes(p.id)).map((pen) => ({
      on: 'zoo', pen, nights: nightsWith(pen, day), about: aboutOf(run, pen),
      // Printed with a morning's post, it has been read by then.
      did: deedsOf(park, pen, 'zoo', heard, day, { ...(run.page?.printed !== undefined && run.page.of?.pen === pen.id ? { page: { w: '', nights: day + 2 - run.page.printed } } : {}), ...month('film', pen.id), ...month('class', pen.id) }),
    })),
  }
}

/** The day on which Lindqvist's daughter is there, for its forenoon: the one after he has said that she is coming. */
export function visitOn(heard: readonly Heard[]): number | null {
  const said = heard.find((h) => h.who === VISIT.who && h.line === VISIT.says)
  return said === undefined || hasHeard(heard, VISIT.who, VISIT.came) ? null : Math.max(1, said.day + 1)
}
/** She is by the fence now. */
export const visitNow = ({ heard, day, hour, after }: Pick<Talk, 'heard' | 'day' | 'hour' | 'after'>): boolean => after === undefined && visitOn(heard) === day && hour >= 8 && hour < 12

const words = (who: number, s: Stands, line: string): string | null => {
  if (isDeed(line)) { const w = s.did[line]?.w ?? '', x: Of = { a: s.pen.name, b: w, w }; return ANSWERS[who]![line](x) }
  const about = s.about.find((x) => x.what === line)
  return about ? aboutSays(who, s.pen, about) : null
}

type Asked = { readonly on: Where; readonly pen: number }
/**
 * `at`: the animal whose card it is, or by which he stands; null: he was met on his way. Null: he has nothing new, and has said nothing today; an empty sentence: on this card he is quiet.
 *
 * One sentence a day is new. Where the player goes on to another of his animals he says there what is always true of it, and never on one day the same of two of them (a player on 221, who gave keepers to seven
 * in one sitting "for no reason but to hear them": "after a while Reyes and Marsh began to say the same thing about different animals"): then a line of himself, then the next he has, and when there is none left nothing.
 */
export function saysToday(t: Talk, who: number, at: Asked | null): Sentence | null {
  const name = ROSTER[who], own = t.of(who), find = (p: { readonly on?: Where; readonly pen?: number } | null | undefined): Stands | undefined => own.find((s) => s.on === p?.on && s.pen.id === p?.pen)
  const asked = find(at) ?? null, today = heardOn(t.heard, who, t.day), says = (text: string, told: Told | null): Sentence => ({ who: name!, text, told })
  if (name === undefined || (at && !asked)) return null
  const textOf = (line: string, s: Stands | undefined): string | null => {
    const bare = isUsual(line) ? line.slice(USUAL.length) : line, l = THREADS[who]!.find((x) => x.id === bare), late = AFTER.find((x) => afterId(x) === bare)
    if (bare === 'self') return t.self(who)
    if (bare === 'takes') return s ? carerTakes(who, s.pen) : null
    if (l) return l.a && !s ? null : l.says(s?.pen.name ?? '')
    if (late) { const a = late.of === undefined ? s?.pen.name : t.after?.theirs(late.of); return late.a && !a ? null : late.says(a ?? '') }
    return s ? words(who, s, bare) : null
  }
  // What he has said here today, or met on his way what was new of it.
  const said = asked ? today.find((h) => h.on === asked.on && h.pen === asked.pen.id) : today.findLast((h) => !isUsual(h.line)), again = said && textOf(said.line, find(said))
  if (typeof again === 'string') return says(again, null)
  // One that has only just come to him; after the night, one that was till then with somebody who did not come back: he says nothing.
  const comes = asked !== null && asked.nights < NIGHTS
  if (comes && t.after?.lost.some((w) => t.after!.theirs(w) === asked.pen.name)) return says('', null)
  const tells = (line: string, s: Stands | undefined): Sentence => says(textOf(line, s)!, { who, line, ...(s ? { pen: s.pen.id, on: s.on, at: s.pen.corner } : {}) })
  const usual = (): Sentence | null => {
    if (!asked) return null
    const said = today.map((h) => (isUsual(h.line) ? h.line.slice(USUAL.length) : h.line)), kind = [...(comes ? [...(asked.about.some((a) => a.what === 'out') ? ['out'] : []), 'takes'] : asked.about.map((a) => a.what)), ...(t.after ? [] : ['self'])].find((k) => !said.includes(k))
    return kind === undefined ? null : tells(USUAL + kind, asked)
  }
  const fresh = (): Sentence | null => (t.after && !t.after.speaks ? null : nextNew(t, who, asked, own.filter((s) => s.nights >= NIGHTS), tells))
  if (comes) return usual() ?? fresh() ?? says('', null)
  return (today.some((h) => !isUsual(h.line)) ? null : fresh()) ?? usual() ?? (asked ? fresh() ?? says('', null) : null)
}

/** The next that he has not said yet, of the animal he is `asked` at, or of any that he knows. */
function nextNew(t: Talk, who: number, asked: Stands | null, known: readonly Stands[], tells: (line: string, s: Stands | undefined) => Sentence): Sentence | null {
  const last = t.heard.findLast((h) => h.who === who && !isUsual(h.line)), here = asked ? (asked.nights >= NIGHTS ? asked : undefined) : known.find((s) => s.on === last?.on && s.pen.id === last?.pen) ?? known[0], with_ = asked ?? here
  // The first of his animal is what R410 has him say.
  if (here && !t.heard.some((h) => h.who === who && isAbout(h.line))) return tells(here.about[0]!.what, here)
  const isSo = (s: Stands, x: Deed | About | Loosely): boolean => (isDeed(x) ? (s.did[x]?.nights ?? -1) >= nightsSince(who, x) : s.about.some((a) => a.what === x))
  const deed = FIRST.flatMap((x) => { const s = hasHeard(t.heard, who, x) ? undefined : (asked ? (here ? [here] : []) : known).find((y) => isSo(y, x)); return s ? [{ x, s }] : [] })[0]
  const late = t.after && nextAfter(t.heard, who, with_ !== undefined, t.after.lost, t.after.theirs), next = t.after ? late && afterId(late) : nextOf(t.heard, who, with_?.nights ?? -1, t.day)?.id
  // While she stands beside him he does not say yet that she came.
  const visit = visitOn(t.heard), waits = !t.after && who === VISIT.who && next === VISIT.came && visit !== null && (visit > t.day || (visit === t.day && t.hour < 12))
  // Turn about; and after the night what they have to say of that goes first.
  const answered = t.after ? !last?.line.startsWith('after.') : last !== undefined && last.line !== 'none' && (isDeed(last.line) || isAbout(last.line))
  if (deed && (next === undefined || waits || !answered)) return tells(deed.x, deed.s)
  return next === undefined || waits ? null : tells(next, with_)
}

/** What he says who is pressed: by his animal what he says there, and where he is quiet there what he has said today. */
export const saysMet = (t: Talk, who: number, by: Asked | null): Sentence | null => { const there = by && saysToday(t, who, by); return there?.text ? there : saysToday(t, who, null) }
