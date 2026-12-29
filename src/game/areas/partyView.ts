/**
 * Those who write and want something else than more guests (core/areas/parties.ts, R378), as the island's screen shows them: the card of one who asks for a day, with its two
 * buttons; the note of one who wants to see two of his as they are not seen now; the row it keeps among what is asked for; the days on the strip; and who stands at a rail on
 * a day that is theirs. What they say is partyWords.ts's.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { coatInk, type Coat } from '../../assets/looks/brochure/index.ts'
import { natural } from '../../assets/looks/brochure/island/portraits.ts'
import { coatParts } from '../../core/data/coatMix.ts'
import { bornCoat } from '../../core/data/genes.ts'
import { lastDayOf, missingOf, partyOn, standing, statueShort } from '../../core/areas/parties.ts'
import { isDone } from '../../core/areas/setBy.ts'
import { isFriend } from '../../core/areas/given.ts'
import { areaName, inWords, letterNow, type Isle, type Party, type PartyOutcome } from '../../core/areas/state.ts'
import { areaSpec, type HeartId } from '../../core/data/areas.ts'
import { months } from '../../core/running/clock.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { cellOf, penEnds, sideOf, xOf, yOf, type FbPark, type FbPen } from '../../core/frontback/park.ts'
import { staying } from '../../core/areas/ownDay.ts'
import { PARTY_COSTS, PARTY_FROM, PARTY_GIVES, PARTY_MISSING, PARTY_NO, PARTY_ASKS, PARTY_SHORT, PARTY_STANDS, PARTY_STATUE, PARTY_YES, CAME_TO_SEE, FRIENDS_STAND, type Counts, type Heads } from '../../core/view/partyWords.ts'
import { MASON } from '../../core/view/momentWords.ts'
import type { CalendarDay, OfferView } from '../../core/view/runView.ts'
import { esc, moneyDelta } from '../builder/panels.ts'
import type { Walker } from '../builder/crowd.ts'
import type { InAir } from '../builder/lived.ts'
import { standsOpen } from '../running/eveningCrowd.ts'

/** Whom it is about, by the names they go by now. */
export const partyNames = (isle: Isle, p: Pick<Party, 'who'>): string[] => p.who.map((w) => standing(isle, w)?.pen.name ?? isle.bred.kin.find((k) => k.who === w)?.name ?? '')
/** The letter that counts guests, as the words of a party speak of it. */
const counts = (isle: Isle): Counts | null => { const l = letterNow(isle); return l && { ask: l.ask, has: staying(isle), by: isle.letter.by } }
const kindOf = (isle: Isle, p: Party): SpeciesId | null => (p.who.length ? standing(isle, p.who[0]!)?.pen.species ?? null : null)

/** The mason, after a night that cost somebody (R390). */
export const stoneOffer = ({ stone }: Pick<Isle, 'stone'>): OfferView | null =>
  (stone && !stone.yes ? { kind: 'stone', species: null, from: MASON.from, says: MASON.stone(stone.names), yes: MASON.yes, no: MASON.no } : null)

/** One who asks for a month, till he is told yes or no. */
export function partyOffer(isle: Isle): OfferView | null {
  const p = isle.party
  if (!p || isDone(p) || p.yes || p.by <= isle.day + 1) return null
  const names = partyNames(isle, p)
  return { kind: p.kind, species: kindOf(isle, p), from: PARTY_FROM(p), says: PARTY_ASKS(p, names, isle.since), costs: PARTY_COSTS(p, counts(isle)), yes: PARTY_YES(p), no: PARTY_NO }
}


/** Of the ground seen from above: how much of a metre away from him is left on the page; the picture's width for its height; and the edge left round what it is of. */
const SLOPE = 0.5, SHAPE = 1.6, EDGE = 1.08
/** From where it is taken: their pens just fill it, and nothing else does. Metres of the area. */
export function printOf(pens: readonly FbPen[]): InAir {
  const ends = pens.flatMap((p) => { const x = xOf(p.corner) * M, z = yOf(p.corner) * M, n = sideOf(p) * M; return [[x, z], [x + n, z], [x, z + n], [x + n, z + n]] as const })
  // Along the page and up it, as the view lies: a corner of the ground is at the top of both.
  const [along, up] = [ends.map(([x, z]) => (x - z) / 2), ends.map(([x, z]) => (x + z) / 2)].map((all) => ({ mid: (Math.min(...all) + Math.max(...all)) / 2, half: ((Math.max(...all) - Math.min(...all)) / 2) * Math.SQRT2 })) as [{ mid: number; half: number }, { mid: number; half: number }]
  return { x: up.mid + along.mid, y: 0, z: up.mid - along.mid, half: Math.max(along.half / SHAPE, up.half * SLOPE) * EDGE }
}

