/**
 * The coasters on the plan (R324): stations, track and what holds it up, the trains on it, and the one being drawn, which lies
 * in chalk coloured by the speed the train would have. Where the track runs, how fast a train goes and which squares it takes
 * are the rules' (core/frontback/coaster.ts and coasterAct.ts); this lays the art's pieces there.
 */
import { BufferAttribute, Group, Matrix4, Mesh, Vector3, type BufferGeometry, type Object3D } from 'three'
import { batchCopies, lookStock } from '../../assets/looks/brochure/index.ts'
import { Cut, instance, type V } from '../../assets/looks/brochure/ink.ts'
import { COASTER_ART, coaster, type CoasterInks, type CoasterStyle, type TrackSpot } from '../../assets/looks/brochure/coaster/index.ts'
import { headPiece } from '../../assets/looks/brochure/coaster/head.ts'
import { lineInk } from '../../assets/looks/brochure/gondola/index.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { COASTER, COASTER_RUN, feetApart } from '../../core/data/coaster.ts'
import { lookOf } from '../../core/data/genes.ts'
import { LINE } from '../../core/data/gondola.ts'
import { SPECIES } from '../../core/data/species.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { WAY, endsOfStation, pointAt, restOf, runFor, sameEnd, stretchesOf, trainAt, type TrackPoint, type TrackRun } from '../../core/frontback/coaster.ts'
import { stationCells } from '../../core/frontback/coasterAct.ts'
import { KIND, cellOf, penById, xOf, yOf, type CoasterHead, type CoasterStation, type FbCoaster, type FbPark, type TrackNode, type Turn } from '../../core/frontback/park.ts'
import { blindsDown } from '../../core/frontback/tunnel.ts'
import type { RideRoom } from '../../contract/view.ts'
import { PLAN } from './planInk.ts'
import { rideRoomOf } from './rideRoom.ts'
import { spotsOf, type Placed } from './rideWays.ts'
import { glassWays, layFrames, panesOf } from './tunnelScene.ts'

/** A coaster only drawn, or a standing one while a piece of it is out. */
export interface DrawnTrack {
  /** The park with its station on it (coasterAct.ts stood), and its id there. */
  readonly park: FbPark
  readonly id: number
  readonly station: CoasterStation
  readonly before: readonly TrackNode[]
  /** Pieces the next click would lay. */
  readonly add: readonly TrackNode[]
  readonly after: readonly TrackNode[]
  readonly look: CoasterStyle
  readonly ink: FbCoaster['ink']
  /** What is in hand cannot stand there. */
  readonly bad: boolean
  /** It is in nobody's hand: a plan that waits for the money (planInk.ts). */
  readonly plan?: boolean
  /** Squares the next piece can end on; what the track is to come home to, once that is near enough to matter. */
  readonly ends: readonly number[]
  /** Which way the track points at each of them: a ring said where a piece ends and not where the next one goes (d 78 of the fourth jobs, 2026-12-30). */
  readonly heads: readonly Pick<TrackNode, 'cell' | 'way'>[]
  /** Those of them from which no way home was found. */
  readonly lost: readonly Pick<TrackNode, 'cell' | 'way'>[]
  readonly goal: number | null
  /** A drawing about to be set down, whole, and which of its pieces do not fit there. */
  readonly paper?: { readonly track: readonly TrackNode[]; readonly wrong: readonly number[] }
}
export interface CoasterModel {
  readonly park: FbPark
  /** Those that stand, but for one a piece of which is out (it is drawn as `drawn`). */
  readonly coasters: readonly FbCoaster[]
  readonly drawn: DrawnTrack | null
  /** Not open yet: no train of theirs runs. */
  readonly resting: ReadonlySet<number>
  /** Ticks the rides have run. */
  readonly clock: number
  /** A train going round by itself, on a standing coaster or on the drawn one: squares along it. */
  readonly test: { readonly coaster: number | null; readonly s: number } | null
  /** The train he sits in himself (R405): its front car is drawn as from in it, and his guests sit behind him. */
  readonly mine?: { readonly coaster: number; readonly train: number } | null
  /** A piece of a standing one that is picked, to be changed. */
  readonly picked?: { readonly coaster: number; readonly piece: number } | null
  /** Half the view's height in metres. */
  readonly half: number
  readonly mpp: number
}

