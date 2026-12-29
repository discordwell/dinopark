/**
 * What the sheets are pictures of (R445), each as the day's own screens draw it, with nobody about: an area of the island (areas/areaStage.ts), the zoo of a test night, and the island
 * itself without the areas that are his, which are laid over it (areas/areasScene.ts does the same).
 */
import { Group } from 'three'
import { heartAssets } from '../../assets/looks/brochure/areas/nightHeart.ts'
import { islandBase } from '../../assets/looks/brochure/areas/isle.ts'
import { groundFields, lookStock, penDisplay, setCoat, shadowPass } from '../../assets/looks/brochure/index.ts'
import { registerAssets } from '../../assets/registry.ts'
import type { AreaDay, IslePaper } from '../../contract/paper.ts'
import type { EntityView } from '../../contract/view.ts'
import { readAlone } from '../../core/areas/reading.ts'
import { waysOn } from '../../core/areas/state.ts'
import { CELL_WORLD_METRES as M, SITE } from '../../core/data/scale.ts'
import { linesOnIsland } from '../../core/areas/farGround.ts'
import { linesHere, type FbPark } from '../../core/frontback/park.ts'
import type { Bounds, Vec2 } from '../../core/geom/vec2.ts'
import { createAreaStage } from '../areas/areaStage.ts'
import { groundOf } from '../../core/squares/ground.ts'
import { createIsleGround } from '../areas/isleGround.ts'
import { fencesOn, wildOn } from '../areas/isleLand.ts'
import { areaDay } from '../areas/dayOf.ts'
import { createTown } from '../areas/ourTown.ts'
import { createRoadside } from '../areas/roadside.ts'
import { createCoasterScene } from '../builder/coasterScene.ts'
import { fbEntities, fbExhibits, fbMeadow, fbPenPlans } from '../builder/fbScene.ts'
import { createGardenLayer, isGarden } from '../builder/gardenLayer.ts'
import { createGondolaScene } from '../builder/gondolaScene.ts'
import { roam } from '../builder/roam.ts'
import { splitStill } from '../builder/still.ts'
import { WALK_LIFE_INSTANCED } from '../builder/walkLife.ts'
import { createEntityLayer } from '../render/entities.ts'
import { INSTANCED } from '../render/instanced.ts'
import type { Press } from './press.ts'

export interface DayScene {
  readonly root: Group
  /** The ground it takes, metres. */
  readonly bounds: Bounds
  /** Binds what the look's own inks are told once for a place: before every draw. */
  bind(): void
  dispose(): void
}

// An area's houses, which a night opened by itself has not.
registerAssets(heartAssets)

export const SITE_BOUNDS: Bounds = { min: { x: 0, z: 0 }, max: { x: SITE.width * M, z: SITE.height * M } }
/** Half the view's height, metres, that a place is drawn for: its animals are as large as they are from there. */
const HALF = 210

/** His rides, standing; `far`: those from zone to zone with them, as far as they come by here. */
function ridesOf(site: FbPark, far = false): { readonly still: Group; readonly moving: Group; dispose(): void } {
  const still = new Group(), moving = new Group(), drops: (() => void)[] = [], common = { park: site, drawn: null, clock: 0, test: null, half: HALF, mpp: 0.3 }, lines = far ? linesHere(site) : site.lines ?? []
  if (lines.length) { const s = createGondolaScene(); s.frame({ ...common, lines, resting: new Set(lines.map((l) => l.id)) }, 0); still.add(s.still); moving.add(s.moving); drops.push(() => s.dispose()) }
  if (site.coasters?.length) { const s = createCoasterScene(); s.frame({ ...common, coasters: site.coasters, resting: new Set(site.coasters.map((c) => c.id)) }, 0); still.add(s.still); moving.add(s.moving); drops.push(() => s.dispose()) }
  return { still, moving, dispose: () => { for (const drop of drops) drop() } }
}

/** An area as he left it. `high`: pixels of the whole picture's height; `alone`: on a sheet of its own, with what passes over it from zone to zone. */
export async function areaScene({ area, seed, breeds }: AreaDay, high: number, groundOf: Press['ground'], alone = true): Promise<DayScene> {
  const ground = await groundOf({ seed, area }), stage = createAreaStage(area.id, () => ground), rides = ridesOf(area.site, alone)
  stage.draw(readAlone(area, breeds), 0, HALF, high, { full: true, skip: -1, held: null, occupied: false, crates: [], also: { ...rides, keys: { still: 'printed', moving: 'printed' } } })
  // The boards over the pens: their names are printed.
  for (const b of stage.boards()) if (b.name === 'prop.sign.gate') b.visible = false
  // Its ground is a piece of the island's one (areas/isleGround.ts).
  const isle = createIsleGround(seed)
  return { root: stage.root, bounds: SITE_BOUNDS, bind() { isle.bind([area]); isle.on(area.id) }, dispose() { rides.dispose(); stage.dispose(); ground?.dispose() } }
}