/** What the inbox has of it: while it is to be done, or is promised, or is on. `at`: what a click on it leads to, the first of those it is about. */
export interface PartyRow { readonly from: string; /** He has said yes, and nothing is left for him to do. */ readonly agreed?: true; readonly text: string; readonly paysM: number; readonly species: SpeciesId | null; readonly at: { readonly area: HeartId; readonly pen: number } | null; /** What of it is not so yet. */ readonly missing?: string; /** What of it is no money (R419). */ readonly gives?: string; /** What it costs him, while it is to be done. */ readonly costs?: string }
export function partyRow(isle: Isle): PartyRow | null {
  const p = isle.party
  if (!p || (!isDone(p) && !p.yes)) return null
  const at = p.who.length ? standing(isle, p.who[0]!) : null, missing = isDone(p) ? partyLacks(isle, p) : ''
  // How many of a thing stand there already is on the row itself, as with every other goal; and while the month is on it has no tick, which was read as over (49, 51, 53 of the strangers' pictures, 2026-12-29).
  const gives = PARTY_GIVES(p, partyNames(isle, p)), counted = p.kind === 'sets' && missing !== '', now = isle.day + 1
  return { from: PARTY_FROM(p), ...(isDone(p) || now >= p.by ? {} : { agreed: true as const }), ...(gives ? { gives } : {}), text: `${PARTY_SHORT(p, partyNames(isle, p), now, isle.since)}${counted ? `: ${missing}` : ''}`, paysM: p.paysM, species: kindOf(isle, p), at: at && { area: at.area.id, pen: at.pen.id }, ...(missing && !counted ? { missing } : {}), ...(isDone(p) ? { costs: PARTY_COSTS(p, null) } : {}) }
}

/** The ground guests stand on before the two whom somebody wants to see beside each other, and the view that has both: what a click on that goal shows. Those in the zone of the first; null for any other goal. */
export function viewingSides(isle: Isle): { readonly area: HeartId; readonly cells: readonly number[]; readonly view: { readonly x: number; readonly z: number; readonly half: number } } | null {
  const p = isle.party, all = p?.kind === 'sees' && p.how === 'rail' ? p.who.flatMap((w) => standing(isle, w) ?? []) : [], area = all[0]?.area.id
  if (area === undefined) return null
  const pens = all.filter((s) => s.area.id === area).map((s) => s.pen), { x, z, half } = printOf(pens)
  const cells = pens.flatMap((pen) => { const { front } = penEnds(pen), n = sideOf(pen), x0 = xOf(pen.corner), y0 = yOf(pen.corner), along = pen.turn === 'north' || pen.turn === 'south'; return front < 0 ? [] : Array.from({ length: n }, (_, i) => (along ? cellOf(x0 + i, yOf(front)) : cellOf(xOf(front), y0 + i))).filter((c) => c >= 0) })
  return { area, cells, view: { x, z, half: Math.max(half * 1.4, 118) } }
}
/** A statue so many times further off than it may be stands there for something else: of it nothing is said. */
const MEANT = 2
/** What of a wish is not so yet: of two to be seen together, what a statue lacks that he has set for one of them, else what the animals do. Empty where nothing is, or nothing that is not said already. */
export function partyLacks(isle: Isle, p: Party): string {
  const m = missingOf(isle, p), s = statueShort(isle, p), name = (who: number): string => standing(isle, who)?.pen.name ?? isle.bred.kin.find((k) => k.who === who)?.name ?? ''
  if (!m) return ''
  return s && (s.squares === null || s.squares <= s.most * MEANT) ? PARTY_STATUE(s, name) : PARTY_MISSING(m, name, (id) => inWords(areaName(isle, id)))
}

/** The colours of the plane's tail, once the airline has the statue it asked for: that animal's body and its back, wherever it lives now; null: as it came. */
export function tailOf(isle: Isle): readonly [string, string] | null {
  const who = isle.parties?.findLast((p) => p.said === 'great:airline' && p.how === 'met')?.who[0], kin = who === undefined ? undefined : isle.bred.kin.find((k) => k.who === who)
  if (who === undefined || !kin) return null
  const pen = standing(isle, who)?.pen, { body, back } = coatParts(pen ? pen.coat : bornCoat(kin.genes)), ink = (c: string | null): string => (c && c in coatInk ? coatInk[c as Coat] : natural[kin.species])
  return [ink(body), body === back ? '#fff5d5' : ink(back)]
}

