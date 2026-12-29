/**
 * The smallest honest bridge from the new builder's park to the night as it is today: an FbPark
 * written as the old core's ParkState, then handed to the test door's `cutAt`, which supplies what
 * the night cannot do without, values the park as the bell would and starts the breach. Works on a
 * park at any round (after Seed and Series A as well as after the IPO).
 *
 * What maps and what does not:
 * - pens keep their id, species and corner; wire, electric and moat are fence tiers 1, 2 and 3;
 * - each seen pen gets a deck on its front, the cell where guests stand (04 3.1; R118 (3): the deck is
 *   the spot's picture); the old platform's stairs stand across a path that runs along the pen's side;
 * - the guest path and the keeper lane become the ordered walk, a tour from the visitor center's
 *   door out along every branch and back (the order means nothing now; the night has no lane yet,
 *   so the lane is walked like the path, or a station across the river would be cut off);
 * - the control room is the command center (the first placed; the others are other centers), the
 *   staff shelter the strongpoint, each station a station, each standing on the cell of its 2 by 2
 *   footprint beside its door; armouries are not carried (the night has no s.11 yet);
 * - the yards are not carried, and the lane only as walk: gameplay's 07:50Z ask names the lane as one
 *   more kind of way and the yards as errand sites (`cutOf` gives them as data).
 * - a park with no control room or no shelter (any before the licence) has the night's own door and the way off by air each on the free open
 *   cell beside the walk nearest the visitor center's door; no shelter stands there (`noShelter`);
 * - a path or lane over water is written as dry ground (a bridge), which the old rules never had;
 * - cash is the one funding round; the detail is the roster.
 * - a ground (06 rule 2, core round nine) is not written: the old park has no open ground. Its cells are
 *   KIND.pen in the park, so nothing the cut supplies stands on it, and the night walks it as open ground;
 *   its animals reach the night only through the band (`siteOf`), once gameplay's night reads it.
 */
import type { BreachLevel, BuildAct, EndingCard, GameState } from '../../contract/game.ts'
import type { Cause } from '../../contract/level.ts'
import type { Seed, SiteCell } from '../../contract/ids.ts'
import type { FenceTier, PackSpecies, ParkState, PenState, SpeciesId, Terrain, ViewState } from '../../contract/park.ts'
import { PACKS } from '../data/species.ts'
import { ROSTER } from '../data/risk.ts'
import { RULES_VERSION } from '../data/rules.ts'
import { domeOnGate } from '../../level/geometry.ts'
import { cellCentreWorld, memberId, penId, viewId } from '../ids.ts'
import { newRisk } from '../park/newPark.ts'
import { cutAt, type Cut } from '../testing/cut.ts'
import { BUILDING_SIDE, type FenceKind } from '../data/frontBack.ts'
import { leaderOf } from './attention.ts'
import { groundsAtCut } from './grounds.ts'
import { laidByDay } from './meadow.ts'
import { ownCells, ownCoastersOf, ownCornersOf, ownParkOf } from './ownPark.ts'
import { withoutRides } from './rides.ts'
import { reading } from './hand.ts'
import type { NightReport } from './morning.ts'
import { KIND, N, W, buildingsOf, cellOf, cheb, doorOf, doorSide, draftOf, inParcel, isLane, isPath, isSolid, penEnds, squareCells, xOf, yOf, type FbPark } from './park.ts'
import { settled } from './pieces.ts'
import { layRoute, wayTo } from './ways.ts'
import * as exact from '../geom/exactMath.ts'

const TIER: Readonly<Record<FenceKind, FenceTier>> = { wire: 1, electric: 2, moat: 3 }

const cell = (c: number): SiteCell => c as SiteCell

const neighbours4 = (c: number): number[] => {
  const x = c % W, out: number[] = []
  if (x > 0) out.push(c - 1)
  if (x < W - 1) out.push(c + 1)
  if (c - W >= 0) out.push(c - W)
  if (c + W < N) out.push(c + W)
  return out
}

/**
 * The guest path and the keeper lane as one walk: a depth-first tour of a breadth-first tree over
 * their cells from the visitor center's door, out along each branch and back. The night has no
 * lane yet, and a station or yard the lane reaches across the river must stay reachable there, so
 * the lane is walked like the path. Where the lane does not touch the path, the shortest run of
 * free dry cells joins them.
 */
