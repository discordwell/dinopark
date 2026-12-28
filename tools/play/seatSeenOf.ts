/** R438: what of all the night draws comes near the eyes of whoever rides one of his coasters in the front seat (tools/play/seatSeen.ts, which loads this as Vite does). */
import * as T from 'three'
import { assetSpec } from '../../src/contract/asset-names.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { EntityView } from '../../src/contract/view.ts'
import { getAsset, registerAssets } from '../../src/assets/registry.ts'
import { heartAssets } from '../../src/assets/looks/brochure/areas/nightHeart.ts'
import { carPose, inCar } from '../../src/core/breach/seat.ts'
import { startGlass } from '../../src/core/breach/tunnels.ts'
import { coastersOf } from '../../src/core/breach/train.ts'
import { SEAT_NIGHT } from '../../src/core/data/seat.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { breachScenery, breachView } from '../../src/core/view/firstPersonView.ts'
import { nightStills } from '../../src/game/fp/stills.ts'
import { drawCableways } from '../../src/game/scene/cableway.ts'
import { drawCoasters } from '../../src/game/scene/coasterNight.ts'
import { createLand } from '../../src/game/scene/land.ts'
import { drawTunnels } from '../../src/game/scene/tunnelNight.ts'

export interface Row { readonly what: string; readonly off: number; readonly m: number; readonly up: number; readonly places: number; /** The nearest point of it. */ readonly at: string }
interface Eye { readonly x: number; readonly y: number; readonly z: number; readonly m: number }

registerAssets(heartAssets)

/** Metres between two places he is asked at; and the squares they are found by. */
const STEP = 0.5, CELL = 4
/** What goes with him, or is alive, or is no thing: his own train and its lamps, animals, what is held and thrown, rain. */
const NOT = /^(own:(car|head)|actor|headline|held|fx|own-hand|person|animal|glint)/

class Eyes {
  private readonly at = new Map<string, Eye[]>()
  readonly rows = new Map<string, { off: number; m: number; up: number; places: Set<number>; at: string }>()
  private readonly near: number
  constructor(all: readonly Eye[], near: number) {
    this.near = near
    for (const e of all) for (const dx of [-near, near]) for (const dz of [-near, near]) {
      const k = this.key(e.x + dx, e.z + dz), had = this.at.get(k)
      if (had === undefined) this.at.set(k, [e]); else if (had.at(-1) !== e) had.push(e)
    }
  }
  private key(x: number, z: number): string { return `${Math.floor(x / CELL)},${Math.floor(z / CELL)}` }
  /** One triangle, in the world. */
  meets(what: string, a: T.Vector3, b: T.Vector3, c: T.Vector3): void {
    const [x0, x1, z0, z1] = [Math.min(a.x, b.x, c.x), Math.max(a.x, b.x, c.x), Math.min(a.z, b.z, c.z), Math.max(a.z, b.z, c.z)], about: Eye[] = []
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) for (const e of this.at.get(`${i},${j}`) ?? []) {
      if (e.y + this.near > Math.min(a.y, b.y, c.y) && e.y - this.near < Math.max(a.y, b.y, c.y) && e.x + this.near > x0 && e.x - this.near < x1 && e.z + this.near > z0 && e.z - this.near < z1) about.push(e)
    }
    if (about.length === 0) return
    const t = new T.Triangle(a, b, c), p = new T.Vector3(), q = new T.Vector3()
    for (const e of about) {
      const off = t.closestPointToPoint(p.set(e.x, e.y, e.z), q).distanceTo(p)
      if (off >= this.near) continue
      const had = this.rows.get(what), places = had?.places ?? new Set<number>()
      places.add(Math.round(e.m))
      if (had === undefined || off < had.off) this.rows.set(what, { off, m: Math.round(e.m), up: q.y - e.y + SEAT_NIGHT.eye.up, places, at: `${q.x.toFixed(1)},${q.z.toFixed(1)},${q.y.toFixed(1)}` })
    }
  }
  all(root: T.Object3D, name: (o: T.Object3D, at: T.Vector3) => string): void {
    root.updateMatrixWorld(true)
    const [a, b, c, m] = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Matrix4()]
    root.traverse((o) => {
      const mesh = o as T.Mesh, position = mesh.isMesh ? (mesh.geometry.attributes['position'] as T.BufferAttribute | undefined) : undefined
      if (position === undefined || !mesh.visible) return
      const { index } = mesh.geometry, copies = (mesh as T.InstancedMesh).isInstancedMesh ? (mesh as T.InstancedMesh).count : 1
      for (let k = 0; k < copies; k++) {
        if ((mesh as T.InstancedMesh).isInstancedMesh) (mesh as T.InstancedMesh).getMatrixAt(k, m); else m.identity()
        m.premultiply(mesh.matrixWorld)
        for (let i = 0; i + 2 < (index?.count ?? position.count); i += 3) {
          a.fromBufferAttribute(position, index?.getX(i) ?? i).applyMatrix4(m)
          b.fromBufferAttribute(position, index?.getX(i + 1) ?? i + 1).applyMatrix4(m)
          c.fromBufferAttribute(position, index?.getX(i + 2) ?? i + 2).applyMatrix4(m)
          this.meets(name(mesh, a), a, b, c)
        }
      }
    })
  }
}