/** What a month of the strip has of it: those asked for, or the last one to do it by. */
export function partyMark(isle: Isle, day: number): CalendarDay['asked'] {
  const p = isle.party, own = isle.ownDays?.find((d) => d.on + 1 === day)
  // An evening of his own (R388) has its pennant too, by its name.
  if (own && (!p?.yes || day < p.by || day > lastDayOf(p))) return { says: own.name, given: true }
  if (!p || day < p.by || day > lastDayOf(p)) return undefined
  return { says: `${PARTY_FROM(p)}: ${PARTY_SHORT(p, partyNames(isle, p), isle.day + 1, isle.since)}`, given: p.yes === true }
}

/**
 * People who stand at a rail that is theirs this month, and those who have come for an animal he gave them once, in the month they are here (day-4, D143). As many as their
 * letter says, to either side of the platform, whose roof would hide them, along the whole fence: `from` metres from its middle, so far apart, in rows so deep.
 */
const STAND = { from: 12, apart: 3.1, off: 2.3, row: 3, rows: 4, child: 0.76 } as const
/**
 * The cruise line's eleven go home with their ship so much of a month after (day-7, D399: one of them "still there an hour after the ship"). `met`: the tick at which his ride was theirs, null where nobody
 * knows any more: then they go as the month ends.
 */
const SHIP_STAYS = 0.13
export const shipGone = (met: number | null, tick: number): boolean => met !== null && tick - met >= months(SHIP_STAYS)
export const ASHORE = 'great:cruise' satisfies PartyOutcome['said']
/** Whoever wrote for something he has set for them comes to look at it, that month and the next (R395); those of the ship till it has gone. */
const cameToSee = (isle: Isle, gone: boolean): { readonly who: number; readonly nth: number; readonly heads: Heads }[] =>
  (isle.parties ?? []).slice(-3).flatMap((p: PartyOutcome, i) => {
    const since = isle.day + 1 - p.day, here = p.said === ASHORE ? since <= 0 && !gone : since <= 1, heads = p.how === 'met' && here && p.who.length ? CAME_TO_SEE(p.said) : null
    return heads ? [{ who: p.who[0]!, nth: i, heads }] : []
  })
/** `gone`: the cruise line's ship has left. */
export function atTheRail(isle: Isle, area: HeartId, site: FbPark, time: number, gone = false): Walker[] {
  const p = partyOn(isle), all: Walker[] = p?.kind === 'rail' ? along(isle, area, site, p.who[0]!, PARTY_STANDS(p), p.nth, time) : []
  for (const g of (isle.given ?? []).filter(isFriend)) {
    const heads = g.came && g.on === isle.day && g.who !== undefined && !(p?.kind === 'rail' && p.who[0] === g.who) ? FRIENDS_STAND(g) : null
    if (heads) all.push(...along(isle, area, site, g.who!, heads, g.nth + 1, time))
  }
  for (const c of cameToSee(isle, gone)) if (!(p?.kind === 'rail' && p.who[0] === c.who)) all.push(...along(isle, area, site, c.who, c.heads, c.nth + 3, time))
  return all
}
function along(isle: Isle, area: HeartId, site: FbPark, who: number, heads: Heads, nth: number, time: number): Walker[] {
  const at = standing(isle, who)
  if (!at || at.area.id !== area) return []
  const pen = site.pens.find((q) => q.id === at.pen.id), front = pen ? penEnds(pen).front : -1
  if (!pen || front < 0) return []
  const x = (xOf(front) + 0.5) * M, z = (yOf(front) + 0.5) * M, [fx, fz] = ({ north: [0, 1], south: [0, -1], west: [1, 0], east: [-1, 0] } as const)[pen.turn]
  // The fence is half a square on from the middle of the one before the platform.
  const half = (sideOf(pen) * M) / 2 - 2, spots: { readonly along: number; readonly off: number }[] = []
  for (let row = 0; row < STAND.rows; row++) for (let a = STAND.from + (row % 2) * (STAND.apart / 2); a <= half; a += STAND.apart) spots.push({ along: -a, off: STAND.off + row * STAND.row }, { along: a, off: STAND.off + row * STAND.row })
  return spots.sort((a, b) => Math.abs(a.along) + a.off * 2 - Math.abs(b.along) - b.off * 2).map(({ along: s, off }) => ({ x: x + fz * s + fx * (M / 2 - off), z: z + fx * s + fz * (M / 2 - off) })).filter((s) => standsOpen(site, s.x, s.z)).slice(0, heads.all)
    .map((s, i) => ({ ...s, facing: Math.atan2(fx, fz), variant: (nth * 5 + i) % 12, clip: Math.floor(time / 2 + i * 1.7) % 4 === 0 ? 'wave' as const : 'idle' as const, ...(i < (heads.small ?? 0) ? { size: STAND.child } : {}) }))
}
