/**
 * The island as the zoo's own panels read it (R272), pure: the letter as the strip, the nights as the calendar's bars, the
 * one line under it, the THREAT needle over every area, and an animal's card. The words are areasWords.ts's.
 */
import type { HeartId } from '../../core/data/areas.ts'
import { ISLE_ESCAPE, LETTERS, MOVE_IN, areaSpec, type GreatKey } from '../../core/data/areas.ts'
import { TOWER } from '../../core/data/frontBack.ts'
import { bornCoat, type Genes } from '../../core/data/genes.ts'
import { headsOn, livingIn, looseBy, namelessIn } from '../../core/areas/roamers.ts'
import { looseSays } from '../../core/view/carerWords.ts'
import { RUN_ESCAPE } from '../../core/data/running.ts'
import { carersHere } from '../../core/areas/carers.ts'
import { crateSellsM, tryAct } from '../../core/areas/acts.ts'
import { breedOf, kinOf } from '../../core/areas/bred.ts'
import { fenceM } from '../../core/areas/empty.ts'
import { restsNow } from '../../core/areas/hatchery.ts'
import { hasHeldIn, nextOut, restOn, roadTo, talkOf, thenOut, threatOn, type Goes } from '../../core/areas/escapes.ts'
import { ownDayNow, staying } from '../../core/areas/ownDay.ts'
import { partyOn } from '../../core/areas/parties.ts'
import { readIsle, type AreaReading, type IsleReading } from '../../core/areas/reading.ts'
import { PARTY_FROM, PARTY_HAS, PARTY_QUIET } from '../../core/view/partyWords.ts'
import { partyMark, partyRow } from './partyView.ts'
import { comingTo, walkOf, type IsleRun } from '../../core/areas/run.ts'
import { DAY_TICKS, hourAt } from '../../core/running/clock.ts'
import { areaOf, letterNow, type Area, type Isle } from '../../core/areas/state.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { gateSigns, mendOrder } from '../../core/frontback/view.ts'
import { furnished } from '../../core/frontback/furnish.ts'
import { isleDay } from '../../core/frontback/moments.ts'
import { penById, penEnds, xOf, yOf } from '../../core/frontback/park.ts'
import { restlessAll, untried } from '../../core/running/escapes.ts'
import { animalView, keeperOn, wellOf, type AnimalView, type CalendarDay, type Doing, type Why } from '../../core/view/runView.ts'
/** For so many days an animal's card tells of the big night. */
const NIGHT_NOTE = 8
import { HELD_AT, HELD_TODAY, PEN_SAYS, TALK_OF, THREAT_SAYS, THREAT_THEN, WHY_LINE, clockText } from '../../core/view/runWords.ts'
import type { Party as Paper } from '../../assets/looks/brochure/ui/letters.ts'
import { sealOf, type Sender, type Strip } from '../running/hud.ts'
import { BREED_QUOTE } from './breedWords.ts'
import { parentSays } from './broodWords.ts'
import { ANIMAL_NOTE, HELD_BY, KEPT_AWAY, KIND_SEEN, LETTER_FROM, LETTER_SAYS, LOOSE_SAYS, SAFER, STRIP, THREAT_NEXT, THREAT_WARNS, WANT_LESS, type SafetyIs } from './areasWords.ts'

const PAPER: Readonly<Record<(typeof LETTERS)[number]['id'], Paper>> = { council: 'founders', tourism: 'tourism', paper: 'welfare', television: 'founders', investors: 'investors', airline: 'underwriters', cruise: 'ministry', record: 'investors' }
export const senderOf = (id: (typeof LETTERS)[number]['id']): Sender => ({ paper: PAPER[id], mark: sealOf(id), from: LETTER_FROM[id], says: LETTER_SAYS[id] })