function tourOf(park: FbPark, root: number, spots: ReadonlyMap<number, number>): number[] {
  const on = new Uint8Array(N)
  for (let c = 0; c < N; c++) if (isPath(park.kind[c]!) || isLane(park.kind[c]!)) on[c] = 1
  const joinable = (c: number): boolean => park.kind[c] === KIND.free && park.terrain[c] !== 'water'
  // Join every part of the network to the visitor center's: grow from what is reached over free dry cells.
  for (;;) {
    const seen = new Int32Array(N).fill(-2)
    const queue = [root]
    seen[root] = -1
    for (let i = 0; i < queue.length; i++) for (const n of neighbours4(queue[i]!)) if (on[n] && seen[n] === -2) { seen[n] = queue[i]!; queue.push(n) }
    const missing = Array.from({ length: N }, (_, c) => c).filter((c) => on[c] && seen[c] === -2)
    if (!missing.length) break
    // The shortest run from the reached network to any cell not yet reached.
    const from = new Int32Array(N).fill(-2)
    const q = [...queue]
    for (const c of q) from[c] = -1
    let hit = -1
    for (let i = 0; i < q.length && hit < 0; i++) {
      for (const n of neighbours4(q[i]!)) {
        if (from[n] !== -2) continue
        if (on[n]) { from[n] = q[i]!; hit = n; break }
        if (joinable(n)) { from[n] = q[i]!; q.push(n) }
      }
    }
    if (hit < 0) break // a part no dry run can reach stays off the night's walk
    for (let c = from[hit]!; c >= 0 && !on[c]; c = from[c]!) on[c] = 1
  }
  const children = new Map<number, number[]>()
  const seen = new Uint8Array(N)
  const queue = [root]
  seen[root] = 1
  for (let i = 0; i < queue.length; i++) {
    for (const n of neighbours4(queue[i]!)) {
      if (!on[n] || seen[n]) continue
      seen[n] = 1
      queue.push(n)
      children.set(queue[i]!, [...(children.get(queue[i]!) ?? []), n])
    }
  }
  const walk: number[] = []
  const visit = (c: number, parent: number): void => {
    walk.push(c)
    // Two pens may face one spot: the walk steps off and back once more for each, since the old
    // rules read a stop's moment as the run of walk cells on its spot (a glass tunnel's span).
    const off = parent >= 0 ? parent : children.get(c)?.[0]
    for (let i = 1; off !== undefined && i < (spots.get(c) ?? 0); i++) walk.push(off, c)
    for (const k of children.get(c) ?? []) {
      visit(k, c)
      walk.push(c)
    }
  }
  visit(root, -1)
  return walk
}

/**
 * A free open cell for a building the night needs and the park lacks, nearest the visitor center's
 * door, beside the walk so that its door opens onto it (the old rules put a building's door on the
 * walk first). Found by the builder's batch (optimiser seed 8): placed by distance alone, the
 * strongpoint stood between the visitor center and the lab with its only free side a pocket on the
 * map's edge, so no relay could reach it and the night had none.
 */
function freeNear(park: FbPark, from: number, walk: ReadonlySet<number>, taken: ReadonlySet<number>, opens: (c: number, onto: number) => boolean = () => true): SiteCell | null {
  let bestCell = -1, bestD = Infinity
  for (let c = 0; c < park.kind.length; c++) {
    if (park.kind[c] !== KIND.free || park.terrain[c] !== 'open' || taken.has(c) || walk.has(c)) continue
    if (!neighbours4(c).some((n) => walk.has(n) && opens(c, n))) continue
    const d = cheb(c, from)
    if (d < bestD) { bestD = d; bestCell = c }
  }
  return bestCell >= 0 ? cell(bestCell) : null
}

/**
 * The site's ground with every way over water written dry. 04 lets a path or lane cross water for a
 * price (a bridge); the old rules never let the walk cross it, and the night's geometry walls every
 * run of water while its grid walks the path on it. Found by the builder's batch (optimiser and
 * careful seed 2): the walker pressed into the river where the path crossed it, for an hour.
 */
function dryWays(park: FbPark): Terrain[] {
  return park.terrain.map((t, c) => (t === 'water' && (isPath(park.kind[c]!) || isLane(park.kind[c]!)) ? 'open' : t))
}

