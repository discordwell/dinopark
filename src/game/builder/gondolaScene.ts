/**
 * The gondolas on the plan (R288): stations, towers, the cable between them, the cabins on it, and the line being drawn,
 * which stands in chalk until it is paid for. Where a cabin is, how the cable hangs and what stands where are the rules'
 * (core/frontback/line.ts and cabins.ts); this lays the art's pieces there.
 */
import { BufferAttribute, Group, type Mesh, type Object3D } from 'three'
import { batchCopies, lookStock } from '../../assets/looks/brochure/index.ts'
import { Cut, instance } from '../../assets/looks/brochure/ink.ts'
import { GONDOLA, gondola, lineInk, run, themeBoard, type HungAt, type LineInks } from '../../assets/looks/brochure/gondola/index.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { RideRoom } from '../../contract/view.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { LINE } from '../../core/data/gondola.ts'
import { TUNNEL } from '../../core/data/tunnel.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { cabinAt, roundFor } from '../../core/frontback/cabins.ts'
import { elsewhere, goesOut, postersOf } from '../../core/frontback/line.ts'
import { blindsDown, inGlass, mouthsIn } from '../../core/frontback/tunnel.ts'
import { rideRoomOf } from './rideRoom.ts'
import { IN_GLASS_GAUGE, cabinPlace, gaugesOf, hungOf, mouthAt, waysOf, type Placed, type Shape } from './rideWays.ts'
import { layFrames, mouthWays, panesOf } from './tunnelScene.ts'
import type { FbLine, FbPark, LinePost, Turn } from '../../core/frontback/park.ts'

/** A line only drawn, or a standing one while a post of it is in hand. */
export interface DrawnLine extends Shape {
  readonly ink: FbLine['ink']
  readonly cabin: FbLine['cabin']
  /** Posts not clicked yet: the hand's, and those it proposes on the way to it. */
  readonly inHand: ReadonlySet<number>
  /** The hand's own post cannot stand there. */
  readonly bad: boolean
  /** Nothing of it is paid for yet. */
  readonly chalk: boolean
  /** The nearest tower that would do where the hand's own does not: drawn in gold, on no cable (D372). */
  readonly gold?: LinePost
}

export interface GondolaModel {
  readonly park: FbPark
  /** Lines that stand, but for one whose post is in hand (it is drawn as `drawn`). */
  readonly lines: readonly FbLine[]
  readonly drawn: DrawnLine | null
  /** The line that wears one kind's picture on this day, whoever is on its own posters (rideHand.ts). */
  readonly face?: { readonly ride: number; readonly species: SpeciesId } | null
  /** Where rides go, for a station's posts to keep clear of: the park's own where it does not say. */
  readonly room?: Pick<RideRoom, 'strikes'>
  /** Lines not open yet: their cable is empty. */
  readonly resting?: ReadonlySet<number>
  /** Of lines from zone to zone only the posts that stand on this ground, and no cable: a printed map has a sign for that (paper/cablewaySign.ts). */
  readonly postsOnly?: boolean
  /** Ticks the cables have run. */
  readonly clock: number
  /** The cabin he sits in himself (R405): his guests stand behind him, and the cables are as thick as they are. */
  readonly mine?: { readonly line: number; readonly cabin: number } | null
  /** A cabin going round by itself, on a standing line or the drawn one: squares along the cable, and which way. */
  readonly test: { readonly line: number | null; readonly s: number; readonly way: 1 | -1; /** The line it is on, where another scene has that. */ readonly on?: FbLine } | null
  /** Half the view's height in metres, and how many metres a CSS pixel spans. */
  readonly half: number
  readonly mpp: number
}
export type { Placed } from './rideWays.ts'

