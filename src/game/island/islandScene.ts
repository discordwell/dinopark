/**
 * The island in three.js, in the game's fixed dimetric view (R38's angle, gfx/rigs/iso.ts): art/island's pieces
 * (src/assets/looks/brochure/island, loaded with this screen and nowhere else) placed as its brochure.md says: the sea and
 * its coast, the 8 by 6 zones' ground, the town, the landing (the airstrip, the plane, the control room, the resorts), the
 * zoo's crates by the plane, the pens opened in our zones, and each zone of ours' setting, buildings, fields and loose
 * animals. Drawn only: everything it is given is the rules' own view (core's islandView). Zoomed out it frames the whole island in the pieces' map cuts; zoomed in, one zone in their close cuts.
 *
 * On w2's software GL a picture costs 100 to 800 ms, so the canvas is drawn again only when the picture changed, a zone
 * taken changes nothing here (its edge is the page's), and zoomed in art's stencil shadows are left out
 * (ISLAND_LOOK.closeShadows). Tried and dropped in round two, each measured slower on w2 (tools/island-latency.ts): a
 * kept picture mended by rectangles in a render target (a new view's first draw 4 to 5 s), per-zone batches made ahead
 * (4 to 27 s), and a glide answered by the canvas's last picture scaled with CSS while nothing is drawn (the draw at its
 * end 4 to 5 s, against 0.6 to 1.2 s drawn frame by frame).
 */
import { Color, Group, Vector3, type Object3D, type OrthographicCamera } from 'three'
import { batchCopies, lookStock, shadowPass, type Coat } from '../../assets/looks/brochure/index.ts'
import { islandCoat, islandPiece, penSide, zoneCentre, type IslandPiece, type IslandVariant, type Reserve } from '../../assets/looks/brochure/island/index.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { ISLAND_MAP } from '../../core/data/island.ts'
import { ISLAND_LOOK } from '../../core/data/islandLook.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import type { Bounds, Vec2 } from '../../core/geom/vec2.ts'
import { createIsoCamera, isoGroundAt, isoPictureCamera, isoScreenAt } from '../../gfx/rigs/iso.ts'
import type { Stage } from '../../gfx/stage.ts'
import type { IslandView as RulesView, ZoneBuilt, ZoneView } from '../../core/island/view.ts'
import { isHunterKind, PREY, type HunterKind, type PreyKind } from '../../core/data/island.ts'

/** A zone's size in metres: 15 by 10 cells (07 rule 1). */
export const ZONE_W = ISLAND_MAP.zoneCells.w * M
export const ZONE_D = ISLAND_MAP.zoneCells.h * M
export const ISLAND_BOUNDS: Bounds = { min: { x: 0, z: 0 }, max: { x: ISLAND_MAP.w * ZONE_W, z: ISLAND_MAP.h * ZONE_D } }

export const zoneBounds = (zx: number, zy: number): Bounds => ({ min: { x: zx * ZONE_W, z: zy * ZONE_D }, max: { x: (zx + 1) * ZONE_W, z: (zy + 1) * ZONE_D } })
/** Half a zone, metres: local places run from minus to plus this. */
const ZONE_HALF = { x: ZONE_W / 2, z: ZONE_D / 2 }
/** A point of a zone, in local metres from its middle, as world metres (art's placements are all local). */
export const inZone = (zx: number, zy: number, x: number, z: number): Vec2 => {
  const c = zoneCentre(zx, zy)
  return { x: c.x + x, z: c.z + z }
}


/** What the camera shows: the ground point at the view's middle and half its height in metres. */
export interface IslandView { readonly centre: Vec2; readonly half: number }

