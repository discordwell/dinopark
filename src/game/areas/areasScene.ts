/**
 * The whole island in one world, from the sea to a guest's hat (R251): one camera that glides between the view of all
 * nine areas and the ground of one. The area in view is drawn whole (areaStage.ts) at the world's origin; each other
 * area of ours, or for sale, is a picture of itself taken by the same camera's angle and laid where it stands, taken
 * again when it changes; the island's shore, woods, roads and town are one mesh drawn once.
 */
import { createUnderground, tunnelsOf } from '../builder/underground.ts'
import { quietPens, type Hangs } from '../bar/boards.ts'
import { boardHangs } from '../builder/fbScene.ts'
import { boardsOnPage, type DrawnBoard } from '../builder/boards.ts'
import {
  Color, DoubleSide, Group, HemisphereLight, LinearFilter, LinearMipmapLinearFilter, Mesh, OrthographicCamera as OrthoLens, PlaneGeometry, Raycaster, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget,
  type Light, type Object3D, type OrthographicCamera, type PerspectiveCamera,
} from 'three'
import { coatInk, lookStock, shadowPass, type Coat, type Often, type Sees } from '../../assets/looks/brochure/index.ts'
import { areaPiece } from '../../assets/looks/brochure/areas/hearts.ts'
import { islandBase, shoreOf } from '../../assets/looks/brochure/areas/isle.ts'
import type { Line } from '../../assets/looks/brochure/areas/land.ts'
import { HEARTS, SQUARE_M, areaSpec, type AreaId, type HeartId } from '../../core/data/areas.ts'
import { colOf, rowOf } from '../../core/data/squares.ts'
import { beyondOf } from '../../core/areas/crossings.ts'
import { groundOf } from '../../core/squares/ground.ts'
import { createIsleGround } from './isleGround.ts'
import { createFromHigh, type Alarm } from './fromHigh.ts'
import { drawnRoad, fencesKey, fencesOn, roadsOn, wildKey, wildOn } from './isleLand.ts'
import { PLAN_COLOUR, PLAN_LOOK } from '../../core/data/planLook.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { H, W } from '../../core/frontback/park.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
import { waysOn, zonesOn, type Area, type Crate, type Isle } from '../../core/areas/state.ts'
import type { TownIs } from '../../core/areas/ourTown.ts'
import { roadsShut, type LitterNow } from '../../core/areas/litter.ts'
import type { EntityView } from '../../contract/view.ts'
import { createEntityLayer } from '../render/entities.ts'
import { createTown } from './ourTown.ts'
import { createRoadside } from './roadside.ts'
import { createIsoCamera, isoGroundAt, isoPictureCamera, isoScreenAt } from '../../gfx/rigs/iso.ts'
import type { Stage } from '../../gfx/stage.ts'
import { byFields } from '../../gfx/form/bySize.ts'
import { canvasBox } from '../../gfx/canvasBox.ts'
import { createSight, type Spot } from '../../gfx/sight.ts'
import { createDayGrounds, shapeOf } from '../builder/dayGround.ts'
import { windAt } from '../builder/flutter.ts'
import { drawWindow, type InAir } from '../builder/lived.ts'
import { createAround } from './around.ts'
import type { Beside } from './beside.ts'
import { groundSeen } from './newLand.ts'
import type { Light as Light_ } from '../running/dusk.ts'
import { cratesAt, levelIn } from '../../core/areas/night.ts'
import { createAreaStage, type About, type Also, type AreaStage, type Held, type Place, type Thin } from './areaStage.ts'
import { evenly } from '../../gfx/even/evenly.ts'
import type { FarScene } from './farScene.ts'

export const SITE_M = { w: W * M, d: H * M }
/** Metres of picture kept round a site for what stands up off its far edge. */
const PICTURE_ROOM = 0.09
/** Metres on a side of the fields the island's woods are drawn by. */
const WOODS = 60
/** Nobody of the zone in view is to be seen: from high up it is a drawing. */
const UNSEEN: Sees = () => false
/** Metres a zone's things may stand or hang out over the edge of its squares. */
const OVER_EDGE = 30
/** Half the view's height, metres, from which a zone's fence is a line. */
const FENCE_IS_LINE = 240
/** What moves over the island goes over its drawing from high up (fromHigh.ts), as its gondolas do. */
const OVER_ALL = 8
/** Up to this height, metres, what is in his hand goes down on the ground of the zone in view (areasGame.ts WHOLE_FROM): he sees it as it is. */
const PLACES_TO = 470
/** How many times its own size round what a window shows can be seen in that window. */
const WINDOW = 4
const PICTURE_WIDTH = 1536
const PICTURE_HEIGHT = Math.round(PICTURE_WIDTH / 1.72)

/** Seconds a plane is seen before its wheels touch, and after. */
export const PLANE = { comes: 7, goes: 18 } as const

/** What of an area shapes its ground: its site, and what stands in it that the zoo has not. */
const shapes = new WeakMap<Area, string>()
export const groundShape = (a: Area): string => { let s = shapes.get(a); if (s === undefined) shapes.set(a, (s = shapeNow(a))); return s }
const shapeNow = (a: Area): string => `${shapeOf(a.site)}|${a.resorts.map((r) => `${r.id}:${r.corner}:${r.turn}`).join()}|${a.sky ? `${a.sky.masts.join()}:${a.sky.lookouts.map((l) => l.corner).join()}` : ''}|${a.ride?.join() ?? ''}`

