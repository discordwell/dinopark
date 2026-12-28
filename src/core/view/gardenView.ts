/**
 * What the player's own scenery says (R299 to R301): of a piece in hand, what it would do before the click and for whom; of
 * one that stands, what became of it today. Read from the park before and after, never worked out twice.
 */
import { MASON, inARow, momentSays } from './momentWords.ts'
import { onTheSpot } from '../frontback/moments.ts'
import { GIVEN, SCENERY, SCENERY_DOES, isPlay, type SceneryKind, type Worth } from '../data/scenery.ts'
import { isFolkThing } from '../data/folk.ts'
import { hypot2 } from '../geom/exactMath.ts'
import type { Action, Outcome } from '../frontback/actions.ts'
import { reading } from '../frontback/hand.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { isLane, penById, penEnds, xOf, yOf, type FbPark, type FbPiece } from '../frontback/park.ts'
import { cellOfSpot, cornerSpot, hasCome, laidOn, middleOf, penAround, statueOf } from '../frontback/pieces.ts'
import { act } from '../frontback/actions.ts'
import { readingOf, ridesOf } from '../frontback/rides.ts'
import type { RideReading } from '../frontback/rideSight.ts'
import { gardenBy } from '../running/stroll.ts'
import { alongOf, cellsTo, closeKinds, hiddenBy, nearRail, railOf, reaches, seenFrom } from '../frontback/scenery.ts'
import { screenFor } from '../frontback/screen.ts'
import { STAR_ROUND, seenCells } from '../frontback/rules.ts'
import { drawsOf } from '../running/sights.ts'
import type { Run } from '../running/state.ts'
import { COMES_TO, GARDEN_SAYS, NOT_HERE, NO_CASH, PIECE_NAME, PIECE_SAYS } from './gardenWords.ts'
import { noSays } from './noWords.ts'
import type { HandLine } from './runView.ts'
import { HAND_SAYS, namesOf } from './runWords.ts'

export type Decor = Extract<Action, { readonly type: 'decor' }>

/**
 * The Garden's list, of the things there are: what goes in a pen last, and "Take up" before that. It is asked of these alone and not of what stands (D308), so that no tile moves
 * under the hand as he lays the first thing or takes up the last.
 */
export function gardenList(kinds: readonly SceneryKind[]): readonly (SceneryKind | 'take')[] {
  const pen = kinds.findIndex((k) => SCENERY[k].place === 'pen'), at = pen < 0 ? kinds.length : pen
  return kinds.length ? [...kinds.slice(0, at), 'take', ...kinds.slice(at)] : []
}

/** $M as a small thing's price is said: "$50K", "$1.2M". */
export const small = (m: number): string => (Math.abs(m) < 0.995 ? `$${Math.round(m * 1000)}K` : `$${m.toFixed(1)}M`)
/** $M a day the zoo takes for each guest more (runView.ts's own measure). */
const A_GUEST_M = 0.0155

/** Metres from a platform within which what is in hand is meant for its guests. */
const NEAR_M = 72

const line = (icon: HandLine['icon'], text: string, bad = false): HandLine => ({ icon, text, bad })

