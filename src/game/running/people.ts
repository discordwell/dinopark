/**
 * The running zoo's people as the plan draws them: each party of src/core/running as one to three figures where the
 * rules have it, walking between the cells it walks between, at the rail of the platform it looks from or in the line
 * for it; and the keepers on their lanes. A figure keeps one copy of the crowd's from the gate to the gate, and a copy
 * nobody wears stands unseen, so people who come and go never make the crowd again (crowd.ts).
 */
import { walksUp } from '../../core/frontback/moments.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { RUN_GUESTS, RUN_KEEPERS } from '../../core/data/running.ts'
import { cameOver } from '../../core/running/cameOver.ts'
import { guestOutfits } from '../../assets/looks/brochure/index.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { COASTER_ART } from '../../assets/looks/brochure/coaster/index.ts'
import { GONDOLA } from '../../assets/looks/brochure/gondola/index.ts'
import { coasterById } from '../../core/frontback/coasterRead.ts'
import { stationPost } from '../../core/frontback/coasterAct.ts'
import { rideById } from '../../core/frontback/rides.ts'
import { linesHere, penById, penEnds, sideOf, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { LINE_CABINS } from '../../core/data/gondola.ts'
import { middleOf } from '../../core/frontback/pieces.ts'
import { isFolkThing } from '../../core/data/folk.ts'
import { folkHand } from '../../assets/looks/brochure/folk/index.ts'
import { nextCell } from '../../core/frontback/ways.ts'
import { eveningNow } from '../../core/running/evening.ts'
import { sightsIn, stepsTo } from '../../core/running/sights.ts'
import { createEveningCrowd } from './eveningCrowd.ts'
import type { Party, Run } from '../../core/running/state.ts'
import { strollAt } from '../../core/running/stroll.ts'
import type { EntityView, GuestView } from '../../contract/view.ts'
import { guestScale } from '../../assets/looks/brochure/guests.ts'
import { cellCentre } from '../builder/fbScene.ts'
import { gateCell } from '../builder/backGate.ts'
import { belowViews, doorstep, fromBelow, seenThere } from '../builder/staffway.ts'
import { headroom, onBoards } from '../builder/walkBridge.ts'
import type { Walker } from '../builder/crowd.ts'
import type { PlayNow } from '../builder/playParts.ts'
import { childrenOf } from '../../core/running/playground.ts'
import { CHILD, createChildren, createPlayHeard, type Placed, type PlayHeard } from './children.ts'
import { createStrollers, type Lends, type Strollers } from './strollers.ts'
import { DAY_PLATFORM } from '../../assets/looks/brochure/index.ts'
import { KEEPER_SIX } from '../../assets/looks/brochure/assets/person.keeper.ts'

const M = CELL_WORLD_METRES
/** The crowd's copies, taken in this many at a time as the zoo fills; never more than the plan draws. */
const POOL_STEP = 40
/** Figures a party is drawn as, by how many parties are inside when it comes: a full zoo is drawn a figure a party. */
const figuresOf = (size: number, inside: number): number => Math.min(size, inside < 45 ? 3 : inside < 90 ? 2 : 1)
/** How many of the `n` figures of a party are its children: the last of them (R439). */
const smallOf = (p: Party, n: number): number => Math.min(childrenOf(p.size), n - 1)
/** How fast a drawn figure closes on its place, a second of play at the first speed: corners are rounded, not turned on a point. */
const CLOSES = 5

/** Places on a platform's floor, metres from its middle, and how high that floor is: until 2026-12-27 they stood a metre and a third too low, under its boards, for by day it is laid larger. */
const DECK = [-3.6, 3.6, -5.2, 2]
/** Seen from above: two rows of them, for behind and under a deck nobody saw how many had come (2026-12-31); along it, and toward the pen. */
const DECK_ABOVE = [[-3.3, 1.7], [3.3, 1.7], [-7.4, 1.7], [7.4, 1.7], [-5.3, -1.1], [5.3, -1.1], [-2, -1.5], [8.2, -1.3]] as const
const deckY = (tower: 3 | 5 | null): number => DAY_PLATFORM.y + DAY_PLATFORM.scale * (tower ? DAY_PLATFORM.tower : DAY_PLATFORM.floor)
/** Metres from the platform's middle toward the pen of each row that stands at its fence, then behind the platform. */
const ROWS = [9.6, 6.4, -5, -8]
/** And from above, on the walk before the platform alone. */
const ROWS_ABOVE = [-6, -8.6]
/** And of each row at a rail with no platform. */
const RAIL_ROWS = [9.4, 6.2]

/** The way a piece's front looks. */
const TOWARD = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] } as const