/** A zoo as he left it, without the town round it. */
export function zooScene(park: FbPark): DayScene {
  const root = new Group(), standing = new Group(), moving = new Group(), rides = ridesOf(park), stock = lookStock('builder')
  root.add(standing, moving)
  standing.add(rides.still)
  moving.add(rides.moving)
  const plans = new Map(fbPenPlans(park).map((p) => [p.animal, p])), coats = new Map<string, string>(park.pens.flatMap((p) => (p.coat ? [[`pen:${p.id}:animal`, p.coat] as const] : [])))
  const entities = fbEntities(park, -1).filter((e) => e.asset !== 'prop.sign.gate').map((e): EntityView => {
    const pen = plans.get(e.key)
    if (pen === undefined) return e
    const pose = roam(pen, 0), d = penDisplay(pen.species, pen, pose, HALF, false, e.scale)
    return { ...e, scale: e.scale * d.scale, variant: d.variant, at: { x: pose.x, y: e.at.y, z: pose.z }, facing: d.facing, clip: pose.clip }
  })
  const { still, moving: moves } = splitStill(entities), meadow = fbMeadow(park), field = groundFields(SITE.width, SITE.height, still.filter((e) => e.asset === 'ground.forest' || e.asset === 'ground.water' || e.asset === 'ground.ridge')), day = areaDay()(still.filter((e) => !isGarden(e)), fbExhibits(park), meadow, entities)
  const layer = createEntityLayer(standing, { shareStill: true, instanced: new Set([...INSTANCED, ...WALK_LIFE_INSTANCED]) }), movers = createEntityLayer(moving, { placed: (e, made) => setCoat(made, coats.get(e.key) ?? null) }), garden = createGardenLayer(root)
  layer.sync([...day.park, ...day.flowers, ...day.flags])
  movers.sync(moves)
  garden.draw(still.filter(isGarden), Infinity, HALF)
  const shade = shadowPass([standing, moving])
  shade.mesh.name = 'shadows'
  root.add(shade.mesh)
  return { root, bounds: SITE_BOUNDS, bind() { stock.setGround(field); stock.setOrigin(0, 0) }, dispose() { shade.dispose(); layer.dispose(); movers.dispose(); garden.dispose(); rides.dispose() } }
}

/** The island with its shore, its woods, its roads and the town; where a zone of his lies, only the ground under it. */
export function isleScene(isle: IslePaper): DayScene {
  const root = new Group(), areas = (isle.asLeft ?? []).map((a) => a.area), seed = isle.asLeft?.[0]?.seed ?? 0, one = createIsleGround(seed), wild = wildOn({ areas }, groundOf(seed)), fences = fencesOn({ areas }), sea = islandBase(), roadside = createRoadside(), town = createTown(root)
  town.set(null)
  roadside.along(waysOn({ areas }), groundOf(seed))
  root.add(sea.root, wild.roads.root, wild.growth.root, roadside.root, ...fences.map((f) => f.root))
  const shade = shadowPass([wild.growth.root, roadside.root])
  shade.mesh.name = 'shadows'
  root.add(shade.mesh)
  return { root, bounds: { min: { x: -4000, z: -4000 }, max: { x: 8000, z: 8000 } }, bind() { one.bind(areas); one.on(null) }, dispose() { for (const o of [shade, sea, wild.roads, wild.growth, ...fences, roadside, town]) o.dispose() } }
}

/** His gondolas from zone to zone over the whole island, and nothing else, for over the zones and the land between; null with none. `mpp`: metres to a pixel of the sheet. */
export function farLinesScene(isle: IslePaper, mpp: number): DayScene | null {
  const areas = (isle.asLeft ?? []).map((a) => a.area), lines = linesOnIsland({ areas })
  if (!lines.length) return null
  const root = new Group(), scene = createGondolaScene(), one = createIsleGround(isle.asLeft![0]!.seed)
  scene.frame({ park: areas[0]!.site, lines, drawn: null, resting: new Set(lines.map((l) => l.id)), clock: 0, test: null, half: HALF, mpp }, 0)
  root.add(scene.still)
  return { root, bounds: { min: { x: -4000, z: -4000 }, max: { x: 8000, z: 8000 } }, bind() { one.bind(areas); one.on(null) }, dispose() { scene.dispose() } }
}

/** One thing of every way a scene has of drawing: by itself, one of many alike, and their shadow. */
export function sampleScene(at: Vec2): DayScene {
  const root = new Group(), layer = createEntityLayer(root, { shareStill: true, instanced: new Set(['plant.rosette']) })
  layer.sync((['plant.rosette', 'plant.sea-almond'] as const).map((asset): EntityView => ({ key: asset, asset, at: { x: at.x, y: 0, z: at.z }, facing: 0, scale: 1, length: null, clip: null, clipTime: 0, tint: 'none' })))
  const shade = shadowPass([root])
  shade.mesh.name = 'shadows'
  root.add(shade.mesh)
  return { root, bounds: SITE_BOUNDS, bind() {}, dispose() { shade.dispose(); layer.dispose() } }
}
