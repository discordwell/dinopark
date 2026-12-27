/**
 * Which sentence one of the six has for the player today (R417), wherever he is gone to: on his lane, where he sits, or on his animal's card. The first ever is what R410 has him say of his animal; after that
 * what the player did for it and his own thread, turn about while there is something of both. One a day: gone to again he says the same. Where he has nothing new he says what is true of his animal, as before.
 * What has been heard is the rules' (running/keeperTalk.ts), the words are talkWords.ts's and carerWords.ts's.
 */
import { bornCoat } from '../data/genes.ts'
import { ROSTER } from '../data/risk.ts'
import { cellOfSpot } from '../frontback/pieces.ts'
import { kinOf } from '../frontback/looksOver.ts'
import { cheb, penById, penEnds, type FbPark, type FbPen } from '../frontback/park.ts'
import { hourAt } from '../running/clock.ts'
import { hasHeard, heardOn, type Heard, type Told, type Where } from '../running/keeperTalk.ts'
import type { Run } from '../running/state.ts'
import { aboutOf, aboutSays, type About } from './carerWords.ts'
import { AFTER, ANSWERS, THREADS, VISIT, afterId, nextAfter, nextOf, type Deed, type Of } from './talkWords.ts'

/** One of his animals: where it stands, and what is so of it. */
export interface Stands { readonly on: Where; readonly pen: FbPen; readonly about: readonly { readonly what: About; readonly when: string }[]; readonly did: Readonly<Partial<Record<Deed, string>>> }
export interface Talk {
  readonly heard: readonly Heard[]
  readonly day: number
  readonly hour: number
  /** His animals, the first first. */
  readonly of: (who: number) => readonly Stands[]
  /** The island's night has been: whether it is long enough ago for this, who did not come back, and an animal of that one's that is here still. */
  readonly after?: { readonly speaks: boolean; readonly lost: readonly number[]; readonly theirs: (who: number) => string | null }
}
/** `told`: what is kept of it once it has been heard; null where it has been already. */
export interface Sentence { readonly who: string; readonly text: string; readonly told: Told | null }
/** An animal's card with what its keeper has to say today in place of what is always true. Where he is quiet, for his word on its fence stands in the notes, he stays so. */
export const withTalk = <C extends { readonly text: string }, V extends { readonly carer?: C }>(v: V, says: Sentence | null): V => (v.carer?.text && says ? { ...v, carer: { ...v.carer, text: says.text } } : v)

/** In which order what is so of an animal is spoken of. */
const FIRST: readonly (Deed | About)[] = ['plate', 'home', 'out', 'held', 'lamps', 'page', 'egg', 'dress', 'painted', 'walk', 'moved', 'statue', 'film', 'class', 'calls']
/** Squares from its rail within which a plate is his to have read. */
const NEAR = 3
const isDeed = (line: string): line is Deed => line in ANSWERS[0]!
const isAbout = (line: string): line is About => ['out', 'held', 'lamps', 'statue', 'none'].includes(line)

/** What the player did for an animal that stands in a park, but for what only the island knows (`more`). The words are what a sentence needs: his plate, or the name of the one that calls. */
export function deedsOf(park: FbPark, pen: FbPen, on: Where, heard: readonly Heard[], more: Readonly<Partial<Record<Deed, string>>> = {}): Stands['did'] {
  const front = penEnds(pen).front, who = pen.carer ?? -1
  const plate = park.decor?.findLast((d) => d.plate && (d.of ? d.of.pen === pen.id : front >= 0 && cheb(cellOfSpot(d.spot), front) <= NEAR))?.plate
  const b = kinOf(park).get(pen.id)?.map((id) => penById(park, id)?.name).find((n) => n !== undefined), was = heard.findLast((h) => h.who === who && h.on === on && h.pen === pen.id)
  return {
    ...(plate ? { plate } : {}), ...(pen.had?.some((h) => h.what === 'out') && hasHeard(heard, who, 'out') ? { home: '' } : {}),
    ...(pen.look && pen.look.ground > 0 ? { dress: '' } : {}), ...(pen.look?.walk ? { walk: '' } : {}), ...(pen.coat !== undefined && pen.coat !== bornCoat(pen.genes) ? { painted: '' } : {}),
    ...(was?.at !== undefined && was.at !== pen.corner ? { moved: '' } : {}), ...(b ? { calls: b } : {}), ...more,
  }
}

