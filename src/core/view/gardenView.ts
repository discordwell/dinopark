/**
 * What the player's own scenery says (R299 to R301): of a piece in hand, what it would do before the click and for whom; of
 * one that stands, what became of it today. Read from the park before and after, never worked out twice.
 */
import { SCENERY, SCENERY_DOES, type SceneryKind, type Worth } from '../data/scenery.ts'
import { hypot2 } from '../geom/exactMath.ts'
import type { Action, Outcome } from '../frontback/actions.ts'
import { reading } from '../frontback/hand.ts'
import { isLane, penById, penEnds, type FbPark, type FbPiece } from '../frontback/park.ts'
import { hasCome, laidOn, middleOf, penAround, statueOf } from '../frontback/pieces.ts'
import { act } from '../frontback/actions.ts'
import { readLines } from '../frontback/line.ts'
import { alongOf, cellsTo, nearRail, railOf, reaches, seenFrom } from '../frontback/scenery.ts'
import { screenFor } from '../frontback/screen.ts'
import { STAR_ROUND, seenCells } from '../frontback/rules.ts'
import { drawsOf } from '../running/sights.ts'
import type { Run } from '../running/state.ts'
import { COMES_TO, GARDEN_SAYS, NOT_HERE, NO_CASH, PIECE_NAME, PIECE_SAYS } from './gardenWords.ts'
import type { HandLine } from './runView.ts'
import { HAND_SAYS, namesOf } from './runWords.ts'

export type Decor = Extract<Action, { readonly type: 'decor' }>

/** $M as a small thing's price is said: "$50K", "$1.2M". */
export const small = (m: number): string => (Math.abs(m) < 0.995 ? `$${Math.round(m * 1000)}K` : `$${m.toFixed(1)}M`)
/** $M a day the zoo takes for each guest more (runView.ts's own measure). */
const A_GUEST_M = 0.0155

/** Metres from a platform within which what is in hand is meant for its guests. */
const NEAR_M = 72

const line = (icon: HandLine['icon'], text: string, bad = false): HandLine => ({ icon, text, bad })
const hiding = (k: SceneryKind): boolean => k === 'hedge' || k === 'wall' || k === 'trees' || k === 'roof'