/**
 * R445: his pens with their two gates where the day has them: the big one at a pen's front, where its deck stands, and the keepers' where his lane comes to it. Whatever he plays has them so: his zones (areas/night.ts) and his
 * zoo's own night (`nightOf`, `byDay`). The parks saved for the tests and the test door have not: they stay as they were saved, whatever the rules become (testing/referenceParks.ts), each gate where walk and hall are nearest.
 */
export const gatesByDay = (park: FbPark, pens: readonly PenState[]): PenState[] => pens.map((p) => {
  const his = park.pens.find((q) => q.id === (p.id as number))
  if (his === undefined) return p
  const { front, back } = penEnds(his)
  return { ...p, ...(front >= 0 ? { front: cell(front) } : {}), ...(back >= 0 && isLane(park.kind[back]!) ? { lane: cell(back) } : {}) }
})

const above = new WeakMap<FbPark, FbPark>()
/**
 * The park with every tunnel laid as a back area on the ground, wherever one finds a way there: what the horror level reads until it has the tunnels themselves (home/one-park, step 2; then this
 * goes, and it asks staffWay.ts). A pen no lane comes to has no keepers' gate there, as one with its back shut in never had.
 */
export function onGround(park: FbPark): FbPark {
  if (!park.below && ![...park.pens, ...park.buildings].some((x) => x.tunnel)) return park
  let out = above.get(park)
  if (out) return out
  const { below: _, ...rest } = park, draft = draftOf(rest), bare = <T extends { readonly tunnel?: true }>({ tunnel: _t, ...x }: T): T => x as T
  const lay = (to: number): void => { const way = to >= 0 ? wayTo(draft, 'lane', to) : null; if (way) layRoute(draft, 'lane', way) }
  const joined = park.buildings.filter((b) => b.tunnel).map(doorOf)
  // The square before such a door hangs on no other yet.
  for (const c of joined) if (draft.laneParent[c] === -1) { draft.laneParent[c] = -2; draft.kind[c] = draft.kind[c] === KIND.under ? KIND.path : KIND.free }
  draft.pens = draft.pens.map(bare)
  draft.buildings = draft.buildings.map(bare)
  for (const c of joined) { lay(c); if (!isLane(draft.kind[c]!)) { draft.kind[c] = draft.kind[c] === KIND.free ? KIND.lane : KIND.under; draft.laneParent[c] = -1 } }
  for (const p of park.pens) { const { back } = penEnds(p); if (p.tunnel && back >= 0 && inParcel(draft, back) && draft.terrain[back] !== 'ridge' && !isSolid(draft.kind[back]!)) lay(back) }
  const left = settled(draft)
  if (left.decor !== draft.decor) draft.decor = left.decor
  above.set(park, (out = draft))
  return out
}

/** What he built for pleasure on a park that is no zone of the island: the zoo and the saved parks. A zone's comes out of the one conversion (convert/handOver.ts). */
const hisOf = (built: FbPark): Pick<ParkState, 'own' | 'coasters' | 'corners'> => {
  const own = ownParkOf(built), coasters = ownCoastersOf(built), corners = ownCornersOf(built)
  return { ...(own === undefined ? {} : { own }), ...(coasters === undefined ? {} : { coasters }), ...(corners === undefined ? {} : { corners }) }
}

