/**
 * The cliffs drawn (R275): the rocks, the masts and the net between them, the gorge under the ground, the lookouts and
 * the people on them, and the pteranodons. Drawn only: how many fly, what is covered and who can see it are the rules'
 * (core/areas/net.ts). What they are seen to do is the rules' too: they dive only where water lies under the net, glide
 * where it is long enough and fly as one when there are enough of them, so what the player places shows in the air.
 */
import { Group, type Object3D, type Mesh } from 'three'
import { batchCopies, coatInk, guestOutfits, lookStock, type Coat } from '../../assets/looks/brochure/index.ts'
import { Cut, gold, ink, instance, paper } from '../../assets/looks/brochure/ink.ts'
import { CLIFF, cliffs, doorFrames, drawNet, netDoors, type NetDoor, sunk, unsunk, type FlyerClip, type NetDrawn, type Perch, type Pin } from '../../assets/looks/brochure/areas/cliffs/index.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { NET, heartOf } from '../../core/data/areas.ts'
import { SKY_SOUND } from '../../core/data/skySound.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import type { Pace } from '../../core/areas/crossings.ts'
import { coveredBy } from '../../core/areas/net.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
import type { Area, Lookout } from '../../core/areas/state.ts'
import { IN_THE_NET } from '../../core/frontback/answers.ts'
import { pointAt } from '../../core/frontback/coaster.ts'
import { N, cellOf, isPath, xOf, yOf } from '../../core/frontback/park.ts'
import { createRng, type Rng } from '../../core/rng.ts'
import type { TrainNow } from '../running/coasterHand.ts'
import { mid } from './areaEntities.ts'
import { YAW } from '../../core/frontback/meadow.ts'

const NONE_BEYOND: readonly Pace[] = []
/** A mast's head over the ground, metres. */
export const HEAD = CLIFF.cragTopM + CLIFF.mastM
export const pinOf = (cell: number): Pin => ({ ...mid(cell), y: HEAD })
const cut = (draw: (m: Cut) => void): AssetInstance => { const m = new Cut(lookStock('builder')); draw(m); return instance(m.finish()) }

/** The walks of a site, each from the middle of a square to the next. */
const walksOf = ({ kind }: Area['site']): [{ x: number; z: number }, { x: number; z: number }][] => {
  const out: [{ x: number; z: number }, { x: number; z: number }][] = []
  for (let c = 0; c < N; c++) if (isPath(kind[c]!)) for (const [dx, dy] of [[1, 0], [0, 1]] as const) { const n = cellOf(xOf(c) + dx, yOf(c) + dy); if (n >= 0 && isPath(kind[n]!)) out.push([mid(c), mid(n)]) }
  return out
}

/** A lookout, standing or in the cliffs. */
export function lookoutPiece(l: Pick<Lookout, 'corner' | 'turn'>): AssetInstance {
  const a = cut((m) => cliffs.lookout(m)), k = NET.lookoutSide / 2
  a.root.position.set((xOf(l.corner) + k) * M, 0.03, (yOf(l.corner) + k) * M)
  a.root.rotation.y = YAW[l.turn]
  return a
}
export function mastPiece(cell: number): AssetInstance {
  const a = cut((m) => cliffs.mast(m)), p = mid(cell)
  a.root.position.set(p.x, CLIFF.cragTopM, p.z)
  return a
}
/** The net as it would hang with one more mast, and that mast: what the hand shows before a click. */
export function netInHand(masts: readonly number[], cell: number): { readonly root: Object3D; dispose(): void } {
  const root = new Group(), net = drawNet([...masts, cell].map(pinOf), cliffs.net, true), mast = mastPiece(cell)
  if (net) root.add(net.root)
  root.add(mast.root)
  return { root, dispose() { net?.dispose(); mast.dispose() } }
}

