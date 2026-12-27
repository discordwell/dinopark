/**
 * Those who write and want something else than more guests (R378): that two of his are seen as they are not seen now, that one rail is theirs for a day, or that the island is
 * quiet for two. Each is a thing of his given up for money, or a thing of his to be moved, and is said with what it costs him. Who writes and when is partyAsks.ts's; here is
 * what comes of it. All functions of the island alone.
 */
import { PARTY, RIDE, type HeartId, type SeenHow } from '../data/areas.ts'
import { TOWER } from '../data/frontBack.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { middleOf, type Placed } from '../frontback/pieces.ts'
import { cellOf, cheb, penEnds, sideOf, squareCells, xOf, yOf, type FbPen } from '../frontback/park.ts'
import { DAY_TICKS } from '../running/clock.ts'
import type { Passed } from './day.ts'
import { ownDayNow, ownDayPull } from './ownDay.ts'
import { readIsle, viewCells, type AreaReading, type IsleReading } from './reading.ts'
import { asPen, looseWho } from './roamers.ts'
import { isDone, isStatueOf, setBy } from './setBy.ts'
import type { Area, Happened, Isle, Party, PartyOutcome } from './state.ts'

/** One of his in its pen, and the area it stands in. */
export interface Standing { readonly area: Area; readonly pen: FbPen }
export const standing = (isle: Isle, who: number): Standing | null => { for (const area of isle.areas) for (const pen of area.site.pens) if (pen.who === who) return { area, pen }; return null }

/** Where one of his is to be looked at, in its pen or loose on a range (R425): its area, and its number there. */
const livesIn = (isle: Isle, who: number): { readonly area: Area; readonly id: number; readonly pen: FbPen | null } | null => {
  const at = standing(isle, who), loose = at ? undefined : looseWho(isle, who)
  return at ? { area: at.area, id: at.pen.id, pen: at.pen } : loose ? { area: loose.area, id: loose.who.id, pen: null } : null
}
/** From a window it is seen wherever it is; anything else they ask for wants it in its pen. */
const fromWindow = (p: Pick<Party, 'how' | 'sets'>): boolean => !p.sets && (p.how === 'water' || p.how === 'window')

/** From the rail of one the other is seen as well: their platforms are as near as an animal's card says they are ("you also see"). */
export const oneRail = (a: FbPen, b: FbPen): boolean => { const p = penEnds(a).front, q = penEnds(b).front; return p >= 0 && q >= 0 && Math.max(Math.abs(xOf(p) - xOf(q)), Math.abs(yOf(p) - yOf(q))) <= TOWER.view[0] }

/** What is still missing of what they want to see: one of the two in its crate, or in another area; how many squares their rails are apart, and how many they may be; what a window has not got yet. */
export type Missing =
  | { readonly what: 'crate'; readonly who: number }
  /** It runs loose on a range, and they want it at a rail, by the loop or among things set there: that wants a pen (R425). */
  | { readonly what: 'loose'; readonly who: number }
  | { readonly what: 'apart'; readonly who: number; readonly area: HeartId }
  | { readonly what: 'far'; readonly squares: number; readonly most: number }
  | { readonly what: 'window'; readonly has: number | null; readonly wants: number | 'water' }
  | { readonly what: 'loop'; readonly who: number }
  /** So many of what he is to set there stand already. */
  | { readonly what: 'sets'; readonly has: number; readonly n: number; readonly who: number }