/** The unlit walk nearest a point: the pen it leads to, its dark squares, how many are lit and how many make it a lit walk. */
export function darkWalk(park: FbPark, at: { readonly x: number; readonly z: number }): { readonly name: string; readonly dark: readonly number[]; readonly lit: number; readonly wants: number } | null {
  const home = seenCells(park), { lamp } = alongOf(park)
  let best: { d: number; name: string; way: readonly number[] } | null = null
  for (const p of reading(park).pens) {
    if (!p.seen || p.walk.lit) continue
    const way = cellsTo(home, penEnds(p.pen).front), d = Math.min(...way.map((c) => hypot2((xOf(c) + 0.5) * M - at.x, (yOf(c) + 0.5) * M - at.z)))
    // Of two that run together there, the shorter one is sooner done.
    if (!best || d < best.d - 1e-6 || (Math.abs(d - best.d) < 1e-6 && way.length < best.way.length)) best = { d, name: p.pen.name, way }
  }
  return best && { name: best.name, dark: best.way.filter((c) => !lamp[c]), lit: best.way.filter((c) => lamp[c]).length, wants: Math.ceil(best.way.length * SCENERY_DOES.litShare) }
}
/** The row that would hide the works from the guests nearest a point, of those something still would help. */
export function goldRow(park: FbPark, at: { readonly x: number; readonly z: number }): { readonly name: string; readonly put: Decor['put'] } | null {
  if (park.round < STAR_ROUND.unspoilt) return null
  let best: { d: number; name: string; put: Decor['put'] } | null = null
  for (const p of reading(park).pens) {
    const row = p.kept && p.spoiledBy.length ? screenFor(park, p.pen.id) : null, r = railOf(p.pen), d = hypot2(r.x - at.x, r.z - at.z)
    if (row && (!best || d < best.d)) best = { d, name: p.pen.name, put: row.put }
  }
  return best
}
const cleared = new WeakMap<Decor['put'], readonly string[]>()
/** Everybody whose guests a gold row would hide the works from, whom it is for first: one errand that does two is said to (day-4, D159: "five minutes of errands in a row"). */
function clears(park: FbPark, put: Decor['put'], name: string): readonly string[] {
  let out = cleared.get(put)
  if (!out) {
    const done = act({ ...park, cashM: 1e6 }, { type: 'decor', put, take: [] }), was = new Set(reading(park).pens.filter((p) => p.spoiledBy.length).map((p) => p.pen.id))
    const also = done.ok ? reading(done.park).pens.filter((p) => was.has(p.pen.id) && !p.spoiledBy.length && p.pen.name !== name).map((p) => p.pen.name) : []
    cleared.set(put, (out = [name, ...also]))
  }
  return out
}
const hiding = (k: SceneryKind): boolean => k === 'hedge' || k === 'wall' || k === 'trees' || k === 'roof'

/** The open ride whose riders look down on works beside one of these pieces, by its name; null where none does. */
function seenBelow(park: FbPark, put: Decor['put']): string | null {
  const by = put.map((p) => middleOf(p))
  for (const l of park.lines ?? []) {
    if (!l.open) continue
    const cells = readingOf(park, l.id)?.marks.flatMap((m) => (m.mark === 'works' ? m.cells : [])) ?? []
    if (cells.some((c) => by.some((m) => hypot2((xOf(c) + 0.5) * M - m.x, (yOf(c) + 0.5) * M - m.z) < BELOW_M))) return l.name
  }
  return null
}
/** Metres from works at which a piece is meant to hide them. */
const BELOW_M = 40

/** $M a day a stall takes: from everybody who comes past it and by no other, for each of them buys once a visit. */
function stallTakesM(park: FbPark, after: FbPark, put: Decor['put']): number {
  const by = new Set(put.flatMap((p) => reaches(after, middleOf(p)))), { stall } = alongOf(park), home = seenCells(after)
  const buy = reading(after).pens.reduce((n, p) => { const way = cellsTo(home, penEnds(p.pen).front); return way.some((c) => by.has(c)) && !way.some((c) => stall[c]) ? n + p.guests : n }, 0)
  return buy * SCENERY_DOES.stallM
}

/** The most roofs that are counted out for him. */
const ROOFS = 8
/**
 * Where a roof goes over works that riders look down on, and enough of them still show that it changes nothing yet: how many more it takes, laid on from
 * this one, and whose riders they are (day-3: three minutes over the gold with "Over the gold it would hide the works", until he bought two in a row).
 */