export interface IslandView { readonly x: number; readonly z: number; readonly half: number }

export interface AreasScene {
  /** Stands the camera: a ground point of the island at the window's middle, and half the view's height in metres. */
  look(v: IslandView): void
  frame(s: {
    readonly seconds: number
    readonly areas: readonly AreaReading[]
    readonly active: HeartId
    readonly full: boolean
    readonly skip: number
    readonly held: Held | null
    /** It is held over the zone next door (handZone.ts): where the corner of that one lies from that of the one in view, metres. */
    readonly heldOff?: { readonly x: number; readonly z: number } | null
    /** Something is in the hand: the land lies flat, and that of the zones beside it, for there it goes down as well. */
    readonly level: boolean
    /** His hand is on the ground of a zone: something is in it, a line is being laid or a ride's card is open. Then he sees that ground as it is from near, up to the height it is used from. */
    readonly works?: boolean
    /** Who is out, or may go at any moment: from high up their zone and their pen are marked. */
    readonly alarm?: Alarm | null
    /** Seconds of the first speed since the nearest landing, or before it (below nothing); null: no plane about. */
    readonly plane: number | null
    /** The colours its tail wears, for an animal of his; absent: as it came. */
    readonly tail?: readonly [string, string] | null
    /** Those who fell on a road, and where. */
    readonly fell?: Isle['fell']
    /** What the big night left lying, as it is now. */
    readonly lies?: readonly LitterNow[]
    /** Whoever sits by the roads this evening, and what they have with them (camps.ts), in the island's metres. */
    readonly camps?: readonly EntityView[]
    /** What he has made of the town; null while it is not his. */
    readonly town?: TownIs | null
    /** The hour whose light it is, 0 to 24: the day's but on an evening he has called (core/running/clock.ts lightAt). */
    readonly hour: number
    /** Seconds of the island's life in this frame: nothing while it stands. */
    readonly life: number
    readonly crates: readonly Crate[]
    readonly about: About | null
    /** The zones alive beside it, and who is about in each (beside.ts). */
    readonly beside?: readonly Beside[]
    /** The gondolas over the area in view (areaLine.ts). */
    readonly also: Also | null
    /** Those from zone to zone, which hang in none of them (farScene.ts). */
    readonly far?: FarScene
    /** The arches of an area he can go through on his feet, in its own metres; none where it does not say. */
    readonly arches?: (id: HeartId) => readonly Place[]
    /** Whether he stands before an area on his feet and looks at it: no hill springs up in it then. */
    readonly looksAt?: (id: HeartId) => boolean
    /** Seen from a ride of his, through this lens in the metres of the area in view (R405); 'soon': he waits for it; null: from above. */
    readonly lens?: PerspectiveCamera | 'soon' | null
    /** How dark it is for him there, 0 to 1, and what gives light on the ground, from the corner of the area in view. */
    readonly dark?: number
    /** Boards of the area in view that are not drawn now (bar/boards.ts), in its own metres. */
    readonly quiet?: readonly Hangs[]
    /** "Show tunnels" is on, or something that brings one is in the hand; `hand`: a zone's tunnels as they would be with that set down (builder/underground.ts). */
    readonly tunnels?: { readonly on: boolean; readonly hand: { readonly area: HeartId; readonly all: readonly EntityView[] } | null }
    readonly lamps?: readonly Light_[]
  }): void
  /** After a frame: draws a pen's animal of the area in view once more, close, into a box of the page; or a point of its air, a gondola's cabin. */
  closeUp(of: number | InAir, box: DOMRect): void
  /** Where the world's origin is on the island now: the area in view's corner. What is laid in the scene is laid from it. */
  origin(): { readonly x: number; readonly z: number }
  /** He has gone into this area on his feet, or in a cabin: the origin is on its corner from now on, before anything of the next frame asks where it is. */
  from(id: HeartId): void
  /** The fences round his areas and the arches between them, and what they change with. */
  walls(): { readonly key: string; readonly roots: readonly Object3D[] }
  /** The view that shows the whole island in a window `aspect` wide for its height, and the one that shows an area. */
  /** The whole island beside a card at the window's left that takes `near` of its width. */
  whole(aspect: number, near: number): IslandView
  /** The point itself, or the nearest toward the island's middle that is land: the view is never dragged out to sea. */
  ashore(x: number, z: number): { readonly x: number; readonly z: number }
  /** `squares`: those of its block that are its own, for what is in the middle. */
  over(id: AreaId, aspect: number, left?: number, squares?: readonly number[]): IslandView
  /** Island metres to the page, and back. */
  toScreen(x: number, z: number, y?: number): { x: number; y: number }
  groundAt(px: number, py: number): { x: number; z: number } | null
  /** What is drawn under a place of the page of all that stands in an area: where the line of sight meets it, in its metres, the nearest first. */
  struck(id: HeartId, px: number, py: number): ReturnType<AreaStage['struck']>
  /** Metres the ground is drawn over the lawn at a place of the area in view, in its own metres. */
  up(x: number, z: number): number
  /** The active area's stage: where its animals stand. */
  stageOf(id: HeartId): AreaStage | undefined
  /** An area's signs, in the island's metres and where each is drawn on the page. */
  boards(id: HeartId): readonly DrawnBoard[]
  /** An object drawn in the active area's own metres (the hand's lines and tickets, washes on the ground). */
  readonly over3d: Group
  /** Checks only: what each part of the frame is, by drawing it once more without it. */
  parts(): readonly { readonly part: string; readonly calls: number; readonly triangles: number; /** What it is made of, by name, the most triangles first. */ readonly of: readonly (readonly [string, number])[] }[]
  /** Draw calls and triangles of the last frame, and what the pictures hold, for the account. */
  cost(): { readonly calls: number; readonly triangles: number; readonly pictures: number; readonly pictureMB: number }
  dispose(): void
}