/** The lines beside scenery in hand: `kind` is what is in hand, `out` what the click would do. */
export function plantSays(park: FbPark, kind: SceneryKind, action: Decor, out: Outcome): HandLine[] {
  if (!out.ok) {
    const r = out.refusal
    if (r.code === 'cash') return [line('money', NO_CASH(small(r.priceM), small(r.cashM)), true)]
    const why = r.code === 'wants' ? NOT_HERE[r.what] : r.code === 'way' && isLane(park.kind[r.cell]!) ? NOT_HERE.lane : (NOT_HERE as Partial<Record<string, string>>)[r.code]
    return why ? [line(null, why, true)] : []
  }
  const { park: after } = out
  const gain = Math.round(drawsOf(after) - drawsOf(park))
  const price = small(out.priceM)
  const said: HandLine[] = [line('money', gain ? `${price}, ${HAND_SAYS.brings(gain * A_GUEST_M)}` : price, gain < 0)]
  const was = new Map(reading(park).pens.map((p) => [p.pen.id, p])), now = reading(after).pens
  const names = (ids: readonly number[]): string => namesOf(ids.map((id) => penById(after, id)?.name ?? ''))
  const { put } = action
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
    }
  }
  const worth = (SCENERY_DOES.worth as readonly string[]).includes(kind) ? (kind as Worth) : null
  if (worth && put.length) {
    const on = now.filter((p) => p.walk.worth.includes(worth) && !was.get(p.pen.id)!.walk.worth.includes(worth))
    if (on.length) said.push(line('flower', GARDEN_SAYS.seen(names(on.map((p) => p.pen.id)))))
    else said.push(line('walk', put.some((p) => seenFrom(after, p).length) ? GARDEN_SAYS.seenAlready(kind === 'arch' ? 'an arch' : `a ${PIECE_NAME[kind].toLowerCase()}`) : GARDEN_SAYS.unseen))
  }
  if (kind === 'flowers' && put.length) {
    const by = new Set(put.flatMap((p) => reaches(after, middleOf(p)))), along = alongOf(after), before = alongOf(park)
    const beds = Math.max(0, ...[...by].map((c) => after.decor!.filter((p) => p.kind === 'flowers' && reaches(after, middleOf(p)).includes(c)).length))
    if ([...by].some((c) => along.rest[c] && !before.rest[c])) said.push(line('flower', GARDEN_SAYS.garden))
    else if (beds && beds < SCENERY_DOES.gardenBeds) said.push(line(null, GARDEN_SAYS.beds(beds)))
  }
  if ((kind === 'bench' || kind === 'stall') && put.length) {
    const by = put.flatMap((p) => reaches(after, middleOf(p)))
    const home = seenCells(after), rested = now.filter((p) => p.walk.rests > was.get(p.pen.id)!.walk.rests)
    const past = now.filter((p) => cellsTo(home, penEnds(p.pen).front).some((c) => by.includes(c))).reduce((n, p) => n + p.guests, 0)
    if (!by.length) said.push(line('walk', GARDEN_SAYS.unseen, true))
    else {
      if (kind === 'stall') said.push(line('walk', GARDEN_SAYS.passes(past)))
      if (rested.length) said.push(line('heart', GARDEN_SAYS.rests(names(rested.map((p) => p.pen.id)))))
      else if (kind === 'bench') said.push(line('walk', by.every((c) => home[c]! >= 0 && home[c]! < SCENERY_DOES.restEvery) ? GARDEN_SAYS.tooSoon : GARDEN_SAYS.sits))
    }
  }
  if (kind === 'lamp' && put.length) {
    const lit = now.filter((p) => p.walk.lit && !was.get(p.pen.id)!.walk.lit)
    if (lit.length) said.push(line('heart', GARDEN_SAYS.lit(names(lit.map((p) => p.pen.id)))))
    else {
      const home = seenCells(after), { lamp } = alongOf(after), by = put.flatMap((p) => reaches(after, middleOf(p)))
      const short = now.filter((p) => p.seen && !p.walk.lit).map((p) => ({ p, way: cellsTo(home, penEnds(p.pen).front) })).filter((x) => x.way.some((c) => by.includes(c)))
        .map(({ p, way }) => ({ name: p.pen.name, n: Math.ceil(way.length * SCENERY_DOES.litShare) - way.reduce((n, c) => n + lamp[c]!, 0) })).sort((a, b) => a.n - b.n)[0]
      said.push(short ? line(null, GARDEN_SAYS.lamps(short.n, short.name)) : line('walk', GARDEN_SAYS.unseen))
    }
  }
  if (SCENERY[kind].place === 'pen' && put[0]) {
    const pen = penAround(after, put[0].spot), does = COMES_TO[kind as keyof typeof COMES_TO]
    if (pen && does) said.push(nearRail(pen, middleOf(put[0])) ? line('heart', GARDEN_SAYS.closeBy(pen.name, does)) : line(null, GARDEN_SAYS.farOff(pen.name, does)))
  }
  said.push(...fromTheLines(park, after))
  return said
}

/** What it does to each open gondola's View: a statue its riders see, a roof over the yard they look down on, trees that hide an animal from a low cabin. */
function fromTheLines(park: FbPark, after: FbPark): HandLine[] {
  const was = readLines(park), now = readLines(after)
  return (after.lines ?? []).flatMap((l) => {
    const by = Math.round((now.get(l.id)!.view - (was.get(l.id)?.view ?? 0)) * 10) / 10
    return l.open && by !== 0 ? [line('ride', GARDEN_SAYS.fromLine(l.name, by), by < 0)] : []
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
  flowers: 1, hedge: 2.8, trees: 8, bench: 1.6, lamp: 6, wall: 4.6, stall: 5, fountain: 3.5, arch: 7, topiary: 5.5, statue: 10, roof: 6.5, rack: 3, pool: 0.5, shade: 8, post: 4,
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
  if (p.kind === 'bench') says = PIECE_SAYS.sat(n)
  else if (p.kind === 'stall') says = PIECE_SAYS.bought(n)
  else if ((SCENERY_DOES.worth as readonly string[]).includes(p.kind)) says = PIECE_SAYS.looked(n)
  else if (hiding(p.kind) && park.round >= STAR_ROUND.unspoilt) {
    const out = act(park, { type: 'decor', put: [], take: [p.id] })
    const was = new Map(reading(park).pens.map((r) => [r.pen.id, r.spoiledBy.length]))
    const shown = out.ok ? reading(out.park).pens.filter((r) => was.get(r.pen.id) === 0 && r.spoiledBy.length).map((r) => r.pen.name) : []
    if (shown.length) says = PIECE_SAYS.hides(namesOf(shown))
  }
  return { id: p.id, name: of ? of.name : PIECE_NAME[p.kind], says, backM: small(backM) }
}