function roofsMore(park: FbPark, after: FbPark, put: Decor['put']): { readonly n: number; readonly ride: string } | null {
  const over = put.map((p) => cellOfSpot(p.spot)), far = (c: number): number => Math.min(...over.map((o) => hypot2(xOf(c) - xOf(o), yOf(c) - yOf(o))))
  for (const l of ridesOf(park)) {
    const was = l.open ? readingOf(park, l.id) : null, mark = was?.marks.find((m) => m.mark === 'works' && m.cells.some((c) => over.includes(c)))
    if (!was || mark?.mark !== 'works') continue
    let now: FbPark = { ...after, cashM: 1e6 }
    const left = mark.cells.filter((c) => !over.includes(c)).sort((a, b) => far(a) - far(b) || a - b)
    for (let n = 1; n <= Math.min(ROOFS, left.length); n++) {
      const out = act(now, { type: 'decor', put: [{ ...put[0]!, spot: cornerSpot(left[n - 1]!) }], take: [] })
      if (!out.ok) break
      now = { ...out.park, cashM: 1e6 }
      if (Math.round((readingOf(now, l.id)!.view - was.view) * 10) > 0) return { n, ride: l.name }
    }
  }
  return null
}

/** The lines beside scenery in hand: `kind` is what is in hand, `out` what the click would do. */
export function plantSays(park: FbPark, kind: SceneryKind, action: Decor, out: Outcome): HandLine[] {
  if (!out.ok) {
    const r = out.refusal
    if (r.code === 'cash') return [line('money', NO_CASH(small(r.priceM), small(r.cashM)), true)]
    const why = r.code === 'wants' ? NOT_HERE[r.what] : r.code === 'way' && isLane(park.kind[r.cell]!) ? NOT_HERE.lane : (NOT_HERE as Partial<Record<string, string>>)[r.code]
    return [line(null, why ?? noSays(park, action, r, { cashM: park.cashM, dayM: null, per: 'day' }), true)]
  }
  const { park: after } = out
  const gain = Math.round(drawsOf(after) - drawsOf(park))
  const price = out.priceM < 5e-4 ? GARDEN_SAYS.free : small(out.priceM)
  const { put } = action, sells = kind === 'stall' ? stallTakesM(park, after, put) : 0
  const said: HandLine[] = [line('money', gain || sells ? `${price}, ${HAND_SAYS.brings(gain * A_GUEST_M + sells)}` : price, gain < 0)]
  const was = new Map(reading(park).pens.map((p) => [p.pen.id, p])), now = reading(after).pens
  const names = (ids: readonly number[]): string => namesOf(ids.map((id) => penById(after, id)?.name ?? ''))
  if (hiding(kind) && park.round >= STAR_ROUND.unspoilt) {
    const saw = now.filter((p) => was.get(p.pen.id)!.spoiledBy.length > 0)
    const freed = saw.filter((p) => !p.spoiledBy.length), less = saw.filter((p) => p.spoiledBy.length && p.spoiledBy.length < was.get(p.pen.id)!.spoiledBy.length && screenFor(after, p.pen.id))
    if (freed.length) said.push(line('view', GARDEN_SAYS.hides(names(freed.map((p) => p.pen.id)))))
    else if (less.length) said.push(line('eye', GARDEN_SAYS.hidesSome(names(less.map((p) => p.pen.id)))))
    else if (kind !== 'roof' && saw.length && put.length) {
      // By a platform with the works at its own foot nothing would: he is not left trying piece after piece.
      const at = middleOf(put[0]!), far = (p: (typeof saw)[number]): number => { const r = railOf(p.pen); return hypot2(r.x - at.x, r.z - at.z) }
      const near = saw.reduce((a, b) => (far(b) < far(a) ? b : a))
      if (far(near) < NEAR_M && !screenFor(park, near.pen.id)) said.push(line('eye', GARDEN_SAYS.nothingWould(near.pen.name), true))
      else if (kind === 'hedge') {
        // As high as a wall it would have done, or as trees before there are walls: say so, and not that the place is wrong.
        const wall = hasCome(park, 'wall')
        const high = act({ ...park, cashM: 1e6 }, { ...action, put: put.map((p) => ({ ...p, kind: wall ? ('wall' as const) : ('trees' as const) })) })
        if (high.ok && reading(high.park).pens.some((p) => p.spoiledBy.length < was.get(p.pen.id)!.spoiledBy.length)) said.push(line('eye', GARDEN_SAYS.tooLow(wall), true))
      }
      // Off the gold: what the gold is for (zoo-2 found it by zooming far in, after 25 tries).
      const gold = goldRow(park, at), wants = gold?.put[0]?.kind
      if (gold && wants && said.length === 1) said.push(wants === kind ? line('eye', GARDEN_SAYS.gold(gold.put.length, namesOf(clears(park, gold.put, gold.name)))) : line('eye', GARDEN_SAYS.goldOther(wants === 'trees' ? 'trees' : `a ${wants}`, gold.name), true))
    }
  }
  // What a rail sees from the side a cabin sees from above.
  const over = kind === 'hedge' || kind === 'wall' || kind === 'trees' || kind === 'flowers' ? seenBelow(after, put) : null
  if (over) said.push(line('eye', GARDEN_SAYS.notFromAbove(over, hasCome(park, 'roof')), true))
  const worth = (SCENERY_DOES.worth as readonly string[]).includes(kind) ? (kind as Worth) : null
  const carved = kind === 'statue' ? after.decor?.at(-1) : undefined
  if (carved?.of?.moment?.at !== undefined) said.push(onTheSpot(carved) ? line('flower', MASON.here) : line('walk', MASON.lit))
  else if (worth && put.length) {
    const on = now.filter((p) => p.walk.worth.includes(worth) && !was.get(p.pen.id)!.walk.worth.includes(worth))
    if (on.length) said.push(line('flower', GARDEN_SAYS.seen(names(on.map((p) => p.pen.id)))))
    else {
      const from = put.flatMap((p) => seenFrom(after, p)), home = seenCells(after), by = hiddenBy(after, put[0]!)
      const leads = now.some((p) => p.seen && cellsTo(home, penEnds(p.pen).front).some((c) => from.includes(c)))
      // Of a statue whose it is, as the one in hand may be of another.
      const stands = kind === 'statue' ? (park.decor ?? []).find((p) => p.kind === 'statue' && !action.take.includes(p.id) && seenFrom(after, p).some((c) => from.includes(c))) : undefined
      said.push(line('walk', leads ? GARDEN_SAYS.seenAlready(kind === 'arch' ? 'an arch' : `a ${PIECE_NAME[kind].toLowerCase()}`, stands?.of && (statueOf(park, stands)?.name ?? stands.of.name)) : from.length ? GARDEN_SAYS.leadsNowhere : by ? GARDEN_SAYS.behind[by] : GARDEN_SAYS.tooFar, !leads))
    }
  }
  if (kind === 'flowers' && put.length) {
    const by = new Set(put.flatMap((p) => reaches(after, middleOf(p)))), along = alongOf(after), before = alongOf(park)
    const beds = Math.max(0, ...[...by].map((c) => after.decor!.filter((p) => p.kind === 'flowers' && reaches(after, middleOf(p)).includes(c)).length))
    if ([...by].some((c) => along.rest[c] && !before.rest[c])) said.push(line('flower', GARDEN_SAYS.garden))
    else if (beds && beds < SCENERY_DOES.gardenBeds) said.push(line(null, GARDEN_SAYS.beds(beds)))
  }
  if ((kind === 'bench' || kind === 'stall' || isFolkThing(kind)) && put.length) {
    const by = put.flatMap((p) => reaches(after, middleOf(p)))
    const home = seenCells(after), rested = now.filter((p) => p.walk.rests > was.get(p.pen.id)!.walk.rests)
    const past = now.filter((p) => cellsTo(home, penEnds(p.pen).front).some((c) => by.includes(c))).reduce((n, p) => n + p.guests, 0)
    if (!by.length) said.push(line('walk', GARDEN_SAYS.unseen, true))
    else {
      if (kind === 'stall') said.push(line('walk', GARDEN_SAYS.passes(past)), ...(past && !sells ? [line(null, GARDEN_SAYS.soldTo, true)] : []))
      if (rested.length) said.push(line('heart', GARDEN_SAYS.rests(names(rested.map((p) => p.pen.id)))))
      else if (isFolkThing(kind)) said.push(line('walk', GARDEN_SAYS.stops))
      else if (kind === 'bench') said.push(line('walk', by.every((c) => home[c]! >= 0 && home[c]! < SCENERY_DOES.restEvery) ? GARDEN_SAYS.tooSoon : GARDEN_SAYS.sits))
    }
  }
  if (kind === 'lamp' && put.length) {
    const lit = now.filter((p) => p.walk.lit && !was.get(p.pen.id)!.walk.lit)
    if (lit.length) said.push(line('heart', GARDEN_SAYS.lit(names(lit.map((p) => p.pen.id)))))
    else {
      const by = put.flatMap((p) => reaches(after, middleOf(p))), { lamp } = alongOf(park), way = darkWalk(after, middleOf(put[0]!))
      said.push(!by.length ? line('walk', GARDEN_SAYS.unseen, true) : by.every((c) => lamp[c]) ? line(null, GARDEN_SAYS.litTwice, true) : way ? line(null, GARDEN_SAYS.lamps(way.name, way.lit, way.wants)) : line(null, GARDEN_SAYS.looks))
    }
  }
  if (SCENERY[kind].place === 'pen' && put[0]) {
    const pen = penAround(after, put[0].spot), does = COMES_TO[kind as keyof typeof COMES_TO]
    if (pen && does && closeKinds(park, pen).includes(kind)) said.push(line(null, GARDEN_SAYS.hasOne(pen.name)))
    else if (pen && does) said.push(nearRail(pen, middleOf(put[0])) ? line('heart', GARDEN_SAYS.closeBy(pen.name, does)) : line(null, GARDEN_SAYS.farOff(pen.name, does)))
  }
  said.push(...fromTheRides(park, after))
  // Off the squares its riders see from above, a roof does nothing: said, and where it would.
  const below = kind === 'roof' && said.length === 1 ? (after.lines ?? []).find((l) => l.open && readingOf(after, l.id)?.marks.some((m) => m.mark === 'works')) : undefined
  if (below) {
    const more = roofsMore(park, after, put)
    said.push(more ? line('eye', GARDEN_SAYS.roofMore(more.n, more.ride)) : line('eye', GARDEN_SAYS.roofGold(below.name)))
  }
  // Something or nothing (zoo-1, zoo-2: "+$0.0M a day" on rocks and trees). What children play on says nothing of itself: who looks sees them on it (R439, R443).
  if (said.length === 1 && gain === 0 && put.length && !GIVEN.has(kind) && !isPlay(kind)) said.push(line(null, GARDEN_SAYS.looks))
  return said
}

