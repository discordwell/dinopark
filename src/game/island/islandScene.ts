/**
 * The island in three.js, in the game's fixed dimetric view (R38's angle, gfx/rigs/iso.ts): the 8 by 6 zones' land,
 * the town, the landing (the airstrip, the plane, the control room, the resorts), the zoo's crates by the plane and
 * the pens opened in our zones. Drawn only: every number it is given is the core's (islandFrame.ts). Zoomed out it
 * frames the whole island; zoomed in, one zone.
 */
import { Color, Group, Vector3, type OrthographicCamera, type Object3D } from 'three'
import type { EntityView } from '../../contract/view.ts'
import { ISLAND_MAP } from '../../core/data/island.ts'
import { ISLAND_LOOK, ISLAND_PLACEHOLDER } from '../../core/data/islandLook.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { sideOf } from '../../core/frontback/park.ts'
import type { Bounds, Vec2 } from '../../core/geom/vec2.ts'
import { createIsoCamera, isoGroundAt, isoPictureCamera, isoScreenAt } from '../../gfx/rigs/iso.ts'
import type { Stage } from '../../gfx/stage.ts'
import { buildingEntities, penEntities } from '../builder/fbScene.ts'
import { createEntityLayer, type EntityLayer } from '../render/entities.ts'
import type { IslandFrame, PenFrame } from './islandFrame.ts'
import { landPiece, planePiece, resortPiece, stripPiece, townPiece } from './islandPieces.ts'

/** A zone's size in metres: 15 by 10 cells (07 rule 1). */
export const ZONE_W = ISLAND_MAP.zoneCells.w * M
export const ZONE_D = ISLAND_MAP.zoneCells.h * M
export const ISLAND_BOUNDS: Bounds = { min: { x: 0, z: 0 }, max: { x: ISLAND_MAP.w * ZONE_W, z: ISLAND_MAP.h * ZONE_D } }

export const zoneBounds = (zx: number, zy: number): Bounds => ({ min: { x: zx * ZONE_W, z: zy * ZONE_D }, max: { x: (zx + 1) * ZONE_W, z: (zy + 1) * ZONE_D } })
/** A point of a zone, in cells from its north-west corner, as world metres. */
export const inZone = (zx: number, zy: number, cx: number, cz: number): Vec2 => ({ x: zx * ZONE_W + cx * M, z: zy * ZONE_D + cz * M })

/** What the camera shows: the ground point at the view's middle and half its height in metres. */
export interface IslandView { readonly centre: Vec2; readonly half: number }

export interface IslandScene {
  /** Stands the camera at `view`: what toScreen and groundAt read from then on. */
  look(view: IslandView): void
  /** Draws the frame `seconds` after the last, from where the camera stands. */
  frame(f: IslandFrame, seconds: number): void
  /** The camera's view that shows the whole island, or one zone, on a window `aspect` wide for its height. */
  outView(aspect: number): IslandView
  inView(zx: number, zy: number, aspect: number): IslandView
  toScreen(x: number, z: number, y?: number): { x: number; y: number }
  groundAt(px: number, py: number): Vec2 | null
  dispose(): void
}

/** The landing's pieces' places (07 rule 1), in world metres. */
export function landingPlaces(landing: { readonly x: number; readonly y: number }) {
  const L = ISLAND_LOOK.landing
  const at = (cx: number, cz: number) => inZone(landing.x, landing.y, cx, cz)
  const stripFrom = at(L.strip.fromX, L.strip.z)
  const stripTo = at(L.strip.toX, L.strip.z + L.strip.depth)
  return {
    strip: { min: stripFrom, max: stripTo } as Bounds,
    plane: at(L.plane.x, L.plane.z),
    control: at(L.control.x, L.control.z),
    resort: (i: number) => at(L.resort.x, L.resort.z + i * ISLAND_LOOK.resortStep),
    crate: (i: number) => at(L.crates.x + (i % L.crates.perRow) * L.crates.step, L.crates.z + Math.floor(i / L.crates.perRow) * L.crates.step),
  }
}

/** Where a pen stands: its zone's slot in order, in world metres. */
export function penPlace(zx: number, zy: number, slot: number): Vec2 {
  const s = ISLAND_LOOK.penSlots[slot % ISLAND_LOOK.penSlots.length]!
  return inZone(zx, zy, s[0], s[1])
}

const entity = (key: string, asset: EntityView['asset'], x: number, z: number, extra: Partial<EntityView> = {}): EntityView => ({
  key, asset, at: { x, y: 0, z }, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none', ...extra,
})

