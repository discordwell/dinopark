/**
 * The gondolas from zone to zone (notes/design/13, "From zone to zone") as the page draws them: all of them by one scene, whole, in the island's own metres, in no zone's stage. So a cable goes over the
 * line between two zones, and over the land between, without a break; from far off, where the other zones are pictures laid flat, it lies over those; and he who rides in a cabin from one zone into the
 * next has nothing made anew on the way.
 */
import { Group, Object3D, type Mesh } from 'three'
import { guestOutfits, movingShadows, shadowPass } from '../../assets/looks/brochure/index.ts'
import { GONDOLA } from '../../assets/looks/brochure/gondola/index.ts'
import { ISLAND, lineBy } from '../../core/areas/farGround.ts'
import { areaOf, areaUnder, type Isle } from '../../core/areas/state.ts'
import { areaSpec, type HeartId } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { postAt } from '../../core/frontback/line.ts'
import { N, type FbLine, type FbPark } from '../../core/frontback/park.ts'
import { createCrowd, type Walker } from '../builder/crowd.ts'
import { createGondolaScene, type Placed } from '../builder/gondolaScene.ts'
import { rideRoomOf } from '../builder/rideRoom.ts'
import { cabinNow } from '../running/cabinNow.ts'
import type { CarNow } from '../running/rideHand.ts'
import { stationStairs, type Stairs } from '../running/stairs.ts'

/** Over the pictures of the other zones (areasScene.ts `photograph`: 6 and a little), which are drawn over whatever stands. */
const OVER_PICTURES = 8
/** The most who sit in a cabin with him (fellows.ts). */
const WITH_HIM = 8

export interface FarNow {
  /** The line a hand draws itself just now. */
  readonly held: number | null
  /** Ticks the cables have run. */
  readonly clock: number
  readonly seconds: number
  readonly half: number
  readonly mpp: number
}
export interface FarScene {
  /** Hangs in the island's own metres. */
  readonly root: Group
  /** What of it stands, for the ground he walks on, and what that changes with. */
  readonly stands: Group
  laid(): string
  frame(isle: Isle, s: FarNow): void
  /** Where a person in a cabin sits, in the metres of a zone; null for a line that is not drawn. */
  seat(zone: HeartId, line: number, cabin: number, k: number): Placed | null
  /** A cabin of an open line as it is now, for whoever sits in it: the cabin itself in the scene, and where it stands in the metres of a zone. */
  car(zone: HeartId, line: number, cabin: number): CarNow | null
  /** How many cabins an open line has. */
  cabins(line: number): number
  /** The one he sits in. */
  mine(at: { readonly ride: number; readonly k: number } | null): void
  /** The stairs of every station of an open line, by whichever zone's metres. */
  stairs(zone: HeartId): readonly Stairs[]
  /** Those who ride with him, in the metres of a zone. */
  fellows(zone: HeartId, all: readonly Walker[], time: number): void
  /** When all of it is where it is in this frame. */
  shades(): void
  dispose(): void
}

/** The same ground for every line: each of their posts says itself what it stands on. */
const NOWHERE: Pick<FbPark, 'terrain'> = { terrain: Array<FbPark['terrain'][number]>(N).fill('open') }

