/**
 * 05 rule 12, the band, as a pure function over the park at the cut (05 section 11 step 2; the
 * night's generator calls it at step 6), as the owner ruled it on 2026-12-19 ("we need the hostile
 * dinosaur pool to draw from the pool of dinosaurs in your park."; 06 section 4, "The night never adds
 * an animal"). Jobs: the place nearest the door, then each farthest from those chosen, until the walk
 * is long enough. Raptors: the park's own loose hunters, two to a pack at most, where they live; the
 * door's pair is the park's pack nearest the door. The band keeps two hands: over its count (the
 * park's own pulled part of the way to a middle set by the walk, R134), the park's packs farthest
 * from the walk sleep all night; and the rounds follow the raptors there are, on racks away from the
 * door, an armoury's doubled, none more than the rifle holds (05 section 9 item 14).
 *
 * It began as `makeNight` of notes/design/round-3/synthesis/sim.mjs, step for step (the same walk
 * graph, `BandSite`, read from the cut by `siteOf` or from a park file of the design round; the same
 * draws from the same seed; the same ties).
 */
import type { SpeciesId } from '../../contract/park.ts'
import { GROUND, PLAYER } from '../data/breach.ts'
import { BAND_05 as B } from '../data/frontBack.ts'
import { SPECIES } from '../data/species.ts'
import type { CutPark } from './cut.ts'
import { H, W } from './park.ts'
import * as exact from '../geom/exactMath.ts'

/** What a step is: on the guest path, the lane, bare ground, through a door, a pen's gate or fence, or inside a pen. */
export type StepKind = 'path' | 'lane' | 'ground' | 'door' | 'gate' | 'fence' | 'pen'

/** A pen as the band reads it. `state` is who is out at the cut, the headline apart. */
export interface BandPen {
  readonly id: number
  readonly name: string
  readonly species: SpeciesId
  readonly front: number
  readonly back: number
  readonly state: 'loose' | 'held' | 'headline'
  readonly moat: boolean
  readonly hunter: boolean
  readonly large: boolean
  /** The packs a hunter comes out as. */
  readonly packs: number
  readonly strength: number
  /**
   * Round twenty-one (07 rule 17: "breached from outside ... a carcass, raptors feeding"; the owner: "if the player doesn't
   * see it it doesn't matter"): a den. A job stands at its front and the walk takes it (BAND_05.denJobs). Absent: not one.
   */
  readonly den?: true
}

/** A ground as the band reads it (06 rule 2; cut.ts `CutGround`): open ground the night walks, and who lives on it. */
export interface BandGround {
  readonly id: number
  readonly name: string
  readonly cells: readonly number[]
  /** Its gate on the path (a job's place) and its keeper gate on the lane (-1: none). */
  readonly front: number
  readonly back: number
  readonly head: number
  readonly hunter: boolean
  /** Its animals are out at night (read as a pen's: an electric fence is open). */
  readonly out: boolean
}

export interface BandStation {
  readonly node: number
  readonly door: number
  readonly built: boolean
  readonly armoury: boolean
}

/**
 * The night's walk graph and places: every cell you can stand on (ascending), each with its open
 * steps in a fixed order (the order decides ties, as in the design round's simulation).
 */
export interface BandSite {
  readonly nodes: readonly number[]
  readonly next: ReadonlyMap<number, readonly (readonly [to: number, seconds: number, kind: StepKind])[]>
  /** Guest path cells: the lit way. */
  readonly lit: ReadonlySet<number>
  /** Outside the control room's door, where the night starts. */
  readonly start: number
  readonly controlRoom: number
  /** The shelter's cell, and the cell outside its door. */
  readonly wayOut: number
  readonly exit: number
  readonly labDoor: number
  readonly pens: readonly BandPen[]
  /** The yards' doors, in the park's order. */
  readonly yards: readonly number[]
  /** The refuges: the player's stations, or the cut's when the player built none. */
  readonly stations: readonly BandStation[]
  /** The park's open grounds (06 rule 2); absent where the night has none to read. */
  readonly grounds?: readonly BandGround[]
  /** The detail the cut culled, and whether one of them was the man in the room. */
  readonly culled: number
  readonly inRoom: boolean
  /** An island's night (the park carries 07 rule 17's pen states): its walk aims at BAND_05.island's. */
  readonly island?: true
}

export interface BandJob {
  readonly id: number
  readonly node: number
  /** "<pen's name>'s front", "<pen's name>'s back gate", "<ground's name>'s gate", "a yard", "the lab" or "station <n>". */
  readonly name: string
  /** The pen the job is at, or null. */
  readonly pen: number | null
}

export interface BandPack {
  readonly node: number
  readonly size: number
  /**
   * The door's pair (rule 1), the park's own where it lives, or one stood along the way as 05's band stood its added
   * raptors: a guard at a job, one beside a walk. On a park that owns its night (R149) every pack but 'own' is one of
   * the park's own, out of the pen or ground it names.
   */
  readonly kind: 'door' | 'own' | 'guard' | 'walk'
  /** Held asleep all night by the band. */
  readonly held: boolean
  /** The pen or the ground it lives in, or came out of (R149); both null for one of 05's added raptors. */
  readonly pen: number | null
  readonly ground: number | null
  /** How far its nearest animal stands from the way beside it, metres (the band's draw; the night's rules read it). */
  readonly nearM: number
}