/**
 * What it does to each open ride: to the View from a gondola or a coaster, by a statue or a bed its riders see, a roof over the yard they look
 * down on, trees that hide an animal; and to a coaster's Thrill, by what brings an animal to the fence it goes by.
 */
function fromTheRides(park: FbPark, after: FbPark): HandLine[] {
  const known = new Set((park.decor ?? []).map((p) => p.id)), bed = (after.decor ?? []).find((p) => p.kind === 'flowers' && !known.has(p.id))
  return ridesOf(after).flatMap((l) => {
    const was = readingOf(park, l.id), now = readingOf(after, l.id)
    if (!l.open || !was || !now) return []
    const by = (a: number, b: number): number => Math.round((a - b) * 10) / 10, view = by(now.view, was.view), thrill = l.kind === 'coaster' ? by(now.thrill, was.thrill) : 0
    const out: HandLine[] = [...(view ? [line('ride', GARDEN_SAYS.fromRide(l.name, 'View', view), view < 0)] : []), ...(thrill ? [line('ride', GARDEN_SAYS.fromRide(l.name, 'Thrill', thrill), thrill < 0)] : [])]
    // Seen, and a View of nothing still nothing for all the rest it passes; or beds too few yet to be seen as a garden.
    const laid = new Set((after.decor ?? []).filter((p) => !known.has(p.id)).map((p) => p.id)), sees = (r: RideReading): number => r.marks.filter((m) => m.mark === 'sight' && (m.thing.key === 'garden' || (m.thing.piece !== undefined && laid.has(m.thing.piece)))).length
    if (!view && laid.size && sees(now) > sees(was)) out.push(line('ride', GARDEN_SAYS.ridersSee(l.name)))
    else if (!view && bed && !was.marks.some((m) => m.mark === 'sight' && m.thing.key === 'garden')) {
      const more = readingOf({ ...after, decor: [...after.decor!, ...[1, 2, 3].map((n): FbPiece => ({ ...bed, id: -n, spot: bed.spot + n }))] }, l.id)
      if (more && sees(more) > sees(now)) out.push(line('ride', GARDEN_SAYS.ridersWould(l.name)))
    }
    if (l.stops.some((s) => gardenBy(after, s.door).some((id) => laid.has(id)))) out.push(line('heart', GARDEN_SAYS.afterRide(l.name)))
    return out
  })
}

