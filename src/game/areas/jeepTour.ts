/**
 * The jeeps in the yard of the open range, for one on his feet (R444): from above they are drawn four times as large as they are; beside him three stand there as jeeps are, and one of them takes
 * him round the range, a keeper at the wheel, by the way jeepWay.ts finds. It stops for whatever stands before it and slows by the herds. He gets on and off in the yard: out there are the animals.
 */
import type { Object3D } from 'three'
import { YARD_JEEPS } from '../../assets/looks/brochure/areas/hearts.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
import { heartOf } from '../../core/data/areas.ts'
import { JEEP } from '../../core/data/journey.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import type { Round, Stand } from '../../core/geom/drawnWorld.ts'
import { COMFORT } from '../../core/view/comfort.ts'
import type { Walker } from '../builder/crowd.ts'
import { alongWay, jeepWay, wayLong, type Spot } from './jeepWay.ts'
import type { Carries } from './perch.ts'

/** Metres a second it goes, by a herd, and past one that will not go; metres a second a second it gains and brakes, and that a bend may press him aside. */
const PACE = { goes: 7, by: 3.4, past: 1.4, gains: 2.2, brakes: 3.5, aside: 2.2 } as const
/** Metres from an animal within which it goes slowly, and before it at which it stops; how wide that is; and the seconds after which it goes on past. */
const ANIMALS = { slows: 24, stops: 8, wide: 2.6, waits: 5 } as const
/** Seconds from his getting in to its setting off; metres from its middle within which he gets in. */
const SETS_OFF = 1.6, ON = 4.2
/** In its own metres, its nose to +Z and its left to +X: he sits on the driver's right; the driver and two behind, and how high their feet are. */
const HIS = { left: JEEP.seat.right, ahead: JEEP.seat.ahead, eye: JEEP.seat.eye } as const
const OTHERS = [[-JEEP.seat.right, -0.28], [0.42, -1.12], [-0.42, -1.12]] as const, FEET = 0.32
/** How far and how fast it rocks as it goes, and seconds between two sounds of its motor by its pace. */
const ROCKS = { m: 0.018, turn: 0.006 } as const, MOTOR = { drives: 0.9, rolls: 1.1, idles: 1.4 } as const

export interface JeepTour {
  /** Once a frame while he is on his feet in this area; `animals`: those of its ranges, `up`: metres the ground is raised at a place. */
  draw(a: AreaReading, seconds: number, animals: readonly Spot[], up: (x: number, z: number) => number): void
  /** He is on his feet here no more. */
  gone(): void
  /** The one he can get into from where he stands. `off`: the nearest place to one where he has room; `guests`: how many ride behind him. */
  at(s: Stand, off: (x: number, z: number) => { readonly x: number; readonly z: number; readonly feet: number } | null, guests: () => number): (() => Carries) | null
  /** Where the one is that he rides in, a little before its nose; null while he is in none. */
  goes(): Spot | null
  /** The driver and those behind him. */
  people(): readonly Walker[]
  /** Its body, for whoever walks. */
  rounds(): readonly Round[]
  dispose(): void
}

