/**
 * The gondolas from zone to zone (docs/design/13, "From zone to zone") as the page draws them: all of them by one scene, whole, in the metres of the zone in view, whose stage they hang in with that zone's
 * own rides. So a cable goes over the line between two zones, and over the land between, without a break; and from far off, where the other zones are pictures laid flat, it lies over those.
 */
import type { Object3D } from 'three'
import { frameOf, lineBy } from '../../core/areas/farGround.ts'
import { areaOf, type Isle } from '../../core/areas/state.ts'
import { areaSpec, type HeartId } from '../../core/data/areas.ts'
import type { FbLine } from '../../core/frontback/park.ts'
import { createGondolaScene, type Placed } from '../builder/gondolaScene.ts'

/** Over the pictures of the other zones (areasScene.ts `photograph`: 6 and a little), which are drawn over whatever stands. */
const OVER_PICTURES = 8

export interface FarScene {
  /** `held`: the one a hand draws itself just now; `clock`: ticks the cables have run. Null while there are none. */
  frame(isle: Isle, active: HeartId, s: { readonly held: number | null; readonly clock: number; readonly seconds: number; readonly half: number; readonly mpp: number }): { readonly still: Object3D; readonly moving: Object3D; readonly keys: { readonly still: string; readonly moving: string } } | null
  /** Where a person in a cabin sits, in the metres of a zone. */
  seat(zone: HeartId, line: number, cabin: number, k: number): Placed | null
  dispose(): void
}

export function createFarScene(): FarScene {
  let scene: ReturnType<typeof createGondolaScene> | null = null, at: HeartId = 'landing', ordered = ''
  let known: { readonly far: Isle['far']; readonly areas: Isle['areas']; readonly active: HeartId; readonly lines: readonly FbLine[] } | null = null
  const drop = (): void => { scene?.dispose(); scene = null; known = null; ordered = '' }
  return {
    frame(isle, active, { held, clock, seconds, half, mpp }) {
      const area = areaOf(isle, active)
      if (!isle.far?.length || !area) { if (scene) drop(); return null }
      scene ??= createGondolaScene()
      at = active
      // The same lines for as long as they are, and the zones they stand in: what a cabin does is kept by its line (cabins.ts).
      if (known?.far !== isle.far || known.active !== active || known.areas !== isle.areas) {
        const was = known?.active === active ? known.lines : []
        known = { far: isle.far, areas: isle.areas, active, lines: isle.far.map((l) => { const now = area.site.farLines?.find((x) => x.id === l.id) ?? lineBy(isle, l, frameOf(active)); return was.find((x) => x.id === l.id && (x === now || JSON.stringify(x) === JSON.stringify(now))) ?? now }) }
      }
      const lines = held === null ? known.lines : known.lines.filter((l) => l.id !== held)
      const keys = scene.frame({ park: area.site, lines, drawn: null, clock, test: null, resting: new Set(lines.filter((l) => !l.open).map((l) => l.id)), half, mpp }, seconds)
      const key = `${keys.still}#${keys.moving}#${Math.round(Math.log2(mpp) * 4)}`
      if (key !== ordered) { ordered = key; for (const g of [scene.still, scene.moving]) g.traverse((o) => { o.renderOrder = OVER_PICTURES }) }
      return { still: scene.still, moving: scene.moving, keys: { still: `${active}${keys.still}`, moving: keys.moving } }
    },
    seat(zone, line, cabin, k) {
      const p = scene?.seat(line, cabin, k), a = areaSpec(at), b = areaSpec(zone)
      return p ? { ...p, x: p.x + a.x - b.x, z: p.z + a.z - b.z } : null
    },
    dispose: drop,
  }
}