export function missingOf(isle: Isle, p: Pick<Party, 'who' | 'how' | 'sets'>): Missing | null {
  if (seenSo(isle, p)) return null
  const live = p.who.map((w) => livesIn(isle, w)), gone = live.indexOf(null), loose = fromWindow(p) ? -1 : live.findIndex((l) => l?.pen === null)
  if (gone >= 0) return { what: 'crate', who: p.who[gone]! }
  if (loose >= 0) return { what: 'loose', who: p.who[loose]! }
  if (p.sets) return { what: 'sets', has: setNow(isle, p)!, n: p.sets.n, who: p.who[0]! }
  const [a, b] = live
  if (b && b.area.id !== a!.area.id) return { what: 'apart', who: p.who[1]!, area: b.area.id }
  if (p.how === 'loop') return { what: 'loop', who: p.who[0]! }
  if (p.how === 'rail') {
    const f = penEnds(a!.pen!).front, g = penEnds(b!.pen!).front
    return { what: 'far', squares: Math.max(Math.abs(xOf(f) - xOf(g)), Math.abs(yOf(f) - yOf(g))), most: TOWER.view[0] }
  }
  // One window has the one of them in it and not the other, or none has either.
  const { resorts } = readIsle(isle).areas.find((x) => x.area.id === a!.area.id)!, sees = (pen: number): boolean => resorts.some((r) => r.joined && r.sees.includes(pen))
  if (p.how === 'water') return { what: 'window', has: sees(a!.id) ? p.who[0]! : null, wants: sees(a!.id) ? 'water' : p.who[0]! }
  return sees(a!.id) ? { what: 'window', has: p.who[0]!, wants: p.who[1]! } : { what: 'window', has: sees(b!.id) ? p.who[1]! : null, wants: p.who[0]! }
}

/** How many of what he is to set by it stand there; null where it is in no pen. */
export const setNow = (isle: Isle, p: Pick<Party, 'who' | 'sets'>): number | null => { const at = standing(isle, p.who[0]!); return at && p.sets ? setBy(isle, at, p.sets) : null }
/**
 * How many squares a statue may stand from the platform the other of the two is seen from: as many as a second animal's own platform may (`oneRail`). It was one less, and the golden
 * Hazel at the corner of Bramble's garden was past it by nothing but the line it stood on (day-7, D359, D370).
 */
const STANDS_IN = TOWER.view[0]
/** The squares a thing stands on: one whose middle is on the line between two stands on both. */
export function squaresUnder(d: Placed): readonly number[] {
  const { x, z } = middleOf(d), on = (m: number): readonly number[] => [...new Set([Math.floor(m / M), Math.ceil(m / M) - 1])]
  return on(x).flatMap((cx) => on(z).map((cy) => cellOf(cx, cy))).filter((c) => c >= 0)
}
/** One of his as a statue of it is known by, wherever it lives: in its pen, loose on a range or in its crate. */
export function likenessOf(isle: Isle, who: number): Standing | null {
  const at = standing(isle, who), loose = at ? undefined : looseWho(isle, who), crate = at || loose ? undefined : isle.crates.find((c) => c.who === who)
  return at ?? (loose ? { area: loose.area, pen: asPen(loose) } : crate ? { area: isle.areas[0]!, pen: { id: NO_PEN, species: crate.species, name: crate.name, corner: 0, turn: 'south', fence: 'wire' } } : null)
}
/** The number of no pen, and of nothing that came without one either (-1). */
const NO_PEN = -2
/** The squares of an area on which a statue of one of the two would stand in for it, by the rail or before the windows of the other; none where the other does not live there. */
export function standsInOn(isle: Isle, p: Pick<Party, 'who' | 'how'>, of: number, area: Area): readonly number[] {
  const other = p.who.find((w) => w !== of), here = other === undefined ? null : standing(isle, other)
  if (!p.who.includes(of) || here?.area.id !== area.id || (p.how !== 'rail' && p.how !== 'window')) return []
  if (p.how === 'rail') { const { front } = penEnds(here.pen); return front < 0 ? [] : [...area.site.kind.keys()].filter((c) => cheb(c, front) <= STANDS_IN) }
  return [...new Set(readIsle(isle).areas.find((x) => x.area.id === area.id)!.resorts.flatMap((r) => (r.joined && r.sees.includes(here.pen.id) ? viewCells(r.resort) : [])))]
}

