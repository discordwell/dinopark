/**
 * All that is drawn standing round the rides of a zoo or an area of the island, one thing after another by its own name, for whoever checks
 * what a ride goes through (struckBy.ts). It is laid by the same hands as the page lays it; nothing in the game asks it.
 */
import { Group, type Object3D } from 'three'
import { areaSpec } from '../../src/core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../src/core/data/scale.ts'
import type { Area } from '../../src/core/areas/state.ts'
import { withEmpty } from '../../src/core/areas/empty.ts'
import { runFor } from '../../src/core/frontback/coaster.ts'
import { ropeAt, ropeOf } from '../../src/core/frontback/line.ts'
import { H, W, type FbPark } from '../../src/core/frontback/park.ts'
import { areaPiece } from '../../src/assets/looks/brochure/areas/hearts.ts'
import type { EntityView } from '../../src/contract/view.ts'
import { areaEntities, areaPieces } from '../../src/game/areas/areaEntities.ts'
import { areaDay } from '../../src/game/areas/dayOf.ts'
import { createEntityLayer } from '../../src/game/render/entities.ts'
import { createCoasterScene } from '../../src/game/builder/coasterScene.ts'
import { dayPlanner } from '../../src/game/builder/dayPlan.ts'
import { fbEntities, fbExhibits, fbMeadow } from '../../src/game/builder/fbScene.ts'
import { createGondolaScene } from '../../src/game/builder/gondolaScene.ts'
import { clearInside, rideRoomOf } from '../../src/game/builder/rideRoom.ts'
import { splitStill } from '../../src/game/builder/still.ts'

export interface Standing { readonly what: string; readonly object: Object3D }
/** Half the view's height at which one sees them from a train: as large as life. */
const NEAR = 24
/** Metres from the middle of a thing to a ride within which it can be in its way. */
const BY = 46

/** Where the rides of a park go, a point every few metres. */
function ways(park: FbPark): { x: number; z: number }[] {
  return [
    ...(park.coasters ?? []).flatMap((c) => runFor(c)?.points.map((p) => ({ x: p.x * M, z: p.y * M })) ?? []),
    ...(park.lines ?? []).flatMap((l) => { const rope = ropeOf(park, l); return Array.from({ length: Math.ceil(rope.long * 2) + 1 }, (_, i) => { const p = ropeAt(rope, i / 2); return { x: p.x * M, z: p.y * M } }) }),
  ]
}

function* entities(all: readonly EntityView[], park: FbPark): Generator<Standing> {
  const at = ways(park)
  for (const e of all) {
    if (e.asset === 'ground.park' || e.asset === 'ground.suburb' || !at.some((p) => Math.abs(p.x - e.at.x) < BY && Math.abs(p.z - e.at.z) < BY)) continue
    const object = new Group(), layer = createEntityLayer(object, { instanced: new Set() })
    layer.sync([e])
    clearInside(object, rideRoomOf(park))
    yield { what: `${e.asset} ${e.key}`, object }
    layer.dispose()
  }
}
/** The rides themselves, each ride's own piece: their stations, towers, legs and rails. */
function* rides(park: FbPark): Generator<Standing> {
  for (const c of park.coasters ?? []) {
    const scene = createCoasterScene()
    scene.frame({ park, coasters: [c], drawn: null, resting: new Set([c.id]), clock: 0, test: null, half: NEAR, mpp: 0.07 }, 0)
    yield { what: `coaster ${c.id}`, object: scene.still }
    scene.dispose()
  }
  for (const l of park.lines ?? []) {
    const scene = createGondolaScene()
    scene.frame({ park, lines: [l], drawn: null, resting: new Set([l.id]), clock: 0, test: null, half: NEAR, mpp: 0.07 }, 0)
    // Its cable apart: it goes over its own cabins, hand's breadths from their roofs.
    const cable = new Group()
    for (const o of [...scene.still.children]) if (o.name === 'cable') cable.add(o)
    yield { what: `line ${l.id}`, object: scene.still }
    yield { what: `cable ${l.id}`, object: cable }
    scene.dispose()
  }
}

const SITE = { width: W, height: H, cellWorldMetres: M }
export function* standingInZoo(park: FbPark): Generator<Standing> {
  const all = fbEntities(park), { still } = splitStill(all), day = dayPlanner(SITE)(still, fbExhibits(park), fbMeadow(park), all)
  yield* entities([...day.park, ...day.island, ...day.flags], park)
  yield* rides(park)
}
export function* standingInArea(area: Area): Generator<Standing> {
  const site = withEmpty(area.site), all = areaEntities(area), { still } = splitStill(all), day = areaDay(areaSpec(area.id).land)(still, fbExhibits(site), fbMeadow(site), all)
  yield* entities([...day.park, ...day.flowers, ...day.flags], area.site)
  for (const p of areaPieces(area, true)) {
    const { root, dispose } = areaPiece(p.name, p.variant)
    root.position.set(p.x, 0.03, p.z)
    root.rotation.y = p.turn
    root.scale.setScalar(p.scale)
    yield { what: `${p.name} ${p.key}`, object: root }
    dispose()
  }
  yield* rides(area.site)
}