export interface IslandScene {
  /** Stands the camera at `view`: what toScreen and groundAt read from then on. */
  look(view: IslandView): void
  /**
   * Draws the frame `seconds` after the last, from where the camera stands; true when the picture was drawn again. While
   * `timed`, a drawn frame is waited out (a pixel read back), so the time after it is when the picture is there.
   */
  frame(view: RulesView, seconds: number, timed?: boolean): boolean
  /** The camera's view that shows the whole island, or one zone, on a window `aspect` wide for its height. */
  outView(aspect: number): IslandView
  inView(zx: number, zy: number, aspect: number): IslandView
  toScreen(x: number, z: number, y?: number): { x: number; y: number }
  groundAt(px: number, py: number): Vec2 | null
  /**
   * What drawing the island costs where it stands: `n` frames drawn back to back, each waited out (a pixel read back),
   * in milliseconds a frame, with the last frame's triangles and draw calls; `without` leaves the shadows out to see their share.
   */
  cost(n: number, without?: 'shadow'): { ms: number; triangles: number; calls: number }
  /** Milliseconds the last frame spent making and batching the pieces, apart from drawing them (measuring only). */
  buildMs(): number
  dispose(): void
}

const L = ISLAND_LOOK.landing

/** The landing's pieces' places (07 rule 1, art's layout), in world metres. */
export function landingPlaces(landing: { readonly x: number; readonly y: number }) {
  const at = (x: number, z: number) => inZone(landing.x, landing.y, x, z)
  const s = L.strip
  return {
    strip: { min: at(s.x - s.w / 2, s.z - s.d / 2), max: at(s.x + s.w / 2, s.z + s.d / 2) } as Bounds,
    plane: at(L.plane.x, L.plane.z),
    control: at(L.control.x, L.control.z),
    crate: (i: number) => at(L.crates.x + (i % L.crates.perRow) * L.crates.step, L.crates.z + Math.floor(i / L.crates.perRow) * L.crates.rowStep),
  }
}

/** A resort's place in its zone, local metres: the zone's resort places in order, then further east. */
const resortLocal = (landing: boolean, i: number): readonly [number, number] => {
  const list = landing ? ISLAND_LOOK.resortsLanding : ISLAND_LOOK.resortsElsewhere
  const last = list[list.length - 1]!
  return list[i] ?? [last[0] + (i - list.length + 1) * ISLAND_LOOK.resortStepX, last[1]]
}

/** A pen's slot in its zone, local metres. */
const penLocal = (landing: boolean, slot: number): readonly [number, number] => {
  const n = landing ? ISLAND_LOOK.landingPenSlots : ISLAND_LOOK.penSlots.length
  return ISLAND_LOOK.penSlots[slot % n]!
}

/** Where a pen stands: its zone's slot in order, in world metres. */
export function penPlace(zone: { readonly x: number; readonly y: number }, landing: boolean, slot: number): Vec2 {
  const [x, z] = penLocal(landing, slot)
  return inZone(zone.x, zone.y, x, z)
}

/** The track's ground (art's track, 300 by 165 m at the zone's middle): the herd may cross it. */
const TRACK_CLEAR: Reserve = [0, 0, 300, 165]

/**
 * A loose head may stand here: inside its zone (local metres, `ISLAND_LOOK.herd.edge` in from the edge) and outside
 * everything that stands on it. Exported for the regression test of round two's frame 07.
 */
export function herdFree(x: number, z: number, solid: readonly Reserve[]): boolean {
  const H = ISLAND_LOOK.herd
  if (Math.abs(x) > ZONE_HALF.x - H.edge || Math.abs(z) > ZONE_HALF.z - H.edge) return false
  return solid.every(([cx, cz, w, d]) => Math.abs(x - cx) > w / 2 + H.clearance || Math.abs(z - cz) > d / 2 + H.clearance)
}