export interface IsleAsk { readonly party: 'founders'; readonly ask: number; readonly byDay: number }
export function askOf(isle: Isle): { readonly strip: Strip; readonly ask: IsleAsk | null } {
  const l = letterNow(isle)
  // With no letter that counts guests it is whoever else has written; and with nobody, that the day is his.
  const p = l ? undefined : isle.party, row = p && partyRow(isle), house = p?.said?.startsWith('great:') ? (p.said.slice(6) as GreatKey) : null
  if (row) return { strip: { paper: house ? PAPER[house] : 'tourism', mark: sealOf(house ?? 'council'), from: row.from, says: row.text.replace(/, by day \d+$/, ''), counts: STRIP.counts, byDay: p.by }, ask: null }
  if (!l) return { strip: { paper: 'founders', mark: sealOf('council'), from: STRIP.done, says: LETTERS[isle.letter.open] && !isle.letter.waits ? STRIP.waitsSays : STRIP.doneSays, counts: STRIP.counts, byDay: null }, ask: null }
  // On a day of his own there are more here than it asks for, and they go home at night: 609 of 500 stood there all day, and nobody said why it did not count (day-3b, D324).
  const guests = ownDayNow(isle) && isle.guests >= l.ask && staying(isle) < l.ask
  return { strip: { ...senderOf(l.id), ...(guests ? { says: STRIP.homeTonight } : {}), counts: STRIP.counts, byDay: isle.letter.by }, ask: { party: 'founders', ask: l.ask, byDay: isle.letter.by } }
}

/** The strip before anybody has written: who came (R421). */
export const cameStrip = (isle: Isle): Strip => ({ paper: 'founders', mark: sealOf('council'), from: STRIP.done, says: STRIP.cameSays(isle.crates.length), counts: STRIP.counts, byDay: null })

/** The nights gone by as bars of who slept here, today's so far with what the next planes would make it, and the letter's date. */
export function calendarOf(r: IsleRun, behind = 3, ahead = 3): CalendarDay[] {
  const { isle } = r, today = isle.day + 1, days = behind + ahead + 1, due = letterNow(isle) ? isle.letter.by : null
  const from = Math.max(1, due !== null && due > today + ahead ? Math.min(today - 1, due - days + 1) : today - behind)
  return Array.from({ length: days }, (_, i): CalendarDay => {
    const day = from + i, met = isle.letter.decided.find((d) => d.day === day)
    return {
      day, guests: day === today ? isle.guests : isle.nights.find((n) => n.day === day)?.beds ?? null, expected: day === today ? comingTo(r) : null,
      stamp: met ? { party: met.id, met: met.how !== 'missed' } : null, opens: null, due: day === due ? LETTERS[isle.letter.open]!.id : null, asked: partyMark(isle, day),
    }
  })
}

/** Guests fewer than wanted to come at dawn, past which it is said why. */
const FEWER = 5
/** And the share of them. */
const MANY_FEWER = 0.08
/** Why fewer want to come than this morning, where one thing is at least half of it; null otherwise. */
export function fewerOf(was: IsleReading, now: IsleReading): string | null {
  const n = was.wanted - now.wanted
  if (n < FEWER) return null
  const whys: { readonly lost: number; readonly why: keyof typeof WANT_LESS; readonly name: string }[] = []
  for (const a of was.areas) {
    const b = now.areas.find((q) => q.area.id === a.area.id), name = areaSpec(a.area.id).name
    if (!b) continue
    const share = b.comfort * b.road
    whys.push({ why: 'young', name, lost: ((a.brood?.wanted ?? 0) - (b.brood?.wanted ?? 0)) * share }, { why: 'rating', name, lost: (a.comfort - b.comfort) * (a.wanted / a.comfort) })
    for (const p of a.pens) {
      const q = b.pens.find((o) => o.pen === p.pen), who = penById(a.area.site, p.pen)?.name ?? ''
      whys.push({ why: !q ? 'gone' : q.lack === 'bowl' && p.lack !== 'bowl' ? 'hungry' : 'worse', name: who, lost: (p.guests - (q?.guests ?? 0)) * share })
    }
  }
  const most = whys.sort((p, q) => q.lost - p.lost)[0]
  return most && most.lost >= n / 2 ? WANT_LESS[most.why](Math.round(n), most.name) : null
}

/**
 * Better or worse than last night, and what holds the rest back. That an area is too safe to be a thrill (the owner's band, 3
 * to 7) is said on the day it comes to be so, kept in `safe`, and not while people talk of somebody hurt: it stood for a week
 * over a landing two had been carried from (isle-1, isle-3).
 */
