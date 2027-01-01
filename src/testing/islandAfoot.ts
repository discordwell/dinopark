/** An island as he has it under his feet by day, without a page: each zone's stage as it is drawn for him, the arches, the fences and the gondolas from zone to zone, and the grounds read off them. */
import { Group } from 'three'
import { beyondOf } from '../core/areas/crossings.ts'
import { readIsle } from '../core/areas/reading.ts'
import { played } from '../core/playsBy.ts'
import { reliefUnder } from '../core/areas/relief.ts'
import { areaOf, type Isle } from '../core/areas/state.ts'
import { areaSpec, type HeartId } from '../core/data/areas.ts'
import { archWays, type ArchWay } from '../core/testing/archWays.ts'
import { createAreaStage, type AreaStage } from '../game/areas/areaStage.ts'
import { createFarScene, type FarScene } from '../game/areas/farScene.ts'
import { fencesOn } from '../game/areas/isleLand.ts'
import { createGrounds, type Grounds } from '../game/areas/underfoot.ts'
import { made } from '../game/builder/dayGround.ts'

export interface IslandAfoot {
  readonly isle: Isle
  readonly ways: readonly ArchWay[]
  /** Everything there is, by the island's metres. */
  readonly scene: Group
  readonly far: FarScene
  /** The grounds of these zones, all of them read. */
  near(ids: readonly HeartId[]): Grounds
  up(id: HeartId, x: number, z: number): number
  dispose(): void
}
/** `inside`: squares of paving to each side of an arch that its way goes over. `shut`: the ropes stay closed, as by night. */
export function islandAfoot(isle: Isle, inside: number, shut = false): IslandAfoot {
  const reading = readIsle(isle), stages = new Map<HeartId, AreaStage>(), scene = new Group(), walls = new Group(), grounds = createGrounds(), ways = archWays(isle, inside), far = createFarScene()
  walls.add(...fencesOn(isle).map((o) => o.root))
  scene.add(walls, far.root)
  far.frame(isle, { held: null, clock: 0, seconds: 0, half: 24, mpp: 0.06 })
  const stageOf = (id: HeartId): AreaStage => {
    let s = stages.get(id)
    if (s) return s
    // Ground no night can be cut from is level (builder/dayGround.worker.ts).
    const relief = (() => { try { const of = { seed: isle.seed, area: areaOf(isle, id)! }; return played('land', [of], () => reliefUnder(of)) } catch { return null } })(), ground = relief && made(relief), at = areaSpec(id)
    s = createAreaStage(id, () => ground, () => beyondOf(isle, id))
    s.draw(reading.areas.find((a) => a.area.id === id)!, 0, 24, 800, {
      full: false, skip: -1, held: null, occupied: false, about: { guests: [], keepers: [], poses: new Map(), out: [], lifeSize: 1, afoot: { x: 0, z: 0 } },
      arches: shut ? [] : ways.filter((w) => w.arch.a.id === id || w.arch.b.id === id).map((w) => ({ x: w.arch.at.x - at.x, z: w.arch.at.z - at.z })),
    })
    s.root.position.set(at.x, 0, at.z)
    scene.add(s.root)
    stages.set(id, s)
    return s
  }
  return {
    isle, ways, scene, far,
    near(ids) {
      grounds.frame(ids.map((id) => ({ id, root: stageOf(id).root, more: [walls, far.stands], laid: stageOf(id).laid() })), Infinity)
      return grounds
    },
    up: (id, x, z) => stageOf(id).up(x, z),
    dispose() { for (const s of stages.values()) s.dispose(); far.dispose() },
  }
}