/** The FbPark as the old core's ParkState, before the cut supplies anything. `his`: of the ground as he left it, for a ride's stations go below, and its squares are his by night too. */
export function parkStateOf(given: FbPark, his: ReturnType<typeof hisOf> = hisOf(onGround(given))): ParkState {
  const built = onGround(given)
  const park = withoutRides(built)
  const leader = leaderOf(park)
  const vc = buildingsOf(park, 'visitorCenter')[0]!
  const lab = buildingsOf(park, 'lab')[0]!
  const controls = buildingsOf(park, 'control')
  const shelter = buildingsOf(park, 'shelter')[0]
  const pens: PenState[] = park.pens.map((p) => ({ id: penId(p.id), species: p.species, corner: cell(p.corner), tier: TIER[p.fence], dve: 0, ...(p.coat ? { coat: p.coat } : {}), ...(p.genes ? { genes: p.genes } : {}) }))
  let nextId = park.nextId
  const views: ViewState[] = []
  for (const r of reading(park).pens) {
    if (!r.seen) continue
    views.push({ id: viewId(nextId++), pen: penId(r.pen.id), kind: 'deck', cells: [cell(penEnds(r.pen).front)], dve: 0 })
  }
  const spots = new Map<number, number>()
  for (const v of views) spots.set(v.cells[0]!, (spots.get(v.cells[0]!) ?? 0) + 1)
  const walk = tourOf(park, doorOf(vc), spots).map(cell)
  // The stops in the order the tour first reaches each view.
  const firstAt = (v: ViewState): number => walk.indexOf(v.cells[0]!)
  const stops = [...views].sort((a, b) => firstAt(a) - firstAt(b)).map((v) => v.id)
  // A young park has no control room or shelter: the cut would place them by the old rules and finds no room on some sites.
  const taken = ownCells(built)
  const laid = laidByDay(built)
  for (const g of laid.growth) taken.add(g.cell)
  const onWalk = new Set<number>(walk)
  // Where nothing of his stands, while there is such a place.
  const near = (opens?: (c: number, onto: number) => boolean): SiteCell | null => freeNear(park, doorOf(vc), onWalk, taken, opens) ?? freeNear(park, doorOf(vc), onWalk, supplied, opens)
  const supplied = new Set<number>()
  // Not where its dome, over the square behind it, would lie in a house of his, nor on the town's gate.
  const inAHouse = (c: number, onto: number): boolean => { const n = cellOf(2 * xOf(c) - xOf(onto), 2 * yOf(c) - yOf(onto)); return n >= 0 && (isSolid(park.kind[n]!) || taken.has(n)) }
  const offTheGate = (c: number, onto: number): boolean => !domeOnGate(cell(doorOf(vc)), { inside: cell(c), outside: cell(onto) })
  // A small zone may have a free square beside its ways for one of them or for neither, and no night went into it (a resort of one square, 2026-12-28). Neither stands there by night (`noShelter`, journey/byRoad.ts), but the cut asks where:
  // the far end of his ways, then, and one square for both.
  const farEnd = walk.reduce((a, b) => (cheb(b, doorOf(vc)) > cheb(a, doorOf(vc)) ? b : a))
  const bunker = controls[0] ? doorSide(controls[0]) : (near((c, onto) => offTheGate(c, onto) && !inAHouse(c, onto)) ?? near(offTheGate) ?? near() ?? farEnd)
  for (const on of [taken, supplied]) on.add(bunker)
  const strongpoint = shelter ? doorSide(shelter) : (near() ?? bunker)
  return {
    version: 1,
    rulesVersion: RULES_VERSION,
    mapSeed: park.mapSeed,
    terrain: dryWays(park),
    rounds: [{ kind: 'seed', amountM: Math.max(0, park.cashM), demoThrill: null }],
    spentM: 0,
    detail: ROSTER.map((name, i) => ({ id: memberId(i), name })),
    visitorCenter: cell(vc.corner),
    lab: cell(lab.corner),
    bunker,
    // The tunnel's exit (checkpoint.ts tunnelExit): the room's own door, for the map's night's opening door (lane/way).
    ...(controls[0] ? { bunkerDoor: cell(doorOf(controls[0])) } : {}),
    otherCenters: controls.slice(1).map(doorSide),
    strongpoint,
    stations: buildingsOf(park, 'station').map(doorSide),
    pens,
    views,
    walk,
    stops,
    keeperTunnels: [],
    operations: null,
    ipo: null,
    nextId,
    leader: leader === null ? null : penId(leader),
    laid, ...(shelter ? {} : { noShelter: true as const }),
    ...(his.own === undefined ? {} : { own: his.own }),
    ...(his.coasters === undefined ? {} : { coasters: his.coasters }),
    ...(his.corners === undefined ? {} : { corners: his.corners }),
    // 06 rule 2: the park's open grounds as the cut gives them, for the night to walk and the band to read (gameplay's ask, 04:40Z).
    grounds: groundsAtCut(park).map((g) => ({ id: g.id, name: g.name, cells: g.cells.map(cell), front: cell(g.front), back: g.back >= 0 ? cell(g.back) : null, head: g.head, hunter: g.hunter, ...(g.hunter && isPackSpecies(g.species) ? { species: g.species } : {}), out: g.out === 'out' })),
  }
}

