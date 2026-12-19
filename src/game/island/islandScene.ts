/**
 * The island in three.js, in the game's fixed dimetric view (R38's angle, gfx/rigs/iso.ts): art/island's pieces
 * (src/assets/looks/brochure/island, loaded with this screen and nowhere else) placed as its brochure.md says: the sea and
 * its coast, the 8 by 6 zones' ground, the town, the landing (the airstrip, the plane, the control room, the resorts), the
 * zoo's crates by the plane and the pens opened in our zones. Drawn only: every number it is given is the core's.
 * Zoomed out it frames the whole island in the pieces' map cuts; zoomed in, one zone in their close cuts.
 *
 * On a machine without a graphics card a whole picture of art's island costs 100 to 800 ms, so the picture is kept and
 * mended, never drawn whole for a small change. It is drawn into a target of the canvas's size and put on the canvas
 * only when it holds something new. A change (a pen, a crate, a resort) redraws only the screen's rectangle round what
 * changed, so it shows in the frame of the click. Each zone is its own patch of pieces with its own shadows, rebuilt
 * only when the zone changes, so the redraw passes over the zones it does not touch. A new view (a zoom) is drawn in
 * strips over several frames while the old picture is scaled into place on the canvas (an orthographic view's zoom
 * is a scale and a shift of the picture), and swapped when whole.
 */
import {
  Box3, Color, Group, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, SRGBColorSpace, Scene,
  ShaderMaterial, Vector2, Vector3, WebGLRenderTarget, type Object3D,
} from 'three'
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
   * Mends the picture for `look` `seconds` after the last frame, and puts it on the canvas when it holds something new;
   * true when it did. While `timed`, the frame's drawing is waited out (a pixel read back), so the time after it is when
   * the picture is there.
   */
  frame(look: IslandLook, seconds: number, timed?: boolean): boolean
  /** The camera's view that shows the whole island, or one zone, on a window `aspect` wide for its height. */
  outView(aspect: number): IslandView
  inView(zx: number, zy: number, aspect: number): IslandView
  toScreen(x: number, z: number, y?: number): { x: number; y: number }
  groundAt(px: number, py: number): Vec2 | null
  /**
   * What drawing the whole picture costs where it stands: `n` pictures drawn back to back, each waited out (a pixel read
   * back), in milliseconds a picture, with the last one's triangles and draw calls; `without` leaves the shadows out.
   */
  cost(n: number, without?: 'shadow'): { ms: number; triangles: number; calls: number }
  dispose(): void
}

const L = ISLAND_LOOK.landing
const R = ISLAND_LOOK.redraw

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

/** A screen rectangle in CSS pixels. */
interface Rect { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number }
const area = (r: Rect): number => Math.max(0, r.x1 - r.x0) * Math.max(0, r.y1 - r.y0)
const union = (a: Rect, b: Rect): Rect => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) })
const meets = (a: Rect, b: Rect): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1

/** A zone's pieces in one cut, batched, with their shadows, and the world box they and their shadows fill. */
interface Patch {
  readonly id: string
  readonly key: string
  readonly placed: readonly Placed[]
  readonly assets: ReadonlyMap<string, AssetInstance>
  readonly root: Group
  readonly box: Box3
  dispose(): void
}

/** The world box `o` fills, with room for the shadow its top casts on the ground (art's sun is low in the west). */
function boxWithShadow(box: Box3): Box3 {
  const reach = Math.max(0, box.max.y) * R.shadowReach
  return box.clone().expandByVector(new Vector3(reach, 0, reach))
}