/** A large animal out, other than the big one: it stands by its pen's front (05 rule 9). */
export interface BandLarge {
  readonly pen: number
  readonly node: number
  /** How far it stands from the front, metres (the band's draw). */
  readonly nearM: number
}

export interface Band {
  readonly jobs: readonly BandJob[]
  /** The sockets: K of the M jobs. */
  readonly k: number
  /** The walk from the door through K jobs to the way out, metres, and its cells. */
  readonly tourM: number
  readonly tour: readonly number[]
  /** The park's own loose raptors, two to a pack: every raptor the band places, the door's pair included. */
  readonly own: number
  /** One raptor a `metresPerRaptor` of the walk. */
  readonly middle: number
  /** The raptors served: awake, the door's pair aside. */
  readonly served: number
  readonly packs: readonly BandPack[]
  readonly larges: readonly BandLarge[]
  /** Rounds in the night, the rifle's included, and each station's rack. */
  readonly rounds: number
  /** Round nineteen, step 3: the raptors awake within `carryM` of the walk the jobs ask, which the rounds follow. */
  readonly fights: number
  readonly racks: ReadonlyMap<number, number>
  /** R164: the rounds and racks under the second fight (`BAND_05.woundRoundsPerFight`, lane/pack); today's fight reads the two above. */
  readonly woundRounds: number
  readonly woundRacks: ReadonlyMap<number, number>
  /** The big one's pen, or null. */
  readonly bigOne: number | null
  /** The pacing gap the packs along the way fitted at, seconds (05's added raptors, or the park's own: R149). */
  readonly gapS: number | null
  /** The detail: the roster less the cull, and the built stations where a cut-off man waits. */
  readonly men: number
  readonly posted: readonly number[]
}

const ROSTER = 6

/**
 * The park owns its night: it keeps hunters on open ground (06 rule 2), as the three test parks do since
 * core round nine. Every other park still gets 05's added raptors (`addedRaptors05`, temporary).
 */
export const ownsItsNight = (site: Pick<BandSite, 'grounds'>): boolean => (site.grounds ?? []).some((g) => g.hunter && g.head > 0)

/** `n` of `cells` spread apart: the first the one nearest their middle, then each farthest from those taken (the cell's number on a tie). */
function spread(cells: readonly number[], n: number): number[] {
  if (!cells.length) return []
  const mx = cells.reduce((t, c) => t + col(c), 0) / cells.length, my = cells.reduce((t, c) => t + row(c), 0) / cells.length
  const out = [cells.reduce((a, c) => (exact.hypot2(col(c) - mx, row(c) - my) < exact.hypot2(col(a) - mx, row(a) - my) ? c : a))]
  while (out.length < Math.min(n, cells.length)) {
    const gap = (c: number): number => Math.min(...out.map((o) => exact.hypot2(col(c) - col(o), row(c) - row(o))))
    out.push(cells.filter((c) => !out.includes(c)).reduce((a, c) => (gap(c) > gap(a) ? c : a)))
  }
  return out
}

/** sim.mjs's draws: mulberry32. */
function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * `xs` sorted in place by `cmp` in the steps Array.prototype.sort took in V8 13 (Node 24) on fewer than 64 items, compare
 * for compare: the first run counted (reversed if it falls), then binary insertion. The band breaks a tie with a draw,
 * and for a comparator like that ECMAScript leaves the order and the number of compares, so the draws after it, to the
 * engine: V8 14 (Node 25) compares other pairs on 3 to 7 items, and every pinned level moved. These are the steps the
 * pinned levels were made with, on any engine.
 */
function sortAsPinned<T>(xs: T[], cmp: (a: T, b: T) => number): T[] {
  if (xs.length >= 64) throw new Error(`sortAsPinned: ${xs.length} items; V8 13 merges runs from 64, which this does not`)
  if (xs.length < 2) return xs
  let run = 2
  const falling = cmp(xs[1]!, xs[0]!) < 0
  while (run < xs.length) {
    const order = cmp(xs[run]!, xs[run - 1]!)
    if (falling ? order >= 0 : order < 0) break
    run++
  }
  if (falling) xs.splice(0, run, ...xs.slice(0, run).reverse())
  for (let i = run; i < xs.length; i++) {
    const pivot = xs[i]!
    let left = 0
    let right = i
    while (left < right) {
      const mid = left + ((right - left) >> 1)
      if (cmp(pivot, xs[mid]!) < 0) right = mid
      else left = mid + 1
    }
    xs.splice(i, 1)
    xs.splice(left, 0, pivot)
  }
  return xs
}

const col = (c: number): number => c % W
const row = (c: number): number => Math.floor(c / W)
const cheb = (a: number, b: number): number => Math.max(Math.abs(col(a) - col(b)), Math.abs(row(a) - row(b)))
const metres = (a: number, b: number): number => B.cellM * exact.hypot2(col(a) - col(b), row(a) - row(b))

interface Paths { readonly dist: Map<number, number>; readonly prev: Map<number, number> }