const missing = new Set<string>()
/** An entity as the entity layer lays it (src/game/render/entities.ts): a run in bays of its asset's length. */
function drawn(eyes: Eyes, e: EntityView): void {
  // The first person's own things and the like have no art here.
  if (missing.has(e.asset)) return
  try { getAsset(e.asset, assetSpec(e.asset).size, e.variant ?? 0, 'breach') } catch { missing.add(e.asset); console.log(`no art here for ${e.asset}: not looked at`); return }
  const { size } = assetSpec(e.asset), made = getAsset(e.asset, size, e.variant ?? 0, 'breach'), bays = e.length === null || e.clip !== null ? 1 : Math.max(1, Math.round(e.length / size[0])), long = e.length === null ? size[0] : e.length / bays
  if (e.clip !== null && made.clips.includes(e.clip)) made.setPose(e.clip, e.clipTime)
  for (let k = 0; k < bays; k++) {
    const holder = new T.Group(), inner = new T.Group()
    holder.position.set(e.at.x, e.at.y, e.at.z)
    holder.rotation.set(-(e.tilt ?? 0), e.facing, 0, 'YXZ')
    holder.scale.setScalar(e.scale)
    inner.position.x = e.length === null ? 0 : (k - (bays - 1) / 2) * long
    inner.scale.x = long / size[0]
    inner.add(made.root)
    holder.add(inner)
    eyes.all(holder, () => `${e.asset} ${e.key.replace(/-?\d+(?:\.\d+)?/g, '#')}`)
  }
}

export function seenFromSeat(act: BreachAct, near: number): { readonly coaster: string; readonly rows: readonly Row[] }[] {
  const { level } = act, scenery = breachScenery(level, act.park, act.risk), land = level.land === undefined ? null : createLand(level.land, scenery.wells), stills = nightStills(scenery)
  const cables = drawCableways(scenery.own).pieces, rails = drawCoasters(scenery.own).pieces, glass = drawTunnels(scenery.own)
  glass.show(act.breach.glass ?? startGlass(level))
  return coastersOf(level).filter((c) => c.free === true).map((c) => {
    const E = SEAT_NIGHT.eye, places = Array.from({ length: Math.floor(c.long / STEP) }, (_, i): Eye => { const p = inCar(carPose(c, i * STEP), 0, E.up, -E.back); return { x: p.x, y: p.y, z: p.z, m: i * STEP } }), eyes = new Eyes(places, near), patches = new Set<string>(), keys = new Set<string>()
    for (const e of stills) drawn(eyes, e)
    for (const g of cables) eyes.all(g, () => `cable ${g.name}`)
    for (const g of rails) eyes.all(g, () => g.name)
    for (const g of glass.pieces) eyes.all(g, () => 'glass')
    for (let i = 0; i < places.length; i += Math.round(20 / STEP)) {
      const at = { x: places[i]!.x, z: places[i]!.z }
      if (land !== null) {
        land.follow(at.x, at.z, true, Infinity)
        for (const patch of land.group.children) if (!patches.has(patch.name)) { patches.add(patch.name); eyes.all(patch, () => `land ${patch.name.replace(/-?\d+(?:\.\d+)?/g, '#')}`) }
      }
      const there: BreachAct = { ...act, breach: { ...act.breach, opening: null, player: { ...act.breach.player, at, feet: groundAt(level, at), inside: null, underground: null } } }
      for (const e of breachView(there, []).entities) if (!NOT.test(e.key) && e.asset !== 'fp.map' && !keys.has(e.key)) { keys.add(e.key); if (Math.abs(e.at.x - at.x) < 40 && Math.abs(e.at.z - at.z) < 40) drawn(eyes, e); else keys.delete(e.key) }
    }
    return { coaster: c.of.name, rows: [...eyes.rows].map(([what, r]) => ({ what, off: r.off, m: r.m, up: r.up, places: r.places.size, at: r.at })).sort((a, b) => a.off - b.off) }
  })
}