export function createFarScene(): FarScene {
  const root = new Group(), stands = new Group(), moves = new Group(), hangs = new Object3D(), riders = createCrowd(moves, 'person.guest', guestOutfits, WITH_HIM)
  root.name = 'the long lines'
  root.add(stands, moves, hangs)
  let scene: ReturnType<typeof createGondolaScene> | null = null, ordered = '', his: { readonly line: number; readonly cabin: number } | null = null, clock = 0
  /** What the last frame's stands and moves change with; and how often those who ride with him have been others. */
  let keys: { readonly still: string; readonly moving: string } = { still: '', moving: '' }, seated = 0
  let known: { readonly far: Isle['far']; readonly areas: Isle['areas']; readonly lines: readonly FbLine[]; readonly park: FbPark; readonly stairs: readonly Stairs[] } | null = null
  interface Shade<P> { pass: P | null; key: string }
  const shade: { readonly still: Shade<ReturnType<typeof shadowPass>>; readonly moving: Shade<ReturnType<typeof movingShadows>> } = { still: { pass: null, key: '' }, moving: { pass: null, key: '' } }
  const shut = (s: Shade<{ readonly mesh: Mesh; dispose(): void }>): void => { s.pass?.mesh.removeFromParent(); s.pass?.dispose(); s.pass = null; s.key = '' }
  /** Its shadow is cut by its own metres: the group is at the scene's corner meanwhile. */
  const cast = <P extends { readonly mesh: Mesh; dispose(): void }>(s: Shade<P>, cut: (roots: readonly Object3D[]) => P, of: Group, key: string): void => { shut(s); s.key = key; s.pass = cut([of]); s.pass.mesh.name = 'shadows'; root.add(s.pass.mesh) }
  const drop = (): void => { scene?.dispose(); scene = null; known = null; ordered = ''; shut(shade.still); shut(shade.moving) }
  const lineOf = (id: number): FbLine | undefined => known?.lines.find((l) => l.id === id && l.open)
  /** From the island's metres to a zone's. */
  const from = (zone: HeartId): { readonly x: number; readonly z: number } => areaSpec(zone)

  return {
    root, stands,
    laid: () => (scene ? keys.still : ''),
    frame(isle, { held, clock: now, seconds, half, mpp }) {
      if (!isle.far?.length) { if (scene) drop(); return }
      if (!scene) { scene = createGondolaScene(); stands.add(scene.still); moves.add(scene.moving) }
      clock = now
      // The same lines for as long as they are, and the zones they stand in: what a cabin does is kept by its line (cabins.ts).
      if (known?.far !== isle.far || known.areas !== isle.areas) {
        const was = known?.lines ?? [], { decor: _d, crated: _c, lines: _l, lineBack: _b, coasters: _k, coasterBack: _r, chalk: _h, farLines: _f, about: _a, ...bare } = isle.areas[0]!.site
        const lines = isle.far.filter((l) => l.posts.every((p) => areaOf(isle, p.zone))).map((l) => { const next = lineBy(isle, l, ISLAND); return was.find((x) => x.id === l.id && JSON.stringify(x) === JSON.stringify(next)) ?? next })
        known = {
          far: isle.far, areas: isle.areas, lines, park: { ...bare, ...NOWHERE, pens: [], buildings: [], grounds: [] },
          stairs: lines.flatMap((l) => (l.open ? l.posts.flatMap((p) => { if (p.what !== 'station') return []; const at = postAt(p); return [stationStairs({ x: at.x * M, z: at.y * M, turn: p.turn }, 'cabin', GONDOLA.station.deckM, l.id)] }) : [])),
        }
      }
      const lines = held === null ? known.lines : known.lines.filter((l) => l.id !== held)
      keys = scene.frame({
        park: known.park, lines, drawn: null, clock, test: null, mine: his, resting: new Set(lines.filter((l) => !l.open).map((l) => l.id)), half, mpp,
        // A station's posts keep clear of whatever rides go by in the zone it stands in.
        room: { strikes(x, z, r, low, top) { const a = areaUnder(isle, { x, z }), s = a && areaSpec(a.id); return a !== undefined && rideRoomOf(a.site)?.strikes(x - s!.x, z - s!.z, r, low, top) === true } },
      }, seconds)
      const key = `${keys.still}#${keys.moving}#${Math.round(Math.log2(mpp) * 4)}`
      if (key !== ordered) { ordered = key; for (const g of [scene.still, scene.moving]) g.traverse((o) => { o.renderOrder = OVER_PICTURES }) }
    },
    shades() {
      if (!scene) return
      const moving = `${keys.moving}#${seated}`
      if (keys.still !== shade.still.key) {
        const at = root.position.clone()
        root.position.set(0, 0, 0)
        cast(shade.still, shadowPass, stands, keys.still)
        root.position.copy(at)
      }
      if (moving !== shade.moving.key) cast(shade.moving, movingShadows, moves, moving)
      shade.moving.pass?.update()
    },
    seat(zone, line, cabin, k) {
      const p = scene?.seat(line, cabin, k), o = from(zone)
      return p ? { ...p, x: p.x - o.x, z: p.z - o.z } : null
    },
    car(zone, id, k) {
      const l = lineOf(id), car = l && scene?.cabin(id, k), o = from(zone)
      if (!l || !car || k >= l.cabins) return null
      // The cabin itself hangs in nothing, for it is drawn with all the others at once: whoever sits in it asks one that hangs where the lines do.
      hangs.position.copy(car.position); hangs.quaternion.copy(car.quaternion); hangs.scale.copy(car.scale)
      const c = cabinNow(NOWHERE, l, k, clock, hangs, 0)
      return c.stop ? { ...c, stop: { ...c.stop, x: c.stop.x - o.x, z: c.stop.z - o.z } } : c
    },
    cabins: (id) => lineOf(id)?.cabins ?? 0,
    mine(at) { his = at && { line: at.ride, cabin: at.k } },
    stairs(zone) {
      const o = from(zone), by = (p: { readonly x: number; readonly z: number }): { x: number; z: number } => ({ x: p.x - o.x, z: p.z - o.z })
      return (known?.stairs ?? []).map((s) => ({ ...s, foot: by(s.foot), top: by(s.top), on: by(s.on), of: { ...s.of!, ...by(s.of!) } }))
    },
    fellows(zone, all, time) {
      const o = from(zone)
      if (riders.draw(all.slice(0, WITH_HIM).map((w) => ({ ...w, x: w.x + o.x, z: w.z + o.z })), time, 1)) seated++
    },
    dispose() { drop(); riders.dispose(); root.removeFromParent() },
  }
}