/** The film crew's places: metres along the fence and toward it from the platform's middle, and how each is turned from the pen. */
const CREW = [[-2, 7, 0], [1.4, 6.4, 0.4], [4.6, 8.6, 2.4]] as const

interface Figure {
  readonly slot: number
  x: number
  y: number
  z: number
  facing: number
  /** It sits on something that moves, and goes with it. */
  on?: boolean
}
interface Drawn {
  figures: readonly Figure[]
  /** Come over from the next zone (running/cameOver.ts): how far behind its place each of them was, and since when; they catch up as they walk on. */
  behind?: { readonly tick: number; readonly by: readonly { readonly x: number; readonly z: number }[] } | undefined
}
/** Each party as whichever of these last drew it, for the one that draws it next. */
const stood = new WeakMap<Party, Drawn>()
/** Cells they walk till they have caught up. */
const CATCH_UP = 3

export interface PartyAt {
  readonly party: Party
  /** Its first figure's place among the guests drawn. */
  readonly slot: number
  readonly x: number
  readonly y: number
  readonly z: number
}

export interface People {
  /** Everyone `frac` of a tick past the run's own, `seconds` of the zoo's life after the last frame. */
  /** `called`: pens whose animal has just called to its platform: the people there wave back. */
  /** `clear`: metres round the middle of the way of the town's last day on which nobody of them is drawn while the town stands by it (walkShow.ts). */
  /** `six`: the keepers by name are drawn by somebody else (sixByDay.ts). `half`: metres of half the view's height, by which people and what they sit on are drawn larger. */
  /** `his`: pieces at which one with something of his own to do is just now, and the places there that are his (folk.ts `has`). */
  frame(run: Run, frac: number, seconds: number, called?: ReadonlySet<number>, clear?: (x: number, z: number, y: number) => boolean, six?: boolean, half?: number, his?: ReadonlyMap<number, readonly number[]>, /** Pens whose animal is out. */ out?: readonly number[]): { readonly guests: readonly Walker[]; readonly keepers: readonly GuestView[]; /** And those on their way under the grass, with their carts. */ readonly below: readonly EntityView[]; /** What the children of the garden have set going (R439). */ readonly play: PlayNow }
  /** Where each party stands as last drawn, its first figure. */
  at(): readonly PartyAt[]
  /** And those they came with, who are drawn and not counted (strollers.ts). */
  others(): ReturnType<Strollers['at']>
  /** He is among them on his feet (R444), and sees where theirs go. */
  beside(is: boolean): void
  /** Where the `k`th of the `of` people of a party should be, whether the park has that party or it is one more like it (beside.ts). */
  aims(run: Run, p: Party, k: number, of: number, frac: number): Placed
  /** What is heard of the children at play as last drawn (children.ts): `seen`: a place is on the page; `wall`: the page's own seconds since the last frame. */
  heard(seen: (x: number, z: number) => boolean, wall: number): readonly PlayHeard[]
}

const NOBODYS: ReadonlyMap<number, readonly number[]> = new Map()
/** One party that looks at a pen, for where it would stand. */
const AT_RAIL: Party = { id: 0, size: 1, home: -1, at: 0, to: 0, step: 0, of: 1, doing: 'look', until: 0, slot: 0, pen: 0, came: 0, answered: false, seen: [], used: [], trod: [], wants: 0, legs: 0, since: 0, pretty: [], piece: -1, seat: -1, bought: false, spentM: 0, thought: null, thoughtAt: 0 }
const HIDDEN: Walker = { x: -500, z: -500, facing: 0, variant: 0, hidden: true }

