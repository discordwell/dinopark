/**
 * What stands by the roads between the areas by day (R394; core/data/landmarks.ts): the night's own tall things, cut as the night cuts them and printed in the day's inks, the bridges,
 * what belongs to the land before each area's gate (R434, core/data/field.ts: the hives, the scarecrow, the field gate, the trough),
 * and a wreath where one of the men fell on a road (the town's gate stands with the town, ourTown.ts). One mesh for the first two, drawn once; small beside an area's houses, and nothing on them to click.
 */
import { Group, type Object3D } from 'three'
import { Cut, instance, tile, type V } from '../../assets/looks/brochure/ink.ts'
import { lookStock, wreathOf } from '../../assets/looks/brochure/index.ts'
import { roadside as areaThings } from '../../assets/looks/brochure/roadside/index.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { IsleGround } from '../../core/squares/ground.ts'
import { landmarksOn } from '../../core/squares/marks.ts'
import type { IsleWays } from '../../core/squares/ways.ts'
import { FIELD_HOME } from '../../core/data/field.ts'
import { kindOf } from '../../core/data/areas.ts'
import { FIELD_MOTION, hand } from '../../assets/looks/brochure/field/index.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { offLine, pointAlong } from '../../core/journey/roadLine.ts'
import type { Isle } from '../../core/areas/state.ts'
import type { LitterNow } from '../../core/areas/litter.ts'
import { DAY_INKS, mark } from '../scene/landPieces.ts'

/** The tall things of the kinds are cut to stand black against the night's sky: by day a windsock looked as if its colours were missing (three who looked at the pictures, 2026-12-31). Its cloth has a windsock's own; whatever else is as dark as that sky is the iron of the day. */
const CLOTH: Readonly<Record<number, number>> = { 0x45443c: 0xf4e7bf, 0x321f1a: 0xef6a32 }, IRON = DAY_INKS.iron.map((c) => Number.parseInt(c.slice(1), 16)), DARK = 0x44
const inDaylight = (ink: number): number => CLOTH[ink] ?? (Math.max(ink >> 16, (ink >> 8) & 255, ink & 255) < DARK ? IRON[(ink >> 1) % IRON.length]! : ink)
/** How many times the night's they are drawn, as every house here is drawn over its size: the ribs as wide as the road wants. */
export const TIMES = { mark: 2.7, garden: 3.6, field: 3 } as const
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

/** How many times life size each is drawn: as the van that fetches an animal (builder/fetched.ts), and the helicopter less, which is long. */
const LITTER_TIMES = { jeep: 2.7, helicopter: 2, tree: 2.7 } as const
function posed(name: 'vehicle.box' | 'vehicle.helicopter-wreck' | 'prop.jeep', clip: string, t: number, variant = 0): AssetInstance {
  const a = getAsset(name, assetSpec(name).size, variant, 'builder')
  a.setPose(clip, t)
  return a
}
/** A great tree down across the road: its trunk along its own X, root and all, and what is left of its crown. */
function fallenTree(): AssetInstance {
  const m = new Cut(lookStock('builder'))
  m.beam('#8a7159', [-4.3, 0.6, 0], [4.3, 0.55, 0], 1.15)
  for (const [y, z] of [[0.2, 0.9], [1.5, 0.5], [1.1, -0.9], [0.1, -0.7]] as const) m.beam('#7b644e', [-4.2, 0.6, 0], [-5.2, y, z], 0.3)
  for (const [x, z, r, ink] of [[4.7, 0.9, 1.5, '#3f9a55'], [6, -0.6, 1.7, '#57b05c'], [4.9, -1.1, 1.2, '#4aa556']] as const) m.lathe(() => ink, [[0, r * 0.8, r * 0.7, x, z], [r * 0.7, r * 1.1, r, x, z], [r * 1.3, r * 0.75, r * 0.7, x, z], [r * 1.55, 0.05, 0.05, x, z]], 7)
  return instance(m.finish())
}
const THING: Readonly<Record<LitterNow['what'], () => AssetInstance>> = { helicopter: () => posed('vehicle.helicopter-wreck', 'idle', 0, 2), jeep: () => posed('prop.jeep', 'wreck', 0, 1), tree: fallenTree }
/** At the road's edge, on the side he fell: among the trees that begin a little further off a wreath lay half under a crown. */
const EDGE = 13
function atTheEdge(ways: IsleWays, p: Vec2): Vec2 {
  const near = ways.roads.map(({ line }) => ({ line, o: offLine(line, p) })).sort((a, b) => a.o.d - b.o.d)[0]!, q = pointAlong(near.line, near.o.along)
  const side = Math.sign((p.x - q.at.x) * q.along.z - (p.z - q.at.z) * q.along.x) || 1
  return { x: q.at.x + q.along.z * side * EDGE, z: q.at.z - q.along.x * side * EDGE }
}

