/**
 * What moves in an area besides its pens and its people: the herds on its ranges, the jeeps among them and the riders round
 * the loop. Drawn only: where each stands is the screen's, how many there are is the rules'. A herd and a pack run with the train that goes by
 * them (R383: the card had said so, and nobody stirred), and now and then the pack goes after the herd across the range, which is the chase a cabin
 * sees from above. Nobody is caught by day.
 */
import { Group, type Object3D } from 'three'
import { batchCopies, setCoat } from '../../assets/looks/brochure/index.ts'
import { areaPiece } from '../../assets/looks/brochure/areas/hearts.ts'
import { Cut } from '../../assets/looks/brochure/ink.ts'
import { WALKS_AT, planScale, turnsAt } from '../../assets/looks/brochure/day-pen.ts'
import { saddle } from '../../assets/looks/brochure/island/facilities.ts'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { HEART } from '../../core/data/areas.ts'
import { SPECIES } from '../../core/data/species.ts'
import { herdLook, huntsIn } from '../../core/areas/range.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
import { bornCoat, drawnScale, lookKey, lookOf, type Genes } from '../../core/data/genes.ts'
import { W, xOf, yOf, type FbPen } from '../../core/frontback/park.ts'
import { createRng, type Rng } from '../../core/rng.ts'
import { PLAYER } from '../../core/data/breach.ts'
import type { AnswerKind } from '../../core/data/coaster.ts'
import { isHunterKind } from '../../core/data/island.ts'
import { namelessIn } from '../../core/areas/roamers.ts'
import type { Roamer } from '../../core/areas/state.ts'
import { herdKey } from '../../core/frontback/answers.ts'
import { pointAt } from '../../core/frontback/coaster.ts'
import type { Body } from '../builder/lived.ts'
import type { TrainNow } from '../running/coasterHand.ts'
import { mid } from './areaEntities.ts'
import { housesOf, isBehind, type House } from './behind.ts'

/** Metres from his jeep (R444) within which they get out of its way, how far they go, and the seconds they hurry. */
const PARTS = { near: 13, goes: 15, lasts: 2.5 } as const
/** Heads drawn of a herd at most: past it the range's sign carries the count. */
const MOST = 26
/**
 * A herd keeps together: metres from one to the next as the plan draws them, metres each strays from its place, the seconds the herd stays, from and to, and squares it then goes on, at least and at most; the nearest to
 * where it goes sets out first, and each of the others so many seconds later. Until 2026-12-31 each had a place of its own within eighty metres of a point that sprang over the whole range: thirty dots, evenly spread.
 */
const HERD = { apart: 6, strays: 2.2, stays: [18, 40], on: [3, 7], after: 0.35 } as const

interface Mover { readonly asset: AssetInstance; readonly batch: string; /** The metres it has gone. */ went: number; x: number; z: number; facing: number; tx: number; tz: number; rest: number; /** Till when it gets out of a jeep's way. */ parts: number; speed: number; readonly phase: number; readonly kind: 'prey' | 'hunter' | 'jeep'; /** Null for a jeep. */ readonly species: SpeciesId | null; /** Who it is, where it has a name (R425). */ readonly who?: Roamer; /** Its place in its herd, metres from the middle, and how large it is beside the others. */ readonly ox?: number; readonly oz?: number; readonly grown?: number }

interface Flock { readonly key: string; readonly range: number; readonly hunts: boolean; readonly movers: Mover[]; readonly cells: readonly number[]; readonly rng: Rng; /** Who goes along with the train that is by, the nearest first, and which train. */ called: { readonly key: string; readonly order: ReadonlyMap<Mover, number> } | null; focus: number; until: number; /** Until when the pack is after one of the herd, which, and when it next is. */ chase: number; next: number; quarry: Mover | null; /** What stands between it and the view (behind.ts). */ houses: readonly House[]; /** When it next comes over to him at its fence, null while he is not there; and until when it is on its way. */ visits: number | null; comes: number; /** The place of the range nearest to him, metres. */ by: { readonly x: number; readonly z: number } | null; /** Where in its square the herd's middle is, 0 to 1 each way. */ mx: number; mz: number }

/**
 * A chase: how long it goes on, seconds, how long to the next one, and how many times its walk each of them runs. The pack comes after one of the
 * herd in a string, `behind` metres and `apart` from each other, and never has it; whoever is within `near` metres of it runs too, the rest look up.
 */
const CHASE = { seconds: 8, every: [15, 20], prey: 6.5, hunter: 5.6, behind: 9, apart: 6, near: 42 } as const
/** A herd at the fence he stands at (R444): within so many metres of it he is there; seconds till it first comes, how long it stays, and how long to the next time; how many times its walk it comes, metres round him it spreads over, and how far from the fence it keeps. */
const VISITS = { at: 14, first: 2, stays: 60, every: [35, 40], pace: 3.6, round: 24, off: 1.8 } as const
/** A train that goes by: squares before the first of them is reached at which they set off, how many go along, how far apart they run (squares of track), and metres a second. */
const TRAIN = { sooner: 7, after: 0.8, along: 10, apart: 0.32, hurries: 58 } as const
const RUNS: ReadonlySet<AnswerKind> = new Set(['races', 'runs', 'charges', 'flies'])

