/**
 * The island in three.js, in the game's fixed dimetric view (R38's angle, gfx/rigs/iso.ts): art/island's pieces
 * (src/assets/looks/brochure/island, loaded with this screen and nowhere else) placed as its brochure.md says: the sea and
 * its coast, the 8 by 6 zones' ground, the town, the landing (the airstrip, the plane, the control room, the resorts), the
 * zoo's crates by the plane and the pens opened in our zones. Drawn only: every number it is given is the core's.
 * Zoomed out it frames the whole island in the pieces' map cuts; zoomed in, one zone in their close cuts.
 *
 * On a machine without a graphics card a picture of art's island costs 100 to 800 ms, so the canvas is drawn again only
 * when the picture changes (a zone taken changes nothing here: its edge is the page's). A new view (a zoom) is answered
 * at once by the canvas's last picture scaled into place as the view glides (an orthographic view's zoom is a scale and
 * a shift of the picture), and drawn when the glide ends. Zoomed in, art's stencil shadows are left out: they were 530
 * of a 779 ms close frame on w2 (round one) and 265 of 364 at rest. The pieces stay in one batch for the whole view:
 * per-zone batches made ahead were tried and drew a new view in 4 to 27 s on w2 against 0.9 to 1.8 s for one batch.
 */
import { Color, Group, Vector3, type Object3D, type OrthographicCamera } from 'three'
import { batchCopies, lookStock, shadowPass } from '../../assets/looks/brochure/index.ts'
import { islandPiece, penSide, zoneCentre, type IslandPiece, type IslandVariant, type Reserve, type Terrain } from '../../assets/looks/brochure/island/index.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { ISLAND_MAP } from '../../core/data/island.ts'
import { ISLAND_LOOK } from '../../core/data/islandLook.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import type { Bounds, Vec2 } from '../../core/geom/vec2.ts'
import { createIsoCamera, isoGroundAt, isoPictureCamera, isoScreenAt } from '../../gfx/rigs/iso.ts'
import type { Stage } from '../../gfx/stage.ts'

/** A zone's size in metres: 15 by 10 cells (07 rule 1). */
export const ZONE_W = ISLAND_MAP.zoneCells.w * M
export const ZONE_D = ISLAND_MAP.zoneCells.h * M
export const ISLAND_BOUNDS: Bounds = { min: { x: 0, z: 0 }, max: { x: ISLAND_MAP.w * ZONE_W, z: ISLAND_MAP.h * ZONE_D } }

export const zoneBounds = (zx: number, zy: number): Bounds => ({ min: { x: zx * ZONE_W, z: zy * ZONE_D }, max: { x: (zx + 1) * ZONE_W, z: (zy + 1) * ZONE_D } })
/** A point of a zone, in local metres from its middle, as world metres (art's placements are all local). */
export const inZone = (zx: number, zy: number, x: number, z: number): Vec2 => {
  const c = zoneCentre(zx, zy)
  return { x: c.x + x, z: c.z + z }
}

/** What the camera shows: the ground point at the view's middle and half its height in metres. */
export interface IslandView { readonly centre: Vec2; readonly half: number }

/** One zone as the scene draws it: what stands on it. Every count is the core's (islandView). */
export interface ZoneLook {
  readonly zone: number
  readonly x: number
  readonly y: number
  readonly terrain: Terrain
  readonly town: boolean
  readonly resorts: number
  /** Its pens in the order they were dropped. */
  readonly pens: readonly { readonly species: SpeciesId; readonly name: string }[]
}

/** The island as the scene draws it. */
export interface IslandLook {
  readonly zones: readonly ZoneLook[]
  readonly landing: number
  readonly bedsFull: boolean
  /** The crates still by the plane, in order. */
  readonly crates: readonly { readonly crate: number; readonly name: string }[]
}