/** The piece at a point of the ground as it is seen from above: the nearest whose own height the line to the eye meets. */
export function pieceUnder(park: FbPark, x: number, z: number): FbPiece | null {
  const { decor } = park
  if (!decor?.length) return null
  const under = laidOn(decor), over = laidOn(decor, true)
  // The plan is seen along one line, 30 degrees down from the south-east: what stands y metres up covers the ground this far behind it.
  const BACK = 1.2247
  for (let y = 11; y >= 0; y -= 0.5) {
    const px = x + BACK * y, pz = z + BACK * y, spot = Math.floor(px / 6) + Math.floor(pz / 6) * 120
    if (px < 0 || pz < 0 || px >= 720 || pz >= 480) continue
    const p = under.get(spot)
    if (p && y <= TALL[p.kind]) return p
    const r = over.get(spot)
    if (r && y >= 5.5 && y <= 7) return r
  }
  return null
}
/** How high each is drawn, for a click on it. */
const TALL: Readonly<Record<SceneryKind, number>> = {
  flowers: 1, hedge: 2.8, trees: 8, bench: 1.6, lamp: 6, swing: 3.6, seesaw: 1.4, sandpit: 2.6, wall: 4.6, stall: 5, fountain: 3.5, arch: 7, topiary: 5.5, statue: 10, roof: 6.5, rack: 3, pool: 0.5, shade: 8, post: 4, stone: 2.4,
  easel: 3, telescope: 3.4, bandstand: 6, kites: 2, phone: 2.8, tap: 1.4, shelter: 3, cycles: 1, fireplace: 1,
}