/** A small seeded random (mulberry32): the same herd scatter for the same zone and month. */
const rng = (seed: number) => {
  let a = seed >>> 0
  return (): number => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** One piece in the world: what it is, its cut, and where it stands. */
interface Placed {
  readonly name: IslandPiece
  readonly variant: IslandVariant
  readonly x: number
  readonly z: number
  readonly y: number
  readonly turn: number
  readonly scale: number
}

export function createIslandScene(stage: Stage): IslandScene {
  const root = new Group()
  stage.scene.add(root)
  const background = stage.scene.background
  stage.scene.background = new Color(ISLAND_LOOK.sea)
  const shadows = stage.renderer.shadowMap.enabled
  stage.renderer.shadowMap.enabled = false
  const camera: OrthographicCamera = createIsoCamera()
  camera.far = 20000
  stage.useCamera(camera)
  const stock = lookStock('builder')

  // The camera's offset from the point it looks at: the iso rig's own angle, pulled back past the sea's rim.
  const probe = isoPictureCamera({ min: { x: 0, z: 0 }, max: { x: 2, z: 2 } }, 1)
  const back = new Vector3().subVectors(probe.position, new Vector3(1, 0, 1)).setLength(8000)

  let half = 1
  /** The picture is drawn again only when something in it changed: on w2's software GL a frame of art's island costs a third of a second. */
  let dirty = true
  let placedKey = ''
  const place = (v: IslandView): void => {
    const aspect = innerWidth / innerHeight
    const key = `${v.centre.x},${v.centre.z},${v.half},${innerWidth},${innerHeight}`
    if (key === placedKey) return
    placedKey = key
    dirty = true
    half = v.half
    camera.left = -v.half * aspect
    camera.right = v.half * aspect
    camera.top = v.half
    camera.bottom = -v.half
    camera.position.set(v.centre.x + back.x, back.y, v.centre.z + back.z)
    camera.up.set(0, 1, 0)
    camera.lookAt(v.centre.x, 0, v.centre.z)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  const fit = (b: Bounds, aspect: number, margin: number): IslandView => ({
    centre: { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 },
    half: isoPictureCamera(b, aspect, margin).top,
  })

  /** An animal that walks: a pen's, round a small loop in its pen. */
  interface Mover { readonly key: string; readonly species: SpeciesId; readonly coat: Coat | null; readonly far: boolean; readonly x: number; readonly z: number; readonly r: number; readonly scale: number; readonly phase: number }
  let movers: Mover[] = []
  /** What the island holds, as pieces: everything but the crates, which open, so are drawn on their own, and the movers. */
  const piecesOf = (v: RulesView, far: boolean, near: (z: ZoneView) => boolean): Placed[] => {
    const out: Placed[] = []
    movers = []
    const put = (name: IslandPiece, variant: IslandVariant, x: number, z: number, y = 0.036, turn = 0, scale = 1): void =>
      void out.push({ name, variant: { far, ...variant }, x, z, y, turn, scale })
    put('sea', {}, ISLAND_BOUNDS.max.x / 2, ISLAND_BOUNDS.max.z / 2, -0.04)
    const s = ISLAND_LOOK.penScale
    for (const z of v.zones) {
      if (!far && !near(z)) continue
      const c = zoneCentre(z.x, z.y)
      const clear: Reserve[] = []
      const local = (name: IslandPiece, variant: IslandVariant, x: number, zz: number, y?: number, turn?: number, scale?: number): void =>
        put(name, variant, c.x + x, c.z + zz, y, turn, scale)
      const landing = z.zone === v.landing.zone
      if (z.land === 'town') {
        clear.push([0, 0, ISLAND_LOOK.townClear[0], ISLAND_LOOK.townClear[1]])
        local('town', {}, 0, 0)
      }
      if (landing) {
        clear.push(...L.clear)
        local(v.landing.runway ? 'runway' : 'airstrip', {}, L.strip.x, L.strip.z)
        local('control', {}, L.control.x, L.control.z)
        local('plane', { runway: v.landing.runway }, L.plane.x, L.plane.z, L.plane.lift, L.plane.turn)
        const rows = Math.ceil(v.crates.length / L.crates.perRow)
        const rowMid = L.crates.x + ((L.crates.perRow - 1) * L.crates.step) / 2
        for (let r = 1; r < rows; r++) clear.push([rowMid, L.crates.z + r * L.crates.rowStep, L.crates.perRow * L.crates.step, L.crates.rowStep])
      }
      for (let i = 0; i < z.resorts; i++) {
        const [x, zz] = resortLocal(landing, i)
        clear.push([x, zz, ISLAND_LOOK.resortClear[0], ISLAND_LOOK.resortClear[1]])
        local('resort', { full: v.landing.bedsFull }, x, zz)
      }
      z.pens.forEach((p, i) => {
        const [x, zz] = penLocal(landing, i)
        const n = penSide(p.species) * s
        clear.push([x, zz + 4 * s, n + 3 * s + ISLAND_LOOK.penClearMargin, n + 12 * s + ISLAND_LOOK.penClearMargin])
        const coat = islandCoat(p.coat)
        // A painted pen carries its swatch at the far zoom (art/island-marks), its walker the coat (R150).
        local('pen', { species: p.species, terrain: z.terrain, ...(coat ? { coat } : {}) }, x, zz, 0.32, 0, s)
        // The pen's animal walks its pen (R163 (6): "the animals in their pens at the least"): a mover, not a still piece.
        // It wears the coat the zoo painted it (R150; art's setCoat, as the builder's zoo wears it): its own when unpainted.
        movers.push({ key: `${z.zone}:${i}:${p.species}:${coat}:${far}`, species: p.species, coat, far, x: c.x + x, z: c.z + zz + 0.16 * n, r: n * ISLAND_LOOK.penWalk, scale: s, phase: i * 1.7 + z.zone })
      })
      const built = z.built
      if (z.open && built && !landing) openPieces(z, built, v.month, local, clear)
      else if (z.open && built && landing) herdPieces(z, v.month, local, [...clear])
      local('ground', { terrain: z.terrain, zone: z.zone, clear }, 0, 0, 0)
    }
    return out
  }

  type Local = (name: IslandPiece, variant: IslandVariant, x: number, z: number, y?: number, turn?: number, scale?: number) => void
  const O = ISLAND_LOOK.open
  /** A zone of ours' setting, its buildings and fields, as art lays them (brochure.md, "Settings and facilities"), repacked so all fit. */
  const openPieces = (z: ZoneView, b: ZoneBuilt, month: number, local: Local, clear: Reserve[]): void => {
    const o = z.open!
    const at = (name: IslandPiece, spot: readonly [number, number, number?], variant: IslandVariant = {}, w = 40, d = 40): void => {
      clear.push([spot[0], spot[1], w, d])
      local(name, variant, spot[0], spot[1], undefined, spot[2] ?? 0)
    }
    if (o.setting === 'tours' || b.track) {
      clear.push(TRACK_CLEAR)
      local('track', {}, 0, 0)
    }
    if (o.setting === 'locked') local('locked', {}, 0, 0)
    if (o.setting === 'roam') local('roam', {}, 0, 0)
    if (o.setting === 'tours') at('shed', O.shed)
    if (o.setting === 'hunt') {
      at('lodge', O.lodge)
      at('fuel', O.fuel)
    }
    for (let i = 0; i < b.stations; i++) at('station', O.stations[i]!)
    if (b.armoury) at('armoury', O.armoury)
    if (b.guestShelter) at('guestShelter', O.guestShelter)
    if (b.guestEscape) at('guestEscape', O.guestEscape, { boat: z.terrain === 'beach' }, 50, 60)
    if (b.stable) at('stable', O.stable, {}, 66, 50)
    if (b.restaurant) at('restaurant', O.restaurant, {}, 50, 44)
    if (b.moat) local('moat', {}, O.moat[0], O.moat[1])
    if (b.fence) local('fence', {}, O.fence[0], O.fence[1])
    // What stands on the zone, so the herd keeps out of it (round two, frame 07: a roaming herd walked through a resort);
    // taken before the fields, which the herd may graze.
    const solid = clear.filter((c) => c !== TRACK_CLEAR)
    o.fields.forEach((f, i) => at('field', O.fields[i]!, { grown: f.ripe }, 85, 57))
    herdPieces(z, month, local, solid)
  }

  /**
   * The herd and the pack loose on their zone, scattered as art says ("break the columns every six, stagger the next row,
   * vary heading"), a few dozen at most (the sign carries the count); they are scattered afresh each month.
   */
  const herdPieces = (z: ZoneView, month: number, local: Local, solid: readonly Reserve[]): void => {
    const sign = z.open?.sign
    if (!sign) return
    const H = ISLAND_LOOK.herd
    const free = (x: number, zz: number): boolean => herdFree(x, zz, solid)
    const groups: { kind: PreyKind | HunterKind; n: number; at: readonly [number, number] }[] = []
    if (sign.prey) groups.push({ kind: sign.prey.kind, n: sign.prey.n, at: H.prey })
    if (sign.pack) groups.push({ kind: sign.pack.kind, n: sign.pack.n, at: H.pack })
    groups.forEach((g, k) => {
      const large = isHunterKind(g.kind) ? g.kind === 'tyrannosaurus' : PREY[g.kind].large
      const gap = large ? H.gapLarge : H.gapSmall
      const r = rng(z.zone * 977 + month * 131 + k * 17)
      const ox = g.at[0] + (r() - 0.5) * H.drift
      const oz = g.at[1] + (r() - 0.5) * H.drift
      const n = Math.min(g.n, H.most)
      // Each head takes the next place of the herd's rows that is clear of what stands there, rows going on past the
      // first `n` places while some fall on a building; a head with no clear place in `H.tries` is not drawn (the sign counts it).
      for (let i = 0, put = 0; put < n && i < n + H.tries; i++) {
        const col = i % H.perRow
        const row = Math.floor(i / H.perRow)
        const x = ox + (col - (H.perRow - 1) / 2) * gap + (row % 2) * gap * 0.5 + (r() - 0.5) * gap * 0.4
        const zz = oz + row * gap * 0.8 + (r() - 0.5) * gap * 0.3
        const turn = r() * Math.PI * 2
        if (!free(x, zz)) continue
        local('animal', { species: g.kind }, x, zz, 0.1, turn)
        put++
      }
    })
  }

  // The pieces are made once each and kept while the island holds them (art: "Keep the sources"); one batch draws them.
  const sources = new Map<string, AssetInstance>()
  const sourceKey = (p: Placed): string => `${p.name}${JSON.stringify(p.variant)}@${p.x},${p.z},${p.y},${p.turn},${p.scale}`
  /**
   * One batch key a piece of the same geometry: its name and variant, but (art/island-marks, "Batching exceptions for
   * paint") a far pen keyed only by whether it is painted, all six tins sharing one, and a far body by its species alone.
   */
  const batchKey = (p: Placed): string => {
    const { coat, ...rest } = p.variant
    if (p.variant.far && p.name === 'pen') return `pen${JSON.stringify(rest)}:${coat ? 'painted' : 'plain'}`
    if (p.variant.far && p.name === 'animal') return `animal${JSON.stringify(rest)}`
    return `${p.name}${JSON.stringify(p.variant)}`
  }
  let batch: { root: Group; dispose(): void } | null = null
  let shadow: { mesh: Object3D; dispose(): void } | null = null
  let worldKey = ''
  let lastView: RulesView | null = null
  let lastWhere = ''
  const rebuild = (placed: readonly Placed[], far: boolean): void => {
    const keep = new Set<string>()
    const copies = placed.map((p) => {
      const k = sourceKey(p)
      keep.add(k)
      let asset = sources.get(k)
      if (!asset) {
        asset = islandPiece(p.name, p.variant)
        if (p.name === 'animal') asset.setPose('idle', 0)
        asset.root.position.set(p.x, p.y, p.z)
        asset.root.rotation.y = p.turn
        if (p.scale !== 1) asset.root.scale.multiplyScalar(p.scale)
        asset.root.updateMatrixWorld(true)
        sources.set(k, asset)
      }
      return { key: batchKey(p), asset }
    })
    for (const [k, a] of sources) {
      if (keep.has(k)) continue
      a.dispose()
      sources.delete(k)
    }
    if (batch) {
      root.remove(batch.root)
      batch.dispose()
    }
    if (shadow) {
      root.remove(shadow.mesh)
      shadow.dispose()
    }
    const b = batchCopies(copies)
    batch = b
    root.add(b.root)
    // Zoomed in, art's stencil shadows are left out (ISLAND_LOOK.closeShadows).
    shadow = far || ISLAND_LOOK.closeShadows ? shadowPass([b.root]) : null
    if (shadow) root.add(shadow.mesh)
    dirty = true
  }

  // The pens' animals, each its own instance (art's walk), in one batch moved together a few times a second.
  const moving = new Map<string, AssetInstance>()
  let moverBatch: { root: Group; update(): void; dispose(): void } | null = null
  let moverKey = ''
  let walkClock = 0
  let sinceStep = 0
  const syncMovers = (): void => {
    const key = movers.map((m) => m.key).join('|')
    if (key === moverKey) return
    moverKey = key
    const keep = new Set(movers.map((m) => m.key))
    for (const [k, a] of moving) {
      if (keep.has(k)) continue
      a.dispose()
      moving.delete(k)
    }
    for (const m of movers) {
      if (moving.has(m.key)) continue
      const a = islandPiece('animal', { species: m.species, far: m.far, coat: m.coat })
      if (m.scale !== 1) a.root.scale.multiplyScalar(m.scale)
      moving.set(m.key, a)
    }
    if (moverBatch) {
      root.remove(moverBatch.root)
      moverBatch.dispose()
    }
    place1()
    // Far bodies batch one key a species, mixed tins and all; close, the coat is in the key (art/island-marks).
    moverBatch = movers.length ? batchCopies(movers.map((m) => ({ key: m.far ? `animal:${m.species}:far` : `animal:${m.species}:${m.coat}`, asset: moving.get(m.key)! }))) : null
    if (moverBatch) root.add(moverBatch.root)
    dirty = true
  }
  /** Each walker where it is at the walk's clock: round its loop, facing the way it goes, its legs on art's walk. */
  const place1 = (): void => {
    for (const m of movers) {
      const a = moving.get(m.key)!
      const t = walkClock / ISLAND_LOOK.penLapSeconds * Math.PI * 2 + m.phase
      a.root.position.set(m.x + Math.cos(t) * m.r, 0.36, m.z + Math.sin(t) * m.r * 0.6)
      a.root.rotation.y = Math.atan2(-Math.sin(t), Math.cos(t) * 0.6)
      a.setPose('walk', walkClock + m.phase)
    }
  }
  /** When the last picture of the island ended, and what it cost (ms). */
  let drawnAt = 0
  let drawMs = 0
  const walk = (seconds: number): void => {
    walkClock += seconds
    sinceStep += seconds
    if (!moverBatch || sinceStep < ISLAND_LOOK.walkStepSeconds) return
    // On a machine where a picture is slow, the walkers step only as often as leaves the page most of its time.
    if (performance.now() - drawnAt < drawMs * (1 / ISLAND_LOOK.walkDrawShare - 1)) return
    sinceStep = 0
    place1()
    moverBatch.update()
    dirty = true
  }

  // The crates by the plane, each art's hinged crate, its animal's name on the plate when close (as art says).
  const crates = new Group()
  root.add(crates)
  let crateKey = ''
  const crateAssets: AssetInstance[] = []
  const syncCrates = (v: RulesView, far: boolean): void => {
    const key = `${far}:${v.crates.map((c) => c.crate).join(',')}`
    if (key === crateKey) return
    crateKey = key
    dirty = true
    for (const a of crateAssets.splice(0)) {
      crates.remove(a.root)
      a.dispose()
    }
    const p = landingPlaces(v.zones[v.landing.zone]!)
    v.crates.forEach((c, i) => {
      const a = islandPiece('crate', far ? {} : { name: c.name })
      a.setPose('closed', 0)
      const at = p.crate(i)
      a.root.position.set(at.x, 0.036, at.z)
      crates.add(a.root)
      crateAssets.push(a)
    })
  }

  /** A crate opening where its pen now stands (art: "move the crate into the pen, play open from 0 to 0.6 s and remove it"). */
  const opening: { asset: AssetInstance; t: number }[] = []
  const knownPens = new Set<string>()
  let seenPens = false
  const syncOpening = (v: RulesView, seconds: number): void => {
    for (const z of v.zones) z.pens.forEach((p, i) => {
      const k = `${z.zone}:${i}`
      if (knownPens.has(k)) return
      knownPens.add(k)
      if (!seenPens) return
      const at = penPlace(z, z.zone === v.landing.zone, i)
      const a = islandPiece('crate', { name: p.name })
      a.setPose('open', 0)
      a.root.position.set(at.x, 1.1, at.z)
      a.root.scale.multiplyScalar(ISLAND_LOOK.openingScale)
      root.add(a.root)
      opening.push({ asset: a, t: 0 })
    })
    seenPens = true
    if (opening.length > 0) dirty = true
    for (let i = opening.length - 1; i >= 0; i--) {
      const o = opening[i]!
      o.t += seconds
      o.asset.setPose('open', o.t)
      if (o.t < o.asset.clipLength('open')) continue
      root.remove(o.asset.root)
      o.asset.dispose()
      opening.splice(i, 1)
    }
  }

  const px = new Uint8Array(4)
  const waitOut = (): void => {
    const gl = stage.renderer.getContext()
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
  }

  let clock = 0
  let still = 0
  let built = 0
  return {
    look: place,
    frame(view, seconds, timed = false) {
      clock += seconds
      const far = half > ISLAND_LOOK.farHalf
      // Close, only the zones round the one in the view's middle are built (art: "cull whole offscreen zones").
      const mid = isoGroundAt(camera, innerWidth, innerHeight, innerWidth / 2, innerHeight / 2)
      const mx = mid ? Math.floor(mid.x / ZONE_W) : 0
      const my = mid ? Math.floor(mid.z / ZONE_D) : 0
      const r = ISLAND_LOOK.closeReach
      const near = (z: ZoneView): boolean => Math.abs(z.x - mx) <= r && Math.abs(z.y - my) <= r
      const key = `${far}:${far ? '' : `${mx},${my}`}`
      const b0 = performance.now()
      if (view !== lastView || key !== lastWhere) {
        lastView = view
        lastWhere = key
        const placed = piecesOf(view, far, near)
        const placedKey = placed.map(sourceKey).join('|')
        if (placedKey !== worldKey) {
          worldKey = placedKey
          rebuild(placed, far)
        }
        syncMovers()
      }
      syncCrates(view, far)
      syncOpening(view, seconds)
      walk(seconds)
      built = performance.now() - b0
      still += seconds
      const sea = ISLAND_LOOK.seaRedrawSeconds
      if (!dirty && !(sea > 0 && still >= sea)) return false
      dirty = false
      still = 0
      stock.setLights({ sun: [...ISLAND_LOOK.sun], time: clock })
      const d0 = performance.now()
      stage.render()
      if (timed) waitOut()
      drawnAt = performance.now()
      drawMs = drawnAt - d0
      return true
    },
    outView(aspect) {
      const v = fit(ISLAND_BOUNDS, aspect, ISLAND_LOOK.outMargin)
      // Lifted a little under the top bar: the view's middle moves down the ground, toward the camera's foot.
      return { centre: { x: v.centre.x - ISLAND_LOOK.outLift * v.half, z: v.centre.z - ISLAND_LOOK.outLift * v.half }, half: v.half }
    },
    inView: (zx, zy, aspect) => fit(zoneBounds(zx, zy), aspect, ISLAND_LOOK.inMargin),
    toScreen: (x, z, y = 0) => isoScreenAt(camera, innerWidth, innerHeight, x, z, y),
    groundAt: (px, py) => isoGroundAt(camera, innerWidth, innerHeight, px, py),
    cost(n, without) {
      const hidden: Object3D[] = []
      if (without === 'shadow' && shadow) hidden.push(shadow.mesh)
      for (const o of hidden) o.visible = false
      const t0 = performance.now()
      for (let i = 0; i < n; i++) {
        stage.render()
        waitOut()
      }
      const ms = (performance.now() - t0) / n
      for (const o of hidden) o.visible = true
      dirty = true
      return { ms, triangles: stage.renderer.info.render.triangles, calls: stage.renderer.info.render.calls }
    },
    buildMs: () => built,
    dispose() {
      moverBatch?.dispose()
      for (const a of [...sources.values(), ...moving.values(), ...crateAssets, ...opening.map((o) => o.asset)]) a.dispose()
      batch?.dispose()
      shadow?.dispose()
      stage.scene.remove(root)
      stage.scene.background = background
      stage.renderer.shadowMap.enabled = shadows
      stage.useCamera(null)
    },
  }
}