/** `seat`: where the `k`th of a gondola's cabin sits (gondolaScene.ts); null while it is not drawn. */
export function createPeople(seat: (line: number, cabin: number, k: number) => { x: number; y: number; z: number; facing: number } | null = () => null): People {
  const drawn = new Map<number, Drawn>(), evening = createEveningCrowd()
  const free: number[] = []
  let pool = 0
  /** Platforms where people wave to the animal that called, and for how long yet. */
  const cheer = new Map<number, number>()
  let places: PartyAt[] = []
  const children = createChildren(), hears = createPlayHeard(), strollers = createStrollers()
  let beside = false, theirs = NOBODYS
  let clock = 0, last: { readonly run: Run; readonly now: number; readonly half: number } | null = null
  /** `dressed`: the copy they were drawn by before, whose clothes they still have on (guestOutfits: every so many are the same). */
  const slot = (dressed?: number, most: number = PLAN_LOOK.maxGuests): number | null => {
    if (most === PLAN_LOOK.maxGuests && [...drawn.values()].reduce((n, d) => n + d.figures.length, 0) >= most) return null
    const same = (): number => (dressed === undefined ? free.length - 1 : free.findIndex((s) => s % guestOutfits === dressed % guestOutfits))
    while (same() < 0 && pool < PLAN_LOOK.maxWithCompany) {
      for (let i = 0; i < POOL_STEP; i++) free.push(pool + POOL_STEP - 1 - i)
      pool += POOL_STEP
    }
    const at = same()
    return at < 0 ? free.pop() ?? strollers.yields() : free.splice(at, 1)[0]!
  }

  /** A copy from the last figure of whoever stands farthest back at a rail; null: nobody is drawn there. */
  const takeOne = (run: Run): number | null => {
    const from = run.parties.filter((q) => q.doing === 'look' && drawn.get(q.id)?.figures.length).sort((q, r) => r.slot - q.slot)[0], theirs = from && drawn.get(from.id)!
    const last = theirs?.figures.at(-1)
    if (!theirs || !last) return null
    theirs.figures = theirs.figures.slice(0, -1)
    return last.slot
  }

  /** Where a party's figure `k` of so many should be, and which way it looks: up on the boards, where its way goes over a bridge. */
  const aim = (run: Run, p: Party, k: number, frac: number, of?: number): Placed => onBoards(run.park, stands(run, p, k, frac, of))
  const stands = (run: Run, p: Party, k: number, frac: number, of = drawn.get(p.id)?.figures.length ?? figuresOf(p.size, run.parties.length)): Placed => {
    const { park } = run
    if (p.doing === 'rest' && p.play) {
      const first = of - smallOf(p, of), at = k >= first ? children.child(p, k - first) : children.grown(p, k)
      if (at) return at
    }
    if (p.doing === 'walk') {
      const a = cellCentre(p.at), b = cellCentre(p.to)
      const t = p.of > 0 ? Math.min(1, (p.step + (p.at === p.to ? 0 : frac)) / p.of) : 0
      const dx = Math.sign(b.x - a.x), dz = Math.sign(b.z - a.z)
      // They keep to the right of the way they go, each party on a line of its own.
      // Beside a man on his feet they keep to the paving, and off the lamps and the flowers along its edge.
      // Seen from above two go side by side, as wide apart as they are drawn large, and the third a step behind, between them.
      const gap = Math.max(1.1, 0.62 * guestScale(last?.half ?? PLAN_LOOK.guestLifeSizeBelow))
      const side = beside ? 1.1 + (p.id % 5) * 0.75 + (k === 1 ? 0.8 : 0) : 2 + (p.id % 5) * 1.15 + (k === 2 ? 0.5 : k) * gap
      const back = beside ? k * 1.9 : k === 2 ? gap : 0
      return { x: a.x + (b.x - a.x) * t - dz * side - dx * back, y: 0, z: a.z + (b.z - a.z) * t + dx * side - dz * back, facing: null }
    }
    if (p.doing === 'rest' && p.stroll) {
      // About the garden by the ride's stairs: each party a little apart, its people side by side before a thing and one after another between two.
      const at = strollAt(park, p.at, p.stroll, run.tick + frac), n = (p.id % 5) - 2, ax = -at.dz, az = at.dx
      if (at.walks) return { x: at.x + ax * n * 1.1 - at.dx * k * 1.9, y: 0, z: at.z + az * n * 1.1 - at.dz * k * 1.9, facing: null }
      const out = p.stroll.pieces.length ? 0 : -4 - (p.id % 3) * 2, across = n * (p.stroll.pieces.length ? 1.9 : 3.4) + (k - 1) * 1.5
      return { x: at.x + ax * across + at.dx * out, y: 0, z: at.z + az * across + at.dz * out, facing: Math.atan2(at.dx, at.dz) }
    }
    if (p.doing === 'rest') {
      // On the bench, its people side by side; more than it holds stand about it, and on a garden's edge they sit anywhere.
      const piece = park.decor?.find((d) => d.id === p.seat)
      const c = piece ? middleOf(piece) : cellCentre(p.at)
      const [fx, fz] = piece ? TOWARD[piece.turn] : TOWARD.south
      const n = (p.id % 3) - 1, across = piece?.kind === 'bench' ? (k - 0.5) * 1.3 + n * 0.5 : (k - 1) * 1.6 + n * 2.4
      // R349: before a statue of what happened here they stand and look up at it, those behind over the heads of those before.
      if (piece?.kind === 'statue' && !walksUp(park, p.at, piece)) {
        // Where a fence is between they stop on the walk, and look over.
        const on = cellCentre(p.at), dx = c.x - on.x, dz = c.z - on.z, l = Math.hypot(dx, dz) || 1
        return { x: on.x + (dx / l) * 2.2 - (dz / l) * across, y: 0, z: on.z + (dz / l) * 2.2 + (dx / l) * across, facing: Math.atan2(dx, dz) }
      }
      if (piece?.kind === 'statue') { const far = 5.4 + (p.id % 3) * 1.5; return { x: c.x + fx * far + fz * across * 1.3, y: 0, z: c.z + fz * far + fx * across * 1.3, facing: Math.atan2(-fx, -fz) } }
      if (piece?.kind === 'bench' && k < 2) return children.seated(piece, across)
      if (piece && isFolkThing(piece.kind)) {
        // At what was built for one of the ten: on the places it has, but for his own while he is there; whoever finds none stands before it.
        const before = run.parties.filter((q) => q.doing === 'rest' && q.seat === piece.id && q.id < p.id).reduce((m, q) => m + Math.min(2, q.size), 0)
        const place = k < 2 ? folkHand.places[piece.kind].filter((_, i) => !theirs.get(piece.id)?.includes(i))[before + k] : undefined
        if (place) return children.placed(piece, place)
      }
      const out = piece?.kind === 'bench' ? 2 : 3.6 + (p.id % 2) * 1.2
      return { x: c.x + fx * out + fz * across, y: 0, z: c.z + fz * out + fx * across, facing: Math.atan2(fx, fz) }
    }
    if (p.doing === 'ride' && p.ride) {
      // Two parties to a cabin: the second behind the first.
      const others = run.parties.filter((q) => q.doing === 'ride' && q.ride?.line === p.ride!.line && q.ride.cabin === p.ride!.cabin && q.id < p.id).length
      return seat(p.ride.line, p.ride.cabin, others * 2 + k) ?? { ...cellCentre(p.at), y: 0, facing: null }
    }
    const s = p.ride ? undefined : sightsIn(run).find((x) => x.pen === p.pen)
    // At the platform, or along one of the rails round a pen.
    const rail = s?.rails?.find((r) => r.cell === p.at), look = rail?.look ?? s?.look
    const front = cellCentre(s && !rail ? s.front : p.at)
    const to = look ? { x: look[0], z: look[1] } : towards(park, p.pen, front)
    // Across the rail: along the fence, left and right of the middle.
    const ax = -to.z, az = to.x
    if (p.doing === 'look') {
      const facing = Math.atan2(to.x, to.z)
      if (look) {
        const row = Math.floor(p.slot / 5), col = p.slot % 5
        const across = (col % 2 ? 1 : -1) * Math.ceil(col / 2) * 4.4 + (k - 0.5) * 1.3, in_ = RAIL_ROWS[Math.min(row, 1)]! - (k === 2 ? 1.4 : 0)
        return { x: front.x + ax * across + to.x * in_, y: 0, z: front.z + az * across + to.z * in_, facing }
      }
      // The first four on the platform itself; the rest at the fence before it, in rows, and last behind it.
      const up = beside ? undefined : DECK_ABOVE[p.slot]
      if (up) return { x: front.x + ax * (up[0] + (k - 0.5) * 1.3) + to.x * (up[1] - (k === 2 ? 1 : 0)), y: deckY(s?.tower ?? null), z: front.z + az * (up[0] + (k - 0.5) * 1.3) + to.z * (up[1] - (k === 2 ? 1 : 0)), facing }
      if (beside && p.slot < DECK.length) {
        const across = DECK[p.slot]! + (k - 0.5) * 1.1
        return { x: front.x + ax * across + to.x * 1.2, y: deckY(s?.tower ?? null), z: front.z + az * across + to.z * 1.2, facing }
      }
      const rows = beside ? ROWS : ROWS_ABOVE, n = p.slot - (beside ? DECK : DECK_ABOVE).length
      const row = Math.floor(n / 7), col = n % 7
      const across = (col % 2 ? 1 : -1) * Math.ceil(col / 2) * 3 + (k - 0.5) * 1.3
      const in_ = rows[Math.min(row, rows.length - 1)]! - (k === 2 ? 1.4 : 0)
      return { x: front.x + ax * across + to.x * in_, y: 0, z: front.z + az * across + to.z * in_, facing }
    }
    const deck = p.ride && stationDeck(park, p, k)
    if (deck) return deck
    // The line: back along the way they came, two by two.
    let cell = s && !rail ? s.front : p.at
    const home = stepsTo(park, p.home)
    let metres = 12 + Math.floor(p.slot / 2) * 3
    while (metres > M * 0.5) {
      const next = nextCell(home, cell, 0)
      if (next < 0) break
      cell = next
      metres -= M
    }
    const c = cellCentre(cell)
    const on = nextCell(home, cell, 0)
    const n = on < 0 ? c : cellCentre(on)
    const len = Math.hypot(n.x - c.x, n.z - c.z) || 1
    const ux = (n.x - c.x) / len, uz = (n.z - c.z) / len
    const across = (p.slot % 2 ? 1 : -1) * 1.8 + k * 0.9
    return { x: c.x + ux * metres - uz * across, y: 0, z: c.z + uz * metres + ux * across, facing: Math.atan2(-ux, -uz) }
  }

  /** The film crew at the fence of the pen whose month it is (offers.ts), in the keepers' clothes. */
  const crew = (run: Run): GuestView[] => [...run.fame].flatMap(([pen, { from }]) => {
    const s = run.tick < from ? penById(run.park, pen) : undefined
    if (!s) return []
    const c = cellCentre(penEnds(s).front), to = towards(run.park, pen, c), facing = Math.atan2(to.x, to.z)
    return CREW.map(([across, forward, turn], i): GuestView => ({ x: c.x - to.z * across + to.x * forward, z: c.z + to.x * across + to.z * forward, facing: facing + turn, variant: i % 2, clip: 'idle' }))
  })

  return {
    frame(run, frac, seconds, called, clear, six = false, half = PLAN_LOOK.guestLifeSizeBelow, his = NOBODYS, out = []) {
      theirs = his
      clock += seconds
      last = { run, now: run.tick + frac, half }
      const play = children.frame(run, last.now, clock, half)
      for (const [pen, left] of cheer) if (left > seconds) cheer.set(pen, left - seconds); else cheer.delete(pen)
      for (const pen of called ?? []) cheer.set(pen, 2.4)
      const live = new Set(run.parties.map((p) => p.id))
      for (const [id, d] of drawn) {
        if (live.has(id)) continue
        for (const f of d.figures) free.push(f.slot)
        drawn.delete(id)
      }
      const close = 1 - Math.exp(-seconds * CLOSES)
      const people: Walker[] = Array.from({ length: pool }, () => HIDDEN)
      places = []
      for (const p of run.parties) {
        let d = drawn.get(p.id)
        if (!d) {
          const figures: Figure[] = [], came = cameOver(p), were = came && stood.get(came.as)?.figures, by: { x: number; z: number }[] = []
          for (let k = 0; k < (were?.length || figuresOf(p.size, run.parties.length)); k++) {
            const was = were?.[k], at = slot(was?.slot)
            if (at === null) break
            const to = aim(run, p, k, frac), from = was ? { x: was.x + came!.dx, z: was.z + came!.dz } : to
            figures.push({ slot: at, x: from.x, y: to.y, z: from.z, facing: was?.facing ?? to.facing ?? 0 })
            by.push({ x: from.x - to.x, z: from.z - to.z })
          }
          drawn.set(p.id, (d = { figures, ...(were?.length ? { behind: { tick: run.tick, by } } : {}) }))
          stood.set(p, d)
          while (people.length < pool) people.push(HIDDEN)
        }
        // Of a crowd too large to draw whole, whoever rides over it, waits on the deck to, is on the way there or about its garden after is drawn, in place of some who stand at a rail behind others.
        if (!d.figures.length && (p.doing === 'ride' || (p.doing === 'wait' && p.ride) || p.stroll || (p.doing === 'walk' && p.pen >= 0 && rideById(run.park, p.pen)))) {
          const from = run.parties.filter((q) => q.doing === 'look' && drawn.get(q.id)?.figures.length).sort((q, r) => r.slot - q.slot)[0]
          if (from) {
            const theirs = drawn.get(from.id)!
            d.figures = theirs.figures.map((f, k): Figure => { const to = aim(run, p, k, frac); return { slot: f.slot, x: to.x, y: to.y, z: to.z, facing: to.facing ?? 0 } })
            theirs.figures = []
          }
        }
        // Nobody sees a swing go with nobody on it: where a full zoo is drawn a figure a party, those who play have their children beside them, from the same rails.
        while (p.play && d.figures.length <= childrenOf(p.size)) {
          const k = d.figures.length, first = d.figures[0], free = slot() ?? takeOne(run)
          if (free === null) break
          while (people.length < pool) people.push(HIDDEN)
          const to = first ?? aim(run, p, k, frac, k + 1)
          d.figures = [...d.figures, { slot: free, x: to.x, y: to.y, z: to.z, facing: to.facing ?? 0 }]
        }
        // Off in a jeep or in a saddle: they are drawn there (game/areas/herds.ts), and stand here again when they are back.
        const away = p.doing === 'look' && sightsIn(run).find((s) => s.pen === p.pen)?.aboard === true
        const late = d.behind ? 1 - (run.tick + frac - d.behind.tick) / (CATCH_UP * RUN_GUESTS.ticksACell) : 0
        if (late <= 0) d.behind = undefined
        d.figures.forEach((f, k) => {
          if (away) return
          const at = aim(run, p, k, frac), lag = d!.behind?.by[k], to = lag ? { ...at, x: at.x + lag.x * late, z: at.z + lag.z * late } : at
          // In a cabin they go with it, from when they are in it or it leaves, at any speed of the clock; else they close on their place.
          // On a swing he goes with its seat, once he is on it.
          if (!to.on) f.on = false
          else if (Math.hypot(to.x - f.x, to.z - f.z) < 0.5) f.on = true
          const near = f.on ? 1 : p.doing === 'ride' && (Math.hypot(to.x - f.x, to.z - f.z) < M * 0.2 || run.tick - p.ride!.on >= (rideById(run.park, p.ride!.line)?.standTicks ?? LINE_CABINS.standTicks) - 5) ? 1 : close
          const dx = (to.x - f.x) * near, dz = (to.z - f.z) * near
          f.x += dx
          f.y += (to.y - f.y) * near
          f.z += dz
          const moving = !f.on && Math.hypot(dx, dz) > seconds * 1.5
          if (moving && p.doing !== 'ride') f.facing = Math.atan2(dx, dz)
          else if (to.facing !== null) f.facing = to.facing
          const waving = (p.doing === 'ride' && coasterById(run.park, p.ride!.line) !== undefined) || (p.doing === 'ride' && (p.id + k + Math.floor(run.tick / 40)) % 3 !== 0) || p.doing === 'look' && ((cheer.has(p.pen) && (p.id + k) % 4 !== 3) || ((p.id + k) % 3 === 0 && p.until - run.tick < 30))
          const small = k >= d.figures.length - smallOf(p, d.figures.length)
          people[f.slot] = {
            x: f.x, y: f.y, z: f.z, facing: f.facing, variant: f.slot, ...(small ? { size: CHILD } : {}), ...(p.doing === 'ride' || f.on || to.clip === 'sit' ? { sits: true as const } : {}),
            ...((moving && p.doing !== 'ride') || p.doing === 'walk' ? {} : { clip: to.clip ?? (waving ? ('wave' as const) : ('idle' as const)), ...(to.clipTime === undefined ? {} : { clipTime: to.clipTime }), ...(f.on && to.tilt ? { tilt: to.tilt } : {}) }),
          }
        })
        const first = d.figures[0]
        if (first) places.push({ party: p, slot: first.slot, x: first.x, y: first.y, z: first.z })
      }
      // Beside a man on his feet there are more of another kind (running/beside.ts).
      if (!beside) {
        const lends: Lends = {
          take: () => (free.length === 0 && pool >= PLAN_LOOK.maxWithCompany ? null : slot(undefined, PLAN_LOOK.maxWithCompany)),
          give: (s) => void free.push(s),
          rail: (pen, cell, s) => stands(run, { ...AT_RAIL, pen, at: cell, to: cell, slot: s }, 0, 0, 1),
          seated: children.seated,
          onBoards: (as) => onBoards(run.park, { ...as, y: as.y ?? 0 }),
        }
        const drawnNow = people.reduce((n, p) => n + (p.hidden ? 0 : 1), 0)
        for (const { slot: s, as } of strollers.frame(run, seconds, half, drawnNow, new Set(cheer.keys()), out, lends)) { while (people.length <= s) people.push(HIDDEN); people[s] = as }
      }
      if (clear) for (let i = 0; i < people.length; i++) { const p = people[i]!; if (p !== HIDDEN && clear(p.x, p.z, p.y ?? 0)) people[i] = HIDDEN }
      for (let i = 0; i < people.length; i++) if (people[i] === HIDDEN) people[i] = { ...HIDDEN, variant: i }
      people.push(...evening.frame(run, seconds, people.length, cheer.has(eveningNow(run)?.pen ?? -1)))
      // The six by name are one figure each, on the lane and off it (sixByDay.ts).
      const keepers: Walker[] = [], below: EntityView[] = []
      for (const k of run.keepers) {
        if (six && k.who !== undefined) continue
        const at = laneKeeper(run, k, frac), variant = k.who === undefined ? k.id % 2 : KEEPER_SIX + k.who, stands = run.tick < k.feedUntil
        if (seenThere(run.park, at.x, at.z)) keepers.push({ ...at, variant, ...headroom(run.park, at.x, at.z, guestScale(half)), ...(stands ? { clip: 'idle' as const } : {}) })
        else below.push(...belowViews(run.park, `below:${k.id}`, at, { variant, clip: 'walk', clipTime: clock + k.id * 0.37 }, guestScale(half)))
      }
      return { guests: people, keepers: [...keepers, ...crew(run)], below, play }
    },
    at: () => places,
    others: () => (beside ? [] : strollers.at()),
    beside(is) { beside = is },
    aims: (run, p, k, of, frac) => aim(run, p, k, frac, of),
    heard: (seen, wall) => (last ? hears(last.run, last.now, clock, last.half, seen, wall) : []),
  }
}