/** One with a name where it runs now, and what it is about (R425). */
export interface Roams extends Body { readonly does: 'walks' | 'runs' | 'eats' | 'looks' }

export interface Herds {
  /**
   * Moves everything on by `seconds` and draws it, the jeeps and the riders home when it is not `open`, animals `grow` times life size and one that carries somebody of
   * the size it has in its pen at `half` (half the view's height, metres); true when who is drawn changed. `loose`: the pens whose animals have got out, which carry nobody, and
   * whoever of a range goes round on a day of his own meanwhile.
   * `trains`: those on their way, with who answers each. `lifeSize`: how far they all have come to be as large as life, for whoever stands beside them, 0 to 1. `him`: where
   * he stands on his feet, in the site's metres: now and then a herd comes over to the fence he is at.
   */
  draw(area: AreaReading, seconds: number, grow: number, half: number, open: boolean, loose?: readonly number[], trains?: readonly TrainNow[], lifeSize?: number, him?: { readonly x: number; readonly z: number } | null): boolean
  /** Whether a pack is after its herd now. */
  chasing(): boolean
  /**
   * He walks at `at` (null: he does not): by the loop's beginning one under a saddle stands ready for him, with nobody on it, as soon as neither it nor the place it comes to is in his sight.
   * Told before each `draw`.
   */
  saddles(at: { readonly x: number; readonly z: number } | null, sees: (x: number, y: number, z: number) => boolean): void
  /** That one, while it waits or carries him: `eyes` over its middle and behind it, in its own metres; `ends`: it has come home. */
  mount(): { readonly root: Object3D; readonly eyes: readonly [number, number]; readonly long: number; readonly went: number; readonly ends: boolean } | null
  /** He gets on it, and off. */
  mounts(on: boolean): void
  /** A jeep with him in it is there: whoever is before it gets out of its way. Null: none is. Told before each `draw`. */
  makeWay(at: { readonly x: number; readonly z: number } | null): void
  /** Checks only: where each of the herds and the packs is. */
  placed(): readonly { readonly x: number; readonly z: number; readonly kind: 'prey' | 'hunter' | 'jeep' }[]
  /** Those out on the riding loop now, by their pens, and where each is: it is not in its pen meanwhile (day-2, 2026-12-24: "Not my Sorrel"). */
  riding(): ReadonlyMap<number, Body>
  /** Those with a name on the ranges, by their numbers on the site, where each is (R425). */
  roaming(): ReadonlyMap<number, Roams>
  readonly root: Object3D
  dispose(): void
}

/** One of a kind, or of a herd that takes after its founders (range.ts herdLook). */
const animal = (s: SpeciesId, g?: Genes, coat = bornCoat(g)): AssetInstance => {
  const a = getAsset(SPECIES[s].asset, assetSpec(SPECIES[s].asset).size, 0, 'builder', g && lookOf(s, g))
  if (coat) setCoat(a, coat)
  return a
}

/** Of the size it has in its pen: the loop is a narrower place, and has bends. */
const ON_THE_LOOP = 0.85
/** Seconds a round of the loop takes at the most, seen from above; and metres a second it is ridden at, seen from beside it. */
const LAP_SECONDS = 45, AT_A_WALK = 2.6
/** Squares before and behind it over which a bend is round. */
const BEND = 0.4
/** Metres from the loop's beginning within which one waits there for him who walks (R444), and beyond which it waits no more; the seconds in which it comes to its pace. */
const SADDLE = { near: 45, gone: 80, starts: 1.5 } as const
/**
 * Rounds from one setting out to the next, for so many under saddle: one is somewhere on the loop in every hour the yard is open, two of three, three of more, and the rest of
 * the time each is in its pen for those who come to see it there. (day-3, 2026-12-25, bought the stables "because people will RIDE dinosaurs" and saw nobody on the loop for
 * three days: one went at a time, a fifth as large as in its pen, and set out behind the board that says how many ride.)
 */