const YAW: Readonly<Record<Turn, number>> = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }
/** Metres a cable is thick as it is: from above it is drawn as thick as one sees. */
const THIN = 0.09
/**
 * A line from far off (the coordinator, 2026-12-29: "the CABINS are what one sees", the cable "a thin gray-blue line, thinner than the edge of a road"): once its two cables run together to the eye they are one,
 * so many CSS pixels thick and in this ink, and a cabin is a drop of its own colour under a white roof, so many metres across and never less than so many pixels. Those that go out hang to one side of it
 * and those that come home to the other, by so many pixels: each row keeps even distances, and two that pass are two.
 */
const AFAR = { ink: '#64809a', px: 1.1, /** Metres to a pixel past which the two cables, still two, are drawn so already. */ soft: 0.6, cabinM: 2.6, cabinPx: 6, asidePx: 3 }
/** Seconds a post takes to rise out of the ground once clicked, and how far past its height it springs. */
const RISES = 0.42
/** Chalk: how far a drawn line's inks are from their own. */
const CHALK = { ink: [1, 0.985, 0.93], share: 0.5, held: 0.34 }

/** All in the gold that lights the ground that would do. */
const GOLD: LineInks = { cabins: '#ffb928', towers: '#ffb928', lamps: '#ffe08a' }
const framesOf = (ink: LineInks): { frame: string; trim: string } => ({ frame: ink.towers, trim: ink.cabins })
const inksOf = (ink: FbLine['ink']): LineInks => ({ cabins: lineInk[ink.cabins], towers: lineInk[ink.towers], lamps: lineInk[ink.lamps] })

/** The same pieces in chalk. */
function chalked(asset: AssetInstance, share = CHALK.share): AssetInstance {
  asset.root.traverse((o) => {
    const paint = (o as Mesh).geometry?.getAttribute('paint') as BufferAttribute | undefined
    if (!paint) return
    const a = paint.array as Float32Array
    for (let i = 0; i < a.length; i += 4) for (let k = 0; k < 3; k++) a[i + k] = a[i + k]! + (CHALK.ink[k]! - a[i + k]!) * share
  })
  return asset
}
/** A cabin down in a tunnel, or nearly. */
const low = (p: Placed): boolean => p.y < LINE.hangM + TUNNEL.floorM + 1
/** What the cable runs over where it comes down to a mouth: two short posts with a wheel on each arm. */
function mouthPost(m: Cut, h: HungAt, way: number, ink: LineInks): void {
  m.at([h.x, 0, h.z], way, () => {
    for (const s of [-1, 1]) {
      m.post(ink.towers, s * GONDOLA.gaugeM * 2.05, (h.y + 1.4) / 2, 0, 0.8, h.y + 1.4, 0.6, 8)
      m.disc(ink.lamps, s * IN_GLASS_GAUGE, h.y + 0.5, 0, 0.9, 0.9, 10)
    }
    m.beam(ink.towers, [-GONDOLA.gaugeM * 2.05, h.y + 1.2, 0], [GONDOLA.gaugeM * 2.05, h.y + 1.2, 0], 0.7)
  })
}
const spring = (t: number): number => (t >= 1 ? 1 : 1 + 1.9 * (t - 1) ** 3 + 0.9 * (t - 1) ** 2)

export interface GondolaScene {
  readonly still: Group
  readonly moving: Group
  /** Lays what `m` shows; the keys change when what stands, or who moves, is made again. */
  frame(m: GondolaModel, seconds: number): { readonly still: string; readonly moving: string }
  /** Where a person in a cabin sits, `k` of its seats; null when that line is not drawn. */
  seat(line: number, cabin: number, k: number): Placed | null
  /** A cabin of a line; null when it is not drawn. */
  cabin(line: number, k: number): Object3D | null
  /** The cabin that goes round by itself. */
  testAt(): Placed | null
  dispose(): void
}