export interface IslandScene {
  /** Stands the camera at `view` (what toScreen and groundAt read from then on); `settled` is where a glide ends, drawn ahead. */
  look(view: IslandView, settled: IslandView): void
  /**
   * Draws the picture for `look` `seconds` after the last frame when it changed; true when it did. Its drawing is waited
   * out (a pixel read back), so the time after it is when the picture is there.
   */
  frame(look: IslandLook, seconds: number): boolean
  /** What the last frame did, for the latency tool: each step and its milliseconds. */
  readonly work: Readonly<Record<string, number>>
  /** The camera's view that shows the whole island, or one zone, on a window `aspect` wide for its height. */
  outView(aspect: number): IslandView
  inView(zx: number, zy: number, aspect: number): IslandView
  toScreen(x: number, z: number, y?: number): { x: number; y: number }
  groundAt(px: number, py: number): Vec2 | null
  /**
   * What drawing the picture costs where it stands: `n` pictures drawn back to back, each waited out (a pixel read back),
   * in milliseconds a picture, with the last one's triangles and draw calls; `without` leaves the shadows out.
   */
  cost(n: number, without?: 'shadow'): { ms: number; triangles: number; calls: number }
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
const sourceKey = (p: Placed): string => `${p.name}${JSON.stringify(p.variant)}@${p.x},${p.z},${p.y},${p.turn},${p.scale}`

/** What a zone holds, as pieces in its cut. */
function zonePieces(z: ZoneLook, look: IslandLook, far: boolean): Placed[] {
  const out: Placed[] = []
  const c = zoneCentre(z.x, z.y)
  const clear: Reserve[] = []
  const local = (name: IslandPiece, variant: IslandVariant, x: number, zz: number, y = 0.036, turn = 0, scale = 1): void =>
    void out.push({ name, variant: { far, ...variant }, x: c.x + x, z: c.z + zz, y, turn, scale })
  const landing = z.zone === look.landing
  if (z.town) {
    clear.push([0, 0, ISLAND_LOOK.townClear[0], ISLAND_LOOK.townClear[1]])
    local('town', {}, 0, 0)
  }
  if (landing) {
    clear.push(...L.clear)
    local('airstrip', {}, L.strip.x, L.strip.z)
    local('control', {}, L.control.x, L.control.z)
    local('plane', {}, L.plane.x, L.plane.z, L.plane.lift, L.plane.turn)
    const rows = Math.ceil(look.crates.length / L.crates.perRow)
    const rowMid = L.crates.x + ((L.crates.perRow - 1) * L.crates.step) / 2
    for (let r = 1; r < rows; r++) clear.push([rowMid, L.crates.z + r * L.crates.rowStep, L.crates.perRow * L.crates.step, L.crates.rowStep])
  }
  for (let i = 0; i < z.resorts; i++) {
    const [x, zz] = resortLocal(landing, i)
    clear.push([x, zz, ISLAND_LOOK.resortClear[0], ISLAND_LOOK.resortClear[1]])
    local('resort', { full: look.bedsFull }, x, zz)
  }
  const s = ISLAND_LOOK.penScale
  z.pens.forEach((p, i) => {
    const [x, zz] = penLocal(landing, i)
    const n = penSide(p.species) * s
    clear.push([x, zz + 4 * s, n + 3 * s + ISLAND_LOOK.penClearMargin, n + 12 * s + ISLAND_LOOK.penClearMargin])
    local('pen', { species: p.species, terrain: z.terrain }, x, zz, 0.32, 0, s)
    local('animal', { species: p.species }, x, zz + 0.16 * n, 0.36, -1, s)
  })
  local('ground', { terrain: z.terrain, zone: z.zone, clear }, 0, 0, 0)
  return out
}

export function createIslandScene(stage: Stage): IslandScene {
  const { renderer } = stage
  const canvas = renderer.domElement
  const root = new Group()
  stage.scene.add(root)
  const background = stage.scene.background
  stage.scene.background = new Color(ISLAND_LOOK.sea)
  const shadows = renderer.shadowMap.enabled
  renderer.shadowMap.enabled = false
  const camera: OrthographicCamera = createIsoCamera()
  camera.far = 20000
  stage.useCamera(camera)
  const stock = lookStock('builder')

  // The camera's offset from the point it looks at: the iso rig's own angle, pulled back past the sea's rim.
  const probe = isoPictureCamera({ min: { x: 0, z: 0 }, max: { x: 2, z: 2 } }, 1)
  const back = new Vector3().subVectors(probe.position, new Vector3(1, 0, 1)).setLength(8000)
  const stand = (v: IslandView): void => {
    const aspect = innerWidth / innerHeight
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
  const sameView = (a: IslandView, b: IslandView): boolean =>
    Math.abs(a.centre.x - b.centre.x) < 1e-3 && Math.abs(a.centre.z - b.centre.z) < 1e-3 && Math.abs(a.half - b.half) < 1e-4
  let view: IslandView = { centre: { x: 0, z: 0 }, half: 1 }
  let settled: IslandView = view
  const fit = (b: Bounds, aspect: number, margin: number): IslandView => ({
    centre: { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 },
    half: isoPictureCamera(b, aspect, margin).top,
  })

  // The pieces are made once each and kept while the island holds them (art: "Keep the sources"); one batch draws them.
  const sources = new Map<string, AssetInstance>()
  let batch: { root: Group; dispose(): void } | null = null
  let shadow: { mesh: Object3D; dispose(): void } | null = null
  let changed = true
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
      return { key: `${p.name}${JSON.stringify(p.variant)}`, asset }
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
    batch = batchCopies(copies)
    shadow = far || ISLAND_LOOK.closeShadows ? shadowPass([batch.root]) : null
    root.add(batch.root)
    if (shadow) root.add(shadow.mesh)
    changed = true
  }

  /** The zones the view draws: every one zoomed out; zoomed in, those round the one in the view's middle (art: "cull whole offscreen zones"). */
  const seaPieces = (far: boolean): Placed[] => [{ name: 'sea', variant: { far }, x: ISLAND_BOUNDS.max.x / 2, y: -0.04, z: ISLAND_BOUNDS.max.z / 2, turn: 0, scale: 1 }]
  let worldKey = ''
  let lookDone: IslandLook | null = null
  const syncWorld = (look: IslandLook, far: boolean): void => {
    const mid = isoGroundAt(camera, innerWidth, innerHeight, innerWidth / 2, innerHeight / 2)
    const mx = mid ? Math.floor(mid.x / ZONE_W) : 0
    const my = mid ? Math.floor(mid.z / ZONE_D) : 0
    const r = ISLAND_LOOK.closeReach
    const shownZones = look.zones.filter((z) => far || (Math.abs(z.x - mx) <= r && Math.abs(z.y - my) <= r))
    const where = `${far}:${far ? '' : `${mx},${my}`}`
    if (look === lookDone && where === worldKey.split('|')[0]) return
    lookDone = look
    const placed = [...seaPieces(far), ...shownZones.flatMap((z) => zonePieces(z, look, far))]
    const key = `${where}|${placed.map(sourceKey).join('|')}`
    if (key === worldKey) return
    worldKey = key
    rebuild(placed, far)
  }

  // ---------------------------------------------------------------- the crates by the plane, and crates opening

  const crates = new Group()
  root.add(crates)
  let crateKey = ''
  const crateAssets: AssetInstance[] = []
  const syncCrates = (look: IslandLook, far: boolean): void => {
    const key = `${far}:${look.crates.map((c) => c.crate).join(',')}`
    if (key === crateKey) return
    crateKey = key
    changed = true
    for (const a of crateAssets.splice(0)) {
      crates.remove(a.root)
      a.dispose()
    }
    const p = landingPlaces(look.zones[look.landing]!)
    look.crates.forEach((c, i) => {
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
  const syncOpening = (look: IslandLook, seconds: number): void => {
    for (const z of look.zones) {
      z.pens.forEach((p, i) => {
        const k = `${z.zone}:${i}`
        if (knownPens.has(k)) return
        knownPens.add(k)
        if (!seenPens) return
        const at = penPlace(z, z.zone === look.landing, i)
        const a = islandPiece('crate', { name: p.name })
        a.setPose('open', 0)
        a.root.position.set(at.x, 1.1, at.z)
        a.root.scale.multiplyScalar(ISLAND_LOOK.openingScale)
        root.add(a.root)
        opening.push({ asset: a, t: 0 })
      })
    }
    seenPens = true
    for (let i = opening.length - 1; i >= 0; i--) {
      const o = opening[i]!
      o.t += seconds
      changed = true
      o.asset.setPose('open', Math.min(o.t, o.asset.clipLength('open')))
      if (o.t < o.asset.clipLength('open')) continue
      root.remove(o.asset.root)
      o.asset.dispose()
      opening.splice(i, 1)
    }
  }

  // ---------------------------------------------------------------- drawing

  const transform = canvas.style.transform
  const origin = canvas.style.transformOrigin
  canvas.style.transformOrigin = '0 0'
  /** The view the canvas last showed. */
  let shown: IslandView | null = null
  /** The canvas's last picture moved and scaled to where the camera now stands (an orthographic zoom is just that). */
  const follow = (): void => {
    if (location.search.includes('nofollow')) return
    if (!shown || sameView(shown, view)) {
      if (canvas.style.transform) canvas.style.transform = ''
      return
    }
    const k = shown.half / view.half
    const d = isoScreenAt(camera, innerWidth, innerHeight, shown.centre.x, shown.centre.z, 0)
    canvas.style.transform = `translate(${(d.x - k * (innerWidth / 2)).toFixed(2)}px,${(d.y - k * (innerHeight / 2)).toFixed(2)}px) scale(${k.toFixed(5)})`
  }
  const px = new Uint8Array(4)
  const waitOut = (): void => {
    const gl = renderer.getContext()
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
  }
  let size = ''

  let clock = 0
  let still = 0
  const work: Record<string, number> = {}
  return {
    work,
    look(v, s) {
      view = v
      settled = s
      stand(v)
    },
    frame(look, seconds) {
      for (const k of Object.keys(work)) delete work[k]
      let t = performance.now()
      const lap = (k: string): void => {
        const n = performance.now()
        work[k] = (work[k] ?? 0) + n - t
        t = n
      }
      clock += seconds
      // While the view glides, the canvas's last picture is scaled along and nothing is drawn: the glide is the answer.
      const gliding = location.search.includes('glidedraw') ? false : !sameView(view, settled)
      if (!gliding) {
        const far = view.half > ISLAND_LOOK.farHalf
        syncWorld(look, far)
        syncCrates(look, far)
        syncOpening(look, seconds)
        lap('pieces')
      }
      const s = `${innerWidth}x${innerHeight}`
      if (s !== size) {
        size = s
        changed = true
      }
      // Art's sea moves with the clock: drawn again this often while nothing else is (0: never).
      still += seconds
      const sea = ISLAND_LOOK.seaRedrawSeconds
      if (sea > 0 && still >= sea) changed = true
      let drew = false
      if (!gliding && (changed || !shown || !sameView(shown, view))) {
        changed = false
        still = 0
        stock.setLights({ sun: [...ISLAND_LOOK.sun], time: clock })
        renderer.render(stage.scene, camera)
        shown = view
        drew = true
        waitOut()
        lap('draw')
      }
      follow()
      return drew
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
      const hidden = without === 'shadow' && shadow ? [shadow.mesh] : []
      for (const o of hidden) o.visible = false
      const t0 = performance.now()
      for (let i = 0; i < n; i++) {
        renderer.render(stage.scene, camera)
        waitOut()
      }
      const ms = (performance.now() - t0) / n
      for (const o of hidden) o.visible = true
      changed = true
      return { ms, triangles: renderer.info.render.triangles, calls: renderer.info.render.calls }
    },
    dispose() {
      for (const a of [...sources.values(), ...crateAssets, ...opening.map((o) => o.asset)]) a.dispose()
      batch?.dispose()
      shadow?.dispose()
      stage.scene.remove(root)
      stage.scene.background = background
      renderer.shadowMap.enabled = shadows
      canvas.style.transform = transform
      canvas.style.transformOrigin = origin
      stage.useCamera(null)
    },
  }
}