export const roundsApart = (saddled: number): number => (saddled < 2 ? 1 : Math.max(1.4, saddled / 3))
/** One of his under a rider, in its own coat, marks and crown: the stables' saddle, and a guest on it. */
interface Mounted { readonly asset: AssetInstance; readonly guest: Object3D; /** Where the eyes of whoever sits there are, over its middle and back from it, in its own metres. */ readonly eyes: readonly [number, number] }
function mounted({ species: s, genes, coat }: Pick<FbPen, 'species' | 'genes' | 'coat'>, outfit: number): Mounted {
  const a = animal(s, genes, coat ?? bornCoat(genes))
  const seat = new Cut(lookStock('builder'))
  saddle(seat)
  const [, high] = assetSpec(SPECIES[s].asset).size
  const on = seat.finish()
  // The saddle is cut for a triceratops 3.9 m tall: it sits as high on another as its back is.
  const k = Math.max(0.5, Math.min(1.5, high / 3.9)) * (s === 'gallimimus' ? 0.62 : 1)
  on.scale.setScalar(k)
  if (s === 'gallimimus') on.position.y = high * 0.62 - 2.96 * k
  if (s === 'diplodocus') on.position.y = 1.1
  a.root.add(on)
  const rider = getAsset('person.guest', assetSpec('person.guest').size, outfit)
  rider.setPose('idle', 0)
  rider.root.position.set(0, on.position.y + 3.1 * k - 0.75, -0.4 * k)
  a.root.add(rider.root)
  return { asset: a, guest: rider.root, eyes: [rider.root.position.y + PLAYER.eyeHeight, rider.root.position.z] }
}
/** Where the loop has gone to at so many squares along it, metres, its bends round and not at a corner; and the way it goes there. */
function onLoop(line: readonly number[], s: number): { readonly x: number; readonly z: number; readonly facing: number } {
  const at = (q: number): { x: number; z: number } => { const t = Math.min(line.length - 1, Math.max(0, q)), i = Math.min(line.length - 2, Math.floor(t)), a = mid(line[i]!), b = mid(line[i + 1]!); return { x: a.x + (b.x - a.x) * (t - i), z: a.z + (b.z - a.z) * (t - i) } }
  const d = Math.min(BEND, s, line.length - 1 - s), a = at(s - d), b = at(s), c = at(s + d), from = at(s - BEND), to = at(s + BEND)
  return { x: a.x / 4 + b.x / 2 + c.x / 4, z: a.z / 4 + b.z / 2 + c.z / 4, facing: Math.atan2(to.x - from.x, to.z - from.z) }
}

/** What one of his looks like, in a word: drawn anew when it changes. */
const wornBy = (p: Pick<FbPen, 'id' | 'species' | 'genes' | 'coat'>): string => `${p.id}/${p.species}/${p.genes ? lookKey(p.genes) : ''}/${p.coat ?? bornCoat(p.genes) ?? ''}/${drawnScale(p.genes)}`

/** The `i`th place in a herd, round its middle, and how large that one is: no two beside each other alike. */
const inHerd = (i: number, k: number): Pick<Mover, 'ox' | 'oz' | 'grown'> => { const far = HERD.apart * k * Math.sqrt(i + 0.4) * 1.5, turn = i * 2.4; return { ox: Math.sin(turn) * far * 1.25, oz: Math.cos(turn) * far, grown: 0.84 + 0.26 * ((i * 0.618) % 1) } }

