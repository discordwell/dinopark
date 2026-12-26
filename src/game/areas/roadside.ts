/**
 * What stands by the roads between the areas by day (R394; core/data/landmarks.ts): the night's own tall things, cut as the night cuts them and printed in the day's inks, the bridges,
 * and a wreath where one of the men fell on a road (the town's gate stands with the town, ourTown.ts). One mesh for the first two, drawn once; small beside an area's houses, and nothing on them to click.
 */
import { Group, type Object3D } from 'three'
import { Cut, instance, type V } from '../../assets/looks/brochure/ink.ts'
import { lookStock, wreathName } from '../../assets/looks/brochure/index.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { ISLE_ROADS } from '../../core/data/isleRoads.ts'
import { LANDMARKS } from '../../core/data/landmarks.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { offLine, pointAlong } from '../../core/journey/roadLine.ts'
import type { Isle } from '../../core/areas/state.ts'
import { DAY_INKS, mark } from '../scene/landPieces.ts'

/** How many times the night's they are drawn, as every house here is drawn over its size: the ribs as wide as the road wants. */
const TIMES = { mark: 2.7, garden: 3.6 } as const
const PLANK = ['#c99a62', '#b98a55', '#d6aa72'] as const, RAIL = '#8a6a45', STREAM = ['#5fd9d2', '#2cbccb'] as const

/** A flat bridge over a brook, the road's own width between its rails; +Z the way the road runs. */
function bridge(m: Cut): void {
  const bank = (k: number, half: number, y: number, ink: string): void => {
    const at = (s: number, side: number): V => [s, y, side * half * (1 - Math.abs(s) / 74) ** 0.6 + 5 * Math.sin(s / 16)]
    for (let s = -70; s < 70; s += 10) m.quad(ink, at(s, -1), at(s, 1), at(s + 10, 1), at(s + 10, -1))
    if (k === 0) for (const s of [-46, -20, 24, 52]) m.disc('#8fe9e4', s, y + 0.02, 5 * Math.sin(s / 16), 5, 0.8, 5)
  }
  bank(1, 9.5, 0.04, STREAM[0])
  bank(0, 7, 0.06, STREAM[1])
  for (let i = 0; i < 9; i++) m.box(PLANK[i % 3]!, 0, 0.5, -11.2 + i * 2.8, 21, 0.7, 2.6)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) m.box(RAIL, s * 10.2, 2.4, -12 + i * 6, 0.9, 4.4, 0.9)
    m.box(PLANK[2], s * 10.2, 4.4, 0, 0.8, 0.8, 26)
    m.box(PLANK[1], s * 10.2, 2.6, 0, 0.6, 0.6, 26)
  }
}

/** At the road's edge, on the side he fell: among the trees that begin a little further off a wreath lay half under a crown. */
const EDGE = 13
function atTheEdge(p: Vec2): Vec2 {
  const near = ISLE_ROADS.map((l) => l.map(([x, z]) => ({ x, z }))).map((line) => ({ line, o: offLine(line, p) })).sort((a, b) => a.o.d - b.o.d)[0]!, q = pointAlong(near.line, near.o.along)
  const side = Math.sign((p.x - q.at.x) * q.along.z - (p.z - q.at.z) * q.along.x) || 1
  return { x: q.at.x + q.along.z * side * EDGE, z: q.at.z - q.along.x * side * EDGE }
}

export interface Roadside { readonly root: Group; /** Those who fell on a road, where they fell: laid again when it changes. */ fell(all: Isle['fell']): void; dispose(): void }
export function createRoadside(): Roadside {
  const m = new Cut(lookStock('builder')), root = new Group()
  LANDMARKS.forEach(({ what, x, z, turn }, i) => {
    if (what === 'bridge') m.at([x, 0, z], turn, () => bridge(m))
    else if (what !== 'gate') m.at([x, 0, z], turn, () => mark(m, what, i, DAY_INKS), what === 'garden' ? TIMES.garden : TIMES.mark)
  })
  m.shadowShape((p) => { for (const l of LANDMARKS) if (l.what !== 'bridge') p.disc('#123849', l.x, 9, l.z, l.what === 'garden' ? 9 : 5, 8, 6) })
  const stands = instance(m.finish())
  root.add(stands.root)
  let laid: Isle['fell'], wreaths: AssetInstance[] = []
  const clear = (): void => { for (const w of wreaths) { w.root.removeFromParent(); w.dispose() } wreaths = [] }
  return {
    root,
    fell(all) {
      if (all === laid) return
      laid = all
      clear()
      wreaths = (all ?? []).map(({ name, x, z }) => {
        const w = getAsset('prop.wreath', assetSpec('prop.wreath').size, wreathName(name), 'builder'), at: Object3D = w.root
        const p = atTheEdge({ x, z })
        at.position.set(p.x, 0.1, p.z)
        at.rotation.y = Math.PI / 4
        at.scale.setScalar(5)
        root.add(at)
        return w
      })
    },
    dispose() { clear(); stands.dispose(); root.removeFromParent() },
  }
}