/** A statue of one of the two that stands where the other lives: by whom, whether it is where they want it, and how many squares it is from that one's platform (null: they want it before a window). */
export interface StoodIn { readonly of: number; readonly by: number; readonly does: boolean; readonly squares: number | null }
function stoodIn(isle: Isle, p: Pick<Party, 'who' | 'how'>): readonly StoodIn[] {
  if (p.who.length < 2) return []
  return p.who.flatMap((of) => {
    const by = p.who.find((w) => w !== of)!, here = standing(isle, by), other = likenessOf(isle, of), likes = here && other ? (here.area.site.decor ?? []).filter((d) => d.kind === 'statue' && isStatueOf(d, here.area, other)) : []
    if (!here || !likes.length) return []
    const ground = new Set(standsInOn(isle, p, of, here.area)), { front } = penEnds(here.pen)
    return likes.map((d) => { const on = squaresUnder(d); return { of, by, does: on.some((c) => ground.has(c)), squares: p.how === 'rail' && front >= 0 ? Math.min(...on.map((c) => cheb(c, front))) : null } })
  })
}
/** A statue of the one stands where the other is seen, and he need move neither (D216: "I uproot nobody for a calendar"). */
export const statueFor = (isle: Isle, p: Pick<Party, 'who' | 'how'>): boolean => stoodIn(isle, p).some((s) => s.does)
/** The statue that comes nearest to it where none does yet, so that he is told what it lacks while there is time; null with none, or where they do not want two seen so. */
export function statueShort(isle: Isle, p: Pick<Party, 'who' | 'how' | 'sets'>): (StoodIn & { readonly most: number }) | null {
  const all = p.sets || (p.how !== 'rail' && p.how !== 'window') ? [] : stoodIn(isle, p)
  return !all.length || all.some((s) => s.does) ? null : { ...all.reduce((a, b) => ((b.squares ?? 0) < (a.squares ?? 0) ? b : a)), most: STANDS_IN }
}

/** Whether what they want to see stands so. */
export function seenSo(isle: Isle, p: Pick<Party, 'who' | 'how' | 'sets'>): boolean {
  if (p.sets) return (setNow(isle, p) ?? 0) >= p.sets.n
  const [a, b] = p.who.map((w) => livesIn(isle, w))
  if (!a || (p.who.length > 1 && (!b || b.area.id !== a.area.id))) return false
  if (!fromWindow(p) && (!a.pen || (b && !b.pen))) return false
  if (p.how === 'rail') return oneRail(a.pen!, b!.pen!)
  if (p.how === 'loop') { const line = a.area.ride; return !!line && squareCells(a.pen!.corner, sideOf(a.pen!))!.some((c) => line.some((l) => cheb(c, l) <= RIDE.sightCells)) }
  const read = readIsle(isle).areas.find((x) => x.area.id === a.area.id)!
  return read.resorts.some((r) => r.joined && r.sees.includes(a.id) && (p.how === 'water' ? r.views.includes('water') : r.sees.includes(b!.id)))
}

/** Guests who would come with the rail of a pen shut for a day: fewer want to, and rooms and seats are as they are. */
export const without = (read: IsleReading, row: { readonly area: AreaReading; readonly guests: number }): number => Math.min(read.wanted - row.guests * row.area.comfort * row.area.road, read.rooms, read.seats)

/** Its last day: of a quiet time the second of the two. */
export const lastDayOf = (p: Pick<Party, 'kind' | 'by'>): number => p.by + (p.kind === 'quiet' ? PARTY.quiet.days - 1 : 0)
/** What a letter was, to be remembered by: the great house or the one who wrote again; of a stranger's first, the way he asked and which of those he was. One he had met in the zoo is known by that. */
export function wroteAs(p: Pick<Party, 'kind' | 'nth' | 'how' | 'friend' | 'said'>): PartyOutcome['said'] {
  if (p.said || p.friend) return p.said
  return p.kind === 'sees' ? `${p.how!}:${p.nth % VOICES.sees}` : p.kind === 'rail' ? `day:${p.nth % VOICES.rail}` : `quiet:${p.nth % VOICES.quiet}`
}
/** Which of those who ask this way writes next: nobody who has written, or null where all of them have. */
export function nextWho(isle: Pick<Isle, 'parties'>, how: SeenHow | 'day' | 'quiet'): number | null {
  const wrote = new Set((isle.parties ?? []).map((p) => p.said)), n = how === 'day' ? VOICES.rail : how === 'quiet' ? VOICES.quiet : VOICES.sees
  for (let i = 0; i < n; i++) if (!wrote.has(`${how}:${i}`)) return i
  return null
}
/** How many there are who ask each way (view/partyWords.ts). */
export const VOICES = { sees: 3, rail: 4, quiet: 3 } as const

