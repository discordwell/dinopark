/**
 * Unit `fp-view`. The first-person view (src/gfx/rigs/firstPerson.ts) for the breach: scenery once, entities each frame, lamps, the lighting preset, and the HUD in the overlay.
 *
 * Entities whose asset pivot is `eye` (the hands, the rifle) hang on the camera; everything else is
 * in the world. The app renders the stage after each draw.
 */
import { createThroughGrates } from '../scene/throughGrates.ts'
import { COMFORT } from '../../core/view/comfort.ts'
import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { EntityView, LightingPreset, RailCap, SceneryView, SoundCue } from '../../contract/view.ts'
import { HANDS, HURT_HELD, MAP_FACE, MOVING_REACH, NIGHT_PRINT } from '../../core/data/look.ts'
import { createPairing } from './sockets.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { builderDay, type SceneLighting } from '../../gfx/lighting.ts'
import { compyPack } from '../../assets/looks/brochure/pack-stock.ts'
import { flinchHeld } from '../../assets/looks/brochure/index.ts'
import { createEntityLayer } from '../render/entities.ts'
import { evenly } from '../../gfx/even/evenly.ts'
import type { MountFirstPerson, Screen as Mounted, ScreenHost } from '../screens.ts'
import { createBriefLights, createMuzzleFlash } from '../scene/brief.ts'
import { createMovingLights, createNightAir, createNightLight, entityLights, handLamps, type NightAir } from '../scene/night.ts'
import { createMarks, lampMarks, tagged } from '../scene/marks.ts'
import { createKerb, reflectorPoints } from '../scene/kerb.ts'
import { collarPoints, createCables } from '../scene/cable.ts'
import { createLand } from '../scene/land.ts'
import { createTown } from '../scene/town.ts'
import { ownParts } from '../scene/ownGarden.ts'
import { cornerGround } from '../scene/cornerGround.ts'
import { groundOf, surfaceAt } from '../../core/land/ground.ts'
import { createFenceWire, createRailCap, FENCE_WIRE_NAME, RAIL_CAP_NAME } from '../scene/railCap.ts'
import { brassPoints, createFarPoints, heliPoints, lampPoints } from '../scene/points.ts'
import { eyePairs } from '../../assets/looks/brochure/index.ts'
import { createActors, fallen } from './actors.ts'
import { nightStills } from './stills.ts'
import { createManFlash } from './manFlash.ts'
import { createFigures } from './figures.ts'
import { createNightPrint } from '../scene/print.ts'
import { createLampWave } from '../scene/wave.ts'
import { createLead } from '../scene/lead.ts'
import { heldRelays } from '../scene/relayHold.ts'
import { doorLamps } from '../scene/door.ts'
import { createRefusalBlink } from '../scene/blink.ts'
import { exhibitsOnPaper } from '../scene/exhibits.ts'
import { drawCableways } from '../scene/cableway.ts'
import { registerAssets } from '../../assets/registry.ts'
import { nightHead } from '../scene/coasterHead.ts'
import { drawCoasters, headsOf } from '../scene/coasterNight.ts'
import { drawTunnels } from '../scene/tunnelNight.ts'
import { WALK_LIFE_INSTANCED } from '../builder/walkLife.ts'
import { GARDEN_INSTANCED } from '../../assets/looks/brochure/garden/index.ts'
import { INSTANCED } from '../render/instanced.ts'
import { createNightEye, eyeAtScope, type ProbeEye } from './eye.ts'
import { createCheckpoint } from './checkpoint.ts'
import { createDeathBeat } from './death.ts'
import { createHud, type Hud } from './hud.ts'
import { createBareHud } from './bareHud.ts'
import { createLean, createOwnHandsLayer, type OwnHandsLayer } from './ownHands.ts'
import { createArming, createDrawing, createHeldOverWorld } from './held.ts'
import { createFlight } from './flight.ts'
import { heave } from './heave.ts'
import { createMapFace } from './mapFace.ts'
import { makeHorror } from '../horror/index.ts'
import { parkPicture, type ParkPicture } from '../builder/parkPicture.ts'
import type { FirstPersonView } from '../../contract/view.ts'

/** Scenery farther than this is hidden; the fog has swallowed it anyway. */
const DRAW_METRES: Readonly<Record<LightingPreset, number>> = { breachNight: NIGHT_PRINT.drawMetres, consoleDusk: 220, builderDay: 400 }

/** Mounted at once. */
export const mountFirstPerson: MountFirstPerson = (host, scenery) => {
  const steps = mounting(host, scenery)
  for (;;) { const r = steps.next(); if (r.done === true) return r.value }
}