export function whyOf(r: IsleRun, safe: Map<HeartId, number> = new Map()): Why {
  const { isle } = r, was = isle.nights.at(-1), more = was ? isle.guests - was.beds : 0
  const talk = talkOf(isle, r.tick) - 1, read = readIsle(isle), quiet = partyOn(isle)
  // The area whose safety keeps the most guests away, where it keeps away enough to say so.
  const hurt = talk < 0
  // Past the middle of the scale it is safety that keeps them away, before it the want of it (KEPT_AWAY).
  const dull = (a: AreaReading): boolean => a.rating >= 5 && a.comfort < 1
  for (const a of read.areas) if (!dull(a)) safe.delete(a.area.id)
  const kept = read.areas.map((a) => ({ a, lost: (a.wanted / a.comfort) * (1 - a.comfort) })).filter(({ a, lost }) => {
    if (lost < 6 || !dull(a)) return lost >= 6
    if (hurt) return false
    if (!safe.has(a.area.id)) safe.set(a.area.id, isle.day)
    return safe.get(a.area.id) === isle.day
  }).sort((p, q) => q.lost - p.lost)[0]
  return {
    ahead: Math.abs(more) >= 2 ? more : null, pen: null, kind: null,
    text: quiet?.kind === 'quiet' ? PARTY_QUIET(PARTY_FROM(quiet), quiet.most!, Math.round(read.guests)) : (talk < -0.01 || talk > 0.04) && isle.talk?.name ? (talk < 0 ? (_: string) => TALK_OF(isle.talk!) : WHY_LINE.calm)(isle.talk.name)
      // While rooms or seats hold them back that comes first, unless a good part of them have gone.
      : (read.heldBy === 'wanted' || readIsle(r.began).wanted - read.wanted > read.wanted * MANY_FEWER ? fewerOf(readIsle(r.began), read) : null)
        ?? (read.heldBy === 'wanted' && kept ? KEPT_AWAY(areaSpec(kept.a.area.id).name, Math.round(kept.lost), kept.a.rating) : HELD_BY(read)),
  }
}

/** One of the heads over an area on the whole island: an animal of the player's to be found there (`pen`), or so many of a kind. */
export interface Head { readonly species: SpeciesId | 'pteranodon'; readonly coat: string | undefined; readonly genes?: Genes | undefined; readonly name: string; readonly pen: number | null; readonly n: number }
/** The most heads over one area, each an animal by itself; with more, one for each kind. */
const HEADS = 7
/** Everything that lives in an area: those bought and hatched as well as those from the zoo, what flies, and the herds on its ranges. */
export function headsOf(a: Area): Head[] {
  const pens = livingIn(a).map((p): Head => ({ species: p.species, coat: p.coat, genes: p.genes, name: p.name, pen: p.id, n: 1 }))
  const kinds = [...new Set(pens.map((p) => p.species))].map((k) => { const of = pens.filter((p) => p.species === k); return of.length === 1 ? of[0]! : { ...of[0]!, name: of.map((p) => p.name).join(', '), pen: null, n: of.length } })
  const herds = a.ranges.flatMap((r) => (['prey', 'pack'] as const).flatMap((what): Head[] => { const h = r[what], n = namelessIn(r, what); return h && n > 0 ? [{ species: h.kind, coat: undefined, name: '', pen: null, n }] : [] }))
  const flyers = a.sky?.flyers ?? []
  return [...(pens.length > HEADS ? kinds : pens), ...(flyers.length ? [{ species: 'pteranodon' as const, coat: flyers[0]!.coat, name: flyers.map((f) => f.name).join(', '), pen: null, n: flyers.length }] : []), ...herds]
}