export function createIslandScene(stage: Stage): IslandScene {
  const root = new Group()
  stage.scene.add(root)
  const background = stage.scene.background
  stage.scene.background = new Color(ISLAND_PLACEHOLDER.sea)
  const shadows = stage.renderer.shadowMap.enabled
  stage.renderer.shadowMap.enabled = false
  const camera: OrthographicCamera = createIsoCamera()
  camera.far = 8000
  stage.useCamera(camera)

  // The camera's offset from the point it looks at: the iso rig's own angle and distance.
  const probe = isoPictureCamera({ min: { x: 0, z: 0 }, max: { x: 2, z: 2 } }, 1)
  const back = new Vector3().subVectors(probe.position, new Vector3(1, 0, 1))

  const place = (v: IslandView): void => {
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
  const fit = (b: Bounds, aspect: number, margin: number): IslandView => ({
    centre: { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 },
    half: isoPictureCamera(b, aspect, margin).top,
  })

  let built = false
  const still = new Group()
  root.add(still)
  const layers: { key: string; group: Group; layer: EntityLayer; entities: EntityView[] }[] = []
  const resorts = new Group()
  root.add(resorts)
  let resortKey = ''

  /** A kit layer in its own group: placed at `at`, scaled by `s`, its entities shifted by `shift` first. */
  const kit = (key: string, entities: EntityView[], at: Vec2, s: number, shift: Vec2): void => {
    const group = new Group()
    group.position.set(at.x, 0, at.z)
    group.scale.setScalar(s)
    const inner = new Group()
    inner.position.set(-shift.x, 0, -shift.z)
    group.add(inner)
    root.add(group)
    layers.push({ key, group, layer: createEntityLayer(inner), entities })
  }
  const unkit = (keep: (key: string) => boolean): void => {
    for (let i = layers.length - 1; i >= 0; i--) {
      const l = layers[i]!
      if (keep(l.key)) continue
      l.layer.dispose()
      root.remove(l.group)
      layers.splice(i, 1)
    }
  }

  const build = (f: IslandFrame): void => {
    built = true
    for (const z of f.zones) {
      const b = zoneBounds(z.x, z.y)
      const piece: Object3D = z.land === 'town' ? townPiece(ZONE_W, ZONE_D) : landPiece(z.terrain, ZONE_W, ZONE_D)
      piece.position.set((b.min.x + b.max.x) / 2, 0, (b.min.z + b.max.z) / 2)
      still.add(piece)
    }
    const landing = f.zones[f.landing]!
    const p = landingPlaces(landing)
    const strip = stripPiece(p.strip.max.x - p.strip.min.x, p.strip.max.z - p.strip.min.z)
    strip.position.set((p.strip.min.x + p.strip.max.x) / 2, 0, (p.strip.min.z + p.strip.max.z) / 2)
    const plane = planePiece()
    plane.position.set(p.plane.x, 0, p.plane.z)
    still.add(strip, plane)
    // The kit's control room, as the zoo builds it (fbScene's buildingEntities), at the strip's near end.
    kit('control', buildingEntities({ id: 0, kind: 'control', corner: 0, turn: 'south', armoury: false }), p.control, 1, { x: M, z: M })
  }

  /** The pens, each the zoo's pen drawn small in its zone's next slot. */
  const penKey = (pen: PenFrame): string => `pen:${pen.zone}:${pen.pen}:${pen.species}:${pen.name}`
  const syncPens = (f: IslandFrame): void => {
    const want = new Set(f.pens.map(penKey))
    unkit((k) => !k.startsWith('pen:') || want.has(k))
    const have = new Set(layers.map((l) => l.key))
    for (const pen of f.pens) {
      const key = penKey(pen)
      if (have.has(key)) continue
      const z = f.zones[pen.zone]!
      const at = penPlace(z.x, z.y, pen.pen)
      const span = sideOf(pen.species) * M
      kit(key, penEntities({ id: pen.pen + pen.zone * 100, corner: 0, species: pen.species, turn: 'south', fence: 'wire' }), at, ISLAND_LOOK.penScale, { x: span / 2, z: span / 2 })
    }
  }

  /** The crates by the plane, the kit's own crate grown to be seen from the island's height. */
  const syncCrates = (f: IslandFrame): void => {
    const key = `crates:${f.crates.map((c) => c.index).join(',')}`
    if (layers.some((l) => l.key === key)) return
    unkit((k) => !k.startsWith('crates:'))
    const p = landingPlaces(f.zones[f.landing]!)
    const crates = f.crates.map((c, i) => {
      const at = p.crate(i)
      return entity(`crate:${c.index}`, 'prop.crate', at.x, at.z, { scale: ISLAND_LOOK.crateScale, facing: (i % ISLAND_LOOK.crateTurns) * ISLAND_LOOK.crateTurn })
    })
    kit(key, crates, { x: 0, z: 0 }, 1, { x: 0, z: 0 })
  }

  const syncResorts = (f: IslandFrame): void => {
    const key = f.zones.map((z) => z.resorts).join('')
    if (key === resortKey) return
    resortKey = key
    resorts.clear()
    for (const z of f.zones) {
      for (let i = 0; i < z.resorts; i++) {
        const r = resortPiece()
        const at = z.index === f.landing ? landingPlaces(z).resort(i) : inZone(z.x, z.y, ISLAND_LOOK.resortElsewhere.x, ISLAND_LOOK.resortElsewhere.z + i * ISLAND_LOOK.resortStep)
        r.position.set(at.x, 0, at.z)
        resorts.add(r)
      }
    }
  }

  return {
    look: place,
    frame(f, seconds) {
      if (!built) build(f)
      syncResorts(f)
      syncPens(f)
      syncCrates(f)
      for (const l of layers) l.layer.sync(l.entities, seconds)
      stage.render()
    },
    outView(aspect) {
      const v = fit(ISLAND_BOUNDS, aspect, ISLAND_LOOK.outMargin)
      // Lifted a little under the top bar: the view's middle moves down the ground, toward the camera's foot.
      return { centre: { x: v.centre.x - ISLAND_LOOK.outLift * v.half, z: v.centre.z - ISLAND_LOOK.outLift * v.half }, half: v.half }
    },
    inView: (zx, zy, aspect) => fit(zoneBounds(zx, zy), aspect, ISLAND_LOOK.inMargin),
    toScreen: (x, z, y = 0) => isoScreenAt(camera, innerWidth, innerHeight, x, z, y),
    groundAt: (px, py) => isoGroundAt(camera, innerWidth, innerHeight, px, py),
    dispose() {
      unkit(() => false)
      stage.scene.remove(root)
      stage.scene.background = background
      stage.renderer.shadowMap.enabled = shadows
      stage.useCamera(null)
    },
  }
}