function over(isle: Isle, p: Party, how: 'met' | 'missed' | 'no', said: 'met' | 'missed' | 'no' | 'not' = how): Passed {
  const { party: _, ...rest } = isle, happened: Happened[] = [{ kind: 'party', party: p, how: said }]
  return { isle: { ...rest, cashM: isle.cashM + (how === 'met' ? p.paysM : 0), parties: [...(isle.parties ?? []), { kind: p.kind, day: isle.day + 1, how, who: p.who, ...(p.friend ? { friend: p.friend } : {}), ...(wroteAs(p) ? { said: wroteAs(p)! } : {}) }] }, happened }
}

/** He says yes or no to one who asks for a day; null where nobody does, or he has said so. */
export function answered(isle: Isle, yes: boolean): Isle | null {
  const p = isle.party
  if (!p || isDone(p) || p.yes || p.by <= isle.day + 1) return null
  return yes ? { ...isle, party: { ...p, yes: true } } : over(isle, p, 'no').isle
}

/** After every click, and as planes land: what they want to see stands so. */
export function partySees(isle: Isle): Passed {
  const p = isle.party
  if (!p || !isDone(p)) return { isle, happened: [] }
  if (seenSo(isle, p)) return over(isle, p, 'met')
  return statueFor(isle, p) ? over(isle, { ...p, paysM: Math.round(p.paysM * PARTY.statue * 2) / 2, way: 'set' }, 'met') : { isle, happened: [] }
}

/** Nightfall: a day he gave is over and paid for, one nobody was told yes for is let go, and one that was to be seen by now is not. */
export function partyDusk(isle: Isle): Passed {
  const p = isle.party, day = isle.day + 1
  if (!p) return { isle, happened: [] }
  if (isDone(p)) return day < p.by ? { isle, happened: [] } : over(isle, p, 'missed')
  if (!p.yes) return day < p.by - 1 ? { isle, happened: [] } : over(isle, p, 'no')
  if (p.kind === 'rail' && !standing(isle, p.who[0]!)) return over(isle, p, 'missed', 'not')
  return day < lastDayOf(p) ? { isle, happened: [] } : over(isle, p, 'met')
}

/** Whether a day he gave is on. */
export const partyOn = (isle: Isle): Party | null => { const p = isle.party, day = isle.day + 1; return p?.yes && day >= p.by && day <= lastDayOf(p) ? p : null }
/** Those who come on such a day, of those who would. */
export function comeOn(isle: Isle, read: IsleReading): number {
  const p = partyOn(isle), pull = ownDayPull(isle)
  // More want to come for a day of his own: in the days before it as many as have a room and a seat, and on the day itself all of them, by boat, who go home at night.
  if (pull > 0 && p?.kind !== 'quiet') return ownDayNow(isle) ? read.guests + read.wanted * pull : Math.max(read.guests, Math.min(read.wanted * (1 + pull), read.rooms, read.seats))
  if (p?.kind === 'quiet') return Math.min(read.guests, p.most!)
  const at = p?.kind === 'rail' ? standing(isle, p.who[0]!) : null, a = at && read.areas.find((x) => x.area.id === at.area.id), row = a?.pens.find((x) => x.pen === at!.pen.id)
  return a && row ? Math.max(0, Math.min(read.guests, without(read, { area: a, guests: row.guests }))) : read.guests
}
/** Its dawn: the rail is shut to everybody else till night, or whoever is one too many has gone home with the night's plane. */
export function partyDawn(isle: Isle): { readonly isle: Isle; readonly shut: { readonly area: HeartId; readonly pen: number; readonly until: number } | null } {
  const p = partyOn(isle), at = p?.kind === 'rail' ? standing(isle, p.who[0]!) : null
  const shut = at && { area: at.area.id, pen: at.pen.id, until: (isle.day + 1) * DAY_TICKS - 1 }
  return { isle: p?.kind === 'quiet' ? { ...isle, guests: Math.min(isle.guests, p.most!) } : shut ? { ...isle, shut: [...isle.shut, shut] } : isle, shut }
}