/** `warns`: whoever looks after the animal, aloud, once it is about to begin (R332); null while nothing is. `why` is the reason and the cure in one word, for what is said again. */
export interface IsleThreat {
  readonly needle: number; readonly at: { readonly area: HeartId; readonly pen: number } | null; readonly says: string
  /** Everybody the line names (R387). */
  readonly all: readonly Goes[]
  /** Those of them that can go at any hour now: they look over their fence. */
  readonly soon: readonly Goes[]
  readonly why: string; readonly warns: string | null
}
/** Seconds of play before one may come at which its keeper has seen it begin. */
const BEGINS = 45
/** Worked out once a frame, however many ask: a fence tried on every pen it speaks of is a whole island read anew. */
/** A keeper's word for these, here (runView.ts wellOf): which of his it is he counts over all the areas. */
export function wellAt(isle: Isle, area: HeartId, pens: readonly number[], how: 'wants' | 'wanted'): string | null {
  const { site } = areaOf(isle, area)!, by = penById(site, pens[0]!)?.carer, before = isle.areas.slice(0, isle.areas.findIndex((a) => a.id === area)).flatMap((a) => a.site.pens)
  return wellOf(site, pens, how, (by === undefined ? before : before.filter((p) => p.carer === by)).length)
}
let asked: { readonly isle: Isle; readonly tick: number; readonly quiet: number; readonly out: IsleThreat | null } | null = null
/** Which animal goes next as the island stands, where it is, why, and what would hold it: the THREAT dial's words, pointed at and clicked (R332). */
export function threatOf(r: IsleRun, quiet: number): IsleThreat | null {
  if (asked?.isle !== r.isle || asked.tick !== r.tick || asked.quiet !== quiet) asked = { isle: r.isle, tick: r.tick, quiet, out: dialOf(r, quiet) }
  return asked.out
}
function dialOf(r: IsleRun, quiet: number): IsleThreat | null {
  const { isle } = r
  if (!isle.areas.some((a) => a.site.pens.length)) return null
  const next = nextOut(isle, r.tick)
  if (!next) return { needle: 0, at: null, says: THREAT_SAYS.none([]), all: [], soon: [], why: 'none', warns: null }
  const area = areaOf(isle, next.area)!, { site } = area, pens = next.case.pens.map((id) => penById(site, id)!), names = pens.map((p) => p.name)
  const last = isle.holds?.at(-1), kept = last && Math.floor(last.tick / DAY_TICKS) === isle.day ? penById(areaOf(isle, last.area)?.site ?? site, last.pen) : undefined
  const from = restOn(isle), rest = isle.outs > 0 && quiet < from * 0.5, why = restlessAll(site, next.case.pens)
  // The one whose fence held today, until somebody else begins: that is what he paid for.
  const goes = next.case.pens.map((pen): Goes => ({ area: next.area, pen })), nameAt = (g: Goes): string => `${penById(areaOf(isle, g.area)!.site, g.pen)!.name}, at ${areaSpec(g.area).name.replace(/^The /, 'the ')}`
  if (kept && rest) {
    const after = goes.filter((g) => g.area !== last!.area || g.pen !== kept.id)
    return { needle: threatOn(isle, quiet), at: { area: last!.area, pen: kept.id }, all: [{ area: last!.area, pen: kept.id }, ...after], soon: [], says: [HELD_TODAY(kept.name, clockText(hourAt(last!.tick))) + (after.length ? THREAT_THEN(after.map(nameAt)) : ''), wellAt(isle, last!.area, [kept.id], 'wanted') ?? ''].join(' ').trim(), why: 'held', warns: null }
  }
  const then = thenOut(isle, r.tick)
  const wired = pens.filter((p) => p.fence === 'wire'), hungry = why === 'hungry', safe = wired.length ? tooSafeWith(isle, next.area, wired.map((p) => p.id)) : null, cure = hungry ? 'feed' : safe ? 'thrill' : wired.length ? 'fence' : roadTo(isle, next.area) > 0 ? 'station' : 'none', at = areaSpec(next.area).name
  return {
    needle: threatOn(isle, quiet), at: { area: next.area, pen: (wired[0] ?? pens[0]!).id }, why: `${next.area}:${next.case.pens.join()}:${cure}`,
    // A fence that held before the first is out gives no rest: who is next is said with it.
    says: `${kept && isle.outs === 0 ? `${HELD_AT(kept.name, clockText(hourAt(last!.tick)))} ` : ''}${THREAT_NEXT(names, at, rest, cure, fenceM('electric') * wired.length, untried(site, next.case.pens, hasHeldIn(isle, next.area)) !== null, wired.map((p) => p.name), safe)}${then.length ? THREAT_THEN(then.map(nameAt)) : ''} ${wellAt(isle, next.area, next.case.pens, 'wants') ?? ''}`.trim(),
    all: [...goes, ...then], soon: rest ? [] : goes, warns: quiet >= from - BEGINS && cure !== 'thrill' ? THREAT_WARNS(names, cure, fenceM('electric'), wired.map((p) => p.name)) : null,
  }
}