/** The band of the park at the cut, for one night's seed. */
/**
 * R172 (1) (the owner's, 2026-12-19: "the band's unit is the fight"): a place that owns its night and holds few hunters
 * has a walk no longer than its pairs can fill, a pair every `metresPerFight`, down to `walkFloorM`; the night adds no
 * animal, so the walk moves, not the count. A place the band adds to (05's test parks) keeps the walk it asks.
 */
function walkForFights(site: BandSite, walkM: readonly [number, number]): readonly [number, number] {
  if (!ownsItsNight(site)) return walkM
  const head0 = site.pens.find((p) => p.state === 'headline')
  const loose = (p: BandPen): boolean => p.state === 'loose' || (p.state === 'headline' && !(head0?.moat ?? false))
  const pens = site.pens.filter((p) => p.hunter && loose(p)).reduce((n, p) => n + (p.state === 'headline' ? Math.max(0, p.packs - 1) : p.packs) * B.packMost, 0)
  const hunters = pens + (site.grounds ?? []).filter((g) => g.hunter && g.out).reduce((n, g) => n + g.head, 0)
  const most = Math.max(B.walkFloorM, (hunters / B.packMost) * B.metresPerFight)
  return most >= walkM[1] ? walkM : [Math.max(B.walkFloorM, most - (walkM[1] - walkM[0])), most]
}