/** The zoo's. */
export function zooTalk(run: Run): Talk {
  const { park } = run, heard = run.heard ?? [], month = (kind: 'film' | 'class', pen: number): boolean => run.offered.some((o) => o.kind === kind && o.pen === pen && o.taken !== undefined && run.tick >= o.until && (kind === 'class' || o.nth === 0))
  return {
    heard, day: park.day, hour: hourAt(run.tick),
    of: (who) => park.pens.filter((p) => p.carer === who && !run.escape?.case.pens.includes(p.id)).map((pen) => ({
      on: 'zoo', pen, about: aboutOf(run, pen),
      did: deedsOf(park, pen, 'zoo', heard, { ...(run.page?.printed !== undefined && run.page.of?.pen === pen.id ? { page: '' } : {}), ...(month('film', pen.id) ? { film: '' } : {}), ...(month('class', pen.id) ? { class: '' } : {}) }),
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
  if (isDeed(line)) { const w = s.did[line], x: Of = { a: s.pen.name, b: w ?? '', w: w ?? '' }; return ANSWERS[who]![line](x) }
  const about = isAbout(line) ? s.about.find((x) => x.what === line) : undefined
  return about ? aboutSays(who, s.pen, about) : null
}

/** `at`: the animal whose card it is, or by which he stands; null: he was met on his way, or where he sits. Null: he has nothing new, and has said nothing today. */
export function saysToday(t: Talk, who: number, at: { readonly on: Where; readonly pen: number } | null): Sentence | null {
  const name = ROSTER[who], own = t.of(who)
  if (name === undefined || (at && !own.some((s) => s.on === at.on && s.pen.id === at.pen))) return null
  const here = own.find((s) => s.on === at?.on && s.pen.id === at.pen) ?? own[0], thread = THREADS[who]!
  // His thread goes on with the animal it began with.
  const began = t.heard.find((h) => h.who === who && h.pen !== undefined && thread.some((l) => l.id === h.line)), with_ = own.find((s) => s.on === began?.on && s.pen.id === began?.pen) ?? here
  const says = (text: string, told: Told | null): Sentence => ({ who: name, text, told })
  const lineOf = (line: string): string | null => {
    const l = thread.find((x) => x.id === line), late = AFTER.find((x) => afterId(x) === line)
    if (l) return l.a && !with_ ? null : l.says(with_?.pen.name ?? '')
    if (late) { const a = late.of === undefined ? with_?.pen.name : t.after?.theirs(late.of); return late.a && !a ? null : late.says(a ?? '') }
    return null
  }
  const today = heardOn(t.heard, who, t.day)
  if (today) {
    const of = own.find((s) => s.on === today.on && s.pen.id === today.pen)
    // On another animal's card what he said of this one would be out of place.
    const text = isDeed(today.line) || isAbout(today.line) ? (of && (!at || of === here) ? words(who, of, today.line) : null) : lineOf(today.line)
    return text === null ? null : says(text, null)
  }
  if (t.after && !t.after.speaks) return null
  const told = (line: string, s: Stands | undefined): Told => ({ who, line, ...(s ? { pen: s.pen.id, on: s.on, at: s.pen.corner } : {}) })
  const last = t.heard.findLast((h) => h.who === who)
  // The first ever is of his animal: what R410 has him say.
  if (!last && here) { const about = here.about[0]!; return says(aboutSays(who, here.pen, about), told(about.what, here)) }
  // Of the animal he is asked at; met on his way, of any of his.
  const among = at ? (here ? [here] : []) : own, isSo = (s: Stands, x: Deed | About): boolean => (isDeed(x) ? x in s.did : s.about.some((a) => a.what === x))
  const deed = FIRST.flatMap((x) => { const s = hasHeard(t.heard, who, x) ? undefined : among.find((y) => isSo(y, x)); return s ? [{ x, s }] : [] })[0]
  const late = t.after && nextAfter(t.heard, who, with_ !== undefined, t.after.lost, t.after.theirs), next = t.after ? late && afterId(late) : nextOf(t.heard, who, with_ !== undefined)?.id
  // While she stands beside him he does not say yet that she came.
  const waits = !t.after && who === VISIT.who && next === VISIT.came && !(visitOn(t.heard)! < t.day || (visitOn(t.heard) === t.day && t.hour >= 12))
  const answered = last !== undefined && last.line !== 'none' && (isDeed(last.line) || isAbout(last.line))
  if (deed && (next === undefined || waits || !answered)) return says(words(who, deed.s, deed.x)!, told(deed.x, deed.s))
  return next === undefined || waits ? null : says(lineOf(next)!, told(next, with_))
}