export function createIslandScene(stage: Stage): IslandScene {
  const { renderer } = stage
  const canvas = renderer.domElement
  const root = new Group()
  stage.scene.add(root)
  const background = stage.scene.background
  // The sea's colour as the canvas shows it: the picture's target is drawn as the canvas is (sRGB out, see below).
  stage.scene.background = new Color(ISLAND_LOOK.sea)
  const shadows = renderer.shadowMap.enabled
  renderer.shadowMap.enabled = false
  const camera: OrthographicCamera = createIsoCamera()
  camera.far = 20000
  const pictureCam: OrthographicCamera = createIsoCamera()
  pictureCam.far = 20000
  stage.useCamera(camera)
  const stock = lookStock('builder')
  stock.setLights({ sun: [...ISLAND_LOOK.sun], time: 0 })

  // The camera's offset from the point it looks at: the iso rig's own angle, pulled back past the sea's rim.
  const probe = isoPictureCamera({ min: { x: 0, z: 0 }, max: { x: 2, z: 2 } }, 1)
  const back = new Vector3().subVectors(probe.position, new Vector3(1, 0, 1)).setLength(8000)
  const stand = (cam: OrthographicCamera, v: IslandView): void => {
    const aspect = innerWidth / innerHeight
    cam.left = -v.half * aspect
    cam.right = v.half * aspect
    cam.top = v.half
    cam.bottom = -v.half
    cam.position.set(v.centre.x + back.x, back.y, v.centre.z + back.z)
    cam.up.set(0, 1, 0)
    cam.lookAt(v.centre.x, 0, v.centre.z)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  const sameView = (a: IslandView, b: IslandView): boolean =>
    Math.abs(a.centre.x - b.centre.x) < 1e-3 && Math.abs(a.centre.z - b.centre.z) < 1e-3 && Math.abs(a.half - b.half) < 1e-4
  let view: IslandView = { centre: { x: 0, z: 0 }, half: 1 }
  let settled: IslandView = view
  const fit = (b: Bounds, aspect: number, margin: number): IslandView => ({
    centre: { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 },
    half: isoPictureCamera(b, aspect, margin).top,
  })

  // ---------------------------------------------------------------- the picture and the canvas

  // Three draws a target flagged as standing in for the screen exactly as it draws the canvas (sRGB out, the same tone),
  // and keeps its bytes as written; art's day ink writes its colours as the canvas shows them, so both agree.
  const size = new Vector2()
  const target = new WebGLRenderTarget(1, 1, { samples: location.search.includes('nosamples') ? 0 : 4, depthBuffer: true, stencilBuffer: true })
  target.texture.colorSpace = SRGBColorSpace
  if (location.search.includes('noresolve')) {
    target.resolveDepthBuffer = false
    target.resolveStencilBuffer = false
  }
  target.texture.minFilter = target.texture.magFilter = NearestFilter
  ;(target as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true
  const copy = new ShaderMaterial({
    uniforms: { picture: { value: target.texture } },
    vertexShader: 'varying vec2 at; void main(){ at=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: 'uniform sampler2D picture; varying vec2 at; void main(){ gl_FragColor=texture2D(picture,at); }',
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  })
  const copyScene = new Scene()
  const copyQuad = new Mesh(new PlaneGeometry(2, 2), copy)
  copyQuad.frustumCulled = false
  copyScene.add(copyQuad)
  const copyCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const transform = canvas.style.transform
  const origin = canvas.style.transformOrigin
  canvas.style.transformOrigin = '0 0'

  /** The view the picture holds (or is being drawn at), and the view the canvas last showed. */
  let drawn: IslandView | null = null
  let shown: IslandView | null = null
  /** Rectangles of the picture still to draw, at `drawn`, in CSS pixels; whether it changed since the canvas showed it. */
  let queue: Rect[] = []
  let fresh = false
  const screen = (): Rect => ({ x0: 0, y0: 0, x1: innerWidth, y1: innerHeight })
  const strips = (): Rect[] => {
    const n = drawn && drawn.half > ISLAND_LOOK.farHalf ? R.stripsFar : R.stripsClose
    return Array.from({ length: n }, (_, i) => ({ x0: 0, y0: (innerHeight * i) / n, x1: innerWidth, y1: (innerHeight * (i + 1)) / n }))
  }

  /** A world box on the picture's screen, in CSS pixels. */
  const corner = new Vector3()
  const rectOf = (box: Box3, cam: OrthographicCamera = pictureCam): Rect => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(cam)
      const x = ((corner.x + 1) / 2) * innerWidth
      const y = ((1 - corner.y) / 2) * innerHeight
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
    }
    return { x0: Math.floor(x0) - R.padPx, y0: Math.floor(y0) - R.padPx, x1: Math.ceil(x1) + R.padPx, y1: Math.ceil(y1) + R.padPx }
  }
  const mend = (box: Box3): void => {
    if (!drawn) return
    const r = rectOf(boxWithShadow(box))
    if (meets(r, screen())) queue.push(r)
  }

  // ---------------------------------------------------------------- the patches

  const patches = new Map<string, Patch>()
  const patchIdOf = (zone: number | 'sea', far: boolean): string => `${zone}|${far ? 'far' : 'close'}`
  const boxOfAsset = (a: AssetInstance): Box3 => new Box3().setFromObject(a.root)
  const makeAsset = (p: Placed): AssetInstance => {
    const asset = islandPiece(p.name, p.variant)
    if (p.name === 'animal') asset.setPose('idle', 0)
    asset.root.position.set(p.x, p.y, p.z)
    asset.root.rotation.y = p.turn
    if (p.scale !== 1) asset.root.scale.multiplyScalar(p.scale)
    asset.root.updateMatrixWorld(true)
    return asset
  }
  /** The ground a change of its clearings touches: each clearing that came or went, with room for the trees' shadows. */
  const clearingsMoved = (a: Placed, b: Placed): Box3[] => {
    const key = (r: Reserve) => r.join(',')
    const ka = new Set((a.variant.clear ?? []).map(key))
    const kb = new Set((b.variant.clear ?? []).map(key))
    const moved = [...(a.variant.clear ?? []).filter((r) => !kb.has(key(r))), ...(b.variant.clear ?? []).filter((r) => !ka.has(key(r)))]
    const c = { x: a.x, z: a.z }
    return moved.map(([x, z, w, d]) => new Box3(
      new Vector3(c.x + x - w / 2 - R.clearingMargin, 0, c.z + z - d / 2 - R.clearingMargin),
      new Vector3(c.x + x + w / 2 + R.clearingMargin, R.treeTop, c.z + z + d / 2 + R.clearingMargin),
    ))
  }

  /** Builds or mends a patch to hold `placed`, reusing every piece it already had; the picture is mended where it changed. */
  const putPatch = (id: string, placed: readonly Placed[]): void => {
    const key = placed.map(sourceKey).join('|')
    const old = patches.get(id)
    if (old?.key === key) return
    const assets = new Map<string, AssetInstance>()
    const changed: Box3[] = []
    const oldGround = old?.placed.find((p) => p.name === 'ground')
    for (const p of placed) {
      const k = sourceKey(p)
      const had = old?.assets.get(k)
      const asset = had ?? makeAsset(p)
      assets.set(k, asset)
      if (had || !old) continue
      if (p.name === 'ground' && oldGround && oldGround.variant.terrain === p.variant.terrain) changed.push(...clearingsMoved(oldGround, p))
      else changed.push(boxOfAsset(asset))
    }
    if (old) {
      for (const [k, a] of old.assets) {
        if (assets.has(k)) continue
        if (!k.startsWith('ground')) changed.push(boxOfAsset(a))
        a.dispose()
      }
      root.remove(old.root)
      old.dispose()
      patches.delete(id)
    }
    const group = new Group()
    const batch = batchCopies(placed.map((p) => ({ key: `${p.name}${JSON.stringify(p.variant)}`, asset: assets.get(sourceKey(p))! })))
    const shadow = shadowPass([batch.root])
    group.add(batch.root, shadow.mesh)
    root.add(group)
    group.updateMatrixWorld(true)
    const box = new Box3().setFromObject(batch.root)
    patches.set(id, {
      id, key, placed, assets, root: group, box: boxWithShadow(box),
      dispose() {
        batch.dispose()
        shadow.dispose()
      },
    })
    if (patchesShown.has(id)) for (const b of changed) mend(b)
  }

  /** The patches the picture at `drawn` is made of: the sea and every zone in the view, in its cut. */
  let patchesShown = new Set<string>()
  const patchesFor = (v: IslandView, look: IslandLook): { id: string; zone: ZoneLook | null }[] => {
    const far = v.half > ISLAND_LOOK.farHalf
    const out: { id: string; zone: ZoneLook | null }[] = [{ id: patchIdOf('sea', far), zone: null }]
    stand(scratchCam, v)
    for (const z of look.zones) {
      if (far) {
        out.push({ id: patchIdOf(z.zone, true), zone: z })
        continue
      }
      const b = zoneBounds(z.x, z.y)
      const box = new Box3(new Vector3(b.min.x, 0, b.min.z), new Vector3(b.max.x, R.treeTop, b.max.z))
      const r = rectOf(boxWithShadow(box), scratchCam)
      if (meets(r, screen())) out.push({ id: patchIdOf(z.zone, false), zone: z })
    }
    return out
  }
  const scratchCam = createIsoCamera()
  scratchCam.far = 20000
  const seaPieces = (far: boolean): Placed[] => [{ name: 'sea', variant: { far }, x: ISLAND_BOUNDS.max.x / 2, y: -0.04, z: ISLAND_BOUNDS.max.z / 2, turn: 0, scale: 1 }]
  let syncedLook: IslandLook | null = null
  let syncedView: IslandView | null = null
  const syncPatches = (look: IslandLook): void => {
    if (!drawn || (look === syncedLook && syncedView === drawn)) return
    syncedLook = look
    syncedView = drawn
    const want = patchesFor(drawn, look)
    patchesShown = new Set(want.map((w) => w.id))
    const far = drawn.half > ISLAND_LOOK.farHalf
    for (const w of want) putPatch(w.id, w.zone ? zonePieces(w.zone, look, far) : seaPieces(far))
    // Every zone's other patches are kept up to date too, so a zoom back to them is drawn from pieces already made.
    for (const [id, p] of patches) {
      if (patchesShown.has(id)) continue
      const [zone, cut] = id.split('|')
      if (zone === 'sea') continue
      const z = look.zones[Number(zone)]!
      const placed = zonePieces(z, look, cut === 'far')
      if (placed.map(sourceKey).join('|') !== p.key) {
        root.remove(p.root)
        for (const a of p.assets.values()) a.dispose()
        p.dispose()
        patches.delete(id)
      }
    }
  }
  /** While nothing else is to do, one zone's close patch is made ahead of a zoom, and drawn once so the card holds it. */
  const warmTarget = new WebGLRenderTarget(1, 1)
  // Drawn as the picture is, so the programs it makes are the picture's own.
  warmTarget.texture.colorSpace = SRGBColorSpace
  ;(warmTarget as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true
  const ahead = (look: IslandLook): boolean => {
    const order = [...look.zones].sort((a, b) => {
      const l = look.zones[look.landing]!
      return Math.hypot(a.x - l.x, a.y - l.y) - Math.hypot(b.x - l.x, b.y - l.y)
    })
    for (const far of [true, false]) {
      const id = far ? patchIdOf('sea', true) : patchIdOf('sea', false)
      if (!patches.has(id)) return warm(id, seaPieces(far))
    }
    for (const z of order) {
      for (const far of [true, false]) {
        const id = patchIdOf(z.zone, far)
        if (!patches.has(id)) return warm(id, zonePieces(z, look, far))
      }
    }
    return false
  }
  const warmScene = new Scene()
  const warm = (id: string, placed: readonly Placed[]): boolean => {
    putPatch(id, placed)
    if (location.search.includes('nowarm')) return true
    const p = patches.get(id)!
    const cam = createIsoCamera()
    cam.far = 20000
    const c = p.box.getCenter(new Vector3())
    stand(cam, { centre: { x: c.x, z: c.z }, half: Math.max(50, p.box.max.x - p.box.min.x) })
    warmScene.add(p.root)
    renderer.setRenderTarget(warmTarget)
    renderer.render(warmScene, cam)
    renderer.setRenderTarget(null)
    root.add(p.root)
    return true
  }

  // ---------------------------------------------------------------- the crates by the plane, and crates opening

  const crates = new Group()
  root.add(crates)
  let crateKey = ''
  const crateAssets: AssetInstance[] = []
  const syncCrates = (look: IslandLook, far: boolean): void => {
    const key = `${far}:${look.crates.map((c) => c.crate).join(',')}`
    if (key === crateKey) return
    if (location.search.includes('nocrates') && crateKey !== '') { crateKey = key; return }
    crateKey = key
    for (const a of crateAssets.splice(0)) {
      mend(boxOfAsset(a))
      crates.remove(a.root)
      a.dispose()
    }
    const z = look.zones[look.landing]!
    const p = landingPlaces(z)
    look.crates.forEach((c, i) => {
      const a = islandPiece('crate', far ? {} : { name: c.name })
      a.setPose('closed', 0)
      const at = p.crate(i)
      a.root.position.set(at.x, 0.036, at.z)
      crates.add(a.root)
      a.root.updateMatrixWorld(true)
      crateAssets.push(a)
      mend(boxOfAsset(a))
    })
  }

  /** A crate opening where its pen now stands (art: "move the crate into the pen, play open from 0 to 0.6 s and remove it"). */
  const opening: { asset: AssetInstance; t: number; box: Box3 }[] = []
  const knownPens = new Set<string>()
  let seenPens = false
  const syncOpening = (look: IslandLook, seconds: number): void => {
    for (const z of look.zones) {
      z.pens.forEach((p, i) => {
        const k = `${z.zone}:${i}`
        if (knownPens.has(k)) return
        knownPens.add(k)
        if (!seenPens || location.search.includes('noopening')) return
        const at = penPlace(z, z.zone === look.landing, i)
        const a = islandPiece('crate', { name: p.name })
        a.setPose('open', 0)
        a.root.position.set(at.x, 1.1, at.z)
        a.root.scale.multiplyScalar(ISLAND_LOOK.openingScale)
        root.add(a.root)
        a.root.updateMatrixWorld(true)
        // Room for the lid thrown back as it opens.
        const box = boxOfAsset(a).expandByScalar(R.openingRoom)
        opening.push({ asset: a, t: 0, box })
      })
    }
    seenPens = true
    for (let i = opening.length - 1; i >= 0; i--) {
      const o = opening[i]!
      o.t += seconds
      mend(o.box)
      o.asset.setPose('open', Math.min(o.t, o.asset.clipLength('open')))
      if (o.t < o.asset.clipLength('open')) continue
      root.remove(o.asset.root)
      o.asset.dispose()
      opening.splice(i, 1)
    }
  }

  // ---------------------------------------------------------------- drawing

  /** Draws `r` of the picture at `drawn`: only the patches whose box meets it, under a scissor. */
  const draw = (r: Rect): void => {
    const pr = renderer.getPixelRatio()
    const x0 = Math.max(0, Math.floor(r.x0 * pr)), x1 = Math.min(size.x, Math.ceil(r.x1 * pr))
    const y0 = Math.max(0, Math.floor(r.y0 * pr)), y1 = Math.min(size.y, Math.ceil(r.y1 * pr))
    if (x1 <= x0 || y1 <= y0) return
    for (const p of patches.values()) p.root.visible = patchesShown.has(p.id) && meets(rectOf(p.box), r)
    target.scissor.set(x0, size.y - y1, x1 - x0, y1 - y0)
    target.scissorTest = true
    renderer.setRenderTarget(target)
    renderer.render(stage.scene, pictureCam)
    renderer.setRenderTarget(null)
    for (const p of patches.values()) p.root.visible = true
    fresh = true
  }
  const show = (): void => {
    renderer.setRenderTarget(null)
    renderer.render(copyScene, copyCam)
    shown = drawn
    fresh = false
    canvas.style.transform = ''
  }
  /** The canvas's last picture moved and scaled to where the camera now stands (an orthographic zoom is just that). */
  const follow = (): void => {
    if ((window as unknown as { __noFollow?: boolean }).__noFollow) return
    if (!shown || sameView(shown, view)) {
      if (canvas.style.transform) canvas.style.transform = ''
      return
    }
    const k = shown.half / view.half
    const d = isoScreenAt(camera, innerWidth, innerHeight, shown.centre.x, shown.centre.z, 0)
    const tx = d.x - k * (innerWidth / 2)
    const ty = d.y - k * (innerHeight / 2)
    canvas.style.transform = `translate(${tx.toFixed(2)}px,${ty.toFixed(2)}px) scale(${k.toFixed(5)})`
  }

  const px = new Uint8Array(4)
  const waitOut = (): void => {
    const gl = renderer.getContext()
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
  }

  let clock = 0
  let still = 0
  let quiet = 0
  return {
    look(v, s) {
      view = v
      settled = s
      stand(camera, v)
    },
    frame(look, seconds, timed = false) {
      clock += seconds
      renderer.getDrawingBufferSize(size)
      if (target.width !== size.x || target.height !== size.y) {
        target.setSize(size.x, size.y)
        drawn = null
      }
      if (!drawn || !sameView(drawn, settled)) {
        drawn = settled
        stand(pictureCam, drawn)
        queue = strips()
      }
      const far = drawn.half > ISLAND_LOOK.farHalf
      const before = queue.length
      const P = ((window as unknown as { __prof?: Record<string, number> }).__prof ??= {})
      let tp = performance.now()
      const lap = (k: string): void => { const n = performance.now(); P[k] = Math.max(P[k] ?? 0, n - tp); P[k + 'Sum'] = (P[k + 'Sum'] ?? 0) + n - tp; tp = n }
      const nb = patches.size
      syncPatches(look)
      lap('sync')
      P.built = (P.built ?? 0) + patches.size - nb
      syncCrates(look, far)
      syncOpening(look, seconds)
      lap('crates')
      // Art's sea moves with the clock: drawn again whole this often while nothing else is to do (0: never).
      still += seconds
      const sea = ISLAND_LOOK.seaRedrawSeconds
      if (sea > 0 && still >= sea && queue.length === 0) {
        still = 0
        stock.setLights({ sun: [...ISLAND_LOOK.sun], time: clock })
        queue = strips()
      }
      quiet = queue.length === before && queue.length === 0 ? quiet + 1 : 0
      if (queue.length > 0) {
        // As much as one strip's area at a time: a whole new picture spreads over several frames.
        const budget = area(screen()) / (far ? R.stripsFar : R.stripsClose) + 1
        let r = queue.shift()!
        while (queue.length > 0 && area(union(r, queue[0]!)) <= budget) r = union(r, queue.shift()!)
        draw(r)
        lap('draw')
        const tw = performance.now()
        if (timed) waitOut()
        lap('drawWait')
        ;((P as unknown as { log?: string[] }).log ??= []).push(`${Math.round(area(r) / 1000)}k:${Math.round(performance.now() - tw)}:${[...patches.values()].filter((p) => patchesShown.has(p.id) && meets(rectOf(p.box), r)).length}`)
        P.draws = (P.draws ?? 0) + 1
      } else if (quiet > R.quietFrames && !location.search.includes('noahead') && ahead(look)) { quiet = 0; lap('ahead'); P.aheads = (P.aheads ?? 0) + 1 }
      let showed = false
      if (queue.length === 0 && fresh && sameView(drawn, view)) {
        show()
        showed = true
      }
      follow()
      lap('show')
      if (showed && timed) waitOut()
      lap('wait')
      return showed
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
      if (without === 'shadow') for (const p of patches.values()) hidden.push(p.root.children[1]!)
      for (const o of hidden) o.visible = false
      const t0 = performance.now()
      for (let i = 0; i < n; i++) {
        draw(screen())
        show()
        waitOut()
      }
      const ms = (performance.now() - t0) / n
      for (const o of hidden) o.visible = true
      return { ms, triangles: renderer.info.render.triangles, calls: renderer.info.render.calls }
    },
    dispose() {
      for (const p of patches.values()) {
        for (const a of p.assets.values()) a.dispose()
        p.dispose()
      }
      for (const a of [...crateAssets, ...opening.map((o) => o.asset)]) a.dispose()
      target.dispose()
      warmTarget.dispose()
      copy.dispose()
      copyQuad.geometry.dispose()
      stage.scene.remove(root)
      stage.scene.background = background
      renderer.shadowMap.enabled = shadows
      canvas.style.transform = transform
      canvas.style.transformOrigin = origin
      stage.useCamera(null)
    },
  }
}