interface Bird {
  readonly id: number
  asset: AssetInstance
  coat: string | undefined
  x: number; y: number; z: number
  heading: number; bank: number; pitch: number
  mode: 'fly' | 'dive' | 'climb' | 'perch' | 'rest' | 'glide' | 'flock' | 'chase'
  tx: number; ty: number; tz: number
  until: number
  perch: Perch | null
  readonly beat: number
}

/** Where the `i`th of them flies to beside a train just now, in the site's metres; null while none goes by for it. */
export type Chase = (i: number) => { readonly x: number; readonly y: number; readonly z: number } | null
/** The trains that run past the net, as those in it follow them (R324): each its own, one behind the other. */
export const chasedBy = (trains: readonly TrainNow[]): Chase => (i) => {
  for (const t of trains) {
    const a = t.answers.find((x) => x.pen === IN_THE_NET - i)
    if (!a || t.s < a.from - 2.5 || t.s > a.to + 0.6) continue
    const p = pointAt(t.run, Math.max(0, Math.min(t.run.long, t.s - 0.3 - i * 0.5)))
    return { x: p.x * M, y: p.h + 3 + (i % 2) * 4, z: p.y * M }
  }
  return null
}

export interface Cliffs {
  /** Lays what stands still again when it has changed; what a still shadow is keyed by. */
  /** `foot`: for one who walks there. */
  /** `beyond`: walks round the area that are not its own (core/areas/crossings.ts `walksBeyond`), the same list for as long as they are. */
  still(area: Area, into: Group, foot?: boolean, beyond?: readonly Pace[]): string
  /** Moves the animals, the net and the people on by `seconds`; true when who is drawn has changed. */
  move(a: AreaReading, seconds: number, grow: number, guestSize: number, chase?: Chase): boolean
  /** What was heard since it was last asked: a cry, a plunge, and where, in the site's metres. */
  heard(): readonly { readonly sound: 'sky.cry' | 'sky.plunge'; readonly x: number; readonly z: number }[]
  /** Where each pteranodon is, in the site's metres. */
  all(): readonly { readonly id: number; readonly x: number; readonly y: number; readonly z: number }[]
  dispose(): void
}

/** Speed over the ground, m/s, and how fast it turns, rad/s, at life size; both grow a little with how large it is drawn. */
const FLY = { pace: 11, glide: 15, dive: 25, turn: 1.15, climb: 6.5, keepIn: 15, beside: 80 }
/** Guests drawn on a lookout at most, and for each guest a day who comes for the net. */
const DECK = { least: 4, most: 16, each: 0.7 }