export function createHerds(parent: Object3D): Herds {
  const root = new Group()
  parent.add(root)
  let flocks: Flock[] = []
  let parts: { readonly x: number; readonly z: number } | null = null
  /** The one that is his: which, squares along the loop, for how long it has gone, and whether he is on it. */
  let his: { readonly pen: number; s: number; t: number; on: boolean } | null = null
  /** The loop as it was drawn last, and squares along it that each under a saddle was, null in its pen. */
  let loop: { readonly line: readonly number[]; readonly at: ReadonlyMap<number, number | null> } | null = null
  let riders: { asset: AssetInstance; guest: Object3D; eyes: readonly [number, number]; batch: string; phase: number; pen: number; species: SpeciesId; size: number; is: readonly [number, number, number] }[] = []
  const riding = new Map<number, Body>(), roaming = new Map<number, Roams>()
  let ridersKey = ''
  let batch: ReturnType<typeof batchCopies> | null = null
  // The first is well on its way as the area is first looked at.
  let clock = LAP_SECONDS * 0.3
  /** Metres the riders have gone round. */
  let ridden: number | null = null
  /** The square of a range nearest to him, where he stands at its fence; null where he does not. */
  const atFence = (f: Flock, him: { readonly x: number; readonly z: number }): number | null => {
    let best: number | null = null, d: number = VISITS.at
    for (const c of f.cells) { const dx = Math.max(0, xOf(c) * M - him.x, him.x - (xOf(c) + 1) * M), dz = Math.max(0, yOf(c) * M - him.z, him.z - (yOf(c) + 1) * M), q = Math.hypot(dx, dz); if (q < d) { d = q; best = c } }
    return best
  }
  const cellOfPoint = (x: number, z: number): number => Math.floor(z / M) * W + Math.floor(x / M)
  const place = (f: Flock, m: Mover): void => {
    // Whoever has a name goes where it is seen, as far as there is such a place.
    if (m.who) {
      const tall = assetSpec(SPECIES[m.who.species].asset).size[1]
      for (let i = 0; i < 24; i++) {
        const c = f.cells[f.rng.int(f.cells.length)]!, near = i > 11 || Math.hypot(xOf(c) - xOf(f.focus), yOf(c) - yOf(f.focus)) < 3.6
        m.tx = (xOf(c) + 0.15 + 0.7 * f.rng.next()) * M
        m.tz = (yOf(c) + 0.15 + 0.7 * f.rng.next()) * M
        if (near && !isBehind(f.houses, m.tx, m.tz, tall)) return
      }
      return
    }
    if (m.ox !== undefined && m.oz !== undefined && clock >= f.comes && clock >= f.chase) {
      // Its own place among them; nearer to the middle where the range ends or water lies.
      const x = (xOf(f.focus) + f.mx) * M, z = (yOf(f.focus) + f.mz) * M
      for (let k = 1; k > 0.05; k *= 0.7) {
        m.tx = x + m.ox * k + (f.rng.next() - 0.5) * 2 * HERD.strays
        m.tz = z + m.oz * k + (f.rng.next() - 0.5) * 2 * HERD.strays
        if (f.cells.includes(cellOfPoint(m.tx, m.tz))) return
      }
    }
    if (m.kind === 'prey' && clock < f.comes && f.by) {
      // The most of them right by the fence: farther off, its beam is before them at a man's height.
      const inside = (x: number, z: number): boolean => [-1, 1].every((a) => [-1, 1].every((b) => f.cells.includes(cellOfPoint(x + a * VISITS.off, z + b * VISITS.off))))
      for (let i = 0; i < 24; i++) {
        const turn = f.rng.next() * 2 * Math.PI, far = VISITS.off + f.rng.next() * VISITS.round
        m.tx = f.by.x + Math.sin(turn) * far
        m.tz = f.by.z + Math.cos(turn) * far
        if (inside(m.tx, m.tz)) return
      }
    }
    // A new place to walk to: near where the herd is making for, anywhere on the range for a jeep.
    const from = m.kind === 'jeep' ? f.cells[f.rng.int(f.cells.length)]! : f.cells.reduce((a, c, i) => (i % 3 === f.rng.int(3) && Math.hypot(xOf(c) - xOf(f.focus), yOf(c) - yOf(f.focus)) < 3.6 ? c : a), f.focus)
    m.tx = (xOf(from) + 0.15 + 0.7 * f.rng.next()) * M
    m.tz = (yOf(from) + 0.15 + 0.7 * f.rng.next()) * M
  }
  /** The herd goes on: to somewhere not far off, those nearest to it first. */
  const goesOn = (f: Flock): void => {
    const far = (c: number): number => Math.hypot(xOf(c) - xOf(f.focus), yOf(c) - yOf(f.focus)), near = f.cells.filter((c) => far(c) >= HERD.on[0] && far(c) <= HERD.on[1]), by = near.length ? near : f.cells
    f.until = clock + HERD.stays[0] + f.rng.next() * (HERD.stays[1] - HERD.stays[0])
    f.focus = by[f.rng.int(by.length)]!
    f.mx = 0.25 + 0.5 * f.rng.next()
    f.mz = 0.25 + 0.5 * f.rng.next()
    const to = mid(f.focus), off = (m: Mover): number => Math.hypot(m.x - to.x, m.z - to.z)
    f.movers.filter((m) => m.ox !== undefined).sort((a, b) => off(a) - off(b)).forEach((m, i) => { place(f, m); m.rest = i * HERD.after })
  }
  const release = (): void => { batch?.root.removeFromParent(); batch?.dispose(); batch = null }
  const sync = (a: AreaReading): boolean => {
    let changed = false
    const next: Flock[] = []
    for (const r of a.ranges) {
      const look = herdLook(r.range.founders), wears = look ? `${lookKey(look)}/${bornCoat(look) ?? ''}` : ''
      // Whoever has a name is drawn as itself, whatever the herd wears; the others beside it.
      // So are the young of theirs that have no name yet.
      const his = r.range.named ?? [], small = r.range.young ?? [], smalls = (k: SpeciesId | undefined): number => small.filter((c) => c.species === k).length
      const n = Math.min(MOST, namelessIn(r.range, 'prey') - smalls(r.range.prey?.kind)), h = Math.min(MOST >> 1, namelessIn(r.range, 'pack') - smalls(r.range.pack?.kind)), jeeps = r.jeeps && r.wanted > 2 ? 1 + Math.min(2, Math.floor(r.wanted / 14)) : 0
      const key = `${r.range.id}:${r.range.prey?.kind}:${n}:${r.range.pack?.kind}:${h}:${jeeps}:${r.ground.cells.length}:${r.ground.cells[0]}:${wears}:${his.map(wornBy).join()}:${small.map((c) => c.key).join()}`
      const was = flocks.find((f) => f.key.split(':')[0] === String(r.range.id))
      const houses = housesOf(a.area)
      if (was) was.houses = houses
      if (was?.key === key) { next.push(was); continue }
      changed = true
      const cells = r.ground.cells.filter((c) => a.area.site.terrain[c] !== 'water')
      const f: Flock = { key, range: r.range.id, hunts: [r.range.pack?.kind, ...his.map((w) => w.species)].some((k) => k !== undefined && huntsIn(k, r.range.prey)), chase: was?.chase ?? 0, next: was?.next ?? clock + 6, quarry: null, houses, visits: was?.visits ?? null, comes: was?.comes ?? 0, by: was?.by ?? null, called: null, movers: [], cells, rng: createRng(a.area.site.mapSeed * 31 + r.range.id * 7 + n), focus: was && cells.includes(was.focus) ? was.focus : cells[Math.floor(cells.length / 2)]!, until: clock + 8, mx: was?.mx ?? 0.5, mz: was?.mz ?? 0.5 }
      const want: [Mover['kind'], SpeciesId | null, string, number, () => AssetInstance, number, Roamer?][] = [
        ['prey', r.range.prey?.kind ?? null, `h:${r.range.prey?.kind}${wears}`, n, () => animal(r.range.prey!.kind, look), 1.6],
        ['hunter', r.range.pack?.kind ?? null, `h:${r.range.pack?.kind}`, h, () => animal(r.range.pack!.kind), 2.4],
        ['jeep', null, 'jeep', jeeps, () => areaPiece('jeep'), 7],
        ...small.map((c): [Mover['kind'], SpeciesId, string, number, () => AssetInstance, number] => [isHunterKind(c.species) ? 'hunter' : 'prey', c.species, `c:${c.key}`, 1, () => animal(c.species, c.genes), 2]),
        ...his.map((w): [Mover['kind'], SpeciesId, string, number, () => AssetInstance, number, Roamer] => [isHunterKind(w.species) ? 'hunter' : 'prey', w.species, `n:${wornBy(w)}`, 1, () => animal(w.species, w.genes, w.coat ?? bornCoat(w.genes)), isHunterKind(w.species) ? 2.4 : 1.6, w]),
      ]
      for (const [kind, species, id, count, make, speed, who] of want) {
        const had = was?.movers.filter((m) => m.kind === kind && m.batch === id) ?? []
        // Painted, it is another picture of the same one, and stands where it stood.
        const stood = who && !had.length ? was?.movers.find((m) => m.who?.id === who.id || m.batch === `c:${who.id}`) : undefined
        for (let i = 0; i < count; i++) {
          const old = had.shift()
          if (old && cells.includes(cellOfPoint(old.x, old.z))) { f.movers.push(old); continue }
          old?.asset.dispose()
          const c = cells[f.rng.int(cells.length)]!
          const m: Mover = { asset: make(), batch: id, went: 0, parts: 0, x: stood?.x ?? mid(c).x, z: stood?.z ?? mid(c).z, facing: stood?.facing ?? f.rng.next() * 6, tx: 0, tz: 0, rest: f.rng.next() * 6, speed: speed * (0.8 + 0.4 * f.rng.next()), phase: f.rng.next() * 5, kind, species, ...(who ? { who } : {}), ...(id.startsWith('h:') ? inHerd(i, kind === 'prey' ? 1 : 0.8) : {}) }
          if ((who || m.ox !== undefined) && !stood) { place(f, m); m.x = m.tx; m.z = m.tz }
          place(f, m)
          f.movers.push(m)
        }
        for (const m of had) m.asset.dispose()
      }
      for (const m of was?.movers ?? []) if ((m.who || m.batch.startsWith('c:')) && !f.movers.includes(m) && !want.some((w) => w[2] === m.batch)) m.asset.dispose()
      next.push(f)
    }
    for (const f of flocks) if (!next.includes(f) && !next.some((g) => g.key.split(':')[0] === f.key.split(':')[0])) { changed = true; for (const m of f.movers) m.asset.dispose() }
    flocks = next
    const saddled = a.ride && a.area.ride ? a.ride.saddled.flatMap((id) => a.area.site.pens.find((p) => p.id === id) ?? []).slice(0, 7) : []
    const rk = saddled.map(wornBy).join()
    if (rk !== ridersKey) {
      changed = true
      for (const r of riders) r.asset.dispose()
      riders = saddled.map((p, i) => ({ ...mounted(p, i % 12), batch: `r:${wornBy(p)}`, phase: i / saddled.length, pen: p.id, species: p.species, size: drawnScale(p.genes), is: assetSpec(SPECIES[p.species].asset).size }))
      ridersKey = rk
    }
    if (changed) {
      release()
      const copies = [...flocks.flatMap((f) => f.movers.map((m) => ({ key: m.batch, asset: m.asset }))), ...riders.map((r) => ({ key: r.batch, asset: r.asset }))]
      if (copies.length) { batch = batchCopies(copies); root.add(batch.root) }
    }
    return changed
  }
  /** A place in the range by a point of the track, the `i`th of them a little further in than the one before. */
  const byTrack = (f: Flock, p: { readonly x: number; readonly y: number }, i: number): { x: number; z: number } => {
    let best = f.cells[0]!, d = Infinity
    for (const c of f.cells) { const dx = xOf(c) + 0.5 - p.x, dy = yOf(c) + 0.5 - p.y, q = dx * dx + dy * dy; if (q < d) { d = q; best = c } }
    const x = Math.max(xOf(best) + 0.15, Math.min(xOf(best) + 0.85, p.x)), y = Math.max(yOf(best) + 0.15, Math.min(yOf(best) + 0.85, p.y))
    const mid_ = f.cells[f.cells.length >> 1]!, ix = xOf(mid_) + 0.5 - x, iy = yOf(mid_) + 0.5 - y, l = Math.hypot(ix, iy) || 1, by = (i % 3) * 0.32
    const at = { x: (x + (ix / l) * by) * M, z: (y + (iy / l) * by) * M }
    return f.cells.includes(cellOfPoint(at.x, at.z)) ? at : { x: x * M, z: y * M }
  }
  /** Moved along by the train that goes by, the `i`th of its kind; false where none does. */
  const withTrain = (f: Flock, m: Mover, trains: readonly TrainNow[], seconds: number, s: number): boolean => {
    if (m.kind === 'jeep') return false
    const key = herdKey(f.range, m.kind === 'prey' ? 'herd' : 'pack')
    for (const t of trains) {
      const a = t.answers.find((q) => q.pen === key || (q.glass !== undefined && q.pen === herdKey(f.range, 'herd')))
      if (!a || t.s < a.from - TRAIN.sooner || t.s > a.to + TRAIN.after) continue
      const call = `${t.key}:${Math.round(a.from)}`
      if (f.called?.key !== call) {
        const p = byTrack(f, pointAt(t.run, a.from), 0), off = (q: Mover): number => Math.hypot(q.x - p.x, q.z - p.z)
        f.called = { key: call, order: new Map((['prey', 'hunter'] as const).flatMap((k) => f.movers.filter((q) => q.kind === k).sort((q, w) => off(q) - off(w)).map((q, n) => [q, n] as const))) }
      }
      const i = f.called.order.get(m) ?? TRAIN.along
      if (i >= TRAIN.along) return false
      const runs = RUNS.has(a.does), now = pointAt(t.run, Math.max(0, Math.min(t.run.long, t.s)))
      const at = byTrack(f, pointAt(t.run, runs ? Math.max(a.from, Math.min(a.to, t.s - i * TRAIN.apart)) : Math.max(a.from, Math.min(a.to, a.at + ((i % 5) - 2) * 0.5))), i)
      const dx = at.x - m.x, dz = at.z - m.z, d = Math.hypot(dx, dz), step = Math.min(d, TRAIN.hurries * seconds), going = d > 2
      if (d > 0.01) { m.x += (dx / d) * step; m.z += (dz / d) * step }
      const want = going ? Math.atan2(dx, dz) : Math.atan2(now.x * M - m.x, now.y * M - m.z), turn = Math.atan2(Math.sin(want - m.facing), Math.cos(want - m.facing))
      m.facing += Math.max(-9 * seconds, Math.min(9 * seconds, turn))
      m.rest = 1 + (i % 4) * 0.4
      m.asset.root.position.set(m.x, 0.05, m.z)
      m.asset.root.rotation.y = m.facing
      m.asset.root.scale.setScalar(s)
      m.asset.setPose(going ? 'run' : m.asset.clips.includes('warn') ? 'warn' : 'idle', clock * (going ? 0.8 : 0.7) + m.phase)
      place(f, m)
      return true
    }
    return false
  }
  return {
    root,
    riding: () => riding,
    roaming: () => roaming,
    chasing: () => flocks.some((f) => clock < f.chase),
    placed: () => flocks.flatMap((f) => f.movers),
    saddles(at, sees) {
      if (!loop || his?.on) return
      const { line, at: were } = loop, from = onLoop(line, 0), off = (p: { readonly x: number; readonly z: number }): number => (at ? Math.hypot(p.x - at.x, p.z - at.z) : Infinity)
      if (his) { const p = onLoop(line, his.s); if (!at || (off(p) > SADDLE.gone && !sees(p.x, 2, p.z))) his = null; return }
      if (off(from) > SADDLE.near || sees(from.x, 2, from.z)) return
      // One that is in its pen, or else one that is out: whichever he does not see go.
      const pick = [...were].sort((a, b) => Number(a[1] !== null) - Number(b[1] !== null)).find(([pen, s]) => { const p = s === null ? null : onLoop(line, s), who = riders.find((r) => r.pen === pen); return who && (!p || !sees(p.x, 2, p.z)) })
      if (pick) his = { pen: pick[0], s: 0, t: 0, on: false }
    },
    mount() {
      const r = his && riders.find((q) => q.pen === his!.pen)
      return r && loop && his && loop.at.get(his.pen) !== null && loop.at.has(his.pen) ? { root: r.asset.root, eyes: r.eyes, long: r.is[2] * r.asset.root.scale.z, went: his.s * M, ends: his.s >= loop.line.length - 1 } : null
    },
    mounts(on) { if (his) his = { ...his, on, t: 0 } },
    makeWay(at) { parts = at },
    draw(a, seconds, grow, half, open, loose = [], trains = [], lifeSize = 0, him = null) {
      const changed = sync(a)
      clock += seconds
      roaming.clear()
      for (const f of flocks) {
        // The pack goes after the herd, to the far end of the range.
        if (f.hunts && clock > f.next && f.movers.some((m) => m.kind === 'prey' && !m.who)) {
          const hunters = f.movers.filter((m) => m.kind === 'hunter'), hx = hunters.reduce((n, m) => n + m.x, 0) / hunters.length, hz = hunters.reduce((n, m) => n + m.z, 0) / hunters.length
          const far = (c: number): number => Math.hypot(mid(c).x - hx, mid(c).z - hz)
          f.focus = Array.from({ length: 8 }, () => f.cells[f.rng.int(f.cells.length)]!).reduce((p, c) => (far(c) > far(p) ? c : p))
          f.chase = f.until = clock + CHASE.seconds
          f.next = f.chase + CHASE.every[0] + f.rng.next() * CHASE.every[1]
          // Whoever has a name runs along, and is not the one they are after.
          const herd = f.movers.filter((m) => m.kind === 'prey'), off = (m: Mover): number => Math.hypot(m.x - hx, m.z - hz)
          f.quarry = herd.filter((m) => !m.who).reduce((p, m) => (off(m) < off(p) ? m : p))
          for (const m of herd) if (Math.hypot(m.x - f.quarry.x, m.z - f.quarry.z) < CHASE.near) { m.rest = 0; place(f, m) } else m.rest = CHASE.seconds
        }
        const chase = clock < f.chase, after = chase ? f.quarry : null
        if (after) {
          // Where each of the pack runs to: behind the one it is after, in a string.
          const bx = Math.sin(after.facing), bz = Math.cos(after.facing)
          f.movers.filter((m) => m.kind === 'hunter').forEach((m, i) => { const by = CHASE.behind + i * CHASE.apart, side = (i % 2 ? 1 : -1) * 2.5; m.tx = after.x - bx * by + bz * side; m.tz = after.z - bz * by - bx * side; m.rest = 0 })
        }
        // He stands at its fence: now and then the herd comes over to have a look at him (R444).
        if (him && !chase) {
          const by = atFence(f, him)
          if (by === null) f.visits = null
          else if (f.visits === null) f.visits = clock + VISITS.first
          else if (clock > f.visits) {
            f.focus = by
            f.by = { x: Math.max(xOf(by) * M, Math.min((xOf(by) + 1) * M, him.x)), z: Math.max(yOf(by) * M, Math.min((yOf(by) + 1) * M, him.z)) }
            f.until = f.comes = clock + VISITS.stays
            f.visits = clock + VISITS.stays + VISITS.every[0] + f.rng.next() * VISITS.every[1]
            for (const m of f.movers) if (m.kind === 'prey') { m.rest = f.rng.next() * 2; place(f, m) }
          }
        }
        if (clock > f.until) goesOn(f)
        for (const m of f.movers) {
          const dx = m.tx - m.x, dz = m.tz - m.z, d = Math.hypot(dx, dz)
          const [, , long] = assetSpec(m.species ? SPECIES[m.species].asset : 'prop.jeep').size, runs = chase && m.kind !== 'jeep', hunts = runs && m.kind === 'hunter'
          const s = m.kind === 'jeep' ? (open ? 0.21 * Math.max(1.2, grow) : 0) : m.who && loose.includes(m.who.id) ? 0 : grow * (long > 8 ? 0.75 + 0.25 * lifeSize : 1) * (m.who ? drawnScale(m.who.genes) : m.grown ?? 1)
          const is = (does: Roams['does']): void => { if (m.who && s > 0) { const [, tall] = assetSpec(SPECIES[m.who.species].asset).size; roaming.set(m.who.id, { x: m.x, z: m.z, long: long * s, tall: tall * s, does }) } }
          if (trains.length && withTrain(f, m, trains, seconds, s)) { is('runs'); continue }
          let walking = false, hurries = false
          const x0 = m.x, z0 = m.z
          const from = parts && m.kind !== 'jeep' && !runs ? Math.hypot(m.x - parts.x, m.z - parts.z) : Infinity
          if (from < PARTS.near) {
            // Out of its way, to whichever side is free, and the visit at the fence is over.
            f.comes = 0
            if (clock > m.parts) {
              const away = Math.atan2(m.x - parts!.x, m.z - parts!.z)
              for (const by of [0, 0.7, -0.7, 1.4, -1.4, 2.4]) { const x = m.x + Math.sin(away + by) * PARTS.goes, z = m.z + Math.cos(away + by) * PARTS.goes; if (f.cells.includes(cellOfPoint(x, z))) { m.tx = x; m.tz = z; m.rest = 0; m.parts = clock + PARTS.lasts; break } }
            }
          }
          if (m.rest > 0) m.rest -= seconds
          else if (d < 1.5) { if (!hunts) { m.rest = m.kind === 'jeep' ? 4 : runs ? 0 : 1 + f.rng.next() * 6; if (m === f.quarry && runs) f.focus = f.cells[f.rng.int(f.cells.length)]!; place(f, m) } }
          else {
            hurries = clock < m.parts || (clock < f.comes && m.kind === 'prey' && d > 9)
            const step = Math.min(d, m.speed * seconds * (grow > 1.6 ? 1.5 : 1) * (runs ? CHASE[m.kind as 'prey' | 'hunter'] : hurries ? VISITS.pace : 1)), want = Math.atan2(dx, dz)
            const turn = Math.atan2(Math.sin(want - m.facing), Math.cos(want - m.facing))
            const turns = (runs ? 2.7 : 1) * (m.species ? turnsAt(m.species) : 2.4) * seconds
            m.facing += Math.max(-turns, Math.min(turns, turn))
            const nx = m.x + (dx / d) * step, nz = m.z + (dz / d) * step
            // Round water, not over it.
            if (f.cells.includes(cellOfPoint(nx, nz))) { m.x = nx; m.z = nz; walking = true } else if (!hunts) place(f, m)
          }
          const eats = m.rest > 3 && !chase && m.asset.clips.includes('eat')
          is(walking ? (runs ? 'runs' : 'walks') : eats ? 'eats' : 'looks')
          m.asset.root.position.set(m.x, 0.05, m.z)
          m.asset.root.rotation.y = m.facing
          m.asset.root.scale.setScalar(s)
          m.went += Math.hypot(m.x - x0, m.z - z0)
          // Beside it one sees its feet: it takes its steps by the metres it goes (day-pen.ts WALKS_AT).
          const steps = lifeSize > 0.5 && walking && !runs && !hurries && m.species ? m.went / WALKS_AT[m.species] : null
          if (m.kind !== 'jeep') m.asset.setPose(walking ? (runs || hurries ? 'run' : 'walk') : eats ? 'eat' : runs && m.asset.clips.includes('warn') ? 'warn' : 'idle', steps ?? clock * (walking ? 1 : 0.7) + m.phase)
        }
      }
      const line = a.area.ride
      riding.clear()
      if (line && riders.length) {
        // Once round, then a while in its own pen, one after another.
        // From above the round is over in good time; beside them they go at the walk they are seen to take.
        const lap = line.length * M, plan = Math.max(6.5, lap / LAP_SECONDS), pace = plan + (AT_A_WALK - plan) * lifeSize, apart = roundsApart(riders.length)
        ridden = ridden === null ? clock * plan : ridden + seconds * pace
        const were = new Map<number, number | null>(), last = line.length - 1
        for (const r of riders) {
          const own = his?.pen === r.pen ? his : null, at = (ridden / lap + apart * r.phase) % apart
          const home = loose.includes(r.pen) || (!own && (at >= 1 || !open))
          if (own?.on) { own.t += seconds; own.s = Math.min(last, own.s + (seconds * AT_A_WALK * Math.min(1, own.t / SADDLE.starts)) / M) }
          const s = own ? own.s : Math.min(last, at * line.length), { x, z, facing: want } = onLoop(line, s), goes = own ? own.on && own.s < last : true
          were.set(r.pen, home ? null : s)
          if (!home) { r.asset.root.position.set(x, 0.1, z); const was = r.asset.root.rotation.y; r.asset.root.rotation.y = was + Math.atan2(Math.sin(want - was), Math.cos(want - was)) * (own?.s === 0 ? 1 : Math.min(1, seconds * 5)) }
          r.guest.scale.setScalar(own ? 0 : 1)
          const plan = planScale(r.species, half) * ON_THE_LOOP, scale = (plan + (1 - plan) * lifeSize) * r.size
          if (!home) riding.set(r.pen, { x, z, long: r.is[2] * scale, tall: r.is[1] * scale * 1.25 })
          r.asset.root.scale.setScalar(home ? 0 : scale)
          r.asset.setPose(home || !goes ? 'idle' : 'walk', (home || !goes || lifeSize < 0.5 ? clock * 1.1 : (own ? own.s * M : ridden) / WALKS_AT[r.species]) + r.phase * 9)
        }
        loop = { line, at: were }
      } else loop = his = null
      batch?.update()
      return changed
    },
    dispose() {
      release()
      for (const f of flocks) for (const m of f.movers) m.asset.dispose()
      for (const r of riders) r.asset.dispose()
      root.removeFromParent()
    },
  }
}