export function bandOf(site: BandSite, seed: number): Band {
  const cache = new Map<number, Paths>()
  const paths = (from: number): Paths => {
    const hit = cache.get(from)
    if (hit) return hit
    const dist = new Map([[from, 0]]), prev = new Map<number, number>()
    const heap: [number, number][] = [[0, from]]
    while (heap.length) {
      let i = 0
      for (let j = 1; j < heap.length; j++) if (heap[j]![0] < heap[i]![0]) i = j
      const [d, at] = heap[i]!
      heap[i] = heap[heap.length - 1]!
      heap.pop()
      if (d > dist.get(at)!) continue
      for (const [n, s] of site.next.get(at) ?? []) if (d + s < (dist.get(n) ?? Infinity)) { dist.set(n, d + s); prev.set(n, at); heap.push([d + s, n]) }
    }
    const out = { dist, prev }
    cache.set(from, out)
    return out
  }
  const seconds = (a: number, b: number): number => paths(a).dist.get(b) ?? Infinity
  const walk = (P: Paths, to: number): number[] | null => {
    if (!P.dist.has(to)) return null
    const out: number[] = []
    for (let at: number | undefined = to; at !== undefined; at = P.prev.get(at)) out.push(at)
    return out.reverse()
  }
  const nodeSet = new Set(site.nodes)
  const near = (id: number, r: number): number[] => site.nodes.filter((n) => cheb(n, id) <= r)
  const R = rng(seed * 7919 + 17)
  const { start, exit, wayOut } = site
  const stations = site.stations
  const refuges = new Set(stations.map((s) => s.node))

  // Places for jobs, all of one kind (05 rule 6): each pen's front and back, each yard's door, the lab's door, each station's door.
  const taken = new Set([start, exit, wayOut, site.controlRoom])
  const pool: { node: number; name: string; pen: number | null }[] = []
  const add = (node: number, name: string, pen: number | null): void => {
    if (!nodeSet.has(node) || taken.has(node) || seconds(start, node) === Infinity) return
    taken.add(node)
    pool.push({ node, name, pen })
  }
  for (const pen of site.pens) {
    add(pen.front, `${pen.name}'s front`, pen.id)
    add(pen.back, `${pen.name}'s back gate`, pen.id)
  }
  // A ground's one place is its gate, where guests come in (06 rule 2: "fenced, gated, joined to the path"):
  // its keeper gate is not, so each test park keeps its walk (core round nine).
  for (const g of site.grounds ?? []) add(g.front, `${g.name}'s gate`, null)
  for (const door of site.yards) add(door, 'a yard', null)
  add(site.labDoor, 'the lab', null)
  stations.forEach((s, i) => add(s.door, `station ${i + 1}`, null))
  // Ground of his with no pen, whose yards and gates all lie beyond a range's fence or his rocks: the place he walks to that is farthest from the door.
  if (!pool.length) { const [far] = site.nodes.filter((n) => !taken.has(n) && seconds(start, n) < Infinity).sort((a, b) => seconds(start, b) - seconds(start, a) || a - b); if (far !== undefined) add(far, 'the far end', null) }
  if (!pool.length) throw new Error('band: the park has no place for a job')

  // Round twenty-one (BAND_05.denJobs): a den's place (its front, else its back gate), a job the walk must take.
  const denPens = B.denJobs ? site.pens.filter((p) => p.den === true) : []
  const denPlaces = denPens.flatMap((p) => pool.find((c) => c.pen === p.id && c.node === p.front) ?? pool.find((c) => c.pen === p.id) ?? [])
  const isDen = new Set(denPlaces.map((c) => c.node))
  // Jobs: the place nearest the door first, then the place farthest from every job chosen (R99). The walk takes the K
  // nearest in turn, and every den's among them while K allows.
  const tourOf = (jobs: readonly { node: number }[], k: number): { metres: number; cells: number[] } => {
    let at = start
    const cells = [start]
    const left = new Set(jobs.map((j) => j.node))
    for (let i = 0; i <= k; i++) {
      const dens = [...left].filter((n) => isDen.has(n))
      const from = dens.length > 0 && dens.length >= k - i ? dens : [...left]
      const to = i < k ? from.reduce((a, b) => (seconds(at, a) <= seconds(at, b) ? a : b)) : exit
      cells.push(...walk(paths(at), to)!.slice(1))
      left.delete(to)
      at = to
    }
    return { metres: (cells.length - 1) * B.cellM, cells }
  }
  const sorted = [...pool].sort((a, b) => seconds(start, a.node) - seconds(start, b.node))
  const [placeWalkM, jobsMost] = site.island === true ? [B.island.walkM, B.island.jobsMost] : [B.walkM, B.jobs[1]]
  const walkM = walkForFights(site, placeWalkM)
  const order = [...new Set([sorted[0]!, ...denPlaces])].slice(0, jobsMost)
  const farness = (c: { node: number }): number => Math.min(...order.map((j) => seconds(j.node, c.node)), seconds(start, c.node))
  while (order.length < Math.min(jobsMost, pool.length)) {
    const rest = pool.filter((c) => !order.includes(c))
    order.push(rest.reduce((a, b) => (farness(a) >= farness(b) ? a : b)))
  }
  let best: { jobs: typeof order; k: number; tour: number; miss: number; cells: number[] } | null = null
  for (let m = Math.min(B.jobs[0], order.length); m <= order.length; m++) {
    const jobs = order.slice(0, m)
    const k = Math.max(1, m - B.jobsLeft)
    const { metres: tour, cells } = tourOf(jobs, k)
    const miss = tour < walkM[0] ? walkM[0] - tour : tour > walkM[1] ? tour - walkM[1] : 0
    if (!best || miss < best.miss) best = { jobs, k, tour, miss, cells }
    if (miss === 0) break
  }
  const chosen = best!
  const jobs: BandJob[] = chosen.jobs.map((j, i) => ({ ...j, id: i + 1 }))
  const job1 = jobs.reduce((a, b) => (seconds(start, a.node) <= seconds(start, b.node) ? a : b))
  const jobNodes = new Set(jobs.map((j) => j.node))

  // Who is out stays as built. The big one is the headline unless a moat holds it or it is not a
  // large animal; then the strongest large animal out, the nearest the control room on a tie (rule 8).
  const head0 = site.pens.find((p) => p.state === 'headline')
  const heldByMoat = head0?.moat ?? false
  const loose = (p: BandPen): boolean => p.state === 'loose' || (p.state === 'headline' && !heldByMoat)
  const bigOne = !head0 || heldByMoat || !head0.large
    ? site.pens.filter((p) => loose(p) && p.large).sort((a, b) => b.strength - a.strength || metres(a.front, start) - metres(b.front, start))[0] ?? null
    : head0
  const larges = site.pens.filter((p) => loose(p) && p.large && p !== bigOne)
    .map((p) => ({ pen: p.id, node: p.front, nearM: B.largeBesideM[0] + R() * (B.largeBesideM[1] - B.largeBesideM[0]) }))
    .filter((l) => nodeSet.has(l.node))

  type Pack = { node: number; size: number; kind: BandPack['kind']; held: boolean; pen: number | null; ground: number | null; nearM: number }
  const packs: Pack[] = []
  // R149: on a park that owns its night a hunters' ground keeps its fence, so nothing the band stands along the way stands inside one.
  const fenced = new Set(ownsItsNight(site) ? (site.grounds ?? []).filter((g) => g.hunter).flatMap((g) => g.cells) : [])
  const clear = (n: number): boolean => nodeSet.has(n) && !refuges.has(n) && !jobNodes.has(n) && n !== start && n !== exit && n !== wayOut &&
    !larges.some((l) => l.node === n) && cheb(n, start) > 1
  const free = (n: number): boolean => clear(n) && !fenced.has(n)
  const addPack = (node: number, size: number, kind: Pack['kind'], pen: number | null = null, ground: number | null = null): void => {
    packs.push({ node, size, kind, held: false, pen, ground, nearM: B.besideM[0] + R() * (B.besideM[1] - B.besideM[0]) })
  }
  const lit = (n: number): number => (site.lit.has(n) ? 1 : 0)

  // The door's place: at the edge of the lit plaza, beside the way to job 1, just past the lamps (rule 1).
  const toJob1 = walk(paths(start), job1.node)!
  const plaza = toJob1[Math.min(2, toJob1.length - 2)]!
  const doorSpots = near(plaza, 1).filter((n) => free(n) && cheb(n, start) === 2 && !toJob1.includes(n)).sort((a, b) => lit(a) - lit(b))
  const doorCell = (doorSpots.length ? doorSpots : near(plaza, 1).filter(free))[0] ?? plaza
  const quiet = (n: number): boolean => metres(n, doorCell) <= B.carryM + 1 || metres(n, job1.node) <= B.carryM + 1
  const adds = !ownsItsNight(site)
  if (adds) addPack(doorCell, B.doorPair, 'door')

  // The park's own: each loose hunter pen's packs sleep by its back gate; a ground's, two to a pack, spread over it.
  for (const pen of site.pens) {
    if (!pen.hunter || !loose(pen)) continue
    const n = pen.state === 'headline' ? Math.max(0, pen.packs - 1) : pen.packs
    const spots = near(pen.back, 1).filter((x) => free(x) && !quiet(x))
    for (let i = 0; i < n; i++) if (spots.length) addPack(spots[i % spots.length]!, B.packMost, 'own', pen.id)
  }
  for (const g of site.grounds ?? []) {
    if (!g.hunter || !g.out) continue
    const spots = spread(g.cells.filter((x) => clear(x) && !quiet(x)), Math.ceil(g.head / B.packMost))
    for (let i = 0, left = g.head; left > 0 && spots.length; i++, left -= B.packMost) addPack(spots[i % spots.length]!, Math.min(B.packMost, left), 'own', null, g.id)
  }
  const own = packs.reduce((s, p) => s + (p.kind === 'own' ? p.size : 0), 0)

  // The amount: the park's own loose raptors, pulled part of the way to the middle (BAND_05.pull, R134).
  const tourCells = new Set(chosen.cells)
  const middle = Math.round(chosen.tour / B.metresPerRaptor)
  // R149: a park that owns its night has never more on the way than it owns (the night adds no animal).
  const want = Math.min(adds ? Infinity : own, Math.round(own + B.pull * (middle - own)))
  const nearest = (p: Pack): number => Math.min(...[...tourCells].map((c) => cheb(c, p.node)))
  /** Over the amount, the park's own packs farthest from the walk sleep all night. */
  const sleep = (count: number): number => {
    for (const p of packs.filter((x) => x.kind === 'own').sort((a, b) => nearest(b) - nearest(a))) {
      // The farthest first, and no nearer pack in place of one that would take the count under the amount.
      if (count - p.size < want) break
      p.held = true
      count -= p.size
    }
    return count
  }
  let gapS: number | null = null

  /**
   * TEMPORARY, 2026-12-19. The owner: "we need the hostile dinosaur pool to draw from the pool of dinosaurs
   * in your park." A park a player builds today owns too few raptors for a night (06 section 1: none to 14
   * against 22 to 27), so until the new first half is live (his side's Addendum 15) a park that owns no ground
   * of hunters still gets 05's added raptors, and from here only: the door's pair (above), a guard at every
   * job but the first, one beside every stretch of a likely walk, grown to the amount; the park's own farthest
   * from the walk sleep, and the walk's farthest are not placed until the count fits (05 section 9 item 11).
   * Delete it, and `adds`, when the first half gives every park its night's animals (keeping `alongTheWay`, R149's).
   */
  function addedRaptors05(): number {
    return alongTheWay(want)
  }

  /**
   * 05 rule 12's placement, to `target` raptors besides the door's pair: a guard at every job but the first, one
   * beside every stretch of a likely walk, the spacing widened until the count fits, then grown two to a pack.
   */
  function alongTheWay(target: number): number {
    // A guard at every job but the one nearest the door, dark ground first.
    for (const j of jobs) {
      if (j === job1) continue
      const spots = sortAsPinned(near(j.node, 1).filter((x) => free(x) && !quiet(x) && x !== j.node), (a, b) => lit(a) - lit(b) || R() - 0.5)
      if (spots.length && !packs.some((p) => p.kind !== 'door' && cheb(p.node, j.node) <= 1)) addPack(spots[0]!, 2, 'guard')
    }
    for (const p of packs) if (p.kind === 'guard') p.size = 1
    const counted = (): number => packs.reduce((s, p) => s + (p.kind === 'door' || p.held ? 0 : p.size), 0)
    // Pacing: a raptor beside every stretch of a likely walk; the spacing widens if that is more than the band wants.
    const ends = [start, ...jobs.map((j) => j.node), ...stations.map((s) => s.node), exit]
    const covered = (n: number): boolean => packs.some((p) => cheb(p.node, n) <= 1) || larges.some((l) => cheb(l.node, n) <= 1)
    const walks: (number[] | null)[] = [chosen.cells]
    for (const a of ends) for (const b of ends) if (a < b) walks.push(walk(paths(a), b))
    const before = packs.length
    const pace = (gap: number): void => {
      packs.length = before
      for (const w of walks) {
        if (!w) continue
        let since = 0
        for (let i = 1; i < w.length; i++) {
          since += seconds(w[i - 1]!, w[i]!)
          if (covered(w[i]!) || refuges.has(w[i]!)) { since = 0; continue }
          if (since < gap) continue
          const spots = near(w[i]!, 1).filter((x) => free(x) && !quiet(x) && !w.includes(x) && !jobs.some((j) => cheb(j.node, x) <= 1))
          if (!spots.length) continue
          sortAsPinned(spots, (x, y) => lit(x) - lit(y) || R() - 0.5)
          addPack(spots[0]!, 1, 'walk')
          since = 0
        }
      }
    }
    let gap: number = B.gapS
    pace(gap)
    while (counted() > target && gap < B.gapMostS) pace((gap += B.gapStep))
    gapS = gap
    let count = counted()
    const fromRefuge = (n: number): number => Math.min(...stations.map((s) => seconds(s.node, n)))
    const grow = packs.filter((p) => p.kind === 'guard' || p.kind === 'walk').sort((a, b) =>
      (a.kind === 'guard' ? 0 : 1) - (b.kind === 'guard' ? 0 : 1) || fromRefuge(b.node) - fromRefuge(a.node))
    for (let size = 2; size <= B.packMost; size++) for (const p of grow) if (count < target && p.size < size) { p.size++; count++ }
    count = sleep(count)
    // Still over at the widest spacing (a park with few of its own to hold, and stations to walk between):
    // the pacing raptors farthest from the walk are not placed, so the count fits (round six, 05 section 9); then,
    // where the jobs' guards alone are more than the band wants (a park that owns fewer raptors than it has jobs,
    // R149), the guards farthest from the walk (core round eleven: band.test's seed 1 park owned 9 and wanted 6 with the door's pair and 5 guards).
    const trim = (kind: BandPack['kind']): Pack[] => packs.filter((x) => x.kind === kind).sort((a, b) => nearest(b) - nearest(a))
    for (const p of [...trim('walk'), ...trim('guard')]) {
      if (count <= target) break
      count -= p.size
      packs.splice(packs.indexOf(p), 1)
    }
    // Round nineteen, step 6 (B.pairs; 05 rule 12, two to a pair): the singles left come two to a pair, the count kept:
    // each pair stands at the first of two singles placed one after the other, the second's place left empty.
    if (B.pairs) {
      const singles = packs.filter((p) => (p.kind === 'guard' || p.kind === 'walk') && !p.held && p.size === 1)
      for (let i = 0; i + 1 < singles.length; i += 2) {
        singles[i]!.size = 2
        packs.splice(packs.indexOf(singles[i + 1]!), 1)
      }
    }
    return count
  }

  /**
   * R149 (the coordinator's, 2026-12-19, reversible): the band adds nothing (the owner, 2026-12-19; 06 section 4), and
   * the park's own raptors are loose along the way: the amount of them stands where 05's band stood its added ones
   * (the door's pair, the guards, the walk's), each out of the nearest pen or ground of its own with enough left, and
   * what it does not take sleeps all night where it lives. Undo: every pack stands where it lives (lane/gameplay eaf790b0).
   */
  function ownAlongTheWay(): number {
    const home = packs.splice(0)
    const pair = Math.min(B.doorPair, want)
    if (pair > 0) addPack(doorCell, pair, 'door')
    alongTheWay(want - pair)
    for (const p of [...packs]) {
      const enough = home.filter((h) => h.size >= p.size)
      const from = (enough.length ? enough : home).reduce<Pack | null>((a, h) =>
        a === null || (enough.length ? metres(h.node, p.node) < metres(a.node, p.node) : h.size > a.size) ? h : a, null)
      if (from === null || from.size === 0) { packs.splice(packs.indexOf(p), 1); continue }
      p.size = Math.min(p.size, from.size)
      from.size -= p.size
      Object.assign(p, { pen: from.pen, ground: from.ground })
    }
    for (const h of home) if (h.size > 0) packs.push({ ...h, held: true })
    return packs.reduce((s, p) => s + (p.held || p.kind === 'door' ? 0 : p.size), 0)
  }

  const served = adds ? addedRaptors05() : ownAlongTheWay()

  // Rounds follow the raptors: the rifle's and the rest on the racks, an armoury's a double share.
  const inPlay = packs.filter((p) => !p.held).reduce((s, p) => s + p.size, 0)
  // Round nineteen, step 3 (B.roundsFrom 'fights'): the raptors awake beside the walk the jobs ask, not the park's.
  const fromWalk = (n: number): number => Math.min(...chosen.cells.map((c) => metres(c, n)))
  // Round twenty-one (one band for every place): no more than the walk meets, a pair each `metresPerFight` of it; the
  // careful players fought 5 to 6 pairs on every place's 1.6 to 1.8 km walk however many stood beside it.
  const beside = packs.filter((p) => !p.held && fromWalk(p.node) <= B.carryM).reduce((s, p) => s + p.size, 0)
  const fights = Math.min(beside, Math.round((B.packMost * chosen.tour) / B.metresPerFight))
  /**
   * Edited by pack, 2026-12-19 (gameplay's yes, 17:09Z). R164 (the coordinator's): the racks are sized by the fight, `roundsPerFight` for today's and
   * `woundRoundsPerFight` for the second (lane/pack, behind the test door), on the same holders by the same rule.
   */
  /**
   * R172 (2) (the owner's, 2026-12-19: "the racks are sized from the level by a rule with a term for how close the fights
   * come together"): `closeRounds` more for each raptor beside the walk past the fights counted, where the walk passes
   * pairs closer together than one each `metresPerFight` (the test parks: 17 to 19 beside, 10 to 11 counted). Today's
   * fight only; the second fight's racks are as lane/pack measures them.
   */
  const placed = (perFight: number, closeRounds: number): { racks: Map<number, number>; rounds: number } => {
    const total = B.roundsFrom === 'fights' ? Math.max(B.rifleStart, Math.min(B.roundsMost, Math.round(perFight * fights + closeRounds * (beside - fights)))) : Math.max(B.minRounds, Math.round(B.roundsPerRaptor * inPlay))
    const racked = stations.filter((s) => cheb(s.node, start) >= B.rackFromDoorCells)
    const shareOf = (s: BandStation): number => (s.armoury ? B.armouryShares : 1)
    const along = (n: number): number => chosen.cells.reduce((best, c, i) => (cheb(c, n) < cheb(chosen.cells[best]!, n) ? i : best), 0)
    const byWalk = (xs: readonly BandStation[]): BandStation[] => [...xs].sort((a, b) => along(a.node) - along(b.node))
    /** Round nineteen, step 3: the `racksMost` stations nearest the walk, spread along it. */
    const fewest = (xs: readonly BandStation[]): BandStation[] => {
      if (B.roundsFrom !== 'fights' || xs.length <= B.racksMost) return [...xs]
      const near = [...xs].sort((a, b) => fromWalk(a.node) - fromWalk(b.node) || a.node - b.node).slice(0, Math.max(B.racksMost, xs.filter((x) => fromWalk(x.node) <= B.carryM).length))
      const walked = byWalk(near)
      return Array.from({ length: B.racksMost }, (_, i) => walked[Math.floor(((i + 0.5) * walked.length) / B.racksMost)]!)
    }
    const holders = fewest(racked.length ? racked : stations)
    const shares = holders.reduce((s, x) => s + shareOf(x), 0)
    let left = total - B.rifleStart
    const racks = new Map(stations.map((s) => [s.node, 0]))
    for (const s of holders) {
      const n = Math.round(((total - B.rifleStart) * shareOf(s)) / shares)
      racks.set(s.node, Math.min(n, left))
      left -= racks.get(s.node)!
    }
    // What rounding leaves goes to the largest share (an armoury's), the first along on a tie.
    const most = holders.reduce<BandStation | undefined>((a, b) => (a === undefined || shareOf(b) > shareOf(a) ? b : a), undefined)
    if (left > 0 && most !== undefined) racks.set(most.node, racks.get(most.node)! + left)
    // No rack gives more than the rifle holds (section 9 item 14): what is over goes on to the next rack
    // along the walk (after the last, the first), then to the stations by the door; past those it is not placed.
    let over = 0
    for (const s of [...byWalk(holders), ...byWalk(holders), ...byWalk(stations.filter((x) => !holders.includes(x)))]) {
      const n = racks.get(s.node)! + over
      racks.set(s.node, Math.min(n, B.rifleHolds))
      over = n - racks.get(s.node)!
    }
    const rounds = total - over
    return { racks, rounds }
  }
  const { racks, rounds } = placed(B.roundsPerFight, B.closeRoundsPerRaptor)
  const second = placed(B.woundRoundsPerFight, 0)

  const posted = postedFrom(stations, (n) => seconds(start, n), site.culled, site.inRoom)

  return {
    jobs, k: chosen.k, tourM: chosen.tour, tour: chosen.cells, own, middle, served,
    packs: packs.map(({ node, size, kind, held, pen, ground, nearM }) => ({ node, size, kind, held, pen, ground, nearM })), larges,
    rounds, fights, racks, woundRacks: second.racks, woundRounds: second.rounds, bigOne: bigOne?.id ?? null, gapS, men: ROSTER - site.culled, posted,
  }
}

