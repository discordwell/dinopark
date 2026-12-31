/**
 * Those the counted guests came with, drawn only: no rule, no price and no number knows of them. A party of the rules (core/running) is on its way most of the time, at the plan's pace, and stands a few seconds
 * at a rail: a year's park had one figure every sixty metres of walk, and nobody at its stalls, its bridges and its gate (measured, 2026-12-31: tools/look/crowd-count.ts). So for each guest an area has up to
 * `PLAN_LOOK.company` are drawn, the party itself among them, and the rest are families of one to three where there is something to see: at the rails of the pens, before the stalls, on the benches and the
 * boards over water, by the stations and the gate. They stay a while and stroll on to something near. They come and go by the doors the guests come and go by, as many as the guests are: where nobody comes nobody is.
 */
import { DAY_PLATFORM } from '../../assets/looks/brochure/index.ts'
import { guestScale } from '../../assets/looks/brochure/guests.ts'
import type { EntityView } from '../../contract/view.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { RUN_ESCAPE } from '../../core/data/running.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { H, W, isPath, linesHere, penById, penEnds, xOf, yOf, type FbPark, type FbPiece } from '../../core/frontback/park.ts'
import { stationPost } from '../../core/frontback/coasterAct.ts'
import { middleOf } from '../../core/frontback/pieces.ts'
import { railSquares } from '../../core/frontback/rules.ts'
import { nextCell } from '../../core/frontback/ways.ts'
import { createRng, type Rng } from '../../core/rng.ts'
import { gateOf, sightsIn, stepsTo } from '../../core/running/sights.ts'
import type { Party, Run } from '../../core/running/state.ts'
import type { Walker } from '../builder/crowd.ts'
import { fbMeadow } from '../builder/fbScene.ts'
import { boardsOf } from '../builder/walkBridge.ts'
import { ownGround } from '../builder/dayPlan.ts'
import { CHILD, type Placed } from './children.ts'

/** Metres a second they stroll, and how many times faster they go when all go home. */
const PACE = 3.8, HURRIES = 2.6
/** How much each thing draws. A crowd is a crowd where it stands together: spread evenly over a year's two hundred places nobody saw that there were three times as many. A pen's front by its stars. */
const DRAWS = { front: [8, 14, 24, 34], side: 5, rail: 0.7, stall: 6, table: 3, bench: 0.9, set: 3, water: 3, bridge: 0.8, station: 14, door: 9 } as const
/** Seconds they stay at a thing, from and to, and so many times longer where it draws as much as `MUCH`. */
const STAYS = [11, 30] as const, LONGER = 6, MUCH = 34
const longer = (s: { readonly draw: number }): number => 1 + (LONGER - 1) * Math.min(1, s.draw / MUCH)
/** Fewer guests than this share of those there were have been sent home. */
const SENT = 0.4
/** Of those who are there already as an area is first looked at, how many stand at something. */
const STANDING = 0.68
/** They stroll to what is near: something `NEAR` squares of walk farther off is chosen a quarter as often, and what lies beyond so many squares by one family in ten; those who went far were on their way most of the time. */
const NEAR = 2.5, FAR = { squares: 6, often: 0.1 } as const
/** Seconds between two families that come in; heads by which their number may be off before one comes or goes; and the seconds in which it follows the guests' own, which goes up and down with every party at
 * the gate: followed at once, most of them were on their way in or out. */
const COMES = 0.5, OFF_BY = 4, FOLLOWS = 45
/** How fast a figure closes on its place, a second, and never faster than so many times its pace; and radians a second it turns. */
const CLOSES = 4, CATCHES = 1.7, TURNS = 9
/** Metres on foot in a second of the guest's own walk, at life size (person.guest, read off the foot that stands). */
const STEP = 1.3
/** How high one's hip is over his feet at life size (the art's person.guest); drawn larger than so, they stand round a table and do not sit at it. */
const HIP = 0.7, SITS = 2.1
/** Pictures from one look of a family whether its place has been taken to the next. */
const LOOKS = 20
/** Places in the crowd's list kept for the counted. */
const RESERVE = 12
/** Metres from the middle of a walk's square to its rail before a pen where they stand, and along it. */
const AT_RAIL = { toward: 8.7, along: [-6.2, 0, 6.2] } as const