export function createGondolaScene(): GondolaScene {
  const still = new Group(), moving = new Group(), stock = lookStock('builder')
  const cut = (draw: (m: Cut) => void): AssetInstance => { const m = new Cut(stock); draw(m); return instance(m.finish()) }
  interface Piece { readonly key: string; readonly asset: AssetInstance }
  let stood: AssetInstance[] = [], stoodKey = '', ropes: AssetInstance[] = [], ropeKey = ''
  /** The drawn line's posts, each with how long it has stood, and its cable, made anew while the hand moves. */
  const chalk = new Map<string, Piece & { born: number }>()
  let chalkRope: AssetInstance | null = null, chalkGlass: AssetInstance | null = null, chalkRopeKey = ''
  let cars: { key: string; copies: AssetInstance[]; batch: ReturnType<typeof batchCopies> } | null = null
  let rider: { key: string; asset: AssetInstance } | null = null
  let time = 0, model: GondolaModel | null = null, tested: Placed | null = null
  let places = new Map<number, { at: Placed[]; look: FbLine['cabin'] }>()
  const drop = (a: AssetInstance): void => { a.root.removeFromParent(); a.dispose() }
  /** Whether it is far enough off for that. */
  const isAfar = (mpp: number): boolean => 1.5 * mpp > GONDOLA.gaugeM * 0.4
  const scaleOf = (half: number, mpp = 0): number => (isAfar(mpp) ? (AFAR.cabinPx * mpp) / AFAR.cabinM : Math.min(2.2, Math.max(1, half / 46)))
  const cabinAfar = (ink: LineInks): AssetInstance => cut((m) => { const r = AFAR.cabinM / 2; m.lathe((_, row) => (row < 2 ? ink.cabins : '#fff8e8'), [[-r * 2.1, r * 0.6, r * 0.6], [-r * 1.8, r, r], [-r * 0.95, r, r], [-r * 0.9, r * 1.08, r * 1.08], [-r * 0.2, r * 0.55, r * 0.55], [0, 0.05, 0.05]], 10) })

  /** `gauge`: how far from its middle its cables go past it: a tower's arms reach out as far. */
  const post = (m: Cut, p: LinePost, h: HungAt, way: number, ink: LineInks, last: boolean, room: Pick<RideRoom, 'strikes'> | null = null, gauge: number = GONDOLA.gaugeM): void => {
    if (p.what === 'mouth') return mouthPost(m, h, way, ink)
    if (p.what === 'mast') return m.at([h.x, h.y - GONDOLA.headM[p.high ? 'high' : 'low'], h.z], way, () => gondola.tower(m, p.high, ink, gauge))
    const c = Math.cos(YAW[p.turn]), s = Math.sin(YAW[p.turn])
    m.at([h.x, 0, h.z], YAW[p.turn], () => gondola.station(m, ink, (x, z, low, top) => !room?.strikes(h.x + x * c + z * s, h.z - x * s + z * c, 0.8, low, top)))
    m.at([h.x, 0, h.z], last ? way + Math.PI : way, () => gondola.wheel(m, ink))
  }
  /** Over each station of a line on the posters, towards who looks at the plan (R366). */
  const hoard = (m: Cut, line: Shape, hung: readonly HungAt[], ink: LineInks, who: readonly SpeciesId[]): void => {
    if (who.length) line.posts.forEach((p, i) => { if (p.what === 'station') m.at([hung[i]!.x, 0, hung[i]!.z], Math.PI / 4, () => themeBoard(m, who, ink)) })
  }
  const cable = (m: Cut, land: Pick<FbPark, 'terrain'>, line: Shape, hung: readonly HungAt[], wide: number, inkOf: (from: number, to: number) => string = () => gondola.cable.ink, one = false): void => {
    const n = hung.length, ring = line.ring && n > 2
    let s = 0
    for (let i = 0; i < (ring ? n : n - 1); i++) {
      const j = (i + 1) % n, long = Math.hypot(hung[i]!.x - hung[j]!.x, hung[i]!.z - hung[j]!.z) / M, bits = Math.max(6, Math.ceil(long * 5))
      // Where its cabins hang from it, all along.
      for (const way of ring || one ? [1] as const : [1, -1] as const) run(m, inkOf(i, j), wide, Array.from({ length: bits + 1 }, (_, k) => { const c = { s: s + (long * k) / bits, stand: null, turns: false, t: 0 }, p = cabinPlace(land, line, { ...c, way }), q = one && !ring ? cabinPlace(land, line, { ...c, way: -1 }) : p; return [(p.x + q.x) / 2, p.y, (p.z + q.z) / 2] }))
      s += long
    }
  }

  return {
    still, moving,
    frame(m, seconds) {
      time += seconds
      model = m
      const { park } = m
      // What stands: one mesh a line, laid again when the line changes; its cable apart, for it thickens as the view widens.
      const posters = new Map(m.lines.map((l) => [l.id, m.face?.ride === l.id ? [m.face.species] : postersOf(park, l)] as const))
      const key = m.lines.map((l) => `${posters.get(l.id)!.join()}:${l.id}:${JSON.stringify(l.posts)}${l.ring}${Object.values(l.ink).join()}${l.glass ? blindsDown(park, l) : ''}`).join('|')
      if (key !== stoodKey) {
        stoodKey = key
        stood.forEach(drop)
        stood = m.lines.map((l) => {
          const hung = hungOf(park, l), ways = waysOf(hung, l.ring), gauges = gaugesOf(l, hung), ink = inksOf(l.ink), glass = l.glass ? mouthWays(park, l) : []
          const asset = cut((c) => { l.posts.forEach((p, i) => m.postsOnly && elsewhere(p) ? undefined : post(c, p, ...(p.what === 'mouth' ? mouthAt(park, l, hung, i) : [hung[i]!, ways[i]!] as const), ink, !l.ring && i === l.posts.length - 1, m.room ?? rideRoomOf(park), gauges[i])); hoard(c, l, hung, ink, posters.get(l.id)!); layFrames(c, park, glass, framesOf(ink), blindsDown(park, l)) }), panes = panesOf(park, glass)
          if (panes) asset.root.add(panes)
          return asset
        })
        for (const a of stood) still.add(a.root)
      }
      const afar = !m.mine && isAfar(m.mpp), soft = !m.mine && m.mpp > AFAR.soft, wide = m.mine ? THIN : Math.max(gondola.cable.wide, 1.5 * m.mpp), band = Math.round(Math.log2(wide) * 4)
      const rk = `${key}#${band}${afar}${soft}`
      if (rk !== ropeKey) {
        ropeKey = rk
        ropes.forEach(drop)
        ropes = m.lines.filter((l) => !(m.postsOnly && goesOut(l.posts))).map((l) => { const hung = hungOf(park, l); return cut((c) => soft ? cable(c, park, l, hung, AFAR.px * m.mpp, () => AFAR.ink, afar) : cable(c, park, l, hung, wide)) })
        for (const a of ropes) { a.root.name = 'cable'; still.add(a.root) }
      }

      // The drawn line: each post its own piece, so that one more is one more, rising out of the ground as it is clicked.
      const d = m.drawn
      const wanted = new Set<string>()
      if (d) {
        const hung = hungOf(park, d), ways = waysOf(hung, d.ring), ink = inksOf(d.ink)
        d.posts.forEach((p, i) => {
          // The cable's end in his hand is no post.
          if (elsewhere(p)?.hand) return
          const held = d.inHand.has(i), bad = held && d.bad
          const id = `${JSON.stringify(p)}${held ? 'h' : d.chalk ? 'c' : ''}${bad ? 'b' : ''}${Object.values(d.ink).join()}`
          wanted.add(id)
          let c = chalk.get(id)
          if (!c) {
            const asset = chalked(cut((q) => post(q, p, { x: 0, y: hung[i]!.y, z: 0 }, 0, ink, false)), held ? CHALK.held : d.chalk ? CHALK.share : 0)
            if (bad) asset.root.traverse((o) => { const a = (o as Mesh).geometry?.getAttribute('paint')?.array as Float32Array | undefined; if (a) for (let k = 0; k < a.length; k += 4) { a[k] = 0.93; a[k + 1] = 0.3 + 0.25 * a[k + 1]!; a[k + 2] = 0.24 + 0.2 * a[k + 2]! } })
            chalk.set(id, (c = { key: id, asset, born: time }))
            moving.add(asset.root)
          }
          const o = c.asset.root, grown = held ? 1 : spring(Math.min(1, (time - c.born) / RISES))
          o.position.set(hung[i]!.x, 0, hung[i]!.z)
          o.rotation.y = p.what === 'station' ? 0 : ways[i]!
          o.scale.set(1, Math.max(0.05, grown), 1)
        })
        if (d.gold) {
          const id = `gold${JSON.stringify(d.gold)}`, [at] = hungOf(park, { posts: [d.gold], ring: false }), ink = GOLD
          wanted.add(id)
          let c = chalk.get(id)
          if (!c) { chalk.set(id, (c = { key: id, asset: cut((q) => post(q, d.gold!, { x: 0, y: at!.y, z: 0 }, 0, ink, false)), born: time })); moving.add(c.asset.root) }
          c.asset.root.position.set(at!.x, 0, at!.z)
        }
        const rkey = `${d.chalk}${d.posts.map((p) => JSON.stringify(p)).join()}${d.ring}${band}${d.bad}`
        if (rkey !== chalkRopeKey) {
          chalkRopeKey = rkey
          if (chalkRope) drop(chalkRope)
          chalkRope = d.posts.length > 1 ? cut((c) => cable(c, park, d, hung, d.chalk ? wide * 1.35 : wide, (i, j) => (d.bad && (d.inHand.has(i) || d.inHand.has(j)) ? '#ed4034' : d.chalk ? '#fffbea' : gondola.cable.ink))) : null
          if (chalkRope) moving.add(chalkRope.root)
          if (chalkGlass) drop(chalkGlass)
          const pairs = mouthsIn(d.posts)
          chalkGlass = pairs.length ? chalked(cut((c) => layFrames(c, park, mouthWays(park, d), d.bad ? { frame: '#ed4034', trim: '#ed4034' } : framesOf(ink))), d.chalk ? CHALK.held : 0) : null
          if (chalkGlass) moving.add(chalkGlass.root)
        }
      } else { if (chalkRope) drop(chalkRope); if (chalkGlass) drop(chalkGlass); chalkRope = chalkGlass = null; chalkRopeKey = '' }
      for (const [id, c] of chalk) if (!wanted.has(id)) { drop(c.asset); chalk.delete(id) }

      // The cabins, copies of one for each line.
      const ck = `${afar}|${m.lines.map((l) => `${posters.get(l.id)!.join()}:${l.id}:${l.cabin}:${l.cabins}:${Object.values(l.ink).join()}`).join('|')}`
      if (ck !== (cars?.key ?? '')) {
        if (cars) { cars.batch.root.removeFromParent(); cars.batch.dispose(); cars.copies.forEach((c) => c.dispose()) }
        const copies = m.lines.flatMap((l) => Array.from({ length: l.cabins }, (_, i) => { if (afar) return { key: `afar:${l.ink.cabins}`, asset: cabinAfar(inksOf(l.ink)) }; const who = posters.get(l.id)!, crest = who.length ? who[i % who.length] : undefined; return { key: `cabin:${l.cabin}:${Object.values(l.ink).join()}:${crest ?? ''}`, asset: gondola.cabin(stock, l.cabin, inksOf(l.ink), crest) } }))
        cars = copies.length ? { key: ck, copies: copies.map((c) => c.asset), batch: batchCopies(copies) } : null
        if (cars) moving.add(cars.batch.root)
      }
      const size = scaleOf(m.half, m.mpp)
      places = new Map()
      let k = 0
      for (const l of m.lines) {
        const round = roundFor(park, l), at: Placed[] = []
        for (let i = 0; i < l.cabins; i++) {
          const c = cabinAt(round, l, i, m.clock), p = cabinPlace(park, l, c), o = cars!.copies[k++]!.root
          at.push(p)
          if (afar && !l.ring) {
            const q = cabinPlace(park, l, { ...c, way: c.way === 1 ? -1 : 1 }), [dx, dz] = [p.x - q.x, p.z - q.z], long = Math.hypot(dx, dz), k_ = long > 0.01 ? (AFAR.asidePx * m.mpp) / long : 0
            o.position.set((p.x + q.x) / 2 + dx * k_, p.y, (p.z + q.z) / 2 + dz * k_)
          } else o.position.set(p.x, p.y, p.z)
          // It swings a little as it goes, and stands still in a station.
          o.rotation.set(0, p.facing, c.stand === null ? 0.035 * Math.sin(time * 1.7 + i * 2.1) : 0, 'YXZ')
          // Between its panes a cabin is no larger than fits.
          o.scale.setScalar(m.resting?.has(l.id) ? 0 : low(p) ? Math.min(size, 1.15) : size)
        }
        places.set(l.id, { at, look: l.cabin })
      }
      cars?.batch.update()

      // The one that goes round alone.
      const of = m.test ? m.test.on ?? (m.test.line === null ? d : m.lines.find((l) => l.id === m.test!.line)) ?? null : null
      const tk = of ? `${of.cabin}:${Object.values(of.ink).join()}` : ''
      if (rider?.key !== tk) { if (rider) drop(rider.asset); rider = of ? { key: tk, asset: gondola.cabin(stock, of.cabin, inksOf(of.ink)) } : null; if (rider) moving.add(rider.asset.root) }
      tested = of && m.test ? cabinPlace(park, of, { s: m.test.s, way: m.test.way, stand: null, turns: false, t: 0 }) : null
      if (rider && tested) { const o = rider.asset.root; o.position.set(tested.x, tested.y, tested.z); o.rotation.set(0, tested.facing, 0.05 * Math.sin(time * 1.7), 'YXZ'); o.scale.setScalar(low(tested) ? Math.min(size, 1.15) : size) }
      return { still: key, moving: `${[...wanted].join()}#${chalkRopeKey}#${ck}#${tk}` }
    },
    seat(line, cabin, k) {
      const l = places.get(line), at = l?.at[cabin]
      if (!l || !at || !model) return null
      if (model.mine?.line === line && model.mine.cabin === cabin) {
        // Behind him, two and two, looking the way it goes.
        const across = (k % 2 ? 1 : -1) * (0.55 + 0.35 * ((k >> 1) % 2)), back = -0.95 - 0.55 * (k >> 1), c = Math.cos(at.facing), s = Math.sin(at.facing), y = l.look === 'chair' ? -60 : 0.1 - GONDOLA.hangM
        return { x: at.x + across * c + back * s, y: at.y + y, z: at.z - across * s + back * c, facing: at.facing }
      }
      const p = gondola.seat(l.look, k, at.facing, scaleOf(model.half, model.mpp))
      return { x: at.x + p.x, y: at.y + p.y, z: at.z + p.z, facing: p.facing }
    },
    cabin(line, k) {
      let from = 0
      for (const l of model?.lines ?? []) { if (l.id === line) return cars?.copies[from + k]?.root ?? null; from += l.cabins }
      return null
    },
    testAt: () => tested,
    dispose() {
      stood.forEach(drop); ropes.forEach(drop)
      for (const c of chalk.values()) drop(c.asset)
      if (chalkRope) drop(chalkRope)
      if (chalkGlass) drop(chalkGlass)
      if (rider) drop(rider.asset)
      if (cars) { cars.batch.root.removeFromParent(); cars.batch.dispose(); cars.copies.forEach((c) => c.dispose()) }
      still.removeFromParent(); moving.removeFromParent()
    },
  }
}
export type { Object3D }
