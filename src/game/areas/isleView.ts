/**
 * The island as the zoo's own panels read it (R272), pure: the letter as the strip, the nights as the calendar's bars, the
 * one line under it, the THREAT needle over every area, and an animal's card. The words are areasWords.ts's.
 */
import type { HeartId } from '../../core/data/areas.ts'
import { LETTERS, MOVE_IN } from '../../core/data/areas.ts'
import { TOWER } from '../../core/data/frontBack.ts'
import { bornCoat, type Genes } from '../../core/data/genes.ts'
import { livingIn, looseBy, namelessIn } from '../../core/areas/roamers.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { carersHere } from '../../core/areas/carers.ts'
import { crateSellsM, penSellsM, tryAct } from '../../core/areas/acts.ts'
import { kinOf } from '../../core/areas/bred.ts'
import { fenceM } from '../../core/areas/empty.ts'
import { saysOf, soonIn, stationHelps } from '../../core/areas/soonOn.ts'
import { comingOn, heldFor, laterOn, nextOn, pensByFence, roadTo, stormOn, talkOf, wireEnough } from '../../core/areas/escapes.ts'
import { wireDoes } from '../../core/running/unrest.ts'
import { closingM, isStorming } from '../../core/running/storm.ts'
import { UNREST } from '../../core/data/breaks.ts'
import { leftOf } from '../../core/running/weight.ts'
import { staying } from '../../core/areas/ownDay.ts'
import { HOME_AFTER } from '../../core/view/ownDayView.ts'
import { lastDayOf, partyOn } from '../../core/areas/parties.ts'
import { readIsle, type AreaReading } from '../../core/areas/reading.ts'
import { PARTY_HAS, PARTY_QUIET } from '../../core/view/partyWords.ts'
import { partyMark } from './partyView.ts'
import { comingTo, walkOf, type IsleRun } from '../../core/areas/run.ts'
import { guestsAt, roundOn } from '../../core/areas/whyFew.ts'
import { monthNamed } from '../../core/running/clock.ts'
import { areaName, areaOf, letterNow, type Area, type Isle } from '../../core/areas/state.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { gateSigns, mendOrder } from '../../core/frontback/view.ts'
import { furnished } from '../../core/frontback/furnish.ts'
import { buildingsOf, penById } from '../../core/frontback/park.ts'
import { withBrought } from '../../core/areas/brought.ts'
import { FINE, animalView, worksSays, type AnimalView, type HeldBack, type CalendarDay, type Doing, type Why } from '../../core/view/runView.ts'
/** For so many months an animal's card tells of the big night. */
const NIGHT_NOTE = 8
import { TALK_OF, whenSays } from '../../core/view/runWords.ts'
import { stationWay, stormRow, threatRow, toRoad, type Later, type StormRow, type ThreatRow, type WaysOut } from '../../core/view/threatRows.ts'
import { feedWay, fedSays, moveWay } from '../../core/view/fedSays.ts'
import { lent } from '../../core/areas/site.ts'

import { parentSays } from './broodWords.ts'
import { ANIMAL_NOTE, KIND_SEEN, LOOSE_SAYS, SAFER, STORM_WARNS, THREAT_WARNS } from './areasWords.ts'

export interface IsleAsk { readonly ask: number; readonly byDay: number; /** How many of those who are here it counts. */ readonly counted: number; /** Why that is not all of them. */ readonly says?: string }
/** What the letter that counts guests asks for. */
export function askOf(isle: Isle): IsleAsk | null {
  const l = letterNow(isle)
  if (!l) return null
  // In the month of an evening of his own there are more here than it counts, and they go home after it: 609 of 500 stood there all day, and nobody said why it did not count (day-3b, D324). And the bar had filled its
  // stripe with all of them, "240, goal 225", while the letter counted 198 (two islands of 2027-01-02, $51M and $69M paid for a parade that could not meet it).
  const counted = staying(isle)
  return { ask: l.ask, byDay: isle.letter.by, counted, ...(counted < isle.guests ? { says: HOME_AFTER } : {}) }
}