/** Where a keeper is on his lane, `frac` of a tick past the run's own. */
export function laneKeeper(run: Run, k: Run['keepers'][number], frac: number): { readonly x: number; readonly z: number; readonly facing: number } {
  const a = cellCentre(k.route[k.i]!.cell), b = cellCentre(k.route[Math.min(k.i + 1, k.route.length - 1)]!.cell)
  const t = Math.min(1, (k.step + frac) / RUN_KEEPERS.ticksACell)
  const feeding = run.tick < k.feedUntil
  const pen = feeding ? penById(run.park, k.route[k.i]!.feeds) : undefined
  const to = pen ? towards(run.park, pen.id, a) : null
  // Served from below he has come up at its door, inside its fence.
  if (pen && fromBelow(pen)) return { ...doorstep(pen), facing: to ? Math.atan2(to.x, to.z) : 0 }
  // He feeds it at its gate, wherever that is drawn.
  if (pen) return { ...cellCentre(gateCell(run.park, pen)), facing: to ? Math.atan2(to.x, to.z) : 0 }
  return { x: feeding ? a.x : a.x + (b.x - a.x) * t, z: feeding ? a.z : a.z + (b.z - a.z) * t, facing: to ? Math.atan2(to.x, to.z) : Math.atan2(b.x - a.x, b.z - a.z) }
}