/** An electric fence round each of these pens, tried: how safe the area is before and after, and guests more or fewer who would want to come. */
function fencedAll(isle: Isle, area: HeartId, pens: readonly number[]): { readonly now: number; readonly then: number; readonly more: number } | null {
  let next = isle
  for (const id of pens) { const t = tryAct({ ...next, cashM: 99 }, { do: 'site', area, action: { type: 'fence', id, fence: 'electric' } }); if (!t.ok) return null; next = t.isle }
  const of = (i: Isle): AreaReading => readIsle(i).areas.find((a) => a.area.id === area)!
  return { now: of(isle).rating, then: of(next).rating, more: Math.round(readIsle(next).wanted - readIsle(isle).wanted) }
}
/** The same where it makes the place too safe to be a thrill, and people stay away for it; null where it does not. */
function tooSafeWith(isle: Isle, area: HeartId, pens: readonly number[]): SafetyIs | null {
  const f = fencedAll(isle, area, pens)
  return f && f.then > f.now && f.more < 0 ? { now: f.now, then: f.then, fewer: -f.more } : null
}
/** What a tower at this pen's front would see on the island, and the guests that brings; null where it would see no three. */
export function towerAt(isle: Isle, area: HeartId, id: number): { readonly says: string; readonly guests: number } | null {
  const out = tryAct({ ...isle, cashM: TOWER.priceM[1] + 1 }, { do: 'site', area, action: { type: 'tower', id } })
  if (!out.ok) return null
  const t = out.after.areas.find((a) => a.area.id === area)!.site.towers.find((q) => q.pen === id)
  return t?.tag ? { says: KIND_SEEN[t.tag], guests: Math.round(out.wanted) } : null
}