/** What one family does there: where its middle is and which way it looks; round a table or on a bench it sits. `slot`: at a pen's platform or one of its rails, the place of the rules' own there. */
interface Stand { readonly x: number; readonly y: number; readonly z: number; readonly facing: number; readonly as?: 'sits' | 'table' | 'talks'; readonly bench?: FbPiece; readonly slot?: number }
/** Something to see or to do: the square of the walk it is come to from, and how much it draws. */
interface Spot { readonly cell: number; readonly draw: number; readonly pen?: number; readonly stands: readonly Stand[] }

interface Figure { slot: number; x: number; y: number; z: number; facing: number; /** As he is drawn while his family stands settled. */ as?: Walker }
interface Family {
  readonly id: number
  readonly child: boolean
  readonly figures: Figure[]
  spot: Spot
  stand: Stand
  /** The squares it walks along to it, the last of them the spot's own; how far along them it is, metres; null: it is there. */
  way: { readonly cells: readonly number[]; gone: number } | null
  /** Seconds it stays yet. */
  left: number
  /** Metres it has gone, for its steps. */
  metres: number
  /** All of them stand where they are to, at a gap that wide between two: nothing of them is worked out till they go on. */
  settled: number | null
  /** It goes home, by this door; and whether it runs. */
  home: number | null
  runs?: true
}

/** What people.ts lends: a place in the crowd's list and back, where the rules' own stand at a rail, and how one sits on a bench of the player's. */
export interface Lends {
  take(): number | null
  give(slot: number): void
  rail(pen: number, cell: number, slot: number): Placed
  seated(bench: FbPiece, across: number): Placed
  /** Up on the boards, where he is over some. */
  onBoards(as: Walker): Walker
}
export interface Strollers {
  /** Those about, `seconds` on, each by his place in the crowd's list. `drawn`: how many figures the parties have; `waves`: pens whose animal has just called to its people; `out`: those whose animal is out: whoever is near runs for the nearest door. */
  frame(run: Run, seconds: number, half: number, drawn: number, waves: ReadonlySet<number>, out: readonly number[], lends: Lends): readonly { readonly slot: number; readonly as: Walker }[]
  /** Gives up one's place in the list, for one of the counted. */
  yields(): number | null
  /** Where each of them was drawn, and at which pen he stands, if at any. */
  at(): readonly { readonly slot: number; readonly x: number; readonly y: number; readonly z: number; readonly pen: number | null }[]
}

const dayOf = ownGround({ width: W, height: H, cellWorldMetres: M })
const mid = (cell: number): { readonly x: number; readonly z: number } => ({ x: (xOf(cell) + 0.5) * M, z: (yOf(cell) + 0.5) * M })
const TOWARD = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] } as const
const cellAt = (x: number, z: number): number => Math.floor(z / M) * W + Math.floor(x / M)

/** The things of the player's own people stand before. */
const LOOKED_AT: ReadonlySet<string> = new Set(['stall', 'statue', 'fountain', 'topiary', 'bandstand', 'kites', 'easel', 'telescope'])