/** Where a party waits for its cabin: on the station's deck, the first of the line nearest the wheel; null once the deck is full. */
function stationDeck(park: FbPark, p: Party, k: number): { x: number; y: number; z: number; facing: number } | null {
  const coaster = coasterById(park, p.ride!.line), post = coaster ? stationPost(coaster.station) : linesHere(park).find((l) => l.id === p.ride!.line)?.posts[p.ride!.from]
  if (post?.what !== 'station' || p.slot >= (coaster ? 20 : 12)) return null
  const yaw = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }[post.turn], cx = (xOf(post.corner) + 1) * M, cz = (yOf(post.corner) + 1) * M
  if (coaster) {
    // In rows of five before the track, the first of them at its edge.
    const u = ((p.slot % 5) - 2) * 8 + (k - 0.5) * 1.6, v = -5 + Math.floor(p.slot / 5) * 4 + (k === 2 ? 1.5 : 0)
    return { x: cx + Math.cos(yaw) * u + Math.sin(yaw) * v, y: COASTER_ART.station.deckM, z: cz - Math.sin(yaw) * u + Math.cos(yaw) * v, facing: yaw + Math.PI }
  }
  const u = ((p.slot % 4) - 1.5) * 7 + (k - 0.5) * 1.6, v = 7.5 - Math.floor(p.slot / 4) * 6 + (k === 2 ? 1.5 : 0)
  return { x: cx + Math.cos(yaw) * u + Math.sin(yaw) * v, y: GONDOLA.station.deckM, z: cz - Math.sin(yaw) * u + Math.cos(yaw) * v, facing: yaw + Math.PI }
}

/** The way from a place on the ground to the middle of a pen, a metre long. */
function towards(park: FbPark, pen: number, from: { x: number; z: number }): { x: number; z: number } {
  const p = penById(park, pen)
  if (!p) return { x: 0, z: -1 }
  const side = sideOf(p)
  const dx = (xOf(p.corner) + side / 2) * M - from.x, dz = (yOf(p.corner) + side / 2) * M - from.z
  // Straight at the fence: the nearer of the two ways.
  return Math.abs(dx) > Math.abs(dz) ? { x: Math.sign(dx), z: 0 } : { x: 0, z: Math.sign(dz) }
}