/** What the keeper of an animal here has to say on its card (core/view/runView.ts keeperOn). */
function keeperAt(r: IsleRun, area: HeartId, pen: number, quiet: number): string | null {
  const { isle } = r, p = penById(areaOf(isle, area)!.site, pen), held = isle.holds?.at(-1), here = held?.tick === isle.lastOver
  const last = !p || (!isle.outs && !held) || isle.lastOut?.area !== area ? null : { tick: isle.lastOver, held: here ? held!.pen : null, day: isleDay(Math.floor(isle.lastOver / DAY_TICKS) + 1) }
  const how = p ? keeperOn(p, r.tick, threatOf(r, quiet)?.soon.flatMap((g) => (g.area === area ? [g.pen] : [])) ?? [], last) : null
  return how && wellAt(isle, area, [pen], how)
}
const nthOf = (a: AreaReading, pen: number): number => a.site.pens.find((p) => p.pen.id === pen)?.nth ?? 1
/** One that runs loose on a range (R425), as the same card says it: where it is, what it is about, who looks after it. It has no pen, and nothing is said of one. */
export function looseOf(r: IsleRun, area: HeartId, id: number, does: keyof typeof LOOSE_SAYS.does | null): AnimalView | null {
  const at = areaOf(r.isle, area), l = at && looseBy(at, id), read = l && readIsle(r.isle).areas.find((a) => a.area.id === area)?.ranges.find((x) => x.range.id === l.range.id)
  if (!l || !read) return null
  const { who, range } = l, parents = [...new Set((kinOf(r.isle.bred, who.who)?.of ?? []).flatMap((w) => kinOf(r.isle.bred, w)?.name ?? []))], heads = headsOn(range), said = looseSays(who), here = carersHere(r.isle), led = range.prey?.kind === who.species && range.founders?.some((g) => JSON.stringify(g) === JSON.stringify(who.genes ?? {})) === true
  return {
    pen: id, name: who.name, species: who.species, coat: who.coat ?? null, painted: who.coat !== bornCoat(who.genes), look: null, walk: null, loose: true,
    does: does ? LOOSE_SAYS.does[does] : '', stars: 0, count: LOOSE_SAYS.where(read.jeeps, heads - 1), held: { icon: 'heart', text: LOOSE_SAYS.seen(Math.round(read.wanted), read.jeeps) }, quote: null,
    broken: false, mendsIn: null, mend: null, fence: null, fenced: false, stopped: 0, tower: { sees: null, sharedWith: null, offer: null }, towerWanted: false, towerBrings: 0, towerShares: null, moveM: 0, sellM: 0, furnish: null,
    notes: [...(led && heads > 1 ? [{ good: true, text: LOOSE_SAYS.led }] : []), ...(who.zoo ? [{ good: null, text: ANIMAL_NOTE.zoo }] : []), ...(parents.length ? [{ good: null, text: LOOSE_SAYS.of(parents) }] : [])],
    ...(here.length ? { carer: { who: said ? who.carer! : null, name: said?.name ?? '', text: said?.text ?? '', of: here } } : {}),
  }
}
/** The animal of a clicked pen, as its card says it: the zoo's own card, with the island's numbers and its purse. */
export function animalOf(r: IsleRun, area: HeartId, pen: number, doing: { readonly what: Doing; readonly there: boolean } | null, quiet = 0): AnimalView | null {
  const run = walkOf(r, area), at = areaOf(r.isle, area)
  if (!run || !at) return null
  const site = run.park
  const v = animalView({ ...run, flowM: r.isle.cashM, holds: r.isle.holds?.filter((h) => h.area === area) }, pen, doing, { signs: gateSigns(site), mends: site.broken.length ? mendOrder(site) : [], need: { kind: 'open' } }, r.isle.areas.reduce((n, a) => n + (a.id === area ? 0 : furnished(a.site)), 0), keeperAt(r, area, pen, quiet), carersHere(r.isle))
  if (!v) return null
  const read = readIsle(r.isle).areas.find((a) => a.area.id === area)!, row = read.pens.find((p) => p.pen === pen)
  const own = site.pens.find((p) => p.id === pen)!
  const tower = v.tower.offer ? towerAt(r.isle, area, pen) : null
  const theirs = partyOn(r.isle), safety = v.fence && fencedAll(r.isle, area, [pen])
  const near = site.pens.filter((p) => { const f = penEnds(p).front, mine = penEnds(own).front; return p.id !== pen && f >= 0 && mine >= 0 && Math.max(Math.abs(xOf(f) - xOf(mine)), Math.abs(yOf(f) - yOf(mine))) <= TOWER.view[0] }).map((p) => p.name)
  // Who stands at the rail of a breed he named calls it by its name.
  const breed = breedOf(r.isle.bred, own.species, own.genes ?? {})
  return {
    ...v, fence: v.fence && { ...v.fence, safety: safety && safety.more !== 0 ? { good: safety.more > 0, text: SAFER(safety.now, safety.then, safety.more) } : null }, quote: v.quote && breed ? BREED_QUOTE[(pen + Math.floor(r.isle.day)) % BREED_QUOTE.length]!(breed.name) : v.quote,
    held: theirs?.kind === 'rail' && theirs.who[0] === own.who ? { icon: 'shut', text: PARTY_HAS(PARTY_FROM(theirs)) } : row?.loud && v.held.icon === 'heart' ? { icon: 'far', text: ANIMAL_NOTE.loud(row.loud) } : row && row.walk < 0.9 && v.held.icon === 'heart' ? { icon: 'far', text: ANIMAL_NOTE.walk(1 - row.walk) }
      // What makes it draw as a first is said below; that another of its kind takes from it is not so then (day-5, D256: both stood on one card).
      : v.held.icon === 'same' && (row?.own === 'coat' || row?.own === 'look' || row?.breed) ? { icon: 'heart', text: PEN_SAYS.nothing } : v.held,
    tower: v.tower.offer && !tower ? { sees: near.length ? ANIMAL_NOTE.near(near) : null, sharedWith: null, offer: null } : v.tower,
    towerBrings: tower?.guests ?? 0, furnish: v.furnish && { ...v.furnish, guests: 0, priceM: 0, affordable: true },
    notes: [
      ...(v.notes ?? []),
      ...(own.thatNight && r.isle.day + 1 - own.thatNight.day <= NIGHT_NOTE ? [{ good: null, text: ANIMAL_NOTE.thatNight(own.thatNight) }] : []),
      ...(own.zoo ? [{ good: null, text: ANIMAL_NOTE.zoo }] : []), ...(row?.own && row.own !== 'breed' ? [{ good: true, text: ANIMAL_NOTE[row.own] }] : []), ...(row?.breed && nthOf(read, pen) > 1 ? [{ good: true, text: ANIMAL_NOTE.breed(row.breed) }] : []), ...(read.brood ? parentSays(read, pen, (p) => restsNow(r.isle.bred, read.area, p)) : []),
      ...(read.ride?.saddled.includes(pen) ? [{ good: true, text: ANIMAL_NOTE.saddle }] : []), ...(tower ? [{ good: null, text: ANIMAL_NOTE.sees(tower.says) }] : []),
    ],
    crateM: MOVE_IN.crateM, sellM: crateSellsM(own), ...(own.fence === 'wire' ? {} : { unfenceM: fenceM(own.fence) }),
  }
}