/** All there is to stand at in a park. */
function spotsOf(run: Run, lends: Lends): readonly Spot[] {
  const { park } = run, out: Spot[] = []
  const walked = (cell: number): boolean => cell >= 0 && isPath(park.kind[cell]!)
  /** The square of the walk a thing is come to from: its own, or one beside it. */
  const from = (x: number, z: number): number => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => cellAt(x + i! * M * 0.6, z + j! * M * 0.6)).find(walked) ?? -1
  const before = (x: number, z: number, [fx, fz]: readonly [number, number], out_: number, across: number): Stand => ({ x: x + fx * out_ - fz * across, y: 0, z: z + fz * out_ + fx * across, facing: Math.atan2(-fx, -fz) })

  const sights = sightsIn(run), railed = new Set<number>()
  for (const s of sights) {
    if (s.line || s.aboard) continue
    for (const [cell, room, draw] of [[s.front, 22, DRAWS.front[s.stars]] as const, ...(s.rails ?? []).map((r) => [r.cell, 8, DRAWS.side] as const)]) {
      if (!walked(cell)) continue
      railed.add(cell)
      out.push({ cell, draw, pen: s.pen, stands: Array.from({ length: room }, (_, slot) => { const { x, y, z, facing } = lends.rail(s.pen, cell, slot); return { x, y, z, facing: facing ?? 0, slot } }) })
    }
  }
  for (const { pen, cell, to } of railSquares(park)) {
    if (railed.has(cell)) continue
    const c = mid(cell), [tx, tz] = TOWARD[to]
    out.push({ cell, draw: DRAWS.rail, pen: pen.id, stands: AT_RAIL.along.map((by) => ({ x: c.x + tx * AT_RAIL.toward - tz * by, y: 0, z: c.z + tz * AT_RAIL.toward + tx * by, facing: Math.atan2(tx, tz) })) })
  }
  for (const e of dayOf(fbMeadow(park)).life as readonly EntityView[]) {
    const { x, z } = e.at, cell = from(x, z), f = [Math.sin(e.facing), Math.cos(e.facing)] as const
    if (cell < 0) continue
    if (e.asset === 'prop.ices') out.push({ cell, draw: DRAWS.stall, stands: [before(x, z, f, 3.3, -0.9), before(x, z, f, 4.6, 1.8), before(x, z, f, 6.4, -1.2)] })
    else if (e.asset === 'prop.parasol') out.push({ cell, draw: DRAWS.table, stands: [{ x, y: 0.54 * e.scale, z, facing: e.facing, as: 'table' }] })
    else if (e.asset === 'prop.bench') out.push({ cell, draw: DRAWS.bench, stands: [{ x, y: 0.484, z, facing: e.facing, as: 'sits' }] })
  }
  for (const piece of park.decor ?? []) {
    const { x, z } = middleOf(piece), cell = from(x, z), f = TOWARD[piece.turn]
    if (cell < 0) continue
    if (piece.kind === 'bench') { const s = lends.seated(piece, 0); out.push({ cell, draw: DRAWS.bench, stands: [{ x: s.x, y: s.y, z: s.z, facing: s.facing ?? 0, as: 'sits', bench: piece }] }) }
    else if (LOOKED_AT.has(piece.kind)) out.push({ cell, draw: piece.kind === 'stall' ? DRAWS.stall : DRAWS.set, stands: [before(x, z, f, 4.4, -2), before(x, z, f, 5.6, 1.9)] })
  }
  for (const [cell, shape] of boardsOf(park)) {
    if (!walked(cell)) continue
    const c = mid(cell), alongZ = (shape.walk & 5) !== 0
    out.push({ cell, draw: shape.low ? DRAWS.water : DRAWS.bridge, stands: [[-5, -1], [4, 1], [6, -1]].map(([along, side]) => ({ x: c.x + (alongZ ? side! * 9 : along!), y: 0, z: c.z + (alongZ ? along! : side! * 9), facing: alongZ ? (side! * Math.PI) / 2 : side! > 0 ? 0 : Math.PI })) })
  }
  const stations = [...linesHere(park).flatMap((l) => l.posts.flatMap((p) => (p.what === 'station' ? [p.corner] : []))), ...(park.coasters ?? []).flatMap((c) => { const p = stationPost(c.station); return p.what === 'station' ? [p.corner] : [] })].map((corner) => ({ x: (xOf(corner) + 1) * M, z: (yOf(corner) + 1) * M }))
  for (const s of sights) {
    if (!s.line || !walked(s.front) || !stations.length) continue
    const c = mid(s.front), to = stations.reduce((a, b) => (Math.hypot(b.x - c.x, b.z - c.z) < Math.hypot(a.x - c.x, a.z - c.z) ? b : a)), d = Math.hypot(to.x - c.x, to.z - c.z) || 1, f = [(c.x - to.x) / d, (c.z - to.z) / d] as const
    out.push({ cell: s.front, draw: DRAWS.station, stands: [before(c.x, c.z, f, 1, -2.6), before(c.x, c.z, f, -1.4, 2.4), before(c.x, c.z, f, 3.2, 1)] })
  }
  for (const cell of doorsOf(run)) {
    const c = mid(cell)
    out.push({ cell, draw: DRAWS.door, stands: [[-3, 1.5], [2.8, -2.2], [0.4, 5.4]].map(([x, z], i) => ({ x: c.x + x!, y: 0, z: c.z + z!, facing: i * 2.1, as: 'talks' })) })
  }
  return out
}
/** The doors the guests come and go by: the gate, and those of the hotels a walk leads to. */
const doors = new WeakMap<Int16Array, readonly number[]>()
function doorsOf({ park, offers }: Run): readonly number[] {
  if (!offers) return [gateOf(park)].filter((c) => isPath(park.kind[c]!))
  let all = doors.get(offers.homes)
  if (!all) doors.set(offers.homes, (all = [...new Set(offers.homes)].filter((c) => c >= 0 && isPath(park.kind[c]!))))
  return all
}