const pictureShader = (): ShaderMaterial => new ShaderMaterial({
  uniforms: { map: { value: null } },
  vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  // The look's shaders write their inks as the screen shows them, and the picture is laid as it was written. Round a zone it is empty, and what is mixed with that at its edge, or in a smaller one of it, is given its own strength back: else each had a dark rim.
  fragmentShader: 'uniform sampler2D map; varying vec2 v; void main() { vec4 c = texture2D(map, v); if (c.a < 0.5) discard; gl_FragColor = vec4(c.rgb / c.a, 1.0); }',
  depthTest: false, depthWrite: false, side: DoubleSide,
})

/** `seed`: the island's, which its night's ground is laid by. */
export function createAreasScene(stage: Stage, seed: number): AreasScene {
  const { renderer, scene } = stage
  const root = new Group(), island = new Group(), over3d = new Group(), underground = createUnderground(stage)
  root.add(island, over3d)
  scene.add(root)
  const lights = scene.children.filter((c): c is Light => (c as Light).isLight === true && c.visible)
  for (const l of lights) l.visible = false
  const sky = new HemisphereLight('#ffffff', '#c4d6e3', Math.PI)
  root.add(sky)
  const fog = scene.fog, background = scene.background, shadowMap = renderer.shadowMap.enabled
  scene.fog = null
  scene.background = new Color('#20b9cc')
  renderer.shadowMap.enabled = false
  const stock = lookStock('builder')
  stock.setLights({ sun: [...PLAN_LOOK.kitSun] })

  const camera: OrthographicCamera = createIsoCamera()
  const ray = new Raycaster()
  camera.near = 1
  camera.far = 24000
  stage.useCamera(camera)
  // The rig's own angle, pulled back past the sea's rim.
  const probe = isoPictureCamera({ min: { x: 0, z: 0 }, max: { x: 2, z: 2 } }, 1)
  const back = new Vector3().subVectors(probe.position, new Vector3(1, 0, 1)).setLength(9000)

  let view: IslandView = { x: 1200, z: 850, half: 1000 }
  let base = { x: 0, z: 0 }
  const place = (): void => {
    const aspect = innerWidth / innerHeight
    camera.left = -view.half * aspect; camera.right = view.half * aspect; camera.top = view.half; camera.bottom = -view.half
    camera.position.set(view.x - base.x + back.x, back.y, view.z - base.z + back.z)
    camera.up.set(0, 1, 0)
    camera.lookAt(view.x - base.x, 0, view.z - base.z)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  // ---------------------------------------------------------------- the island, once for what is ours and for sale
  let made: { key: string; wild: readonly Object3D[]; shade: ReturnType<typeof shadowPass>; dispose(): void } | null = null
  // What stands by its roads, the bridges, and the wreaths of those who fell out there (R394); and the town (R398).
  const roadside = createRoadside(), theTown = createTown(island), wild = groundOf(seed), oneGround = createIsleGround(seed), sea = islandBase()
  const high = createFromHigh(renderer)
  island.add(sea.root, roadside.root, high.root)
  const camping = createEntityLayer(island, { instanced: new Set() })
  /** His areas as they were in the last frame: the same list for as long as each is the same, for all that is kept by it. */
  let his: Pick<Isle, 'areas'> = { areas: [] }
  let walls: { key: string; roots: readonly Object3D[]; /** The fences among them, and those as lines. */ fences: readonly Object3D[]; lines: Group; dispose(): void } | null = null
  const trips = new Map<HeartId, { readonly line: Line; readonly length: number } | null>()
  const layIsland = (areas: readonly Area[]): void => {
    if (his.areas.length !== areas.length || areas.some((a, i) => a !== his.areas[i])) his = { areas }
    const again = roadside.along(waysOn(his), wild), fenced = fencesKey(his)
    if (walls?.key !== fenced) {
      walls?.dispose()
      const up = fencesOn(his)
      for (const o of up) island.add(o.root)
      const afar = fencesOn(his, true), lines = new Group()
      for (const o of afar) lines.add(o.root)
      island.add(lines)
      walls = { key: fenced, roots: up.map((o) => o.root), fences: up.slice(0, afar.length).map((o) => o.root), lines, dispose() { lines.removeFromParent(); for (const o of [...up, ...afar]) { o.root.removeFromParent(); o.dispose() } } }
    }
    const key = wildKey(his)
    if (made?.key === key && !again) return
    made?.dispose()
    const { roads: laid, growth } = wildOn(his, wild)
    island.add(laid.root, growth.root)
    // The look's shadow is cut in the scene's metres: here the island's own, and it goes with the island from then on.
    const at = island.position.clone()
    island.position.set(0, 0, 0)
    const shade = shadowPass([growth.root, roadside.root])
    island.position.copy(at)
    // Of a whole island's woods a few fields are in the picture.
    growth.root.traverse((o) => { if (o instanceof Mesh) byFields(o, WOODS) })
    island.add(shade.mesh)
    made = { key, wild: [laid.root, growth.root, shade.mesh], shade, dispose() { for (const o of [laid, growth]) { o.root.removeFromParent(); o.dispose() } shade.mesh.removeFromParent(); shade.dispose() } }
    trips.clear()
  }

  // ---------------------------------------------------------------- the areas: one whole, the rest their pictures
  const stages = new Map<HeartId, AreaStage>()
  const grounds = createDayGrounds()
  /** He stands before an area and looks at it. */
  let holding: (id: HeartId) => boolean = () => false
  const pictures = new Map<HeartId, { of: unknown; ground: unknown; breeds: unknown; crates: string; full: boolean; mesh: Mesh; target: WebGLRenderTarget }>()
  const studio = new Scene()
  /** A picture's sheet: `rough`, the large plate it is taken on with its edges smoothed; else the plain one it is kept on, with smaller ones of itself for when it is seen from far off: one dot in ten of it was a fence of black and white specks. */
  const sheet = (rough: boolean): WebGLRenderTarget => new WebGLRenderTarget(PICTURE_WIDTH, PICTURE_HEIGHT, { depthBuffer: rough, stencilBuffer: rough, samples: rough ? 4 : 0, minFilter: rough ? LinearFilter : LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: !rough, anisotropy: rough ? 1 : 4 })
  const print = new Scene(), printLens = new OrthoLens(-1, 1, 1, -1, 0, 2)
  const negative = new Mesh(new PlaneGeometry(2, 2), pictureShader())
  print.add(negative)
  printLens.position.z = 1
  /** An area's stage. Only the one in view hangs in the scene: one merely unseen has every object of it placed again each frame, 3 ms of 17 with eight areas. */
  const stageFor = (id: HeartId): AreaStage => {
    let s = stages.get(id)
    if (!s) { s = createAreaStage(id, (a) => grounds.of(id, groundShape(a.area), () => ({ seed, area: a.area }), holding(id), () => ({ site: a.area.site, level: levelIn(a.area) })), () => beyondOf(his, id)); stages.set(id, s) }
    return s
  }
  /** The area as it stands, by the camera's own angle, on a clear ground. */
  const photograph = (a: AreaReading, full: boolean, crates: readonly Crate[]): void => {
    const id = a.area.id, s = stageFor(id), spec = areaSpec(id)
    const lens = isoPictureCamera({ min: { x: 0, z: 0 }, max: { x: SITE_M.w, z: SITE_M.d } }, 1.72, PICTURE_ROOM)
    const wide = lens.right - lens.left, high = lens.top - lens.bottom
    s.draw(a, 0, high / 2, PICTURE_WIDTH / 1.72, { full, skip: -1, held: null, occupied: false, crates, quiet: quietPens(a.area.site, Infinity, []).map(boardHangs) })
    let p = pictures.get(id)
    if (!p) {
      const target = sheet(false)
      const mesh = new Mesh(new PlaneGeometry(wide, high), pictureShader())
      mesh.quaternion.copy(lens.quaternion)
      mesh.position.set(spec.x + SITE_M.w / 2, 0, spec.z + SITE_M.d / 2)
      // Over the island's ground and its woods; of two pictures, the nearer over the farther.
      mesh.renderOrder = 6 + (spec.x + spec.z) / 10000
      island.add(mesh)
      p = { of: null, ground: null, breeds: null, crates: '', full, mesh, target }
      pictures.set(id, p)
    }
    const was = { home: s.root.parent, target: renderer.getRenderTarget(), alpha: renderer.getClearAlpha(), colour: renderer.getClearColor(new Color()) }
    studio.add(s.root)
    // Taken on a plate of its own that is thrown away, and kept as a plain picture on a new sheet: a picture is taken
    // seldom, and the play tool (tools/proof/stepClock.ts) leaves unseen what is drawn again and again into one surface.
    const plate = sheet(true)
    p.target.dispose()
    p.target = sheet(false)
    ;(p.mesh.material as ShaderMaterial).uniforms.map!.value = p.target.texture
    ;(negative.material as ShaderMaterial).uniforms.map!.value = plate.texture
    renderer.setRenderTarget(plate)
    renderer.setClearColor(0x000000, 0)
    renderer.clear()
    renderer.render(studio, lens)
    renderer.setRenderTarget(p.target)
    renderer.clear()
    renderer.render(print, printLens)
    plate.dispose()
    renderer.setRenderTarget(was.target)
    renderer.setClearColor(was.colour, was.alpha)
    if (was.home) was.home.add(s.root)
    else s.root.removeFromParent()
    p.of = a.area
    p.ground = s.ground(a)
    p.breeds = a.breeds
    p.crates = cratesAt(id, crates).map((c) => c.key).join()
    p.full = full
  }

  // ---------------------------------------------------------------- what moves over the island: the plane, the jeeps
  const over = (o: Object3D): void => o.traverse((c) => { c.renderOrder = OVER_ALL })
  let plane = areaPiece('plane'), tailed = ''
  over(plane.root)
  island.add(plane.root)
  /** Its tail painted like the animal the airline wrote about (R395). */
  const paintTail = (tail: readonly [string, string] | null): void => {
    const is = tail?.join() ?? ''
    if (is === tailed) return
    plane.root.removeFromParent()
    plane.dispose()
    plane = areaPiece('plane', tail ? { tail } : {})
    over(plane.root)
    island.add(plane.root)
    tailed = is
  }
  let shut = false
  const jeeps = Array.from({ length: 7 }, () => { const j = areaPiece('jeep'); over(j.root); island.add(j.root); return j })
  let clock = 0, lived = 0
  const lens = createIsoCamera()
  /** What is seen in this picture; and the places that were looked at through another lens after the last one, in the island's metres. */
  const sight = createSight()
  let looked: readonly Spot[] = [], looks: readonly Spot[] = []
  const shore = shoreOf()
  const strip = { x: areaSpec('landing').x + 24, z0: areaSpec('landing').z + 2 * M, z1: areaSpec('landing').z + 16 * M }
  const along = (line: Line, d: number): { x: number; z: number; turn: number } => {
    let left = d
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1]!, [bx, bz] = line[i]!, l = Math.hypot(bx - ax, bz - az)
      if (left <= l || i === line.length - 1) { const k = Math.min(1, left / l); return { x: ax + (bx - ax) * k, z: az + (bz - az) * k, turn: Math.atan2(bx - ax, bz - az) } }
      left -= l
    }
    return { x: 0, z: 0, turn: 0 }
  }
  const lengthOf = (line: Line): number => line.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - line[i - 1]![0], p[1] - line[i - 1]![1]) : 0), 0)
  /** The drive from the landing to an area's halt; null where part of it goes between two zones that touch: there one walks. */
  const tripTo = (id: HeartId): { readonly line: Line; readonly length: number } | null => {
    let t = trips.get(id)
    if (t === undefined) {
      const ways = waysOn(his), way = ways.between('landing', id), shutWays = new Set(ways.roads.filter((r) => r.hidden).flatMap((r) => r.line.slice(1).map((p, i) => `${r.line[i]!.x},${r.line[i]!.z}>${p.x},${p.z}`)))
      const between = way.slice(1).some((p, i) => shutWays.has(`${way[i]!.x},${way[i]!.z}>${p.x},${p.z}`) || shutWays.has(`${p.x},${p.z}>${way[i]!.x},${way[i]!.z}`)), line = drawnRoad(way)
      trips.set(id, (t = between ? null : { line, length: lengthOf(line) }))
    }
    return t
  }
  /** A plane's call: in over the sea, down the strip, a wait, and off again; `t` seconds from its wheels touching. */
  const fly = (t: number | null): void => {
    plane.root.visible = t !== null
    if (t === null) return
    const mid = (strip.z0 + strip.z1) / 2
    let z: number, y: number
    if (t < 0) { const k = -t / PLANE.comes; z = strip.z0 - 1400 * k; y = 260 * k ** 1.4 }
    else if (t < 3) { const k = t / 3; z = strip.z0 + (mid - strip.z0) * (1 - (1 - k) ** 2); y = 0 }
    else if (t < 9) { z = mid; y = 0 }
    else if (t < 13) { const k = (t - 9) / 4; z = mid + (strip.z1 - mid) * k * k; y = 0 }
    else { const k = (t - 13) / (PLANE.goes - 13); z = strip.z1 + 1300 * k * (0.4 + 0.6 * k); y = 300 * k ** 1.5 }
    plane.root.position.set(strip.x, y + 0.2, z)
    plane.root.rotation.set(y > 0 ? (t < 0 ? 0.06 : -0.16) : 0, 0, 0, 'YXZ')
    plane.root.scale.setScalar(Math.max(1, Math.min(2.4, view.half / 320)))
  }
  const drive = (areas: readonly AreaReading[]): void => {
    const goes = areas.flatMap((a) => { const trip = a.area.id !== 'landing' && a.guests > 1 ? tripTo(a.area.id) : null; return trip ? [{ trip, n: a.guests }] : [] })
    const total = goes.reduce((n, g) => n + g.n, 0)
    // What the night left on the roads is not driven through (looked at, 2026-12-27).
    const want = shut ? 0 : Math.min(jeeps.length, Math.ceil(total / 9))
    jeeps.forEach((j, i) => {
      j.root.visible = i < want
      if (i >= want) return
      let pick = ((i + 0.5) / want) * total, to = goes[0]!
      for (const g of goes) { if (pick <= g.n) { to = g; break } pick -= g.n }
      const { trip } = to
      const lap = (2 * trip.length) / 38 + 16, t = (lived + (i * lap) / want * 1.13) % lap, d = t * 38
      const out = d < trip.length, home = d >= trip.length + 8 * 38
      const p = along(trip.line, out ? d : home ? Math.max(0, 2 * trip.length + 8 * 38 - d) : trip.length)
      const turn = out || !home ? p.turn : p.turn + Math.PI
      j.root.position.set(p.x - Math.cos(turn) * 3.6, 0.1, p.z + Math.sin(turn) * 3.6)
      j.root.rotation.y = turn
      j.root.scale.setScalar(Math.max(0.45, Math.min(2.2, view.half / 300)))
    })
  }

  const around = createAround(root)
  let last = { calls: 0, triangles: 0 }
  let shownNow: HeartId | null = null, far: FarScene | null = null
  /** The scene's own corner lies on this area's from now on: whatever hangs in it is moved by as much, and nothing is made anew. */
  const from = (id: HeartId): void => {
    const spec = areaSpec(id)
    base = { x: spec.x, z: spec.z }
    shownNow = id
    oneGround.on(id)
    for (const o of [island, ...(far ? [far.root] : [])]) o.position.set(-base.x, 0, -base.z)
    for (const [k, s] of stages) if (s.root.parent === root) { const at = areaSpec(k); s.root.position.set(at.x - base.x, 0, at.z - base.z) }
  }
  /** The lawn is open over the sunk pens of every area that stands there, the nearest to him first where they are too many. */
  const openLawn = (him: { readonly x: number; readonly z: number }): void => {
    const all = [...stages].flatMap(([id, s]) => {
      const at = areaSpec(id), dx = at.x - base.x, dz = at.z - base.z
      return s.root.parent === root ? s.holes().map((h) => ({ x0: h.x0 + dx, z0: h.z0 + dz, x1: h.x1 + dx, z1: h.z1 + dz, deep: h.deep })) : []
    }), off = (h: (typeof all)[number]): number => Math.hypot((h.x0 + h.x1) / 2 - him.x, (h.z0 + h.z1) / 2 - him.z)
    stock.setHoles(all.sort((a, b) => off(a) - off(b)))
  }
  return {
    look(v) { view = v; place() },
    over3d,
    origin: () => base,
    from,
    walls: () => ({ key: walls?.key ?? '', roots: walls?.roots ?? [] }),
    closeUp(of, box) {
      const st = stages.get(shownNow ?? 'landing'), a = typeof of === 'number' ? st?.animalAt(of) : of
      if (!st || !a || box.width < 8 || box.height < 8) return
      if (typeof of === 'number') st.watch(of)
      // Who stands about there is drawn for this window as well; and in the next picture it is known beforehand.
      const spot = { x: a.x + base.x, z: a.z + base.z, r: 'half' in a ? a.half * WINDOW : (a.long + a.tall) * WINDOW }
      if (!looked.some((s) => Math.hypot(s.x - spot.x, s.z - spot.z) < spot.r / 4)) for (const s of stages.values()) if (s.root.parent === root) s.whole()
      looks = [...looks, spot]
      const hidden = [...st.boards(), over3d, high.root].filter((o) => o.visible)
      for (const o of hidden) o.visible = false
      drawWindow(stage, lens, a, box)
      for (const o of hidden) o.visible = true
    },
    frame({ seconds, areas, active, full, skip, held, heldOff = null, plane: flight, tail, fell, lies, camps = [], town, hour, life, crates, about, beside = [], also, far: lines, arches, looksAt = () => false, level, lens = null, dark = 0, lamps = [], quiet = [], tunnels, alarm = null, works = false }) {
      const seated = lens === 'soon' ? null : lens, alive = new Map(beside.map((b) => [b.id, b]))
      clock += seconds
      paintTail(tail ?? null)
      const shown = areas
      layIsland(shown.map((a) => a.area))
      roadside.fell(fell)
      roadside.lies(lies ?? [])
      camping.sync(camps, seconds)
      shut = roadsShut(lies ?? [], his)
      theTown.set(town ?? null)
      theTown.live(hour, view.half, lived)
      lived += life
      if (lines && far !== lines) { far = lines; root.add(far.root) }
      holding = looksAt
      oneGround.bind(his.areas)
      stock.setLights({ time: clock, wind: 0 })
      // One picture a frame at most: a new one is taken when an area has changed since the last, and the area now in view was left behind. None while he is down there and sees none of them.
      for (const a of seated ? [] : shown) {
        if (a.area.id === active || alive.has(a.area.id)) continue
        const p = pictures.get(a.area.id)
        if (p && p.of === a.area && p.breeds === a.breeds && p.ground === stageFor(a.area.id).ground(a) && (p.full === full || !a.area.resorts.length) && p.crates === cratesAt(a.area.id, crates).map((c) => c.key).join()) continue
        oneGround.on(a.area.id)
        stock.setHoles([])
        photograph(a, full, crates)
        break
      }
      stock.setLights({ wind: seated ? 1 : windAt(view.half) })
      from(active)
      // From high up it is another drawing: over the near one while it comes, and then alone. Not while he looks into the ground, or sets something down on it.
      high.frame({ isle: his, half: view.half, seconds, near: seated !== null || tunnels?.on === true || (works && view.half <= PLACES_TO), ground: wild, roads: roadsOn(his), tin: town?.roofs ? coatInk[town.roofs as Coat] : undefined, key: made?.key ?? '', alarm, time: lived, guests: new Map(shown.map((a) => [a.area.id, a.guests])) })
      const near = high.there < 1
      if (walls) { const far = !seated && view.half > FENCE_IS_LINE; walls.lines.visible = far && near; for (const f of walls.fences) f.visible = !far }
      if (made) for (const o of made.wild) o.visible = near
      theTown.root.visible = near
      for (const [id, p] of pictures) p.mesh.visible = near && !seated && id !== active && !alive.has(id) && shown.some((a) => a.area.id === id)
      around.show(lens, shown.filter((a) => a.area.id !== active), base, { dark, lamps, gently: Boolean(about?.afoot), here: shown.find((a) => a.area.id === active)!.area, alive: new Set(alive.keys()) })
      for (const [id, s] of stages) if (id !== active && !alive.has(id)) s.root.removeFromParent()
      const now = shown.find((a) => a.area.id === active)!
      const st = stageFor(active)
      if (!st.root.parent) root.add(st.root)
      place()
      looked = looks
      looks = []
      sight.look(seated ?? camera, looked.map((s) => ({ ...s, x: s.x - base.x, z: s.z - base.z })))
      /** The same by a zone's own metres. */
      const seesIn = (id: HeartId): Sees => { const at = areaSpec(id), dx = at.x - base.x, dz = at.z - base.z; return (x, z, r) => sight.sees(x + dx, z + dz, r) }
      // What this computer can have of it.
      evenly.at(seated ? 'foot' : 'above')
      const detail = evenly.detail(), eye = seated?.position
      const oftenIn = (id: HeartId): Often | undefined => {
        if (detail.poses === 1) return undefined
        if (!eye) return view.half < detail.far ? undefined : () => detail.poses
        const at = areaSpec(id), dx = at.x - base.x - eye.x, dz = at.z - base.z - eye.z
        return (x, z) => (Math.hypot(x + dx, z + dz) < detail.far ? 1 : detail.poses)
      }
      const thinIn = (id: HeartId): Thin | undefined => {
        if (!eye || !seated || detail.least === 0) return undefined
        const at = areaSpec(id), dx = at.x - base.x - eye.x, dz = at.z - base.z - eye.z, high = innerHeight / (2 * Math.tan((seated.fov * Math.PI) / 360))
        return { least: detail.least, dots: (x, z, r) => high / Math.max(1, Math.hypot(x + dx, z + dz) - r) }
      }
      fly(flight)
      drive(areas)
      st.draw(now, life, view.half, canvasBox(renderer.domElement).height || innerHeight, { full, skip, held, heldOff, occupied: areas.some((a) => a.area.id === 'landing'), crates, about, also, open: true, level, wall: seconds, looks: { x: view.x - base.x, z: view.z - base.z }, quiet, arches: arches?.(active) ?? [], sees: near ? seesIn(active) : UNSEEN, often: oftenIn(active), thin: thinIn(active) })
      // Those beside it, each at its own corner: the ground under all of them is the island's one.
      for (const a of shown) {
        const its = alive.get(a.area.id)
        if (its === undefined || a.area.id === active) continue
        const s = stageFor(a.area.id), at = areaSpec(a.area.id)
        // One whose turn it is not stands as it was drawn last (createTurns); one not here yet is drawn whatever its turn.
        const by = its.at ?? (s.root.parent === root ? null : { life, seconds })
        if (by) s.draw(a, by.life, view.half, canvasBox(renderer.domElement).height || innerHeight, { full, skip: -1, held: null, occupied: seated !== null, crates, about: its.about, also: its.also, open: true, level, wall: by.seconds, looks: { x: view.x - at.x, z: view.z - at.z }, quiet: seated ? [] : quietPens(a.area.site, view.half, []).map(boardHangs), arches: arches?.(a.area.id) ?? [], sees: seesIn(a.area.id), often: oftenIn(a.area.id), thin: thinIn(a.area.id) })
        if (s.root.parent !== root) root.add(s.root)
        s.root.position.set(at.x - base.x, 0, at.z - base.z)
      }
      far?.shades()
      openLawn({ x: view.x - base.x, z: view.z - base.z })
      place()
      // A zone of which nothing can be seen is not gone through for this picture; it stands there all the same for whoever reads its ground or looks through another lens.
      const away = zonesOn(his).flatMap(({ id, squares }) => {
        const s = stages.get(id)
        return s?.root.parent === root && !squares.some((q) => { const x = colOf(q) * SQUARE_M - base.x, z = rowOf(q) * SQUARE_M - base.z; return sight.seesOver(x - OVER_EDGE, z - OVER_EDGE, x + SQUARE_M + OVER_EDGE, z + SQUARE_M + OVER_EDGE) }) ? [s.root] : []
      })
      if (!near) away.push(st.root)
      for (const o of away) o.visible = false
      // Neither on his feet nor in the seat of a ride does one look into the ground.
      if (!tunnels || seated) underground.off()
      else underground.frame(tunnels.on, seconds, () => {
        const near = shown.filter((a) => a.area.id === active || alive.has(a.area.id)).map((a) => stageFor(a.area.id))
        return {
          tunnels: shown.map(({ area: { id, site } }) => ({ id, x: areaSpec(id).x - base.x, z: areaSpec(id).z - base.z, all: tunnels.hand?.area === id ? tunnels.hand.all : tunnelsOf(site) })),
          who: st.goBelow(), full: [...near.flatMap((s) => s.strong()), over3d],
        }
      })
      if (seated) stage.useCamera(seated)
      stage.render()
      if (seated) stage.useCamera(camera)
      for (const o of away) o.visible = true
      last = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }
    },
    whole(aspect, near) {
      const r = shore.reach, n = r.length
      let right = 0, up = 0, left = 0, down = 0
      for (let i = 0; i < n; i++) {
        const t = (2 * Math.PI * i) / n, x = r[i]! * Math.sin(t), z = r[i]! * Math.cos(t)
        const sx = (x - z) * Math.SQRT1_2, sy = -(x + z) * Math.SQRT1_2 * 0.5
        right = Math.max(right, sx); left = Math.min(left, sx); up = Math.max(up, sy); down = Math.min(down, sy)
      }
      const half = Math.max(((right - left) / 2 / (aspect * (1 - near))) * 1.03, ((up - down) / 2) * 1.22)
      const mx = (right + left) / 2 - near * half * aspect, my = (up + down) / 2 + half * 0.05
      // Back from the screen's middle to the ground: right is (1, -1), up is (-1, -1), foreshortened by half.
      return { x: shore.x + mx * Math.SQRT1_2 - my * 2 * Math.SQRT1_2, z: shore.z - mx * Math.SQRT1_2 - my * 2 * Math.SQRT1_2, half }
    },
    ashore(x, z) {
      const r = shore.reach, dx = x - shore.x, dz = z - shore.z, t = Math.atan2(dx, dz) / (2 * Math.PI)
      const k = Math.min(1, r[Math.round((t < 0 ? t + 1 : t) * r.length) % r.length]! / Math.max(1, Math.hypot(dx, dz)))
      return { x: shore.x + dx * k, z: shore.z + dz * k }
    },
    over(id, aspect, left = 0, squares) {
      const a = areaSpec(id), on = groundSeen(squares)
      const half = isoPictureCamera({ min: { x: on.x0, z: on.z0 }, max: { x: on.x1, z: on.z1 } }, aspect * (1 - left), 0.1).top
      // The palette's room at the window's left: the area stands in the middle of what is left.
      const shift = left * half * aspect
      return { x: a.x + (on.x0 + on.x1) / 2 - shift * Math.SQRT1_2, z: a.z + (on.z0 + on.z1) / 2 + shift * Math.SQRT1_2, half }
    },
    toScreen: (x, z, y = 0) => isoScreenAt(camera, innerWidth, innerHeight, x - base.x, z - base.z, y),
    groundAt(px, py) { const g = isoGroundAt(camera, innerWidth, innerHeight, px, py); return g && { x: g.x + base.x, z: g.z + base.z } },
    struck(id, px, py) { ray.setFromCamera(new Vector2((2 * px) / innerWidth - 1, 1 - (2 * py) / innerHeight), camera)
      // And the gondolas that hang in no area's stage: whichever of the two is nearer to him.
      const s = areaSpec(id), dx = s.x - base.x, dz = s.z - base.z, from = ray.ray.origin, off = (p: { readonly x: number; readonly y: number; readonly z: number }): number => Math.hypot(p.x + dx - from.x, p.y - from.y, p.z + dz - from.z)
      return [...(stages.get(id)?.struck(ray) ?? []), ...(far ? ray.intersectObject(far.stands, true) : []).map((h) => ({ x: h.point.x - dx, y: h.point.y, z: h.point.z - dz }))].sort((a, b) => off(a) - off(b))
    },
    up: (x, z) => (shownNow ? stages.get(shownNow)?.up(x, z) ?? 0 : 0),
    stageOf: (id) => stages.get(id),
    boards: (id) => boardsOnPage(stages.get(id)?.boards() ?? [], stage, camera).map((b) => ({ ...b, x: b.x + base.x, z: b.z + base.z })),
    parts() {
      const drawn = (): { calls: number; triangles: number } => { stage.render(); return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles } }
      const st = stages.get(shownNow ?? 'landing')!, of = new Map<string, Object3D[]>()
      const take = (name: string, o: Object3D): void => void of.set(name, [...(of.get(name) ?? []), o])
      for (const o of st.root.children) take(o.name || 'zone', o)
      for (const o of island.children) take(o.name || (o === plane.root || jeeps.some((j) => j.root === o) ? 'traffic' : [...pictures.values()].some((p) => p.mesh === o) ? 'pictures' : 'island'), o)
      const all = drawn()
      const rows = [...of].map(([part, objects]) => {
        const seen = objects.filter((o) => o.visible)
        for (const o of seen) o.visible = false
        const less = drawn()
        for (const o of seen) o.visible = true
        const made = new Map<string, number>()
        for (const o of seen) for (const c of o.children.length ? o.children : [o]) c.traverseVisible((m) => {
          const { geometry: g, count = 1 } = m as Mesh & { count?: number }
          if (g) made.set(c.name || c.type, (made.get(c.name || c.type) ?? 0) + (Math.min(g.index?.count ?? g.attributes.position!.count, g.drawRange.count) / 3) * count)
        })
        return { part, calls: all.calls - less.calls, triangles: all.triangles - less.triangles, of: [...made].sort((p, q) => q[1] - p[1]).slice(0, 8) }
      })
      drawn()
      return rows
    },
    cost: () => ({ ...last, pictures: pictures.size, pictureMB: [...pictures.values()].reduce((n, p) => n + (p.target.width * p.target.height * 4) / 1048576, 0) }),
    dispose() {
      underground.dispose()
      for (const s of stages.values()) s.dispose()
      grounds.dispose()
      around.dispose()
      for (const p of pictures.values()) { p.mesh.removeFromParent(); p.mesh.geometry.dispose(); (p.mesh.material as ShaderMaterial).dispose(); p.target.dispose() }
      negative.geometry.dispose()
      ;(negative.material as ShaderMaterial).dispose()
      made?.dispose()
      high.dispose()
      plane.dispose()
      roadside.dispose()
      camping.dispose()
      theTown.dispose()
      for (const j of jeeps) j.dispose()
      for (const l of lights) l.visible = true
      scene.fog = fog
      scene.background = background
      renderer.shadowMap.enabled = shadowMap
      stage.useCamera(null)
      root.removeFromParent()
    },
  }
}
export { HEARTS, PLAN_COLOUR }