/** Mounted a piece at a time, for a page that goes on drawing something else before it (app/hooks.ts `settles`): each `yield` is a place to let a frame go by. */
export function* mounting(host: ScreenHost, scenery: SceneryView): Generator<undefined, Mounted<FirstPersonView>, undefined> {
  const { stage, overlay } = host
  const { scene, camera } = stage

  const root = new T.Group()
  root.name = `firstPerson:${scenery.key}`
  const sceneryGroup = new T.Group()
  const movingGroup = new T.Group()
  root.add(sceneryGroup, movingGroup)
  scene.add(root)
  const cameraWasLoose = camera.parent === null
  if (cameraWasLoose) scene.add(camera)
  const eyeGroup = new T.Group()
  camera.add(eyeGroup)

  // The breach is printed as the picked look's night (src/game/scene/print.ts), every material lit by
  // its model (night.ts) and every asset asked for in its breach form; scenery of another key draws
  // the assets as they are.
  const { renderer } = stage
  const breach = scenery.key.startsWith('breach:')
  // A look tool may draw one asset in another's place, to see two sets at the same spots (tools/look/room-frames.ts); play never sets it.
  const art = (window as unknown as { __fpArt?: Readonly<Record<string, AssetName>> }).__fpArt
  const inArt = (views: readonly EntityView[]): readonly EntityView[] => (art ? views.map((e) => (art[e.asset] ? { ...e, asset: art[e.asset]! } : e)) : views)
  const stillViews = inArt(breach ? nightStills(scenery) : scenery.entities)
  // R242: the night's look over everything drawn (src/game/horror).
  const horrorSize = new T.Vector2(1, 1)
  const horror = breach && scenery.horror ? makeHorror({ camera, root, viewport: horrorSize, still: stillViews, scenery, ...(scenery.paper ? { pens: scenery.paper.pens, renderer } : {}) }) : null
  yield
  const printer = breach ? createNightPrint(renderer, horror?.grade) : null
  const night = printer ? createNightLight(printer.viewport, stillViews) : null
  // R57, R79: each light drawn by its kind (marks.ts); the helicopter's running lights far off are points (points.ts).
  const marks = printer ? createMarks(printer) : null
  // Round eleven (R126): the marks the last frame drew, by kind, for the look tools (tools/look/errand-marks.ts).
  ;(window as unknown as { __fpMarks?: unknown }).__fpMarks = () => marks?.counted() ?? {}
  // Round eleven (R126 c): the nearest drawn front face along each ray through the world (not the animals), metres
  // and the asset that drew it, or null for none, for the look tools (tools/look/blocks.ts); play never calls it.
  // Look round twenty-five, step 7: the meshes the last frame's camera takes in, named by their asset, each to be taken
  // out by index and the frame drawn again (tools/look/door-draws.ts); play never calls it.
  let drawn: T.Object3D[] = []
  ;(window as unknown as { __fpDraws?: unknown }).__fpDraws = (): string[] => {
    const frustum = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    drawn = []
    scene.traverseVisible((o) => {
      if ((o as T.Mesh).isMesh && (!o.frustumCulled || frustum.intersectsObject(o))) drawn.push(o)
    })
    return drawn.map((o) => {
      let owner: T.Object3D | null = o
      while (owner && !/^[a-z]+\.|^patch:|@/.test(owner.name)) owner = owner.parent
      return `${owner ? owner.name : 'other'}/${o.name || o.type}`
    })
  }
  // Taken out by its layers, which no frame's code sets (it sets `visible` on shells and lamps each frame).
  const masks = new Map<T.Object3D, number>()
  ;(window as unknown as { __fpDrawShown?: unknown }).__fpDrawShown = (i: number, shown: boolean) => {
    const o = drawn[i]
    if (!o) return
    if (!masks.has(o)) masks.set(o, o.layers.mask)
    o.layers.mask = shown ? masks.get(o)! : 0
  }
  // Look round twenty-six, step 1: every mesh whose owner's name `owners` matches and whose box comes within `r` metres of
  // (x, z) taken out by its layers, so a frame can be drawn without what stops you there (tools/look/rails.ts); null puts
  // them back. Returns how many it took out; play never calls it.
  const hiddenNear = new Map<T.Object3D, number>()
  ;(window as unknown as { __fpHideNear?: unknown }).__fpHideNear = (near: { x: number; z: number; r: number; owners: string } | null): number => {
    for (const [o, mask] of hiddenNear) o.layers.mask = mask
    hiddenNear.clear()
    if (!near) return 0
    const owners = new RegExp(near.owners)
    const box = new T.Box3()
    const at = new T.Vector3(near.x, 0, near.z)
    scene.updateMatrixWorld(true)
    scene.traverse((o) => {
      if (!(o as T.Mesh).isMesh) return
      let owner: T.Object3D | null = o
      while (owner && !/^[a-z]+\.|^patch:|@/.test(owner.name)) owner = owner.parent
      if (!owner || !owners.test(owner.name)) return
      box.setFromObject(o)
      at.y = Math.min(Math.max(0, box.min.y), box.max.y)
      if (box.distanceToPoint(at) > near.r) return
      hiddenNear.set(o, o.layers.mask)
      o.layers.mask = 0
    })
    return hiddenNear.size
  }
  ;(window as unknown as { __fpRay?: unknown }).__fpRay = (rays: readonly (readonly [number, number] | readonly [number, number, number, number, number, number])[], far: number, animals = false) => {
    const caster = new T.Raycaster()
    caster.far = far
    root.updateMatrixWorld(true)
    const owner = (o: T.Object3D | null): string => {
      while (o && !/^[a-z]+\.|^patch:|@/.test(o.name)) o = o.parent
      return o ? o.name.replace(/@.*/, '') : 'other'
    }
    // A ray is an origin and a direction, or a point of the frame (-1 to 1 each way) through the drawn camera.
    return rays.map((r) => {
      if (r.length === 2) caster.setFromCamera(new T.Vector2(r[0], r[1]), camera)
      else caster.set(new T.Vector3(r[0], r[1], r[2]), new T.Vector3(r[3], r[4], r[5]).normalize())
      const hit = caster.intersectObject(root, true).find((h) => (h.object as T.Mesh).isMesh && (animals || !owner(h.object).startsWith('animal.')))
      return hit ? [hit.distance, owner(hit.object)] : null
    })
  }
  const points = printer ? createFarPoints(printer) : null
  // art/night-life: the eyes on you are a level pair read from each animal's own posed head (actors.ts).
  const eyes = printer ? eyePairs(printer.viewport, printer.depth) : null
  const relief = scenery.land === undefined ? undefined : groundOf(scenery.land)
  // What comes down through the iron grates of his tunnels.
  const throughGrates = night && scenery.land?.below?.grates.length ? createThroughGrates(root) : null
  const bodies = [movingGroup, ...root.children.filter((o) => o.name === 'horror')]
  const actors = createActors(scenery.animals, horror, relief === undefined ? undefined : (x, z) => surfaceAt(relief, x, z))
  // A member drawn for a hit he lived stays put, and is not taken away while you look at him (figures.ts, round six).
  const figures = createFigures()
  const movingLights = createMovingLights()
  // Every fixture's kind is collected before any culling: the scenery's once, the moving things' each frame.
  const stillMarks = printer ? stillViews.flatMap((e) => (e.asset.startsWith('opening.') ? [] : entityLights(e))).filter(tagged) : []
  const movingMarks = createMovingLights((asset) => !asset.startsWith('animal.') && !asset.startsWith('person.') && !asset.startsWith('fp.') && !asset.startsWith('fx.'))
  if (points && printer) printer.over.add(points.object)
  if (eyes && printer) printer.over.add(eyes.object)
  const prepare = night ? (root: T.Object3D, asset: string) => night.apply(root, asset) : undefined
  const look = breach ? 'breach' : 'builder'
  // The walk's life and the meadow's flowers are drawn instanced by asset and variant, as the builder draws them.
  const still = createEntityLayer(sceneryGroup, { shareStill: true, prepare, look, instanced: new Set([...INSTANCED, ...WALK_LIFE_INSTANCED, ...GARDEN_INSTANCED, 'plant.meadow', 'corner.plant']) })
  yield
  still.sync(stillViews)
  yield
  // The land (src/contract/land.ts): the ground itself, with its walls, water, rock and bridges, in place of the lawn, made round the eye as it goes.
  const land = scenery.land === undefined ? null : createLand(scenery.land, scenery.wells, cornerGround(scenery))
  if (land !== null) root.add(land.group)
  // R355: the town past its gate, on the road that goes to it.
  const { town: townScene } = scenery
  const town = townScene === undefined ? null : createTown(townScene, (s, side) => {
    const { at, out } = townScene.gate, x = at.x + out.x * s - out.z * side, z = at.z + out.z * s + out.x * side
    return [x, relief === undefined ? 0 : surfaceAt(relief, x, z), z]
  })
  if (town !== null) root.add(town.group)
  yield
  const kerb = night ? createKerb(scenery.entities) : null
  if (kerb && night) {
    night.apply(kerb, 'kerb')
    sceneryGroup.add(kerb)
  }
  // Look round twenty-six (stranger U: "Fences at night are invisible walls"): the pale caps along what stops the walk.
  // On the land a cap is cut wherever its ground steps, thousands a park: laid by squares of ground, and those past the fog not drawn.
  const caps = scenery.land === undefined ? [scenery.railCaps ?? []] : bySquare(scenery.railCaps ?? [])
  const railCaps = night ? caps.flatMap((c) => createRailCap(c) ?? []) : []
  for (const railCap of railCaps) {
    night!.apply(railCap, RAIL_CAP_NAME)
    sceneryGroup.add(railCap)
  }
  // R213, R214: the fences' wire under their caps, and the posts and lamps of a ground's gates.
  const fenceWires = night ? caps.flatMap((c, i) => createFenceWire(c, i === 0 ? (scenery.gatePosts ?? []) : []) ?? []) : []
  for (const fenceWire of fenceWires) {
    night!.apply(fenceWire, FENCE_WIRE_NAME)
    sceneryGroup.add(fenceWire)
  }
  // R79: each relay's lead from its box to the first lamp it powers.
  const cables = night ? createCables(scenery.cables ?? []) : null
  if (cables && night) {
    night.apply(cables, 'cable')
    sceneryGroup.add(cables)
  }
  // R57: the cat's eyes along the paving's edges, found once; round ten: and the cables' collars, so a lead over open ground reads.
  const reflectors = night ? [...reflectorPoints(scenery.entities), ...collarPoints(scenery.cables ?? [])] : []
  yield
  // R294: his gondolas' stations, towers and cables, culled with the rest.
  const cableways = drawCableways(breach ? scenery.own : undefined)
  // R326: and his coasters, their trains apart, which are among what moves.
  registerAssets([nightHead])
  const coasters = drawCoasters(breach ? scenery.own : undefined), headOn = headsOf(breach ? scenery.own : undefined)
  // R351: and the glass one of either goes through a pen in.
  const tunnels = drawTunnels(breach ? scenery.own : undefined)
  for (const piece of [...cableways.pieces, ...coasters.pieces, ...tunnels.pieces]) sceneryGroup.add(piece)
  yield
  const reach = cullSpheres(sceneryGroup)
  // The look's compys draw as one batch for every live one (its compyPack): a feeding party is three draws.
  // An effect (fx.*) shows in the view only in the frame of its event; the layer plays its clip to the end.
  // Actors round twenty: the map on the checkpoint's pinboard carries the live face as the held one does (mapFace below).
  const movingPrepare = (root: T.Object3D, asset: string) => {
    prepare?.(root, asset)
    if (asset === 'fp.map') mapFace.attach(root)
  }
  // Branch home/room-art: the keeper room under you comes among the moving things; its bays and lamps share one built piece each,
  // so going down builds a few dozen pieces and not some hundreds, and a wall is laid in bays, not stretched.
  const moving = createEntityLayer(movingGroup, { shareStill: (asset) => asset.startsWith('keeper.'), prepare: movingPrepare, look, packs: breach && !horror ? { 'animal.compy': compyPack } : {}, oneShots: (e) => e.key.startsWith('fx:'), placed: breach ? actors.placed : undefined })
  // Look round twenty (05 rule 3): the shot of the man who saves you flashes at his muzzle (manFlash.ts).
  const manFlash = createManFlash(movingGroup, look, prepare)
  // R42, R56: the map in your hands carries the park's picture on its face (mapFace.ts).
  // The builder's picture of the park, rendered once when the map is first held up.
  let picture: ParkPicture | null = null
  // art/exhibits: the paper shows each pen as the exhibit built by day.
  // Where the printed map is coming, nobody has today's in his hands before it: its picture is not made (0.3 s of the night's first frame).
  const plan = scenery.paper?.asLeft === undefined && scenery.plan !== undefined ? { ...scenery.plan, entities: exhibitsOnPaper(scenery.plan.entities, scenery.pens) } : undefined
  const mapFace = createMapFace(() => (plan ? (picture = parkPicture(renderer, plan, { width: MAP_FACE.picture[0], height: MAP_FACE.picture[1] }, { northUp: MAP_FACE.northUp })) : null), plan?.site.cellWorldMetres ?? CELL_WORLD_METRES)
  // home/paper-map (R240): the printed map in the hands, where the level has one: loaded only then.
  let paper: import('../paper/held.ts').HeldPaper | null = null
  let gone = false
  /** What holds it is ready before the night is shown, whatever has been printed by then. */
  let stands: Promise<unknown> = Promise.resolve()
  if (scenery.paper?.asLeft || scenery.isle?.asLeft) {
    const held = import('../paper/held.ts'), standing = held.then(({ createPaperStand }) => (gone ? null : createPaperStand(renderer.domElement)))
    stands = standing.then((stand) => stand?.ready).catch(() => null)
    void Promise.all([held, import('../paper/sheets.ts'), standing]).then(([{ createHeldPaper }, { sheetsOf, wholeOf }, stand]) => {
      if (stand === null) return
      const [top, ...rest] = sheetsOf(renderer, scenery.paper, scenery.isle)
      if (gone || top === undefined) return stand.dispose()
      // He has it as far as it is printed; on the guard post's wall it hangs once it is done.
      paper = createHeldPaper(renderer.domElement, stand, [top, ...rest])
      void top.done.then(() => { if (!gone) mapFace.printed(wholeOf(top, 2)) })
    })
  }
  // The map's face as drawn, for the look tools (.audit and tools/look); play never reads it.
  ;(window as unknown as { __fpMapFace?: unknown }).__fpMapFace = () => mapFace.canvas.toDataURL()
  ;(window as unknown as { __fpMapKnot?: unknown }).__fpMapKnot = () => mapFace.knot()
  ;(window as unknown as { __fpMapOnSheet?: unknown }).__fpMapOnSheet = (x: number, z: number) => mapFace.onSheet(x, z)
  // Look round twenty-three: the shader programs compiled so far, by name, for tools/look/door-programs.ts (one compiled again and again stalls the frame).
  ;(window as unknown as { __fpPrograms?: unknown }).__fpPrograms = () => (renderer.info.programs ?? []).map((p: { name: string; cacheKey: string }) => `${p.name} ${p.cacheKey.length}`)
  // What is drawn at a point of the picture (0 to 1 from its left and its top), nearest first, for a builder who asks what a thing in it is (tools/proof/hand.ts `at`).
  ;(window as unknown as { __fpAt?: unknown }).__fpAt = (u: number, v: number) => {
    const ray = new T.Raycaster()
    ray.setFromCamera(new T.Vector2(2 * u - 1, 1 - 2 * v), camera)
    const named = (o: T.Object3D | null): string => (o === null ? '' : `${named(o.parent)}/${o.name || o.type}`)
    return ray.intersectObjects(root.children, true).filter((h) => h.object.visible).slice(0, 12).map((h) => `${h.distance.toFixed(1)} m ${named(h.object)}${h.instanceId === undefined ? '' : `#${h.instanceId}`} at ${h.point.x.toFixed(1)},${h.point.y.toFixed(1)},${h.point.z.toFixed(1)}`)
  }
  // Every figure and thing that moves as it stands in the scene, drawn or not, whose name holds `like` (`drawn` there).
  ;(window as unknown as { __fpDrawn?: unknown }).__fpDrawn = (like: string) => {
    const lines: string[] = [], at = new T.Vector3()
    movingGroup.traverse((o) => { if (o.name.includes(like) && !(o.parent?.name ?? '').includes(like)) { o.getWorldPosition(at); let shown = true; for (let p: T.Object3D | null = o; p !== null; p = p.parent) shown &&= p.visible; lines.push(`${o.name} at ${at.x.toFixed(1)},${at.y.toFixed(1)},${at.z.toFixed(1)}${shown ? '' : ' hidden'} scale ${o.scale.x.toFixed(2)}`) } })
    return lines
  }
  const overWorld = createHeldOverWorld()
  // Round eight: the hands come up and go down over HANDS.seconds, not in one frame (the view says where they hang).
  const heldY = new Map<string, number>()
  const eased = (e: EntityView, seconds: number): EntityView => {
    const was = heldY.get(e.key)
    const y = was === undefined ? e.at.y : was + (e.at.y - was) * (1 - Math.exp((-3 * seconds) / HANDS.seconds))
    heldY.set(e.key, y)
    return y === e.at.y ? e : { ...e, at: { ...e.at, y } }
  }
  // Round eleven (R121, R122): the first rifle comes up into the frame and is worked (held.ts).
  const arming = createArming((key, y) => heldY.set(key, y))
  // R207: the pistol the hands take by themselves when the rifle is empty comes up into the frame (held.ts).
  const drawing = createDrawing()
  const pairing = createPairing()
  // Look round twenty-two (R152): the helicopter flies in once the last job is pulled (flight.ts).
  const flight = createFlight()
  const held = createEntityLayer(eyeGroup, {
    prepare: (root, asset) => {
      prepare?.(root, asset)
      if (asset === 'fp.map') mapFace.attach(root)
      overWorld.over(root)
    },
    look,
  })

  // The stage's own daylight would wash out the night; the preset brings its own light.
  const stageLights = scene.children.filter((c): c is T.Light => (c as T.Light).isLight === true && c.visible)
  for (const light of stageLights) light.visible = false
  const before = { fov: camera.fov, near: camera.near, far: camera.far, background: scene.background }
  if (printer) {
    camera.near = NIGHT_PRINT.near
    camera.far = NIGHT_PRINT.far
    stage.setPrint({ ...printer, compile: (scene, camera) => Promise.all([printer.compile?.(scene, camera), stands]).then(() => undefined) })
  }

  const brief = createBriefLights()
  // Look round eighteen (MUZZLE_FLASH): the shot lights the scene ahead for its instant.
  const flash = createMuzzleFlash()
  publishCost(printer?.cost ?? renderer.info.render, root, camera)
  // What the view asked to be heard since the last read, for the look tools (tools/look/walk.ts), as frames show what was seen.
  const heard: (SoundCue & { time: number })[] = []
  const keyed = new Set<string>()
  ;(window as unknown as { __fpHeard?: unknown }).__fpHeard = () => heard.splice(0)
  const eyeOn = createNightEye(camera)
  // lane/no-screen (R237): the night with no screen has its own hands and next to nothing over the picture; which night this is
  // the first frame says (FirstPersonView.hands).
  let hud: Hud | null = null
  let own: OwnHandsLayer | null = null
  const lean = createLean()
  // R80: after a death the last sight is drawn again, turned to what killed you, then a red beat (death.ts).
  const death = createDeathBeat()
  const checkpoint = createCheckpoint()
  // R87: the lamps a relay feeds come on one after another away from you (wave.ts).
  const wave = createLampWave()
  // R95(d): a dead station blinks its dead lamp when E is refused there (blink.ts).
  const blink = createRefusalBlink()
  // R95(c): the next stop of the man's route leads with a larger mark (lead.ts).
  const lead = createLead(scenery.plan?.site.cellWorldMetres ?? CELL_WORLD_METRES)

  /** What moves on the ground, hidden while the eye is under it. */
  const overhead = new Set<T.Object3D>()
  let lighting: { preset: LightingPreset; scene: SceneLighting | NightAir } | null = null
  let time = 0
  let hurtSince: number | null = null

  return {
    draw(live, frameSeconds) {
      time += frameSeconds
      const dying = death.frame(blink(wave(live, time), time), frameSeconds)
      // The owner, 2026-12-19 (Addendum 14, "Game should not cut to each guard"): nothing turns your look to a man who
      // falls for you; the view is the rules' eye and the mouse's alone.
      // Actors round twenty (R179 (2)): the checkpoint's scene moves the eye to the booth's counter and plays the hands'
      // pickups there; the pistol and the map stand on the booth until their grips (checkpoint.ts).
      const staged = checkpoint(dying.view, frameSeconds)
      const { shelf } = staged
      const view = paper ? withPaperHeld(staged.view) : staged.view
      tunnels.show(view.glass)
      paper?.frame(staged.view, frameSeconds)
      // Round nineteen (05 rule 3, art/stun): the hit that hurt you flinches the held pieces for HURT_HELD.flinchSeconds
      // on the frame clock (the kit's flinchHeld on the group under the eye, identity from then on); a page opened on a
      // hurt already old does not flinch, and a man's scene never hurts you.
      hurtSince = view.hurt ? (hurtSince ?? time - view.hurt.seconds) : null
      flinchHeld(eyeGroup, Math.min(HURT_HELD.flinchSeconds, hurtSince === null ? Infinity : time - hurtSince))
      // R224: and they heave with a breath run short; the paper is held still to be read.
      heave(eyeGroup, (view.hud.map?.raisedSeconds ?? 0) > 0 ? undefined : view.breathing)
      if (lighting?.preset !== view.lighting) {
        lighting?.scene.dispose()
        lighting = { preset: view.lighting, scene: printer ? createNightAir(scene) : builderDay(scene) }
      }
      const { camera: eye } = view
      lighting.scene.update(time)
      if ('follow' in lighting.scene) lighting.scene.follow(eye.at.x, eye.at.z)
      // A look tool may draw the night without its rain, to weigh what it costs (tools/look/door-parts.ts); play never sets it.
      if (lighting.scene.rain) lighting.scene.rain.visible = view.rain && (window as unknown as { __fpNoRain?: boolean }).__fpNoRain !== true

      const scope = view.scope === undefined ? null : eyeAtScope(view.scope, time), fov = scope?.fov ?? (printer ? NIGHT_PRINT.fovDegrees : eye.fovDegrees)
      if (camera.fov !== fov) {
        camera.fov = fov
        camera.updateProjectionMatrix()
      }
      // A look tool (tools/look/frames.ts) may stand the eye elsewhere to judge the dressing; play never sets it.
      // Look round twenty-three: the camera is the rules' eye, unbobbed and unshaken, so the sight is the round's line (eye.ts).
      // lane/no-screen (R237): your weight goes on to a lever's bar and down with it, and your eye with it; no round is fired then.
      const bent = lean(view.hands ?? null, eye.at, frameSeconds)
      eyeOn(scope !== null ? scope.eye : bent === null ? eye : { ...eye, at: { x: eye.at.x + bent.x, y: eye.at.y + bent.y, z: eye.at.z + bent.z } }, (window as unknown as { __fpEye?: ProbeEye }).__fpEye)

      // lane/no-screen (R237): your own hands, but through the guard post's scene, whose clips have theirs until the gun is in them (R271).
      if (view.hands !== undefined) own ??= createOwnHandsLayer(eyeGroup, (rig) => {
        night?.apply(rig, 'fp.own')
        overWorld.over(rig)
      }, (fallen) => {
        night?.apply(fallen, 'prop.rounds')
        root.add(fallen)
      })
      own?.draw(scope !== null ? null : staged.hands ?? (view.hands === undefined || view.way?.scene != null ? null : view.hands), camera, frameSeconds)
      const inEye: EntityView[] = []
      const inWorld: EntityView[] = []
      // Reading the night: a relay held part way poses its box and beacon at the hold's share (relayHold.ts).
      // A look tool (tools/look/shot-share.ts) may draw the frame without your hands, rifle and muzzle flash, to count
      // what of an animal they cover; play never sets it.
      const unheld = (window as unknown as { __fpNoHeld?: boolean }).__fpNoHeld === true
      const entities = flight(heldRelays(inArt(unheld ? view.entities.filter((e) => e.asset !== 'fx.muzzle') : view.entities), view.holds), frameSeconds, view.camera, view.boarding !== undefined)
      // R238: what lies on the guard post's shelf and is taken from it is the revolver.
      const his = (e: EntityView): EntityView => (view.hands !== undefined && e.asset === 'fp.pistol' ? { ...e, asset: 'fp.revolver' } : e.asset === 'coaster.head' ? headOn(e) : e)
      for (const e of horror?.entities?.(entities) ?? entities) (assetSpec(e.asset).pivot === 'eye' ? inEye : inWorld).push(his(e))
      inWorld.push(...shelf.map(his))
      if (breach && view.room?.below !== true) inWorld.push(...ownParts(scenery.own, scenery.corners, camera.position, time, view.goes))
      eyeGroup.visible = !unheld && scope === null
      actors.begin(view, time)
      // A member dead for you lies as the prone cut, with his mark and his rifle once he is down (actors.ts).
      moving.sync(breach ? figures.sync(fallen(inWorld, view.intercept), view) : inWorld, frameSeconds)
      held.sync(drawing(arming(inEye, frameSeconds), frameSeconds).map((e) => eased(e, frameSeconds)))

      // R294: over the mist one sees farther.
      const farther = printer ? NIGHT_PRINT.overMetres * (view.over ?? 0) : 0
      const far = DRAW_METRES[view.lighting] + farther
      if (printer && Math.abs(camera.far - NIGHT_PRINT.far - farther) > 0.01) {
        camera.far = NIGHT_PRINT.far + farther
        camera.updateProjectionMatrix()
      }
      // Branch home/room-art: under the ground nothing on it is drawn: what a hatch's window shows is its own picture.
      const buried = view.room?.below === true
      const roof = UNDER_METRES - (view.room?.deeper ?? 0)
      for (const { object, centre, radius } of reach) object.visible = centre.distanceTo(camera.position) - radius < far && !(buried && centre.y > roof)
      // Below ground the keepers' room is its own space: the yard's floor over it is not drawn from under it.
      if (land !== null) {
        if (!buried) land.follow(camera.position.x, camera.position.z, false, far)
        land.group.visible = !buried
      }
      if (town !== null && view.town !== undefined) town.frame(view.town, camera.position, far, view.over ?? 0, time)
      evenly.at('night')
      if (night) hideFarMoving(movingGroup, camera.position)
      for (const object of overhead) object.visible = true
      overhead.clear()
      // A look tool may leave a part of the picture out, to find what it costs (tools/look/night-cost.ts); play never sets it.
      const without = (window as unknown as { __fpWithout?: readonly string[] }).__fpWithout
      if (without !== undefined) {
        for (const [name, group] of [['scenery', sceneryGroup], ['moving', movingGroup], ['held', eyeGroup]] as const) group.visible = !without.includes(name)
        if (land !== null && without.includes('land')) land.group.visible = false
        if (without.includes('coasters')) for (const piece of coasters.pieces) piece.visible = false
        if (without.includes('tunnels')) for (const piece of tunnels.pieces) piece.visible = false
      }
      if (buried) for (const object of movingGroup.children) if (object.visible && object.position.y > roof && !object.name.endsWith('.hatch') && !DOWN_THE_SHAFT.test(object.name)) {
        object.visible = false
        overhead.add(object)
      }

      // A hand-lamp behind shutters is only a mark (R88).
      const lamps = view.lamps.filter((l) => !l.key.startsWith('handlamp:'))
      if (night) {
        const carriedNow = [...movingLights(entities), ...actors.lights(), ...manFlash.frame(actors.shots(), time)]
        // R102: the opening's room and tunnel keep their paper print.
        const opening = view.opening?.beat === 'dome' || view.opening?.beat === 'tunnel', grates = without?.includes('grates') === true ? [] : view.grates ?? []
        const g = scenery.land === undefined ? null : groundOf(scenery.land)
        // A keepers' tunnel has the light of their rooms, and the land goes on round it.
        const covered = view.covered === true
        const feet = g === null || buried || covered ? null : surfaceAt(g, camera.position.x, camera.position.z)
        // lane/no-screen: your own shot lights what an old gun's did (brief.ts reads the held rifle's fire).
        const shot = own?.flash() ?? null
        const firing: EntityView[] = shot === null || shot > 0.3 ? [] : [{ key: 'held:rifle', asset: 'fp.rifle', at: { x: 0, y: 0, z: 0 }, facing: 0, clip: 'fire', clipTime: shot, scale: 1, length: null, tint: 'none' }]
        const shown = firing.length === 0 ? view.entities : [...view.entities, ...firing]
        const shotLight = (window as unknown as { __fpNoFlash?: boolean }).__fpNoFlash === true ? 0 : flash(shown) * COMFORT.flash
        const at = { view, seconds: time, interior: opening || buried, below: buried || covered, feet: feet ?? 0, flash: shotLight }
        horrorSize.copy(printer!.viewport)
        night.frame(lamps, brief.frame({ ...view, entities: shown }, camera.position, time), camera.position, time, carriedNow, {
          interior: opening,
          // Branch home/room-art: the keepers' tunnels and rooms are drawn in the night's inks under their own lamps.
          below: buried,
          inRoom: view.room?.inRoom === true,
          ...(view.room?.behindDoor === undefined ? {} : { behindDoor: view.room.behindDoor }),
          ...(buried && view.room?.current !== undefined ? { current: view.room.current } : {}),
          ...(buried && view.room?.dazed !== undefined ? { dazed: view.room.dazed } : {}),
          ...(feet === null ? {} : { feet }),
          ...(g === null ? {} : { ground: (x: number, z: number) => surfaceAt(g, x, z) }),
          roofed: view.roofed === true,
          covered,
          grates,
          // A look tool may draw the shot without its light, to show what it adds (tools/look/far.ts); play never sets it.
          flash: shotLight,
          ...(horror ? { look: { lamps: horror.lamps, light: horror.light, at } } : {}),
        })
        horror?.frame(at)
        throughGrates?.frame(renderer, grates, bodies)
        // A look tool may draw the frame without its marks, to find them by difference (tools/look/errand-marks.ts); play never sets it.
        const unmarked = (window as unknown as { __fpNoMarks?: boolean }).__fpNoMarks === true
        // A look tool may draw the frame without the jobs' lights, to find them by difference (tools/look/job-light-frames.ts); play never sets it.
        const noJobLights = (window as unknown as { __fpNoJobLights?: boolean }).__fpNoJobLights === true
        // Look round twenty-two: while the map is up its own chevron is the lead; the arrow stands over nothing of it.
        const led = lead(view)
        const mapUp = (view.hud.map?.raisedSeconds ?? 0) > 0
        // Marks and eyes are drawn over the finished picture. Under the ground nothing on it shows (2026-12-23: a lamp's dot hung in the
        // shaft).
        const pairs = buried ? [] : actors.pairs()
        const nothing = unmarked || buried
        marks?.set(nothing ? [] : [...stillMarks, ...movingMarks(entities).filter(tagged), ...lampMarks(view.lamps)], camera, time, nothing ? {} : { handLamps: handLamps(view.entities), reflectors, doorLamps: doorLamps(view.entities), lead: mapUp ? null : led, jobLights: noJobLights ? [] : (view.jobLights ?? []), mends: view.mends ?? [], animals: view.entities })
        points?.set(buried ? [] : [...heliPoints(entities, camera.position), ...lampPoints(view.lamps, camera.position), ...brassPoints(entities, camera.position, time)], time)
        eyes?.set(horror ? horror.gazes(pairs) : pairs)
      }
      if (view.refused) mapFace.ask(view.refused)
      // Look round twenty-two (R152): the first time the map is up, its jobs pulse one by one with the door's sockets.
      const raisedMap = view.entities.find((e) => e.key === 'held:map' && e.at.y === MAP_FACE.lift)
      const pair = pairing(raisedMap ? raisedMap.clipTime : null, view.hud.jobs)
      if (view.hud.map && (view.entities.some((e) => e.key === 'held:map') || shelf.some((e) => e.asset === 'fp.map'))) mapFace.draw(view.hud.map, pair)
      hud ??= view.hands === undefined ? createHud(overlay, host) : createBareHud(overlay)
      hud.draw(view, frameSeconds, dying.red, dying.line, dying.woke, pair?.socket ?? null)
      heard.push(...live.sounds.map((s) => ({ ...s, time })))
      for (const m of live.moments) if (!keyed.has(m.key)) keyed.add(m.key) && heard.push({ ...m.cue, time })
    },
    dispose() {
      hud?.dispose()
      own?.dispose()
      lighting?.scene.dispose()
      still.dispose()
      if (kerb) {
        kerb.removeFromParent()
        kerb.geometry.dispose()
        ;(kerb.material as T.Material).dispose()
      }
      for (const railCap of railCaps) {
        railCap.removeFromParent()
        railCap.geometry.dispose()
        ;(railCap.material as T.Material).dispose()
      }
      for (const fenceWire of fenceWires) {
        fenceWire.removeFromParent()
        fenceWire.traverse((o) => {
          if (!(o instanceof T.Mesh)) return
          o.geometry.dispose()
          ;(o.material as T.Material).dispose()
        })
      }
      land?.dispose()
      town?.dispose()
      cableways.dispose()
      coasters.dispose()
      tunnels.dispose()
      if (cables) {
        cables.removeFromParent()
        cables.traverse((o) => {
          if (!(o instanceof T.Mesh)) return
          o.geometry.dispose()
          ;(o.material as T.Material).dispose()
        })
      }
      horror?.dispose()
      throughGrates?.dispose()
      moving.dispose()
      manFlash.dispose()
      held.dispose()
      overWorld.dispose()
      gone = true
      paper?.dispose()
      mapFace.dispose()
      picture?.dispose()
      eyeGroup.removeFromParent()
      if (cameraWasLoose) camera.removeFromParent()
      root.removeFromParent()
      night?.dispose()
      marks?.dispose()
      points?.object.removeFromParent()
      points?.dispose()
      eyes?.object.removeFromParent()
      eyes?.dispose()
      if (printer) {
        stage.setPrint(null)
        printer.dispose()
      }
      for (const light of stageLights) light.visible = true
      Object.assign(camera, { fov: before.fov, near: before.near, far: before.far })
      camera.updateProjectionMatrix()
      scene.background = before.background
    },
  }
}

/** Things that run from `a` to `b`, by the 48 metre square of ground their middle lies in. */
function bySquare(runs: readonly RailCap[]): RailCap[][] {
  const out = new Map<string, RailCap[]>()
  for (const c of runs) {
    const key = `${Math.floor((c.a.x + c.b.x) / 96)},${Math.floor((c.a.z + c.b.z) / 96)}`
    const had = out.get(key)
    if (had === undefined) out.set(key, [c])
    else had.push(c)
  }
  return [...out.values()]
}

/** Branch home/room-art: what stands lower than this is under the ground. */
const UNDER_METRES = -1
/** R402: what is over that all the same: the shaft of the high land's hall and the cabin that comes down it, which are in the frame under the ground for nobody else (core/view/liftView.ts). */
const DOWN_THE_SHAFT = /^(line\.|coaster\.head$)/

/**
 * home/paper-map (R240): the frame while the printed map is the hands' own (src/game/paper/held.ts): the night draws no map
 * of its own outside the checkpoint's scene, and the lesson's two small drawings are the pen's, on the paper.
 */
function withPaperHeld(view: FirstPersonView): FirstPersonView {
  const map = view.hud.map
  const entities = view.way?.scene == null ? view.entities.filter((e) => e.key !== 'held:map') : view.entities
  return map?.way?.lesson === true ? { ...view, entities, hud: { ...view.hud, map: { ...map, way: { ...map.way, lesson: false } } } } : { ...view, entities }
}

/**
 * Moving things the fog has swallowed are hidden, by how far each still shows at night: a dead lamp
 * or a relay box goes with the fog, a lit lamp's glow and the beacons carry farther.
 */
function hideFarMoving(group: T.Object3D, eye: T.Vector3): void {
  for (const object of group.children) {
    const reach = MOVING_REACH[object.name as keyof typeof MOVING_REACH]
    if (reach === undefined) continue
    const metres = typeof reach === 'number' ? reach : object.userData.clip === 'on' ? reach.on : reach.dead
    const dx = object.position.x - eye.x
    const dz = object.position.z - eye.z
    object.visible = dx * dx + dz * dz < metres * metres
  }
}

/** The last frame's cost as renderer.info counted it (the shell renders after the screen draws), read by tools/look/frames.ts. */
function publishCost(counted: { readonly calls: number; readonly triangles: number }, world: T.Object3D, camera?: T.PerspectiveCamera): void {
  ;(window as unknown as { __fpCost?: unknown }).__fpCost = () => {
    const whole = world.getObjectByName('patch:wholeland')
    // Shown meshes by the asset that owns them, so a frame's draws can be traced to what made them.
    const meshes: Record<string, number> = {}, each: Record<string, number> = {}
    world.traverseVisible((o) => {
      if (!(o as T.Mesh).isMesh) return
      let owner: T.Object3D | null = o
      while (owner && !/^[a-z]+\.|^patch:|@/.test(owner.name)) owner = owner.parent
      const name = owner ? owner.name.replace(/@.*/, '').replace(/^patch:.*/, 'patch') : 'other'
      meshes[name] = (meshes[name] ?? 0) + 1
      const { geometry } = o as T.Mesh, many = (o as T.InstancedMesh).isInstancedMesh ? (o as T.InstancedMesh).count : 1
      each[name] = (each[name] ?? 0) + (many * Math.min(geometry.drawRange.count, geometry.index?.count ?? geometry.getAttribute('position')?.count ?? 0)) / 3
    })
    return { calls: counted.calls, triangles: counted.triangles, meshes, /** Triangles by the same names, those out of the picture too. */ each, /** How far the camera draws, metres, and whether the whole of the land is up (scene/land.ts). */ far: camera?.far, wholeLand: whole?.visible === true }
  }
}

export function cullSpheres(group: T.Group): { object: T.Object3D; centre: T.Vector3; radius: number }[] {
  group.updateMatrixWorld(true)
  const box = new T.Box3()
  const sphere = new T.Sphere()
  // Scenery that carries a light (a lit interior, a lamp) is never culled: hiding a light changes the
  // scene's light count, which recompiles every material, a stall of seconds (a minute in software GL).
  const lit = (object: T.Object3D): boolean => {
    let found = false
    object.traverse((o) => {
      found ||= (o as T.Light).isLight === true
    })
    return found
  }
  return group.children.filter((object) => !lit(object)).map((object) => {
    box.setFromObject(object).getBoundingSphere(sphere)
    return { object, centre: sphere.center.clone(), radius: sphere.radius }
  })
}