export interface PieceView {
  readonly id: number
  readonly name: string
  /** What became of it today, or null: it only stands there. */
  readonly says: string | null
  readonly backM: string
}
/** A clicked piece. */
export function pieceSays(run: Run, park: FbPark, p: FbPiece, backM: number): PieceView {
  const n = run.used.get(p.id) ?? 0
  const of = statueOf(park, p)
  let says: string | null = null
  if (p.kind === 'bench' || isFolkThing(p.kind)) says = p.kind === 'bench' ? PIECE_SAYS.sat(n) : PIECE_SAYS.used(n)
  else if (p.kind === 'stall') says = PIECE_SAYS.bought(n, small(n * SCENERY_DOES.stallM))
  else if ((SCENERY_DOES.worth as readonly string[]).includes(p.kind)) says = PIECE_SAYS.looked(n)
  else if (hiding(p.kind) && park.round >= STAR_ROUND.unspoilt) {
    const out = act(park, { type: 'decor', put: [], take: [p.id] })
    const was = new Map(reading(park).pens.map((r) => [r.pen.id, r.spoiledBy.length]))
    const shown = out.ok ? reading(out.park).pens.filter((r) => was.get(r.pen.id) === 0 && r.spoiledBy.length).map((r) => r.pen.name) : []
    if (shown.length) says = PIECE_SAYS.hides(namesOf(shown))
  }
  if (of?.moment) says = `${momentSays(of.moment, of.name)}, ${of.moment.when.toLowerCase()}. ${says ?? ''}`
  // Every one of them: elsewhere a long row of names is cut short.
  if (p.names) says = `${inARow(p.names)}.`
  return { id: p.id, name: of ? of.name : PIECE_NAME[p.kind], says, backM: small(backM) }
}