const isPackSpecies = (s: SpeciesId | 'mammoth'): s is PackSpecies & SpeciesId => s in PACKS

/**
 * The night on this park, cut now: the old core's `cutAt` on the park written as a ParkState, with
 * what it had to supply (a command center, a strongpoint, stations for the old regulation's reach). `byDay`: a zoo of his own, its gates where he has them (gatesByDay).
 */
export function nightOf(given: FbPark, seed: Seed, byDay = false): Cut {
  const park = onGround(given), all = parkStateOf(park), state: BuildAct = { version: 1, act: 'build', seed, park: byDay ? { ...all, pens: gatesByDay(park, all.pens) } : all, risk: newRisk(), round: 'seriesA' }
  return cutAt(state as GameState)
}

/**
 * What the night reports back to the morning (morning.ts), read from the night as it is today: the
 * level's animals that were out (loose, or the headline's), by pen, but a pen behind a moat, which
 * holds its animal all night (05 section 5); each ground whose animals are out; and the detail the ending card says died or were culled,
 * each at the station they waited in (the level's stations stand on a cell of their building's
 * footprint: a man 05's rule 3 cuts off waits at his, so he is named there), or -1 when they were
 * with the player or died in the cull, whom the morning names at the control room (R130); and each ground's dead
 * and each pen's (the card's `killed`, by the packs' homes); the morning takes a ground's from its head.
 */
export function nightReportOf(park: FbPark, level: BreachLevel, card: EndingCard): NightReport {
  const moat = new Set(park.pens.filter((p) => p.fence === 'moat').map((p) => p.id))
  // A ground's fence breaks as a pen's when its animals are out (core round nine). The night as it is cannot
  // carry a ground's animals yet (asks/gameplay.md), so they are read out by the cut's rule, as the band reads them.
  const grounds = groundsAtCut(park).filter((g) => g.out === 'out' && g.head > 0).map((g) => g.id)
  const broken = [...new Set([...level.animals.filter((a) => a.state !== 'held' && !moat.has(a.pen as number)).map((a) => a.pen as number), ...grounds])]
  const buildingAt = (c: number): number => park.buildings.find((b) => squareCells(b.corner, BUILDING_SIDE)!.includes(c))?.id ?? -1
  // Edited by gameplay, round nineteen (R160; stranger T's card: "Reyes died at the station", a place T never stood, of the
  // man T watched die at T's side): a man who fell in the night is named at the building nearest where he fell; the
  // claw's man and the cut's at the room the player sat in (-1), the cut's marked `cut` (the morning's to say).
  const nearest = (at: { readonly x: number; readonly z: number }): number => {
    let best = { id: -1, d: Infinity }
    for (const b of park.buildings) {
      for (const c of squareCells(b.corner, BUILDING_SIDE) ?? []) {
        const p = cellCentreWorld(c as SiteCell, level.cellWorldMetres)
        const d = exact.hypot2(p.x - at.x, p.z - at.z)
        if (d < best.d) best = { id: b.id, d }
      }
    }
    return best.id
  }
  const fallen = card.fates
    .filter((f) => f.fate === 'died' || f.fate === 'culled')
    .map((f) => {
      const fell = card.hits.findLast((h) => h.died && h.takenBy === f.member)?.fell
      if (f.fate === 'died' && fell !== undefined) return { name: f.name, building: nearest(fell.at) }
      const station = level.stations.find((s) => s.waiting.includes(f.member))
      return { name: f.name, building: station ? buildingAt(station.cell) : -1, ...(f.fate === 'culled' && f.shown === false ? { cut: true as const } : {}) }
    })
  // The dead by their home, a ground or a pen (gameplay's EndingCard.killed): a ground's are taken from its head.
  const dead = new Map<number, number>()
  const homeOf = (c: Cause): number | null => (c.kind === 'ground' ? c.ground : c.kind === 'fence' || c.kind === 'stun' ? (c.pen as number) : null)
  for (const k of card.killed ?? []) {
    const home = homeOf(k.cause)
    if (home !== null) dead.set(home, (dead.get(home) ?? 0) + k.count)
  }
  return { ending: card.ending, broken, fallen, dead: [...dead].map(([home, count]) => ({ home, count })) }
}