/**
 * 05 rule 3: each culled man but the one in the room is cut off at a station the player built, the
 * nearest the control room's door first (by walking seconds), one a station; those past the last
 * built station have none.
 */
function postedFrom(stations: readonly BandStation[], fromDoor: (n: number) => number, culled: number, inRoom: boolean): number[] {
  return stations.filter((s) => s.built).sort((a, b) => fromDoor(a.node) - fromDoor(b.node))
    .slice(0, Math.max(0, culled - (inRoom ? 1 : 0))).map((s) => s.node)
}

/** 05 rule 3's posting on its own, for the morning's report: the station cells of the cut-off men, in the order the cull takes them. */
export function postedOf(site: BandSite): number[] {
  const dist = new Map([[site.start, 0]])
  const todo = [site.start]
  // Seconds from the door to every cell (Dijkstra; small graph, a sorted queue is enough).
  while (todo.length) {
    todo.sort((a, b) => dist.get(b)! - dist.get(a)!)
    const at = todo.pop()!
    for (const [n, s] of site.next.get(at) ?? []) if (dist.get(at)! + s < (dist.get(n) ?? Infinity)) { dist.set(n, dist.get(at)! + s); todo.push(n) }
  }
  return postedFrom(site.stations, (n) => dist.get(n) ?? Infinity, site.culled, site.inRoom)
}