/** How a station is turned on its square. */
export const STATION_YAW: Readonly<Record<Turn, number>> = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }
const CHALK = { ink: [1, 0.985, 0.93], share: 0.55, held: 0.3 }
/** The chalk by how fast the train is there: metres a second, and the ink from there on. */
export const SPEED_INKS: readonly (readonly [number, string])[] = [[0, '#2a6f97'], [8, '#2ec4c7'], [12, '#a7cf39'], [16, '#ffd23f'], [20, '#ff9a3a'], [24, '#ed4034']]
export const speedInk = (v: number): string => SPEED_INKS.reduce((ink, [from, i]) => (v >= from ? i : ink), SPEED_INKS[0]![1])
const inksOf = (ink: FbCoaster['ink']): CoasterInks => ({ train: lineInk[ink.train], rails: lineInk[ink.rails], posts: lineInk[ink.posts] })

/** Metres between two heights at which a leg is asked whether a ride goes through it. */
const LEG = { every: 1.2, wide: 1.5 }
/** Whether what holds a track up at a place stands in no ride's way, its own track lower down among them: across it from leg to leg, and up to under its rails. */
function legClear(room: RideRoom, p: TrackPoint, before: TrackPoint, ground: number, look: CoasterStyle): boolean {
  const dx = p.x - before.x, dz = p.y - before.y, l = Math.hypot(dx, dz) || 1, ax = -dz / l, az = dx / l, foot = feetApart(look, p.h - ground), head = look === 'timber' ? 2.07 : 0.4, top = p.h - 2.4
  for (let y = ground + 0.8; y < top; y += LEG.every) {
    const out = foot + ((head - foot) * (y - ground)) / Math.max(1, p.h - ground)
    for (const k of [-1, -0.5, 0, 0.5, 1]) if (room.strikes(p.x * M + ax * out * k, p.y * M + az * out * k, LEG.wide, y - 0.8, Math.min(top, y + 0.8))) return false
  }
  return true
}
const propsKept = new WeakMap<readonly TrackPoint[], { readonly look: CoasterStyle; readonly id: number; readonly room: RideRoom | null; readonly kind: FbPark['kind']; readonly owner: FbPark['owner']; readonly out: readonly number[] }>()
/** Where along a track it is held up: by the squares it may stand on, timber often and steel seldom. Nobody's walk, lane or pen has a leg in it, and no ride goes through one. */
export function propsOf(park: FbPark, id: number, station: CoasterStation, points: readonly TrackPoint[], look: CoasterStyle): readonly number[] {
  // Asked in every frame: told again while nothing under it has changed.
  const room = rideRoomOf(park), known = propsKept.get(points)
  if (known && known.look === look && known.id === id && known.room === room && known.kind === park.kind && known.owner === park.owner) return known.out
  const mine = new Set(stationCells(station)), every = look === 'timber' ? 2.9 / 8 : 1, out: number[] = []
  propsKept.set(points, { look, id, room, kind: park.kind, owner: park.owner, out })
  let next = 0.6
  points.forEach((p, i) => {
    if (p.s < next || (p.piece < 0 && p.s < 0.6) || p.glass) return
    const c = cellOf(Math.floor(p.x), Math.floor(p.y))
    if (c < 0 || mine.has(c) || (park.kind[c] !== KIND.free && park.owner[c] !== id)) return
    if (room && !legClear(room, p, points[i - 1] ?? points[i + 1]!, groundAt(park, p), look)) return
    out.push(i)
    next = p.s + every
  })
  return out
}
/** Squares from one bent to the next that the rails lie by themselves. */
const HANGS = 1.5
/** Metres: from the rails down to a girder's top, how deep it hangs at the most and at the least, by what steps a free depth is looked for, half its breadth with its beams, and how much lower than its joints those reach. */
const GIRDER = { top: 1.05, most: 8, least: 0.15, step: 0.5, half: 3.2, beam: 0.6 } as const
/** Metres under a girder's top at each place that no ride goes through: the trains of a track below went through nineteen of them on forty scripted sites (tools/play/struck.test.ts, 2026-12-31). A panel runs from joint to joint, so a joint hangs no lower than what lies two places on allows. */
function freeUnder(room: RideRoom | null, points: readonly TrackPoint[]): number[] {
  const free = points.map((p) => {
    if (!room) return GIRDER.most
    const top = p.h - GIRDER.top
    let deep = GIRDER.most
    for (let d = GIRDER.step; d <= GIRDER.most; d += GIRDER.step) if (room.strikes(p.x * M, p.y * M, GIRDER.half, top - d - GIRDER.beam, top - d + GIRDER.step - GIRDER.beam)) { deep = d - GIRDER.step; break }
    return Math.max(GIRDER.least, deep)
  })
  return free.map((_, i) => Math.min(...free.slice(Math.max(0, i - 2), i + 3)))
}
const groundAt = (park: FbPark, p: TrackPoint): number => (park.terrain[cellOf(Math.floor(p.x), Math.floor(p.y))] === 'ridge' ? LINE.ridgeM : 0)