export function createCliffs(root: Group, moving: Group): Cliffs {
  const stock = lookStock('builder')
  const standing = new Group()
  let stillKey = '', stood: AssetInstance[] = []
  let net: { key: string; drawn: NetDrawn | null } | null = null, frames: AssetInstance | null = null
  let ways: { readonly site: Area['site']; readonly sky: NonNullable<Area['sky']>; readonly beyond: readonly Pace[]; readonly pins: readonly Pin[]; readonly doors: readonly NetDoor[] } | null = null
  const wings = new Group(), people = new Group(), splashes = new Group()
  moving.add(wings, people)
  root.add(splashes)
  let birds: Bird[] = [], flight: ReturnType<typeof batchCopies> | null = null, birdKey = ''
  let crowd: { copies: { asset: AssetInstance; x: number; z: number; facing: number; points: boolean; phase: number }[]; batch: ReturnType<typeof batchCopies> } | null = null, crowdKey = ''
  let clock = 0, flockUntil = 0, flockNext = 14, lead = -1
  let rng: Rng = createRng(7)
  let water: number[] = [], air: number[] = [], perches: Perch[] = [], shows: readonly string[] = [], ends: [Pin, Pin] | null = null
  const rings = Array.from({ length: 3 }, () => { const a = cut((m) => { for (const [r, w] of [[3, 0.9], [5.4, 0.5]] as const) for (let i = 0; i < 18; i++) { const p = (k: number, q: number): [number, number, number] => [q * Math.sin((k * Math.PI) / 9), 0, q * Math.cos((k * Math.PI) / 9)]; m.quad(paper, p(i, r), p(i + 1, r), p(i + 1, r + w), p(i, r + w)) } }); a.root.visible = false; splashes.add(a.root); return { asset: a, age: 9 } })

  const roof = (x: number, z: number): number => net?.drawn?.shape.over(x, z) ?? 0
  const pick = <T,>(list: readonly T[]): T => list[rng.int(list.length)]!
  /** A place in the air: over a square well inside the net, between the ground and the net. */
  const aim = (b: Bird, cell = pick(air)): void => {
    const p = mid(cell)
    b.tx = p.x + (rng.next() - 0.5) * 14; b.tz = p.z + (rng.next() - 0.5) * 14
    b.ty = Math.max(9, roof(b.tx, b.tz) * (0.34 + 0.34 * rng.next()))
  }
  /** The place itself where it is `by` metres inside the net's sides, or the nearest that is. */
  const within = (x: number, z: number, by: number): readonly [number, number] => {
    const line = net?.drawn?.shape.outline ?? []
    for (let r = 0; r < 3; r++) line.forEach((a, i) => {
      const b = line[(i + 1) % line.length]!, l = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, d = (x - a.x) * nx + (z - a.z) * nz
      if (d < by) { x += nx * (by - d); z += nz * (by - d) }
    })
    return [x, z]
  }
  const free = (p: Perch): boolean => !birds.some((b) => b.perch === p)
  /** What it does next, by what the net gives it. */
  const next = (b: Bird): void => {
    b.perch = null
    const luck = rng.next()
    if (shows.includes('glide') && ends && luck < 0.2) {
      // The long way, from whichever end is nearer.
      const [p, q] = Math.hypot(b.x - ends[0].x, b.z - ends[0].z) > Math.hypot(b.x - ends[1].x, b.z - ends[1].z) ? ends : [ends[1], ends[0]]
      const l = Math.hypot(p.x - q.x, p.z - q.z), k = Math.min(0.3, 34 / l)
      b.mode = 'glide'; b.tx = p.x + (q.x - p.x) * k; b.tz = p.z + (q.z - p.z) * k; b.ty = Math.max(12, roof(b.tx, b.tz) * 0.6); b.until = clock + 18
      return
    }
    if (water.length && luck < 0.46) { const p = mid(pick(water)); b.mode = 'dive'; b.tx = p.x; b.tz = p.z; b.ty = 1; b.until = clock + 16; return }
    if (luck < 0.66) {
      const open = perches.filter(free)
      if (open.length) { b.perch = pick(open); b.mode = 'perch'; b.tx = b.perch.x; b.ty = b.perch.y; b.tz = b.perch.z; b.until = clock + 14; return }
    }
    b.mode = 'fly'; b.until = clock + 5 + rng.next() * 7
    aim(b)
  }
  let sounds: { sound: 'sky.cry' | 'sky.plunge'; x: number; z: number }[] = [], cryAt = 2
  const splash = (x: number, z: number): void => { sounds.push({ sound: 'sky.plunge', x, z }); const r = rings.reduce((a, b) => (b.age > a.age ? b : a)); r.age = 0; r.asset.root.position.set(x, 0.9, z) }

  /** The ground's facts for the animals, once for each net. */
  const learn = (area: Area): void => {
    const cells = coveredBy(area.sky!.masts), under = new Set(cells), line = net!.drawn?.shape.outline ?? []
    const deep = (c: number): boolean => { const p = mid(c); return line.every((a, i) => { const b = line[(i + 1) % line.length]!; return ((b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x)) / Math.hypot(b.x - a.x, b.z - a.z) >= FLY.keepIn }) }
    air = cells.filter(deep)
    if (!air.length) air = [...cells]
    water = cells.filter((c) => area.site.terrain[c] === 'water')
    const g = heartOf(area).pieces.find((p) => p.what === 'gorge')!, gx = (g.x + g.w / 2) * M, gz = (g.y + g.d / 2) * M
    const tops = area.site.terrain.flatMap((t, c) => (t === 'ridge' && under.has(c) ? [{ ...mid(c), mast: area.sky!.masts.includes(c) }] : []))
    perches = [
      ...cliffs.perches.map((p) => ({ ...p, x: p.x + gx, z: p.z + gz })),
      ...tops.map((t) => (t.mast ? { x: t.x + 4.6, y: CLIFF.cragTopM, z: t.z + 3.4, facing: 0.8, hang: false } : { x: t.x, y: CLIFF.cragTopM, z: t.z, facing: 0.8, hang: false })),
    ]
    ends = null
    let most = 0
    for (const a of line) for (const b of line) { const d = Math.hypot(a.x - b.x, a.z - b.z); if (d > most) { most = d; ends = [a, b] } }
  }

  const sync = (a: AreaReading): boolean => {
    const sky = a.area.sky!, sees = a.sky!
    shows = [...(sees.flight >= NET.glide ? ['glide'] : []), ...(sky.flyers.length >= NET.flock ? ['flock'] : [])]
    let changed = false
    const bk = sky.flyers.map((f) => `${f.id}:${f.coat ?? ''}`).join()
    if (bk !== birdKey) {
      birdKey = bk
      changed = true
      const was = new Map(birds.map((b) => [b.id, b]))
      birds = sky.flyers.map((f) => {
        const old = was.get(f.id)
        was.delete(f.id)
        if (old && old.coat === f.coat) return old
        old?.asset.dispose()
        const asset = cliffs.flyer(stock, f.coat ? coatInk[f.coat as Coat] ?? null : null)
        if (old) { old.asset = asset; old.coat = f.coat; return old }
        // A new one comes up out of the gorge; those the area opens with are in the air already.
        const p = birds.length ? pick(perches.filter((q) => q.y < 0)) : { ...mid(pick(air)), y: 14 + rng.next() * 14 }
        const b: Bird = { id: f.id, asset, coat: f.coat, x: p.x, y: p.y, z: p.z, heading: rng.next() * 6.28, bank: 0, pitch: 0, mode: 'fly', tx: 0, ty: 0, tz: 0, until: 0, perch: null, beat: rng.next() }
        aim(b)
        return b
      })
      for (const b of was.values()) b.asset.dispose()
      flight?.root.removeFromParent()
      flight?.dispose()
      flight = birds.length ? batchCopies(birds.map((b) => ({ key: `flyer:${b.coat ?? ''}`, asset: b.asset }))) : null
      if (flight) wings.add(flight.root)
    }
    const share = (l: (typeof sees.lookouts)[number]): number => (sees.seen > 0 ? (sees.wanted * a.comfort * l.sees.length) / Math.max(1, sees.lookouts.reduce((n, q) => n + q.sees.length, 0)) : 0)
    const decks = sees.lookouts.map((l) => ({ l: l.lookout, n: l.sees.length ? Math.max(DECK.least, Math.min(DECK.most, Math.round(share(l) * DECK.each))) : 0 }))
    const ck = decks.map((d) => `${d.l.id}:${d.l.corner}:${d.l.turn}:${d.n}`).join('|')
    if (ck !== crowdKey) {
      crowdKey = ck
      changed = true
      crowd?.batch.root.removeFromParent()
      crowd?.batch.dispose()
      for (const c of crowd?.copies ?? []) c.asset.dispose()
      const copies = decks.flatMap(({ l, n }) => Array.from({ length: n }, (_, i) => {
        const r = createRng(l.id * 97 + i), u = ((i + 0.5) / n - 0.5) * 30
        // Along the front rail, out from under the awning, every third a step behind.
        const v = 19.2 - (i % 3 === 1 ? 3.2 : 0) - r.next() * 1.3
        const yaw = YAW[l.turn], k = NET.lookoutSide / 2, cx = (xOf(l.corner) + k) * M, cz = (yOf(l.corner) + k) * M
        const asset = getAsset('person.guest', assetSpec('person.guest').size, r.int(guestOutfits))
        return { asset, x: cx + Math.cos(yaw) * u + Math.sin(yaw) * v, z: cz - Math.sin(yaw) * u + Math.cos(yaw) * v, facing: yaw, points: i % 3 !== 2, phase: r.next() * 7 }
      }))
      crowd = copies.length ? { copies, batch: batchCopies(copies.map((c) => ({ key: 'person.guest', asset: c.asset }))) } : null
      if (crowd) people.add(crowd.batch.root)
    }
    return changed
  }

  const turnTo = (b: Bird, tx: number, tz: number, seconds: number, rate: number): void => {
    const want = Math.atan2(tx - b.x, tz - b.z), off = Math.atan2(Math.sin(want - b.heading), Math.cos(want - b.heading)), by = Math.max(-rate * seconds, Math.min(rate * seconds, off))
    b.heading += by
    const lean = seconds > 0 ? Math.max(-0.75, Math.min(0.75, (-by / seconds) * 0.62)) : 0
    b.bank += (lean - b.bank) * Math.min(1, seconds * 3)
  }
  const fly = (b: Bird, seconds: number, grow: number): FlyerClip => {
    const big = 1 + (grow - 1) * 0.22
    if (b.mode === 'rest') {
      b.bank *= 0.8
      b.pitch = 0
      if (clock > b.until) { b.perch = null; b.mode = 'climb'; b.until = clock + 3; aim(b); b.y += 0.5 }
      return b.perch?.hang ? 'hang' : b.mode === 'climb' ? 'flap' : 'stand'
    }
    const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz)
    let pace = (b.mode === 'glide' ? FLY.glide : b.mode === 'dive' && d < 46 ? FLY.dive : FLY.pace) * big, rate = FLY.turn, clip: FlyerClip = 'flap'
    if (b.mode === 'perch') {
      // In over it, then down on to it, slower and slower.
      if (d < 26) { pace *= 0.35 + d / 40; rate = 3.4 }
      if (d < 2.2 + grow && Math.abs(b.y - b.ty) < 2.5) {
        const p = b.perch!
        b.mode = 'rest'; b.x = p.x; b.y = p.y; b.z = p.z; b.heading = p.facing; b.bank = 0; b.until = clock + 6 + rng.next() * 9
        return p.hang ? 'hang' : 'stand'
      }
    }
    // It keeps inside: near the net's side it turns for the middle whatever it was about.
    turnTo(b, b.tx, b.tz, seconds, rate)
    // Too near for its turn: it flies on a little and comes round.
    if (b.mode !== 'perch' && b.mode !== 'dive' && d < 12) { if (b.mode === 'glide' || clock > b.until) next(b); else aim(b) }
    else if (clock > b.until + 8) next(b)
    b.x += Math.sin(b.heading) * pace * seconds
    b.z += Math.cos(b.heading) * pace * seconds
    const top = Math.max(8, roof(b.x, b.z) - 3 - 2.2 * grow)
    let want = Math.min(top, b.ty)
    if (b.mode === 'dive') {
      // High until it is nearly over the water, then down with its wings folded.
      want = d > 44 ? Math.min(top, 30) : 1 + d * 0.62
      if (d < 44) clip = 'dive'
      if (d < 4 || (d < 14 && b.y < 5)) { splash(b.tx, b.tz); b.mode = 'climb'; b.until = clock + 3.4; aim(b) }
    } else if (b.mode === 'perch') want = d > 30 ? Math.max(b.ty + 9, Math.min(top, 16)) : b.ty + d * 0.32
    const rise = Math.max(-(b.mode === 'dive' ? 24 : FLY.climb * 1.3), Math.min(b.mode === 'climb' ? FLY.climb * 1.7 : FLY.climb, (want - b.y) * 1.6))
    b.y += rise * seconds
    b.pitch += (Math.atan2(-rise, pace) * 0.9 - b.pitch) * Math.min(1, seconds * 4)
    if (b.mode === 'climb' && clock > b.until) next(b)
    if (clip === 'flap' && b.mode !== 'climb' && (b.mode === 'glide' || rise < 0.6) && (b.mode === 'glide' || Math.sin(clock * 0.9 + b.beat * 9) > -0.1)) clip = 'glide'
    return clip
  }

  /** Beside a train, as fast as it: inside the net's side, and a little over it. */
  const along = (b: Bird, by: NonNullable<ReturnType<Chase>>, seconds: number, grow: number): FlyerClip => {
    const [x, z] = within(by.x, by.z, 6 + 1.6 * grow), y = Math.min(Math.max(8, roof(x, z) - 3 - 2.2 * grow), by.y), dx = x - b.x, dy = y - b.y, dz = z - b.z, d = Math.hypot(dx, dy, dz), go = Math.min(1, (FLY.beside * seconds) / Math.max(1e-6, d))
    if (Math.hypot(dx, dz) > 0.5) turnTo(b, b.x + dx, b.z + dz, seconds, 7)
    b.x += dx * go; b.y += dy * go; b.z += dz * go
    b.pitch *= 0.9
    return 'flap'
  }

  return {
    still(area, into, foot = false, beyond = NONE_BEYOND) {
      if (standing.parent !== into) into.add(standing)
      const sky = area.sky!, key = `${sky.masts.join()}#${sky.lookouts.map((l) => `${l.id}@${l.corner}${l.turn}`).join()}`
      if (key !== stillKey) {
        stillKey = key
        for (const s of stood) { s.root.removeFromParent(); s.dispose() }
        const ridge = (c: number): boolean => c >= 0 && area.site.terrain[c] === 'ridge'
        const at = (x: number, y: number): number => cellOf(x, y)
        // Every rock in one mesh, every mast in another: two calls however many stand.
        const rocks = cut((m) => { for (let c = 0; c < N; c++) if (ridge(c)) { const x = xOf(c), y = yOf(c), p = mid(c); m.at([p.x, 0, p.z], 0, () => cliffs.crag(m, c % 23, { n: ridge(at(x, y - 1)), e: ridge(at(x + 1, y)), s: ridge(at(x, y + 1)), w: ridge(at(x - 1, y)) })) } })
        const masts = cut((m) => { for (const c of sky.masts) { const p = mid(c); m.at([p.x, CLIFF.cragTopM, p.z], 0, () => cliffs.mast(m)) } })
        const g = heartOf(area).pieces.find((p) => p.what === 'gorge')!, gx = (g.x + g.w / 2) * M, gz = (g.y + g.d / 2) * M
        const rim = cut((m) => cliffs.rim(m)), hole = new Cut(stock)
        rim.root.position.set(gx, 0, gz)
        cliffs.gorge(hole)
        const deep = instance(sunk(hole.finish(false) as Mesh, cliffs.opening, CLIFF.gorge.deepM))
        deep.root.position.set(gx, 0, gz)
        // Whoever walks there stops at its edge, rail or none (footing.ts).
        deep.root.userData.stops = new Float32Array(cliffs.opening.flatMap(([ax, az], i, all) => { const [bx, bz] = all[(i + 1) % all.length]!, p = (x: number, y: number, z: number): number[] => [gx + x, y, gz + z]; return [...p(ax, 0, az), ...p(bx, 0, bz), ...p(bx, 1, bz), ...p(ax, 0, az), ...p(bx, 1, bz), ...p(ax, 1, az)] }))
        stood = [rocks, masts, rim, deep, ...sky.lookouts.map(lookoutPiece)]
        for (const s of stood) standing.add(s.root)
      }
      // A walk goes in under it by a way cut in its side.
      // One of the zone next door as well, where the net hangs out over that.
      if (ways?.site !== area.site || ways.sky !== sky || ways.beyond !== beyond) { const pins = sky.masts.map(pinOf); ways = { site: area.site, sky, beyond, pins, doors: netDoors(pins, [...walksOf(area.site), ...beyond]) } }
      const { pins, doors } = ways, nk = `${sky.masts.join()}|${doors.map((d) => `${d.x.toFixed(1)},${d.z.toFixed(1)}`).join()}`
      if (net?.key !== nk) {
        net?.drawn?.dispose()
        net = { key: nk, drawn: drawNet(pins, cliffs.net, false, doors) }
        if (net.drawn) root.add(net.drawn.root)
        frames?.root.removeFromParent()
        frames?.dispose()
        frames = doors.length ? cut((m) => doorFrames(m, doors, ink, gold)) : null
        if (frames) standing.add(frames.root)
        rng = createRng(area.site.mapSeed * 13 + sky.masts.length)
        learn(area)
        for (const b of birds) if (b.mode === 'perch' || b.mode === 'rest') { b.perch = null; b.mode = 'fly'; aim(b) }
      }
      net?.drawn?.shades(!foot)
      return `${key}#${nk}`
    },
    move(a, seconds, grow, guestSize, chase) {
      const changed = sync(a)
      clock += seconds
      net?.drawn?.time(clock)
      // Enough of them, and now and then they all go up and fly as one.
      const flocks = shows.includes('flock')
      if (flocks && clock > flockNext) { flockUntil = clock + 15; flockNext = clock + 34 + rng.next() * 12; lead = birds.findIndex((b) => b.mode !== 'rest' && b.mode !== 'perch'); if (lead < 0) flockUntil = 0 }
      const inFlock = flocks && clock < flockUntil && birds[lead]
      birds.forEach((b, i) => {
        if (inFlock && i !== lead && b.mode !== 'dive') {
          const l = birds[lead]!, k = i > lead ? i : i + 1, side = k % 2 ? 1 : -1, row = Math.ceil(k / 2)
          // A V that narrows where the net does: each keeps inside, whatever its place in it.
          const gap = 5.4 * Math.max(1, grow * 0.72)
          b.tx = l.x - Math.sin(l.heading) * row * gap + Math.cos(l.heading) * side * row * gap * 0.8; b.tz = l.z - Math.cos(l.heading) * row * gap - Math.sin(l.heading) * side * row * gap * 0.8; [b.tx, b.tz] = within(b.tx, b.tz, FLY.keepIn); b.ty = l.y + 0.4 * row
          b.mode = 'flock'; b.perch = null; b.until = clock + 3
        } else if (b.mode === 'flock') { b.mode = 'fly'; b.until = clock + 2; aim(b) }
        const by = chase?.(i) ?? null
        if (by) { b.mode = 'chase'; b.perch = null } else if (b.mode === 'chase') { b.mode = 'fly'; b.until = clock + 2; aim(b) }
        const clip = by ? along(b, by, seconds, grow) : b.mode === 'flock' ? follow(b, seconds, grow) : fly(b, seconds, grow)
        // The net stops whoever would fly through its side.
        if (b.mode !== 'rest' && b.mode !== 'perch') [b.x, b.z] = within(b.x, b.z, 5 + 1.6 * grow)
        const [x, y, z] = unsunk(b.x, b.y, b.z, CLIFF.gorge.deepM), o = b.asset.root
        o.position.set(x, y, z)
        o.rotation.set(clip === 'stand' || clip === 'hang' ? 0 : b.pitch, b.heading, b.bank, 'YXZ')
        o.scale.setScalar(grow)
        b.asset.setPose(clip, clip === 'flap' ? (clock * (b.mode === 'climb' ? 1.5 : 1) + b.beat) * (1.35 - 0.12 * grow) : clock + b.beat * 5)
      })
      flight?.update()
      if (clock > cryAt && birds.length) { const b = birds[rng.int(birds.length)]!, [lo, hi] = SKY_SOUND.everySeconds; sounds.push({ sound: 'sky.cry', x: b.x, z: b.z }); cryAt = clock + (lo + (hi - lo) * rng.next()) / Math.sqrt(Math.max(1, birds.length / 3)) }
      for (const r of rings) { r.age += seconds; r.asset.root.visible = r.age < 1.5; if (r.age < 1.5) r.asset.root.scale.setScalar((0.5 + r.age * 1.5) * Math.max(1, grow * 0.6)) }
      if (crowd) {
        for (const c of crowd.copies) {
          // Whoever points, points at the one nearest to them, and turns with it.
          let near: Bird | null = null, far = 1e9
          for (const b of birds) { const d = (b.x - c.x) ** 2 + (b.z - c.z) ** 2; if (d < far) { far = d; near = b } }
          const o = c.asset.root, want = near ? Math.atan2(near.x - c.x, near.z - c.z) : c.facing
          const off = Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(want - c.facing), Math.cos(want - c.facing))))
          o.position.set(c.x, CLIFF.lookout.deckM, c.z)
          o.rotation.y += (c.facing + off - o.rotation.y) * (seconds > 0 ? Math.min(1, seconds * 3) : 1)
          o.scale.setScalar(guestSize)
          c.asset.setPose('idle', clock + c.phase)
          const pointing = c.points && near && Math.sin(clock * 0.45 + c.phase) > -0.3
          if (pointing) { let done = false; o.traverse((n) => { if (n.name === 'arm' && !done) { done = true; n.rotation.x = -Math.PI / 2 - Math.atan2(near!.y - CLIFF.lookout.deckM, Math.sqrt(far)) - 0.1; n.rotation.z = 0 } }) }
        }
        crowd.batch.update()
      }
      return changed
    },
    heard() { const s = sounds; sounds = []; return s },
    all: () => birds.map((b) => { const [x, y, z] = unsunk(b.x, b.y, b.z, CLIFF.gorge.deepM); return { id: b.id, x, y, z } }),
    dispose() {
      for (const s of stood) { s.root.removeFromParent(); s.dispose() }
      net?.drawn?.dispose()
      frames?.dispose()
      flight?.root.removeFromParent(); flight?.dispose()
      for (const b of birds) b.asset.dispose()
      crowd?.batch.root.removeFromParent(); crowd?.batch.dispose()
      for (const c of crowd?.copies ?? []) c.asset.dispose()
      for (const r of rings) r.asset.dispose()
      splashes.removeFromParent(); wings.removeFromParent(); people.removeFromParent(); standing.removeFromParent()
    },
  }

  /** In its place in the flock: fast when it is behind, easy once it is there. */
  function follow(b: Bird, seconds: number, grow: number): FlyerClip {
    const l = birds[lead]!, d = Math.hypot(b.tx - b.x, b.tz - b.z), big = 1 + (grow - 1) * 0.22
    if (d > 4) turnTo(b, b.tx, b.tz, seconds, 2)
    else { b.heading += Math.atan2(Math.sin(l.heading - b.heading), Math.cos(l.heading - b.heading)) * Math.min(1, seconds * 3); b.bank += (l.bank - b.bank) * Math.min(1, seconds * 3) }
    const pace = Math.min(FLY.pace * 1.7, FLY.pace * (0.8 + d / 16)) * big
    b.x += Math.sin(b.heading) * pace * seconds
    b.z += Math.cos(b.heading) * pace * seconds
    b.y += Math.max(-7, Math.min(7, (b.ty - b.y) * 1.4)) * seconds
    b.pitch *= 0.95
    return Math.sin(clock * 0.9) > 0.25 ? 'glide' : 'flap'
  }
}