export function createStrollers(): Strollers {
  const families = new Map<number, Family>()
  let rng: Rng | null = null, beat = 0, next = 0, waits = 0, guests = 0, figures = 0, loose: readonly number[] = [], spots: readonly Spot[] = [], of: readonly unknown[] = [], shown: ReturnType<Strollers['at']> = []

  const taken = (stand: Stand, run: Run, spot: Spot, but?: Family): boolean =>
    [...families.values()].some((f) => f !== but && f.stand === stand)
    || run.parties.some((p) => (stand.slot !== undefined ? p.doing === 'look' && p.pen === spot.pen && p.at === spot.cell && p.slot === stand.slot : stand.bench !== undefined && p.doing === 'rest' && p.seat === stand.bench.id))
  const free = (run: Run, spot: Spot, but?: Family): readonly Stand[] => (spot.pen !== undefined && (run.shut.has(spot.pen) || loose.includes(spot.pen)) ? [] : spot.stands.filter((s) => !taken(s, run, spot, but)))
  const pick = <T>(all: readonly T[], weight: (of: T) => number): T | null => {
    let left = rng!.next() * all.reduce((n, a) => n + weight(a), 0)
    return all.find((a) => (left -= weight(a)) < 0) ?? null
  }
  /** Something with room for a family, the nearer to the square the sooner; from nowhere, anywhere. */
  const somewhere = (run: Run, cell: number | null, not?: Spot): Spot | null => {
    const steps = cell === null ? null : stepsTo(run.park, cell, true)
    const all = spots.filter((s) => s !== not && (steps === null || steps[s.cell]! >= 0) && free(run, s).length > 0), by = steps === null || rng!.next() < FAR.often ? [] : all.filter((s) => steps[s.cell]! <= FAR.squares)
    return pick(by.length ? by : all, (s) => (steps === null ? s.draw * longer(s) : s.draw / (steps[s.cell]! + NEAR) ** 2))
  }
  const wayTo = (park: FbPark, from: number, to: number, id: number): Family['way'] => {
    const field = stepsTo(park, to, true), cells = [from]
    while (cells.at(-1) !== to) { const c = nextCell(field, cells.at(-1)!, id); if (c < 0) return null; cells.push(c) }
    return { cells, gone: 0 }
  }
  const lengthOf = (cells: readonly number[]): number => Math.max(0, (cells.length - 1) * M)
  const goTo = (run: Run, f: Family, spot: Spot, from: number): void => {
    const room = free(run, spot)
    f.settled = null
    f.spot = spot
    f.stand = room[rng!.int(room.length)]!
    f.way = from === spot.cell ? null : wayTo(run.park, from, spot.cell, f.id)
    f.left = (STAYS[0] + rng!.next() * (STAYS[1] - STAYS[0])) * longer(spot)
  }
  /** The square of the walk it is on. */
  const on = (f: Family): number => (f.way ? f.way.cells[Math.min(f.way.cells.length - 1, Math.round(f.way.gone / M))]! : f.spot.cell)
  /** Where one of them is to be. `gap`: metres between two side by side, by how large they are drawn. */
  const aim = (f: Family, k: number, gap: number, size: number, lends: Lends): Placed => {
    const n = f.figures.length
    if (f.way) {
      const { cells, gone } = f.way, i = Math.min(cells.length - 2, Math.floor(gone / M)), a = mid(cells[i]!), b = mid(cells[i + 1]!), t = gone / M - i, dx = (b.x - a.x) / M, dz = (b.z - a.z) / M
      // Side by side, on the right of the way they go; the third goes a step behind them, between.
      const side = 0.5 + (f.id % 4) * 0.55 + (k === 2 ? 0.5 : k) * gap, back = k === 2 ? gap : 0
      return { x: a.x + (b.x - a.x) * t - dz * side - dx * back, y: 0, z: a.z + (b.z - a.z) * t + dx * side - dz * back, facing: null }
    }
    const s = f.stand, c = Math.cos(s.facing), si = Math.sin(s.facing), hip = HIP * size
    if (s.as === 'table') { const a = s.facing + (k * Math.PI) / 2, r = 1.82; return { x: s.x + Math.sin(a) * r, y: s.y - hip * (size > SITS ? 0 : 1), z: s.z + Math.cos(a) * r, facing: a + Math.PI, clip: size > SITS ? 'idle' : 'sit' } }
    if (s.as === 'talks') { const a = s.facing + (k * 2 * Math.PI) / Math.max(2, n); return { x: s.x + Math.sin(a) * gap * 0.8, y: 0, z: s.z + Math.cos(a) * gap * 0.8, facing: a + Math.PI, clip: 'idle' } }
    if (s.as === 'sits') {
      if (k === 2) return { x: s.x + si * 1.7, y: 0, z: s.z + c * 1.7, facing: s.facing + Math.PI, clip: 'idle' }
      const across = (k - (Math.min(2, n) - 1) / 2) * Math.min(1.1, gap)
      return s.bench ? lends.seated(s.bench, across) : { x: s.x + c * across, y: s.y - hip, z: s.z - si * across, facing: s.facing, clip: 'sit' }
    }
    const across = (k - (n - 1) / 2) * Math.min(gap, s.y > 0 ? DAY_PLATFORM.scale : 9)
    return { x: s.x + c * across, y: s.y, z: s.z - si * across, facing: s.facing, clip: 'idle' }
  }
  /** Home by the nearest door. */
  const goHome = (run: Run, f: Family): void => {
    const by = doorsOf(run), cell = on(f)
    if (!by.length) return
    f.home = by.reduce((a, b) => (stepsTo(run.park, b, true)[cell]! < stepsTo(run.park, a, true)[cell]! ? b : a))
    f.way = cell === f.home ? null : wayTo(run.park, cell, f.home, f.id)
    f.settled = null
  }
  const leave = (f: Family, lends: Lends): void => { for (const g of f.figures) lends.give(g.slot); families.delete(f.id) }
  const arrive = (run: Run, size: number, lends: Lends, there: boolean): Family | null => {
    const by = there ? [] : doorsOf(run), door = by.length ? by[rng!.int(by.length)]! : null
    if (!there && door === null) return null
    const spot = somewhere(run, door)
    if (!spot) return null
    const slots: number[] = []
    for (let k = 0; k < size; k++) { const s = lends.take(); if (s === null) break; slots.push(s) }
    if (!slots.length) return null
    const f: Family = { id: next++, child: slots.length === 3 || (slots.length === 2 && rng!.next() < 0.35), figures: slots.map((slot) => ({ slot, x: NaN, y: 0, z: 0, facing: 0 })), spot, stand: spot.stands[0]!, way: null, left: 0, metres: rng!.next() * 9, settled: null, home: null }
    goTo(run, f, spot, door ?? spot.cell)
    if (there) {
      f.left *= rng!.next()
      // Some are between two things already.
      if (rng!.next() > STANDING) { const to = somewhere(run, spot.cell, spot); if (to) { goTo(run, f, to, spot.cell); if (f.way) f.way.gone = rng!.next() * lengthOf(f.way.cells) } }
    }
    families.set(f.id, f)
    return f
  }

  return {
    frame(run, seconds, half, drawn, waves, out, lends) {
      const { park } = run
      loose = out
      beat++
      rng ??= createRng(park.mapSeed).fork('strollers')
      const now = [park.kind, park.pens, park.decor, park.buildings, park.lines, park.coasters, run.offers?.sights, run.offers?.homes]
      if (now.some((o, i) => o !== of[i])) {
        of = now
        spots = spotsOf(run, lends)
        // What they stood at stands otherwise now: they go to what there is, those whose walk was taken up are there at once.
        for (const f of [...families.values()]) {
          const cell = on(f), same = spots.find((s) => s.cell === f.spot.cell && s.pen === f.spot.pen && s.stands.length === f.spot.stands.length)
          if (same && isPath(park.kind[cell]!) && (!f.way || f.way.cells.every((c) => isPath(park.kind[c]!)))) { f.stand = same.stands[f.spot.stands.indexOf(f.stand)] ?? same.stands[0]!; f.spot = same; f.settled = null; continue }
          const to = somewhere(run, isPath(park.kind[cell]!) ? cell : null)
          if (to) goTo(run, f, to, isPath(park.kind[cell]!) ? cell : to.cell)
          else leave(f, lends)
        }
      }
      const counted = run.parties.reduce((n, p) => n + p.size, 0)
      // The guests are sent home all at once, or he looks here for the first time.
      const atOnce = !families.size || counted < guests * SENT, slowly = atOnce ? 1 : 1 - Math.exp(-seconds / FOLLOWS)
      guests += (counted - guests) * slowly
      figures += (drawn - figures) * slowly
      // Where the counted alone are as many as are drawn, as in a zoo of a thousand, nobody has company.
      const want = figures > PLAN_LOOK.maxGuests - RESERVE ? 0 : Math.round(Math.max(0, Math.min(PLAN_LOOK.maxWithCompany - RESERVE, PLAN_LOOK.company * guests) - figures))
      const heads = (): number => [...families.values()].reduce((n, f) => n + (f.home === null ? f.figures.length : 0), 0), sizeOf = (): number => [2, 3, 2, 1, 3, 2][rng!.int(6)]!
      if (!families.size && want > 0) for (let tries = 0, n = 0; n < want && tries < 400; tries++) n += arrive(run, Math.min(want - n, sizeOf()), lends, true)?.figures.length ?? 0
      waits -= seconds
      const has = heads(), hurry = has > OFF_BY && has > want * 1.8
      for (const id of out) {
        const pen = penById(park, id), steps = pen && stepsTo(park, penEnds(pen).front, true)
        if (steps) for (const f of families.values()) { const far = steps[on(f)]!; if (!f.runs && far >= 0 && far <= RUN_ESCAPE.scareCells) { goHome(run, f); f.runs = true } }
      }
      if (has < want - OFF_BY && waits <= 0 && !out.length) { waits = COMES; arrive(run, sizeOf(), lends, false) }
      // Too many: whoever has stayed longest goes home, and all at once where the guests are sent.
      for (let over = has - want - OFF_BY; over > 0; ) {
        const f = [...families.values()].filter((g) => g.home === null && (hurry || !g.way)).sort((a, b) => a.left - b.left)[0]
        if (!f) break
        goHome(run, f)
        if (f.home === null) break
        over -= f.figures.length
      }

      const size = guestScale(half), gap = Math.max(0.9, 0.62 * size), close = 1 - Math.exp(-seconds * CLOSES), all: { slot: number; as: Walker }[] = [], places: { slot: number; x: number; y: number; z: number; pen: number | null }[] = []
      for (const f of [...families.values()]) {
        if (f.way) {
          const go = PACE * (f.runs || (f.home !== null && hurry) ? HURRIES : 1) * seconds
          f.way.gone += go
          f.metres += go
          if (f.way.gone >= lengthOf(f.way.cells)) f.way = null
        } else if (f.home === null) {
          f.left -= seconds
          if (f.left <= 0) { const to = somewhere(run, f.spot.cell, f.spot); if (to) goTo(run, f, to, f.spot.cell); else f.left = STAYS[0] }
          // One of the counted has come to this very place: it makes room.
          else if ((beat + f.id) % LOOKS === 0 && taken(f.stand, run, f.spot, f)) { const other = free(run, f.spot, f)[0]; f.settled = null; if (other) f.stand = other; else f.left = 0 }
        }
        if (f.home !== null && !f.way) { leave(f, lends); continue }
        const last = f.figures.length - 1, waved = f.spot.pen !== undefined && waves.has(f.spot.pen)
        if (f.settled === gap && !f.way && !waved) { for (const g of f.figures) { all.push({ slot: g.slot, as: g.as! }); places.push({ slot: g.slot, x: g.x, y: g.y, z: g.z, pen: f.spot.pen ?? null }) } continue }
        let rests = !f.way && !waved
        f.figures.forEach((g, k) => {
          const to = aim(f, k, gap, size, lends)
          if (Number.isNaN(g.x)) { g.x = to.x; g.y = to.y; g.z = to.z; g.facing = to.facing ?? 0 }
          const off = Math.hypot(to.x - g.x, to.z - g.z), k_ = Math.min(close, (PACE * CATCHES * (f.runs || (f.home !== null && hurry) ? HURRIES : 1) * seconds) / (off || 1)), dx = (to.x - g.x) * k_, dz = (to.z - g.z) * k_, moves = Math.hypot(dx, dz) > seconds * 0.9
          g.x += dx; g.z += dz; g.y += (to.y - g.y) * close
          const wants = moves ? Math.atan2(dx, dz) : to.facing ?? g.facing, by = Math.atan2(Math.sin(wants - g.facing), Math.cos(wants - g.facing))
          g.facing += Math.max(-TURNS * seconds, Math.min(TURNS * seconds, by))
          const walks = f.way !== null || moves, waving = !walks && to.clip === 'idle' && waved && (f.id + k) % 4 !== 3
          if (off > 0.02 || Math.abs(by) > 0.01 || Math.abs(to.y - g.y) > 0.02) rests = false
          g.as = lends.onBoards({ x: g.x, y: g.y, z: g.z, facing: g.facing, variant: g.slot, ...(f.child && k === last ? { size: CHILD } : {}), ...(walks ? { clipTime: f.metres / (STEP * size) + k * 0.4 } : { clip: waving ? 'wave' as const : to.clip ?? 'idle', ...(to.clip === 'sit' ? { sits: true as const } : {}) }) })
          all.push({ slot: g.slot, as: g.as })
          places.push({ slot: g.slot, x: g.x, y: g.y, z: g.z, pen: f.way ? null : f.spot.pen ?? null })
        })
        f.settled = rests ? gap : null
      }
      shown = places
      return all
    },
    yields() {
      const f = [...families.values()].at(-1)
      if (!f) return null
      const { slot } = f.figures.pop()!
      if (!f.figures.length) families.delete(f.id)
      return slot
    },
    at: () => shown,
  }
}
/** Of the counted, the one whose words fit whoever stands there: who looks at that pen, or has seen it; else any, always the same. */
export function speaksFor(run: Run, pen: number | null, slot: number): Party | null {
  const all = run.parties, by = pen === null ? undefined : all.find((p) => p.doing === 'look' && p.pen === pen) ?? all.find((p) => p.seen.includes(pen))
  return by ?? all[slot % Math.max(1, all.length)] ?? null
}