/** The same pieces in chalk, or red. */
function washed(asset: AssetInstance, share: number, bad = false, to: readonly number[] = CHALK.ink): AssetInstance {
  asset.root.traverse((o) => {
    const paint = (o as Mesh).geometry?.getAttribute('paint') as BufferAttribute | undefined
    if (!paint) return
    const a = paint.array as Float32Array
    for (let i = 0; i < a.length; i += 4) {
      if (bad) { a[i] = 0.93; a[i + 1] = 0.3 + 0.25 * a[i + 1]!; a[i + 2] = 0.24 + 0.2 * a[i + 2]! } else for (let k = 0; k < 3; k++) a[i + k] = a[i + k]! + (to[k]! - a[i + k]!) * share
    }
  })
  return asset
}

export interface CoasterScene {
  readonly still: Group
  readonly moving: Group
  frame(m: CoasterModel, seconds: number): { readonly still: string; readonly moving: string }
  /** Where a person in a train sits, `k` of its seats; null when that coaster is not drawn. */
  seat(coaster: number, train: number, k: number): Placed | null
  /** The front car of a train; null when it is not drawn. */
  front(coaster: number, train: number): Object3D | null
  /** The front car of the train that goes round by itself. */
  testAt(): Placed | null
  dispose(): void
}

export function createCoasterScene(): CoasterScene {
  const still = new Group(), moving = new Group(), stock = lookStock('builder')
  const cut = (draw: (m: Cut) => void): AssetInstance => { const m = new Cut(stock); draw(m); return instance(m.finish()) }
  /** The same with the panes of its tunnels in one more mesh. */
  const glazed = (asset: AssetInstance, park: FbPark, points: readonly TrackPoint[]): AssetInstance => {
    const panes = panesOf(park, glassWays(points))
    if (panes) asset.root.add(panes)
    return asset
  }
  const framesOf = (ink: CoasterInks): { frame: string; trim: string } => ({ frame: ink.posts, trim: ink.rails })
  const drop = (a: AssetInstance | null): void => { if (a) { a.root.removeFromParent(); a.dispose() } }
  interface Shown { readonly key: string; readonly asset: AssetInstance }
  const stood = new Map<number, Shown>()
  /** Of the drawn one: what is laid, and what the hand holds. */
  const parts: Record<'laid' | 'held' | 'rest' | 'ends' | 'picked', Shown | null> = { laid: null, held: null, rest: null, ends: null, picked: null }
  interface Cars { readonly key: string; readonly copies: AssetInstance[]; readonly batch: ReturnType<typeof batchCopies> }
  let cars: Cars | null = null, rider: Cars | null = null
  let model: CoasterModel | null = null, tested: Placed | null = null
  const spotsKept = new WeakMap<TrackRun, readonly TrackSpot[]>()
  const spotsFor = (run: TrackRun): readonly TrackSpot[] => { let s = spotsKept.get(run); if (!s) spotsKept.set(run, (s = spotsOf(run.points, run.whole))); return s }

  const stationAt = (m: Cut, st: CoasterStation, look: CoasterStyle, ink: CoasterInks, room: RideRoom | null = null): void => {
    const x0 = (xOf(st.corner) + 1) * M, z0 = (yOf(st.corner) + 1) * M, c = Math.cos(STATION_YAW[st.turn]), s = Math.sin(STATION_YAW[st.turn])
    m.at([x0, 0, z0], STATION_YAW[st.turn], () => coaster.station(m, look, ink, (x, z, low, top) => !room?.strikes(x0 + x * c + z * s, z0 - x * s + z * c, 0.6, low, top)))
  }
  /** What lies between the rails: the chains, and the brakes. */
  const chains = (m: Cut, run: TrackRun, spots: readonly TrackSpot[]): void => { for (const q of run.pieces) { if (q.chain) coaster.chain(m, spots.slice(q.a, q.b + 1)); if (q.to.brake) coaster.brake(m, spots.slice(q.a, q.b + 1)) } }
  const props = (m: Cut, park: FbPark, id: number, st: CoasterStation, points: readonly TrackPoint[], spots: readonly TrackSpot[], look: CoasterStyle, ink: CoasterInks): void => {
    const at = propsOf(park, id, st, points, look)
    for (const i of at) coaster.bent(m, look, spots[i]!, groundAt(park, points[i]!), ink)
    // Over a walk, a yard or a pen nothing holds it up: there it crosses on a girder (2026-12-31).
    at.forEach((i, k) => { const j = at[k + 1]; if (j !== undefined && points[j]!.s - points[i]!.s > HANGS && !points.slice(i, j + 1).some((p) => p.glass)) coaster.girder(m, look, spots.slice(i, j + 1), groundAt(park, points[i]!), ink, freeUnder(rideRoomOf(park), points.slice(i, j + 1))) })
  }
  /** Track in chalk, each stretch in the ink of its speed. */
  const chalk = (m: Cut, points: readonly TrackPoint[], spots: readonly TrackSpot[], a: number, b: number, look: CoasterStyle, ink: CoasterInks, half: number): void => {
    coaster.track(m, look, spots.slice(a, b + 1), { ...ink, rails: '#fff8e0' })
    for (let i = a; i < b;) {
      const v = speedInk(points[i + 1]!.v)
      let j = i + 1
      while (j < b && speedInk(points[j + 1]!.v) === v) j++
      coaster.band(m, spots.slice(i, j + 1), v, half)
      i = j
    }
  }
  const put = (part: keyof typeof parts, key: string | null, make: () => AssetInstance): void => {
    if ((parts[part]?.key ?? null) === key) return
    drop(parts[part]?.asset ?? null)
    parts[part] = key === null ? null : { key, asset: make() }
    if (parts[part]) moving.add(parts[part]!.asset.root)
  }

  interface Dress { readonly ink: CoasterInks; readonly head: CoasterHead | null; /** Seen from its front seat. */ readonly seated?: boolean }
  /** The front car's head: whose, as it is painted and was born, or as it was when it stood here last. */
  const headFor = (park: FbPark, h: CoasterHead | undefined): CoasterHead | null => {
    const p = h && penById(park, h.pen)
    return h ? (p?.species === h.species ? { pen: p.id, species: p.species, name: p.name, ...(p.coat ? { coat: p.coat } : {}), ...(p.genes ? { genes: p.genes } : {}) } : h) : null
  }
  const headKey = (h: CoasterHead | null): string => (h ? `${h.species}:${h.coat ?? ''}:${JSON.stringify(h.genes ?? '')}` : '')
  const heads = new Map<string, BufferGeometry | null>()
  const carsFor = (key: string, trains: readonly Dress[]): Cars => {
    const copies = trains.flatMap(({ ink, head, seated = false }) => Array.from({ length: COASTER_RUN.cars }, (_, i) => {
      const own = seated && i === 0, asset = own ? coaster.seat(stock, ink) : coaster.car(stock, i === 0, ink), hk = i ? '' : headKey(head)
      if (hk) {
        if (!heads.has(hk)) { const { asset: name } = SPECIES[head!.species]; heads.set(hk, headPiece(getAsset(name, assetSpec(name).size, 0, 'builder', head!.genes ? lookOf(head!.species, head!.genes) : undefined), head!.coat ?? null)) }
        const geometry = heads.get(hk)
        // Its own copy: a car that goes takes what it wears with it.
        if (geometry) { const worn = new Mesh(geometry.clone(), stock.stock); if (own) lowBefore(worn); else worn.position.set(...coaster.nose); asset.root.add(worn) }
      }
      return { key: `${i ? 'car' : `${own ? 'seat' : 'front'}${hk}`}:${Object.values(ink).join()}`, asset }
    }))
    const batch = batchCopies(copies)
    moving.add(batch.root)
    return { key, copies: copies.map((c) => c.asset), batch }
  }
  const dropCars = (c: Cars | null): void => { if (c) { c.batch.root.removeFromParent(); c.batch.dispose(); c.copies.forEach((a) => a.dispose()) } }
  /** Cars are drawn larger as the view widens, or a train is a thread. */
  const sizeOf = (half: number): number => Math.min(1.7, Math.max(1, half / 70))
  const basis = new Matrix4()
  /** Car `k` of a train whose front stands at `s`. */
  const placeCar = (o: Object3D, run: TrackRun, s: number, k: number, size: number): Placed => {
    const back = (k * COASTER_ART.carM * size) / M
    let at = s - back
    // Behind the middle of the station is the end of the track that comes home to it.
    if (at < 0) at = run.whole ? at + run.long : 0
    else if (at > run.long && run.whole) at -= run.long
    const spots = spotsFor(run), p = pointAt(run, at), { points } = run
    let i = 0, j = points.length - 1
    while (j - i > 1) { const m = (i + j) >> 1; if (points[m]!.s <= at) i = m; else j = m }
    const t = Math.max(0, Math.min(1, (at - points[i]!.s) / Math.max(1e-9, points[j]!.s - points[i]!.s))), a = spots[i]!, b = spots[j]!
    const mix = (u: V, w: V): Vector3 => new Vector3(u[0] + (w[0] - u[0]) * t, u[1] + (w[1] - u[1]) * t, u[2] + (w[2] - u[2]) * t).normalize()
    const ahead = mix(a.ahead, b.ahead), up = mix(a.up, b.up), left = new Vector3().crossVectors(up, ahead).normalize()
    basis.makeBasis(left, new Vector3().crossVectors(ahead, left), ahead)
    o.position.set(p.x * M, p.h, p.y * M)
    o.quaternion.setFromRotationMatrix(basis)
    o.scale.setScalar(size)
    return { x: p.x * M, y: p.h, z: p.y * M, facing: Math.atan2(ahead.x, ahead.z) }
  }

  return {
    still, moving,
    frame(m) {
      model = m
      const { park } = m
      // What stands: one mesh a coaster, laid again when it changes or a walk is laid under it.
      const wanted = new Set<number>()
      let key = ''
      for (const c of m.coasters) {
        const run = runFor(c)!, free = propsOf(park, c.id, c.station, run.points, c.look), k = `${c.id}:${JSON.stringify(c.track)}${c.look}${Object.values(c.ink).join()}:${free.length}:${free.reduce((n, i) => (n * 31 + i) % 1000003, 7)}${c.glass ? `:${blindsDown(park, c)}` : ''}`
        wanted.add(c.id)
        key += `${k}|`
        if (stood.get(c.id)?.key === k) continue
        drop(stood.get(c.id)?.asset ?? null)
        const ink = inksOf(c.ink), spots = spotsFor(run)
        const asset = cut((q) => { stationAt(q, c.station, c.look, ink, rideRoomOf(park)); coaster.track(q, c.look, spots, ink); chains(q, run, spots); props(q, park, c.id, c.station, run.points, spots, c.look, ink); if (c.glass) layFrames(q, park, glassWays(run.points), framesOf(ink), blindsDown(park, c)) })
        if (c.glass) glazed(asset, park, run.points)
        stood.set(c.id, { key: k, asset })
        still.add(asset.root)
      }
      for (const [id, s] of stood) if (!wanted.has(id)) { drop(s.asset); stood.delete(id) }

      // The drawn one, in chalk.
      const d = m.drawn
      if (d) {
        const ink = inksOf(d.ink), laid = runFor({ station: d.station, track: d.before }), all = d.add.length ? runFor({ station: d.station, track: withAdd(d.before, d.add) }) : null
        const wide = Math.round(Math.log2(Math.max(1.2, 3.2 * m.mpp)) * 3), half = 2 ** (wide / 3), id = `${JSON.stringify(d.station)}${d.look}${Object.values(d.ink).join()}${wide}`
        put('laid', laid ? `${id}${JSON.stringify(d.before)}${d.bad && !d.before.length && !d.add.length}${d.plan === true}` : null, () => washed(cut((q) => {
          const spots = spotsFor(laid!)
          stationAt(q, d.station, d.look, ink)
          if (!d.before.length && !d.add.length) {
            // Which way the train leaves.
            const { out } = endsOfStation(d.station), [ux, uy] = WAY[out.way]!, x = (xOf(out.cell) + 0.5) * M, z = (yOf(out.cell) + 0.5) * M
            const p = (ahead: number, side: number): V => [x + ux * ahead - uy * side, 5.4, z + uy * ahead + ux * side]
            q.quad('#123849', p(13, -3.6), p(13, 3.6), p(27, 3.6), p(27, -3.6))
            q.tri('#123849', p(25, -9.5), p(25, 9.5), p(43, 0))
            const lift = ([a, b, c]: V): V => [a, b + 0.3, c]
            q.quad('#ffb928', lift(p(14, -2.5)), lift(p(14, 2.5)), lift(p(27, 2.5)), lift(p(27, -2.5)))
            q.tri('#ffb928', lift(p(26.4, -7.3)), lift(p(26.4, 7.3)), lift(p(40, 0)))
          }
          chalk(q, laid!.points, spots, 0, spots.length - 1, d.look, ink, half)
          chains(q, laid!, spots)
          props(q, d.park, d.id, d.station, laid!.points, spots, d.look, ink)
          layFrames(q, d.park, glassWays(laid!.points), framesOf(ink))
        }), d.plan ? PLAN.share : 0.12, d.bad && !d.before.length && !d.add.length, d.plan ? PLAN.ink : CHALK.ink))
        put('held', all ? `${id}${JSON.stringify(d.before.length)}${JSON.stringify(d.add)}${d.bad}` : null, () => washed(cut((q) => {
          const spots = spotsFor(all!), from = all!.pieces[d.before.length]!.a, to = all!.pieces.at(-1)!.b
          chalk(q, all!.points, spots, from, to, d.look, ink, half)
          for (const p of all!.pieces.slice(d.before.length)) if (p.chain) coaster.chain(q, spots.slice(p.a, p.b + 1))
          for (const i of propsOf(d.park, d.id, d.station, all!.points, d.look)) if (i > from) coaster.bent(q, d.look, spots[i]!, groundAt(d.park, all!.points[i]!), ink)
          // A pole from the end to the ground, whatever stands there: it says how high, and over which square.
          layFrames(q, d.park, glassWays(all!.points.slice(from, to + 1)), framesOf(ink))
          const end = all!.points[to]!
          q.beam('#123849', [end.x * M, 0, end.y * M], [end.x * M, end.h - 1, end.y * M], Math.max(0.6, 2.2 * m.mpp))
        }), 0, d.bad))
        // The rest of it, that the hand has still to come to: the station's own mouth, or the far half.
        const goal = d.after[0] ?? endsOfStation(d.station).home, closed = d.add.length ? sameEnd(d.add.at(-1)!, goal) : false
        const paper = d.paper?.wrong.length ? d.paper : null
        if (paper) put('rest', `${id}${JSON.stringify(paper.track)}${paper.wrong.join()}`, () => cut((q) => {
          // All of a drawing from where it stops fitting: what does not is red. One that runs off the land is no run, and is drawn as far as it lies on it: nothing of it was (D294).
          const run = runFor({ station: d.station, track: paper.track }), parts = run ? [{ points: run.points, spots: spotsFor(run), pieces: run.pieces.map((p, i) => ({ i, a: p.a, b: p.b })) }]
            : stretchesOf({ station: d.station, track: paper.track }).map((s) => ({ points: s.points, spots: spotsOf(s.points, false), pieces: s.pieces }))
          for (const { points, spots, pieces } of parts) for (const { i, a, b } of pieces) {
            if (i < d.add.length) continue
            const of = spots.slice(a, b + 1), wrong = paper.wrong.includes(i)
            coaster.track(q, d.look, of, { ...ink, rails: wrong ? '#ed4034' : '#fff8e0' })
            layFrames(q, d.park, glassWays(points.slice(a, b + 1)), wrong ? { frame: '#ed4034', trim: '#ed4034' } : framesOf(ink))
            if (wrong) coaster.band(q, of, '#ed4034', half * 1.4)
          }
        }))
        else put('rest', d.after.length > 1 ? `${id}${JSON.stringify(d.after)}${closed}` : null, () => washed(cut((q) => {
          const points = restOf(d.station, d.after), spots = spotsOf(points, false)
          coaster.track(q, d.look, spots, ink)
          props(q, d.park, d.id, d.station, points, spots, d.look, ink)
          layFrames(q, d.park, glassWays(points), framesOf(ink))
        }), CHALK.share))
        const now = d.add.at(-1)?.cell ?? -1, isLost = (h: Pick<TrackNode, 'cell' | 'way'>): boolean => d.lost.some((l) => l.cell === h.cell && l.way === h.way)
        put('ends', d.ends.length || d.goal !== null || now >= 0 ? `${d.lost.map((h) => `${h.cell}/${h.way}`).join()}:${d.ends.join()}:${d.heads.map((h) => `${h.cell}/${h.way}`).join()}:${now}/${d.add.at(-1)?.way}:${d.goal}:${d.bad}` : null, () => cut((q) => {
          const ring = (cell: number, ink: string, r: number, hole: number): void => {
            const x = (xOf(cell) + 0.5) * M, z = (yOf(cell) + 0.5) * M, y = (ink === '#123849' ? 1 : 1.6) + (d.park.terrain[cell] === 'ridge' ? LINE.ridgeM : 0)
            const at = (i: number, by: number): V => [x + Math.sin((i * Math.PI) / 8) * by, y, z + Math.cos((i * Math.PI) / 8) * by]
            for (let i = 0; i < 16; i++) q.quad(ink, at(i, r), at(i + 1, r), at(i + 1, hole), at(i, hole))
          }
          const points = ({ cell, way }: Pick<TrackNode, 'cell' | 'way'>, from: number, ink: string): void => {
            const [wx, wy] = WAY[way]!, k = Math.hypot(wx, wy), ux = wx / k, uy = wy / k, x = (xOf(cell) + 0.5) * M, z = (yOf(cell) + 0.5) * M, y = 1.6 + (d.park.terrain[cell] === 'ridge' ? LINE.ridgeM : 0)
            const p = (up: number, ahead: number, side: number): V => [x + ux * ahead - uy * side, y + up, z + uy * ahead + ux * side]
            q.tri('#123849', p(0, from, -4.6), p(0, from, 4.6), p(0, from + 7.4, 0))
            q.tri(ink, p(0.4, from + 0.6, -3.3), p(0.4, from + 0.6, 3.3), p(0.4, from + 6, 0))
          }
          // Red where every piece that ends there leads to nowhere.
          const leads = (c: number): boolean => { const of = d.heads.filter((h) => h.cell === c); return !of.length || of.some((h) => !isLost(h)) }
          for (const c of d.ends) if (c !== now && c !== d.goal) { ring(c, '#123849', 5.6, 2.8); ring(c, leads(c) ? '#fff8e0' : '#ed4034', 5.1, 2.8) }
          for (const h of d.heads) if (h.cell !== now && h.cell !== d.goal) points(h, 5.6, isLost(h) ? '#ed4034' : '#fff8e0')
          if (d.goal !== null) { ring(d.goal, '#123849', 9.4, 5.4); ring(d.goal, '#ffb928', 8.8, 5.4) }
          if (now >= 0) { ring(now, '#123849', 8.6, 0); ring(now, d.bad ? '#ed4034' : '#fff8e0', 8, 0); if (!closed) points(d.add.at(-1)!, 8.6, d.bad ? '#ed4034' : '#fff8e0') }
        }))
      } else for (const part of ['laid', 'held', 'rest', 'ends'] as const) put(part, null, () => { throw new Error('nothing') })

      const pick = m.picked ? m.coasters.find((c) => c.id === m.picked!.coaster) : undefined, on = pick && runFor(pick)!.pieces[m.picked!.piece]
      put('picked', on ? `${pick!.id}:${m.picked!.piece}:${JSON.stringify(on.from)}${JSON.stringify(on.to)}` : null, () => cut((q) => {
        const run = runFor(pick!)!, spots = spotsFor(run).slice(on!.a, on!.b + 1).map((s): TrackSpot => ({ ...s, at: [s.at[0] + s.up[0] * 0.35, s.at[1] + s.up[1] * 0.35, s.at[2] + s.up[2] * 0.35] }))
        coaster.band(q, spots, '#ffb928', 2.6)
        const end = run.points[on!.b]!
        q.beam('#123849', [end.x * M, 0, end.y * M], [end.x * M, end.h - 1, end.y * M], 0.9)
      }))

      // The trains.
      const running = m.coasters.filter((c) => !m.resting.has(c.id)), ck = running.map((c) => `${c.id}:${c.trains}:${Object.values(c.ink).join()}:${headKey(headFor(park, c.head))}${m.mine?.coaster === c.id ? `@${m.mine.train}` : ''}`).join('|')
      if (ck !== (cars?.key ?? '')) { dropCars(cars); cars = running.length ? carsFor(ck, running.flatMap((c) => Array.from({ length: c.trains }, (_, i) => ({ ink: inksOf(c.ink), head: headFor(park, c.head), seated: m.mine?.coaster === c.id && m.mine.train === i })))) : null }
      const size = sizeOf(m.half)
      let k = 0
      for (const c of running) {
        const run = runFor(c)!
        for (let i = 0; i < c.trains; i++) { const { s } = trainAt(run, c.trains, i, m.clock); for (let j = 0; j < COASTER_RUN.cars; j++) placeCar(cars!.copies[k++]!.root, run, s + STANDS_AHEAD, j, size) }
      }
      cars?.batch.update()

      // The one that goes round alone.
      const of = m.test ? (m.test.coaster === null ? d && { ink: d.ink, head: null, run: runFor({ station: d.station, track: d.before }) } : ((c) => c && { ink: c.ink, head: headFor(park, c.head), run: runFor(c) })(m.coasters.find((c) => c.id === m.test!.coaster))) ?? null : null
      const tk = of?.run ? `${Object.values(of.ink).join()}:${headKey(of.head)}` : ''
      if ((rider?.key ?? '') !== tk) { dropCars(rider); rider = tk ? carsFor(tk, [{ ink: inksOf(of!.ink), head: of!.head }]) : null }
      tested = null
      if (rider && of?.run) {
        rider.copies.forEach((c, j) => { const at = placeCar(c.root, of.run!, Math.min(m.test!.s, of.run!.long), j, size); if (j === 1) tested = at })
        rider.batch.update()
      }
      return { still: key, moving: `${(['laid', 'held', 'rest', 'ends', 'picked'] as const).map((p) => parts[p]?.key ?? '').join('#')}#${ck}#${tk}` }
    },
    seat(id, train, k) {
      if (!model || model.resting.has(id)) return null
      let from = 0
      for (const c of model.coasters) {
        if (model.resting.has(c.id)) continue
        if (c.id === id) {
          // He has the front bench to himself: whoever sat there sits behind him, and for the last two there is no seat.
          if (model.mine?.coaster === id && model.mine.train === train) k += 2
          if (k >= COASTER_RUN.cars * COASTER_RUN.seats) return NOWHERE
          const car = cars?.copies[from + train * COASTER_RUN.cars + Math.floor(k / COASTER_RUN.seats)]?.root, seat = coaster.seats[k % COASTER_RUN.seats]!
          if (!car) return null
          const p = new Vector3(...seat).applyMatrix4(car.matrixWorld), ahead = new Vector3(0, 0, 1).transformDirection(car.matrixWorld)
          return { x: p.x, y: p.y, z: p.z, facing: Math.atan2(ahead.x, ahead.z) }
        }
        from += c.trains * COASTER_RUN.cars
      }
      return null
    },
    front(id, train) {
      if (!model || model.resting.has(id)) return null
      let from = 0
      for (const c of model.coasters) {
        if (model.resting.has(c.id)) continue
        if (c.id === id) return cars?.copies[from + train * COASTER_RUN.cars]?.root ?? null
        from += c.trains * COASTER_RUN.cars
      }
      return null
    },
    testAt: () => tested,
    dispose() {
      for (const s of stood.values()) drop(s.asset)
      for (const p of Object.values(parts)) drop(p?.asset ?? null)
      dropCars(cars); dropCars(rider)
      for (const g of heads.values()) g?.dispose()
      still.removeFromParent(); moving.removeFromParent()
    },
  }
}
/** Out of every sight, under the ground: for somebody a train has no seat for. */
const NOWHERE: Placed = { x: 0, y: -60, z: 0, facing: 0 }
/**
 * The head on the bow as he sees it who sits behind it: from the back and low, so that no more of it than its crown, its frill or its horns stands over the
 * lower edge of what he sees. `eye`: metres his eyes are over the rails and before the middle of the car; `under`: how far down, for each metre ahead, it has to stay.
 */
const LOW = { scale: 0.62, z: 2.05, eye: { y: 2.45, z: -0.25 }, under: 0.52 } as const
function lowBefore(worn: Mesh): void {
  const p = worn.geometry.getAttribute('position')
  let y = Infinity
  for (let i = 0; i < p.count; i++) y = Math.min(y, LOW.eye.y - LOW.under * (LOW.z + p.getZ(i) * LOW.scale - LOW.eye.z) - p.getY(i) * LOW.scale)
  worn.scale.setScalar(LOW.scale)
  worn.position.set(0, y, LOW.z)
}
/** Squares the front of a standing train is ahead of the middle of the station. */
const STANDS_AHEAD = 0.35
const joined = new WeakMap<readonly TrackNode[], { before: readonly TrackNode[]; all: readonly TrackNode[] }>()
/** What is laid and what is in hand as one track, the same value as long as both are. */
export function withAdd(before: readonly TrackNode[], add: readonly TrackNode[]): readonly TrackNode[] {
  let k = joined.get(add)
  if (k?.before !== before) joined.set(add, (k = { before, all: [...before, ...add] }))
  return k!.all
}
export const TOP_M = COASTER.up.most * COASTER.stepM