export function createJeepTour(parent: Object3D): JeepTour {
  // Each hangs in the area by itself, by its name: so what he walks on is read off them too (footing.ts).
  const jeeps: AssetInstance[] = [], shows = (yes: boolean): void => { for (const j of jeeps) j.root.visible = yes }
  let yard: { readonly key: string; readonly stands: readonly (Spot & { readonly facing: number })[]; readonly cells: readonly number[]; readonly a: AreaReading } | null = null
  /** His: which of the three, its way, how far along it is, how fast, and since when it has stood before something. */
  let his: { readonly k: number; readonly way: readonly Spot[]; s: number; v: number; t: number; held: number; on: boolean; n: number } | null = null
  let clock = 0, animals: readonly Spot[] = [], motorAt = -9, up = (_x: number, _z: number): number => 0

  const place = (k: number, x: number, z: number, facing: number): void => {
    const o = jeeps[k]!.root, dx = Math.sin(facing) * 1.6, dz = Math.cos(facing) * 1.6, rise = up(x + dx, z + dz) - up(x - dx, z - dz)
    o.position.set(x, up(x, z) + 0.04, z)
    o.rotation.set(-Math.atan2(rise, 3.2), facing, 0, 'YXZ')
    o.updateMatrixWorld(true)
  }
  const read = (a: AreaReading): void => {
    const range = a.ranges.find((r) => r.jeeps), piece = heartOf(a.area).pieces.find((p) => p.what === 'jeepYard')
    if (!range || !piece) { yard = null; return }
    const x = (piece.x + piece.w / 2) * M, z = (piece.y + piece.d / 2) * M, cells = range.ground.cells.filter((c) => a.area.site.terrain[c] !== 'water')
    const key = `${a.area.id}:${cells.length}:${cells[0]}:${cells.at(-1)}`
    if (yard?.key !== key) yard = { key, cells, a, stands: YARD_JEEPS.map(([dx, dz, facing]) => ({ x: x + dx, z: z + dz, facing })) }
  }
  /** How fast it may go now, for what is about it. */
  const pace = (h: NonNullable<typeof his>, seconds: number): number => {
    const p = alongWay(h.way, h.s), sin = Math.sin(p.facing), cos = Math.cos(p.facing)
    let slow = false, before = false
    for (const q of animals) {
      const dx = q.x - p.x, dz = q.z - p.z, ahead = dx * sin + dz * cos, side = Math.abs(dx * cos - dz * sin)
      if (Math.hypot(dx, dz) < ANIMALS.slows) slow = true
      if (ahead > 0 && ahead < ANIMALS.stops && side < ANIMALS.wide) before = true
    }
    h.held = before ? h.held + seconds : Math.max(0, h.held - seconds * 2)
    // And round a bend no faster than one likes to sit through, seen a little ahead.
    const bends = [0, 4, 8].map((d) => { const a = alongWay(h.way, h.s + d).facing, b = alongWay(h.way, h.s + d + 2).facing; return Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) / 2 })
    return Math.min(Math.sqrt(PACE.aside / Math.max(1e-3, ...bends)), before ? (h.held > ANIMALS.waits ? PACE.past : 0) : slow ? PACE.by : PACE.goes)
  }
  const drive = (h: NonNullable<typeof his>, seconds: number): void => {
    h.t += seconds
    const long = wayLong(h.way), left = long - h.s
    if (!h.on || h.t < SETS_OFF || left <= 0.02) { h.v = 0; return }
    const most = Math.min(pace(h, seconds), Math.sqrt(2 * PACE.brakes * 0.5 * left) + 0.15)
    h.v = most > h.v ? Math.min(most, h.v + PACE.gains * seconds) : Math.max(most, h.v - PACE.brakes * seconds)
    h.s = Math.min(long, h.s + h.v * seconds)
  }
  const home = (h: NonNullable<typeof his>): boolean => h.s <= 0 || h.s >= wayLong(h.way) - 0.05

  return {
    draw(a, seconds, all, raised) {
      clock += seconds; animals = all; up = raised
      read(a)
      shows(yard !== null)
      if (!yard) return
      if (!jeeps.length) for (let k = 0; k < yard.stands.length; k++) { const j = getAsset('prop.jeep', assetSpec('prop.jeep').size, 0, 'builder'); j.setPose('idle', 0); j.root.name = 'prop.jeep'; jeeps.push(j); parent.add(j.root) }
      if (his) drive(his, seconds)
      yard.stands.forEach((s, k) => { if (his?.k === k) { const p = alongWay(his.way, his.s); place(k, p.x, p.z, p.facing) } else place(k, s.x, s.z, s.facing) })
    },
    gone() { shows(false); his = null; for (const j of jeeps) j.root.name = 'prop.jeep' },
    at(s, off, guests) {
      if (!yard || his?.on) return null
      const { stands, cells, a } = yard, k = stands.findIndex((q, i) => { const p = jeeps[i]?.root.position ?? q; return Math.hypot(p.x - s.x, p.z - s.z) < ON })
      if (k < 0) return null
      return () => {
        const from = stands[k]!, way = jeepWay(a.area, cells, from), eyes = jeeps[k]!.root
        let last = -1
        return {
          at: { x: from.x, z: from.z }, half: 24, waits: 1, ahead: { yaw: 0, pitch: 0 }, up: 1.1, down: -1.1,
          now: () => (his?.k === k ? 'open' : null),
          sits() { eyes.name = 'his jeep'; his = { k, way: way.length ? way : [from, from], s: 0, v: 0, t: 0, held: 0, on: true, n: Math.min(OTHERS.length - 1, guests()) } },
          slow: () => 1,
          eyes(yaw, _pitch, _seconds, eye, turn) {
            const v = his?.v ?? 0, rock = COMFORT.shake * Math.min(1, v / PACE.goes)
            turn.copy(eyes.quaternion)
            // He leans a little to the side he looks out of.
            eye.set(HIS.left + 0.16 * Math.sin(yaw), HIS.eye + ROCKS.m * rock * (Math.sin(clock * 9.1) + Math.sin(clock * 14.3)), HIS.ahead).applyMatrix4(eyes.matrixWorld)
            return ROCKS.turn * rock * Math.sin(clock * 7.7)
          },
          hears(sound) {
            const v = his?.v ?? 0, is = v > 5 ? 'drives' : v > 0.6 ? 'rolls' : 'idles'
            if (last < 0) { last = 0; sound('jeep.shuts', 0.5); motorAt = clock; return }
            if (clock - motorAt > MOTOR[is]) { motorAt = clock; sound(`jeep.${is}`, 0.45) }
          },
          off() { if (!his || !home(his)) return null; const p = eyes.position, f = eyes.rotation.y; return off(p.x - Math.cos(f) * 2.1, p.z + Math.sin(f) * 2.1) },
          out() { if (his) his.on = false },
        }
      }
    },
    goes() { if (!his?.on) return null; const p = alongWay(his.way, his.s); return { x: p.x + Math.sin(p.facing) * 4, z: p.z + Math.cos(p.facing) * 4 } },
    people() {
      if (!his?.on) return []
      const o = jeeps[his.k]!.root, f = o.rotation.y, sin = Math.sin(f), cos = Math.cos(f)
      return OTHERS.slice(0, his.n + 1).map(([left, ahead], i) => ({ x: o.position.x + cos * left + sin * ahead, y: o.position.y + FEET, z: o.position.z - sin * left + cos * ahead, facing: f, variant: 5 + i * 17, clip: 'sit' as const, sits: true as const }))
    },
    rounds() {
      if (!his || his.on) return []
      const o = jeeps[his.k]!.root, f = o.rotation.y
      return [-1.2, 0, 1.2].map((d) => ({ x: o.position.x + Math.sin(f) * d, z: o.position.z + Math.cos(f) * d, r: 1.15 }))
    },
    dispose() { for (const j of jeeps) { j.root.removeFromParent(); j.dispose() } },
  }
}