export interface Roadside { readonly root: Group; /** The roads as they run now, over this ground: what stands by them is laid again when they change; whether it was. */ along(ways: IsleWays, ground: IsleGround): boolean; /** Those who fell on a road, where they fell: laid again when it changes. */ fell(all: Isle['fell']): void; /** What the night left lying, and the lorries that take it (R409), as it is now. */ lies(all: readonly LitterNow[]): void; dispose(): void }
export function createRoadside(): Roadside {
  const root = new Group()
  let stands: AssetInstance | null = null, roads: IsleWays | null = null
  const lying = new Map<string, AssetInstance>()
  let laid: Isle['fell'], wreaths: AssetInstance[] = []
  const clear = (): void => { for (const w of wreaths) { w.root.removeFromParent(); w.dispose() } wreaths = [] }
  return {
    root,
    along(ways, ground) {
      if (ways === roads) return false
      roads = ways
      stands?.root.removeFromParent()
      stands?.dispose()
      const m = new Cut(lookStock('builder')), marks = landmarksOn(ways, ground)
      marks.forEach(({ what, of, x, z, turn }, i) => {
        if (what === 'bridge') m.at([x, 0, z], turn, () => bridge(m))
        // R432: the very thing that stands before that area's gate at night (R370); till 2026-12-27 a dead tree stood here for the weather mast.
        else if (of) { m.inks = inDaylight; m.at([x, 0, z], turn, () => areaThings.draw(m, of, 'mark', i), TIMES.mark); m.inks = null }
        else if (what !== 'gate') m.at([x, 0, z], turn, () => mark(m, what, i, DAY_INKS), what === 'garden' ? TIMES.garden : TIMES.mark)
      })
      // What belongs to the land before each zone's gate (R434).
      for (const { id } of ways.zones) {
        const { x, z } = ways.field(id), kind = FIELD_HOME[kindOf(id)], pivot = FIELD_MOTION[kind]?.pivot
        // Each cut by itself first, in its own frame: some of them are bent once they are cut, by where their corners lie.
        for (const [part, at] of [[hand.stands, [0, 0, 0]], ...(pivot === undefined ? [] : [[hand.moves, pivot] as const])] as const) {
          const own = new Cut(lookStock('builder'))
          part(own, kind)
          m.at([x, 0, z], 0.35, () => m.at([...at], 0, () => own.facets((corners, ink, surface) => { m.surface = surface; m.tri(`#${ink.toString(16).padStart(6, '0')}`, ...corners) })), TIMES.field)
        }
      }
      m.surface = tile.enamel
      m.shadowShape((p) => { for (const l of marks) if (l.what !== 'bridge') p.disc('#123849', l.x, 9, l.z, l.what === 'garden' ? 9 : 5, 8, 6) })
      stands = instance(m.finish())
      root.add(stands.root)
      return true
    },
    fell(all) {
      if (all === laid || roads === null) return
      laid = all
      clear()
      wreaths = (all ?? []).map(({ name, x, z }) => {
        const w = getAsset('prop.wreath', assetSpec('prop.wreath').size, wreathOf(name), 'builder'), at: Object3D = w.root
        const p = atTheEdge(roads!, { x, z })
        at.position.set(p.x, 0.1, p.z)
        at.rotation.y = Math.PI / 4
        at.scale.setScalar(5)
        root.add(at)
        return w
      })
    },
    lies(all) {
      const keep = new Set(all.flatMap((l) => [l.key, ...(l.lorry ? [`${l.key}:lorry`] : [])]))
      for (const [key, a] of lying) if (!keep.has(key)) { a.root.removeFromParent(); a.dispose(); lying.delete(key) }
      const put = (key: string, make: () => AssetInstance, times: number, at: Vec2, turn: number): void => {
        let a = lying.get(key)
        if (!a) { lying.set(key, (a = make())); a.root.scale.setScalar(times); root.add(a.root) }
        a.root.position.set(at.x, 0.1, at.z)
        a.root.rotation.y = turn
      }
      for (const l of all) {
        put(l.key, () => THING[l.what](), LITTER_TIMES[l.what], l.at, l.turn)
        if (l.lorry) put(`${l.key}:lorry`, () => posed('vehicle.box', 'closed', 9), LITTER_TIMES.jeep, l.lorry.at, l.lorry.turn)
      }
    },
    dispose() { clear(); for (const a of lying.values()) a.dispose(); lying.clear(); stands?.dispose(); root.removeFromParent() },
  }
}