/** The months gone by as bars of who stayed at the end of each, this one's so far with what the next planes would make it, and the letter's date. */
export function calendarOf(r: IsleRun, behind = 3, ahead = 3): CalendarDay[] {
  const { isle } = r, today = isle.day + 1, days = behind + ahead + 1, due = letterNow(isle) ? isle.letter.by : null
  const from = Math.max(1, due !== null && due > today + ahead ? Math.min(today - 1, due - days + 1) : today - behind)
  return Array.from({ length: days }, (_, i): CalendarDay => {
    const day = from + i, met = isle.letter.decided.find((d) => d.day === day)
    return {
      day, guests: day === today ? staying(isle) : isle.nights.find((n) => n.day === day)?.beds ?? null, expected: day === today ? comingTo(r) : null,
      stamp: met ? { party: met.id, met: met.how !== 'missed' } : null, opens: null, due: day === due ? LETTERS[isle.letter.open]!.id : null, asked: partyMark(isle, day),
    }
  })
}

/**
 * Better or worse than last month, and what weighs on everybody who would come: that people talk of somebody hurt, or that he has asked for a quiet month. What each thing that is wrong
 * costs is core/areas/whyFew.ts's.
 */
export function whyOf(r: IsleRun): Why {
  const { isle } = r, was = isle.nights.at(-1), more = was ? isle.guests - was.beds : 0
  const talk = talkOf(isle, r.tick) - 1, party = partyOn(isle), quiet = party?.kind === 'quiet' ? party : null, hurt = talk < -0.005
  return {
    ahead: Math.abs(more) >= 2 ? more : null, pen: null, kind: null, ...(isle.talk?.hurt && hurt && !quiet ? { left: leftOf(isle.talk, r.tick) } : {}),
    text: quiet ? PARTY_QUIET(monthNamed(isle.since + lastDayOf(quiet))) : hurt && isle.talk?.name ? TALK_OF(isle.talk, -talk) : '',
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

/** An animal, and the area it is in. */
export interface Goes { readonly area: HeartId; readonly pen: number }
/** `warns`: whoever looks after the animal, aloud, once it is about to begin (R332); null while nothing is. `why` is the reason and the cure in one word, for what is said again. */
export interface IsleThreat {
  readonly at: { readonly area: HeartId; readonly pen: number } | null
  /** Everybody the Threat window names, the soonest first. */
  readonly all: readonly Goes[]
  /** Those of them that can go at any hour now: they look over their fence. */
  readonly soon: readonly Goes[]
  readonly why: string; readonly warns: string | null
  /** With `warns`, where an electric fence is what would hold them: round whom one goes, for the button beside it. */
  readonly wired: readonly Goes[]
}
/** Worked out once a frame, however many ask: a fence tried on a pen is a whole island read anew. */
let asked: { readonly isle: Isle; readonly tick: number; readonly out: IsleThreat | null } | null = null
/** Who may escape as the island stands, and of the one that goes next where it is, why, and what would hold it (R332). */
export function threatOf(r: IsleRun): IsleThreat | null {
  if (asked?.isle !== r.isle || asked.tick !== r.tick) asked = { isle: r.isle, tick: r.tick, out: dialOf(r) }
  return asked.out
}
function dialOf(r: IsleRun): IsleThreat | null {
  const { isle } = r
  if (!isle.areas.some((a) => a.site.pens.length)) return null
  const next = nextOn(isle, r.tick), coming = comingOn(isle, r.tick), all = coming.map(({ area, pen }): Goes => ({ area, pen })), any = coming.flatMap(({ area, pen, months, storm }): Goes[] => (storm ? isStorming(isle.storms?.now, r.tick) : months <= UNREST.within) ? [{ area, pen }] : [])
  if (!next) return { at: null, all, soon: any, why: 'none', warns: null, wired: [] }
  // In a storm no fence helps, and it is said by itself (stormTold).
  if (next.storm) return { at: { area: next.area, pen: next.pens[0]! }, all, soon: any, why: 'storm', warns: null, wired: [] }
  const { site } = areaOf(isle, next.area)!, pens = next.pens.map((id) => penById(site, id)!), names = pens.map((p) => p.name)
  const wired = pens.filter((p) => p.fence === 'wire'), wires = wired.map((p) => p.name), soon = next.months <= UNREST.within, safe = soon && wired.length > 0 && tooSafeWith(isle, wired.map((p) => ({ area: next.area, pen: p.id })))
  const cure = next.why === 'hungry' ? 'feed' : safe ? 'thrill' : wired.length ? 'fence' : roadTo(isle, next.area) > 0 ? 'station' : 'none'
  return {
    at: { area: next.area, pen: (wired[0] ?? pens[0]!).id }, why: `${next.area}:${next.pens.join()}:${cure}`,
    all, soon: any, warns: soon && cure !== 'thrill' ? THREAT_WARNS(names, cure, wires) : null,
    wired: soon && cure === 'fence' ? wired.map((p): Goes => ({ area: next.area, pen: p.id })) : [],
  }
}

const costsOf = (f: ReturnType<typeof fencing>): { readonly guests: number; readonly why: string } | null => (f && f.more < 0 ? { guests: -f.more, why: SAFER(f.now, f.then, f.more) } : null)
/** Who will be the first to go of those the Threat window does not name yet. */
export function laterFirst(r: IsleRun): Later | null {
  const g = laterOn(r.isle, r.tick)[0], p = g && penById(areaOf(r.isle, g.area)!.site, g.pen)
  return p ? { name: p.name, months: g.months } : null
}
/** The storm that is told: its row in the Threat window, and what is said of it aloud once. */
export function stormTold(r: IsleRun): { readonly row: StormRow; readonly on: number; readonly area: HeartId; readonly warns: string } | null {
  const s = stormOn(r.isle), site = s && !s.went && areaOf(r.isle, s.area)?.site, where = s ? areaName(r.isle, s.area) : ''
  return s && site ? { row: stormRow(s, r.tick, r.isle.since, { where, closingM: closingM(s, r.tick, readIsle(r.isle).areas.find((a) => a.area.id === s.area)!.takesM, 'zone'), station: buildingsOf(site, 'station').length > 0 }), on: s.on, area: s.area, warns: STORM_WARNS(where) } : null
}
/** Every pen of the island, the weakest fence first: while the Threat window names nobody. */
export const fenceRowsOn = (r: IsleRun): readonly ThreatRow[] => pensByFence(r.isle).flatMap(({ area, pen }) => threatRowOf(r, area, pen) ?? [])
/** What helps an animal of a zone, by what ends what drives it. */
const waysOn = (isle: Isle, area: Area, pen: number): WaysOut => (by) => {
  const { cashM } = isle, read = by === 'feed' ? readIsle(isle).areas.find((a) => a.area.id === area.id)?.site.pens.find((p) => p.pen.id === pen) : undefined
  return by === 'feed' ? read ? feedWay(fedSays({ park: lent(area) }, read, true, cashM), cashM, lent(area), pen) : null : by === 'move' ? moveWay(lent(area), pen, cashM) : stationHelps(isle, area, pen) ? stationWay(cashM) : by === 'road' ? toRoad(cashM) : null
}
/** The Threat window's rows, for whoever it names or has named: with what a fence does to who comes, which is worked out while the window is open. */
export function threatRowOf(r: IsleRun, area: HeartId, pen: number, open = true): ThreatRow | null {
  const { isle } = r, site = areaOf(isle, area)?.site, p = site && penById(site, pen), priceM = fenceM('electric')
  if (!p) return null
  const n = nextOn(isle, r.tick), next = n?.area === area && n.pens.includes(pen), soon = soonIn(isle, areaOf(isle, area)!, pen, comingOn(isle, r.tick).some((g) => g.area === area && g.pen === pen && g.storm)), two = open && next && n.pens.length > 1 && n.pens.every((id) => penById(site, id)?.fence === 'wire')
  const is = (g: Goes): boolean => g.area === area && g.pen === pen, late = laterOn(isle, r.tick).find(is)
  return threatRow(site!, p, comingOn(isle, r.tick).find(is) ?? late ?? null, {
    key: `${area}:${pen}`, where: areaName(isle, area), fence: p.fence === 'wire' ? { priceM, affordable: priceM <= isle.cashM, costs: open ? costsOf(fencedAll(isle, area, [pen])) : null, bothCost: two ? costsOf(fencedAll(isle, area, n.pens)) : null } : null,
    next, guards: saysOf(soon), waits: soon === null, enough: wireEnough(isle, area, pen), holds: wireDoes(site!, pen), ...(late ? { then: whenSays(late.months) } : {}),
  }, waysOn(isle, areaOf(isle, area)!, pen), (done) => heldFor(isle, r.tick, area, pen, done))
}

const fenced = new WeakMap<Isle['areas'], Map<string, ReturnType<typeof fencing>>>()
/** An electric fence round each of these pens, tried: how safe the area is before and after, and guests more or fewer who would want to come. Kept while nothing is built: each is the island read anew. */
function fencedAll(isle: Isle, area: HeartId, pens: readonly number[]): ReturnType<typeof fencing> {
  let known = fenced.get(isle.areas)
  if (!known) fenced.set(isle.areas, (known = new Map()))
  const key = `${area}:${pens.join()}`
  if (!known.has(key)) known.set(key, fencing(isle, area, pens))
  return known.get(key)!
}
function fencing(isle: Isle, area: HeartId, pens: readonly number[]): { readonly now: number; readonly then: number; readonly more: number } | null {
  let next = isle
  for (const id of pens) { const t = tryAct({ ...next, cashM: 99 }, { do: 'site', area, action: { type: 'fence', id, fence: 'electric' } }); if (!t.ok) return null; next = t.isle }
  const of = (i: Isle): AreaReading => readIsle(i).areas.find((a) => a.area.id === area)!
  return { now: of(isle).rating, then: of(next).rating, more: Math.round(readIsle(next).wanted - readIsle(isle).wanted) }
}
/** Whether that makes the place too safe to be a thrill, and people stay away for it. */
function tooSafeWith(isle: Isle, of: readonly Goes[]): boolean {
  const f = fencedAll(isle, of[0]!.area, of.map((g) => g.pen))
  return f !== null && f.then > f.now && f.more < 0
}
/** How many more guests something brings that stands: while rooms or seats hold them back, those who find one, and not all who would like to come. "+9" stood on a tower with every room taken, and none came (2027-01-02). */
const stayMore = (t: Extract<ReturnType<typeof tryAct>, { ok: true }>): number => (t.before.heldBy === 'wanted' ? t.wanted : t.guests)
/** What a tower at this pen's front would see on the island, and the guests that brings; null where it would see no three. */
export function towerAt(isle: Isle, area: HeartId, id: number): { readonly says: string; readonly guests: number } | null {
  const out = tryAct({ ...isle, cashM: TOWER.priceM[1] + 1 }, { do: 'site', area, action: { type: 'tower', id } })
  if (!out.ok) return null
  const t = out.after.areas.find((a) => a.area.id === area)!.site.towers.find((q) => q.pen === id)
  return t?.tag ? { says: KIND_SEEN[t.tag], guests: Math.round(stayMore(out)) } : null
}

/** One that runs loose on a range (R425), as the same card says it: where it is and who looks after it. It has no pen, and nothing is said of one. */
export function looseOf(r: IsleRun, area: HeartId, id: number): AnimalView | null {
  const at = areaOf(r.isle, area), l = at && looseBy(at, id), read = l && readIsle(r.isle).areas.find((a) => a.area.id === area)?.ranges.find((x) => x.range.id === l.range.id)
  if (!l || !read) return null
  const { who } = l, parents = [...new Set((kinOf(r.isle.bred, who.who)?.of ?? []).flatMap((w) => kinOf(r.isle.bred, w)?.name ?? []))], here = carersHere(r.isle)
  return {
    pen: id, name: who.name, species: who.species, coat: who.coat ?? null, painted: who.coat !== bornCoat(who.genes), look: null, walk: null, loose: true,
    does: '', stars: 0, guests: null, fed: null, where: LOOSE_SAYS.where(read.jeeps), held: { icon: null, text: LOOSE_SAYS.seen(Math.round(read.wanted), read.front >= 0) }, quote: null,
    broken: false, mendsIn: null, mend: null, fence: null, fenced: false, tower: { sees: null, sharedWith: null, offer: null }, towerWanted: false, towerBrings: 0, towerShares: null, moveM: 0, sellM: crateSellsM(who), furnish: null,
    notes: parents.length ? [{ good: null, text: LOOSE_SAYS.of(parents) }] : [],
    ...(here.length ? { carer: { who: who.carer ?? null, name: ROSTER[who.carer ?? -1] ?? '', of: here } } : {}),
  }
}
/** Few come for the place it stands at: told to move, where that spares it (runView.ts `movedIf`). */
const spared = (spares: 'loud' | 'walk', plain: string): HeldBack => ({ icon: 'far', text: ANIMAL_NOTE.move(plain), does: 'move', moves: { spares, plain } })
/** The animal of a clicked pen, as its card says it: the zoo's own card, with the island's numbers and its purse. */
export function animalOf(r: IsleRun, area: HeartId, pen: number, doing: { readonly what: Doing; readonly there: boolean } | null): AnimalView | null {
  const run = walkOf(r, area), at = areaOf(r.isle, area)
  if (!run || !at) return null
  const site = run.park
  const v = animalView({ ...run, flowM: r.isle.cashM }, pen, doing, { signs: gateSigns(site), mends: site.broken.length ? mendOrder(site) : [], need: { kind: 'open' } }, r.isle.areas.reduce((n, a) => n + (a.id === area ? 0 : furnished(a.site)), 0), carersHere(r.isle), threatRowOf(r, area, pen, false))
  if (!v) return null
  const read = readIsle(r.isle).areas.find((a) => a.area.id === area)!, row = read.pens.find((p) => p.pen === pen)
  const own = site.pens.find((p) => p.id === pen)!
  const tower = v.tower.offer ? towerAt(r.isle, area, pen) : null
  const theirs = partyOn(r.isle), safety = v.fence && fencedAll(r.isle, area, [pen])
  // What came along from the zoo's garden costs nothing here: "put 3 hedges between, $150K", and nothing was paid.
  const ours = <H extends typeof v.held>(h: H): H | typeof v.held => (h.hides ? worksSays(withBrought(r.isle, site), pen, r.isle.cashM) : h)
  return {
    ...v, ...(row ? { guests: guestsAt(readIsle(r.isle), read, row) } : {}), fence: v.fence && { ...v.fence, enough: wireEnough(r.isle, area, pen), safety: safety && safety.more !== 0 ? { good: safety.more > 0, text: SAFER(safety.now, safety.then, safety.more) } : null },
    held: theirs?.kind === 'rail' && theirs.who[0] === own.who ? { icon: 'shut', text: PARTY_HAS } : row?.loud && v.held.text === '' ? spared('loud', ANIMAL_NOTE.loud(row.loud)) : row && row.walk < 0.9 && v.held.text === '' ? spared('walk', ANIMAL_NOTE.walk(1 - row.walk))
      : ours(v.held),
    ...(v.lacks ? { lacks: ours(v.lacks) } : {}),
    tower: v.tower.offer && !tower ? { sees: null, sharedWith: null, offer: null } : v.tower,
    towerBrings: tower?.guests ?? 0, furnish: v.furnish && { ...v.furnish, guests: 0, priceM: 0, affordable: true },
    notes: [
      // What makes it draw as a first is said below; that another of its kind takes from it is not so then (day-5, D256: both stood on one card).
      ...(row?.own === 'coat' || row?.own === 'look' || row?.breed ? [] : v.notes ?? []),
      ...(own.thatNight && r.isle.day + 1 - own.thatNight.day <= NIGHT_NOTE ? [{ good: null, text: ANIMAL_NOTE.thatNight(own.thatNight) }] : []),
      ...(row?.own === 'drawn' ? [{ good: true, text: ANIMAL_NOTE.drawn }] : []), ...(read.brood ? parentSays(read, pen) : []),
      ...(read.ride?.saddled.includes(pen) ? [{ good: true, text: ANIMAL_NOTE.saddle }] : []),
    ],
    round: roundOn(r.isle, area, own.id),
    crateM: MOVE_IN.crateM, sellM: penSellsM(site, own),...(own.fence === 'wire' ? {} : { unfenceM: fenceM(own.fence) }),
  }
}