/**
 * The walk graph of the park at the cut, as the design round's park files draw it (their
 * README.md): 4-connected cells, 24 m apart; water solid but where a way crosses it; buildings solid
 * but a refuge's one cell, entered only by its door; a pen walkable inside, through its gate or, when
 * its animal is out, across its fence; seconds at a walk on firm (ways, fronts, a station's
 * doorstep), meadow (open ground, ridge, pens) or forest ground. `culled` and `inRoom` are the
 * night's cull: the cut does not decide them.
 */
export function siteOf(cut: CutPark, culled = 2, inRoom = true): BandSite {
  const N = W * H
  const path = new Set(cut.path), lane = new Set(cut.lane)
  const penAt = new Int32Array(N).fill(-1)
  for (const p of cut.pens) for (const c of p.cells) penAt[c] = p.id
  // A ground is fenced open ground: walked inside, entered by its gates, crossed at its fence when its animals are out.
  for (const g of cut.grounds) for (const c of g.cells) penAt[c] = g.id
  const solid = new Uint8Array(N)
  for (const b of cut.buildings) for (const c of b.cells) solid[c] = 1
  for (let c = 0; c < N; c++) if (cut.terrain[c] === 'water' && !path.has(c) && !lane.has(c)) solid[c] = 1
  // A refuge's one cell, entered only from its door.
  const doorOf = new Map<number, number>()
  const rooms = [...cut.stations, ...(cut.controlRoom ? [cut.controlRoom] : []), ...(cut.shelter ? [cut.shelter] : [])]
  for (const r of rooms) { solid[r.cell] = 0; doorOf.set(r.cell, r.door) }
  const firm = new Uint8Array(N)
  for (const c of [...path, ...lane]) firm[c] = 1
  for (const p of cut.pens) if (p.seen) firm[p.front] = 1
  for (const r of rooms) { firm[r.cell] = 1; for (const n of around(r.cell)) firm[n] = 1 }
  const speed = (c: number): number =>
    firm[c] ? GROUND.firm : cut.terrain[c] === 'forest' && penAt[c]! < 0 ? GROUND.forest : GROUND.meadow
  const open = new Set([...cut.pens.filter((p) => p.out === 'out' || p.id === cut.headline), ...cut.grounds.filter((g) => g.out === 'out')].map((p) => p.id))
  // A held pen's gate is shut at night, as the night builds it (src/level/generate.ts crossOk, gameplay round nineteen):
  // its walls and gate are all closed. A pen out, the headline, or a tie (the night's roll decides it) keeps its gate.
  const gates = new Map<number, readonly { inside: number; outside: number }[]>([
    ...cut.pens.map((p) => [p.id, p.out === 'held' && p.id !== cut.headline ? [] : [{ inside: nearestCell(p.cells, p.back), outside: p.back }]] as const),
    ...cut.grounds.map((g) => [g.id, [g.front, g.back].filter((c) => c >= 0).map((c) => ({ inside: nearestCell(g.cells, c), outside: c }))] as const),
  ])
  const step = (a: number, b: number): StepKind | null => {
    if (solid[a] || solid[b]) return null
    if (doorOf.has(a) && doorOf.get(a) !== b) return null
    if (doorOf.has(b) && doorOf.get(b) !== a) return null
    const pa = penAt[a]!, pb = penAt[b]!
    if (pa >= 0 && pa === pb) return 'pen'
    if (pa >= 0 || pb >= 0) {
      const pen = pa >= 0 ? pa : pb
      const inner = pa >= 0 ? a : b, outer = pa >= 0 ? b : a
      if (gates.get(pen)!.some((g) => g.inside === inner && g.outside === outer)) return 'gate'
      return open.has(pen) ? 'fence' : null
    }
    if (doorOf.has(a) || doorOf.has(b)) return 'door'
    if (path.has(a) && path.has(b)) return 'path'
    if ((path.has(a) || lane.has(a)) && (path.has(b) || lane.has(b))) return 'lane'
    return 'ground'
  }
  const half = B.cellM / 2
  const seconds = (a: number, b: number): number => Math.round((half / (PLAYER.walk * speed(a)) + half / (PLAYER.walk * speed(b))) * 10) / 10
  const nodes: number[] = []
  const next = new Map<number, [number, number, StepKind][]>()
  for (let c = 0; c < N; c++) if (!solid[c]) { nodes.push(c); next.set(c, []) }
  for (const a of nodes) {
    for (const b of around(a)) {
      if (b < a || solid[b]) continue
      const k = step(a, b)
      if (!k) continue
      const s = seconds(a, b)
      next.get(a)!.push([b, s, k])
      next.get(b)!.push([a, s, k])
    }
  }
  const control = cut.controlRoom!, shelter = cut.shelter!
  return {
    nodes,
    next,
    lit: path,
    start: control.door,
    controlRoom: control.cell,
    wayOut: shelter.cell,
    exit: shelter.door,
    labDoor: cut.labDoor,
    pens: cut.pens.map((p) => ({
      id: p.id, name: p.name, species: p.species, front: p.front, back: p.back,
      state: p.id === cut.headline ? 'headline' : p.out === 'out' ? 'loose' : 'held',
      moat: p.fence === 'moat', hunter: p.hunter, large: p.large, packs: p.packs, strength: SPECIES[p.species].breach.strength,
    })),
    yards: cut.yards.map((y) => y.door),
    stations: cut.stations.map((s) => ({ node: s.cell, door: s.door, built: s.building !== null, armoury: s.armoury })),
    grounds: cut.grounds.map((g) => ({ id: g.id, name: g.name, cells: g.cells, front: g.front, back: g.back, head: g.head, hunter: g.hunter, out: g.out === 'out' })),
    culled,
    inRoom,
  }
}

/** The four cells beside a cell, in the order the design round's files list them (west, east, north, south). */
function around(c: number): number[] {
  const x = c % W, out: number[] = []
  if (x > 0) out.push(c - 1)
  if (x < W - 1) out.push(c + 1)
  if (c - W >= 0) out.push(c - W)
  if (c + W < W * H) out.push(c + W)
  return out
}

/** The pen cell nearest a cell outside it: the inside of a gate. */
function nearestCell(cells: readonly number[], to: number): number {
  return cells.slice().sort((a, b) => cheb(a, to) - cheb(b, to) || a - b)[0]!
}
