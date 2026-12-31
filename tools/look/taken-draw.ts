// Run by taken.ts beside this.
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { FirstPersonView } from '../../src/contract/view.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { lastSight } from '../../src/game/fp/death.ts'
import { createOwnHandsLayer } from '../../src/game/fp/ownHands.ts'
import { drawnNight } from '../actors/drawnBody.ts'
import { picture, sheet } from './cut-view.ts'

const args = process.argv.slice(2), opt = (name: string, or: string): string => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1]! : or)
const width = Number(opt('width', '480')), height = Math.round((width * 9) / 16), light = opt('light', 'night') as 'night' | 'day', times = opt('times', '0.6,0.84,1.16,1.44,1.56,1.68,1.8,1.92').split(',').map(Number)
const CELLS: Readonly<Record<string, { from(cells: number[]): Uint8Array | Int16Array }>> = { kind: Uint8Array, owner: Int16Array, pathParent: Int16Array, laneParent: Int16Array }
let act = JSON.parse(readFileSync(args[1]!, 'utf8'), (key, value: unknown) => (Object.hasOwn(CELLS, key) && typeof value === 'object' && value !== null && !Array.isArray(value) && '0' in value ? CELLS[key]!.from(Object.values(value) as number[]) : value)) as BreachAct

const night = drawnNight(act), eye = new T.Group(), hands = createOwnHandsLayer(eye, () => {}, () => {}), animals = (e: { readonly asset: string }): boolean => e.asset.startsWith('animal.')
let from: FirstPersonView | null = null, last: FirstPersonView | null = null, clock = 1
for (let i = 0; i < 20 * TICK_HZ && from === null; i++) {
  const p = act.breach.player, a = act.breach.actors.filter((x) => x.mode !== 'dead' && x.kind !== 'compy').sort((x, y) => Math.hypot(x.at.x - p.at.x, x.at.z - p.at.z) - Math.hypot(y.at.x - p.at.x, y.at.z - p.at.z))[0]
  const turn = a === undefined ? 0 : Math.atan2(a.at.x - p.at.x, a.at.z - p.at.z) - Math.PI - p.yaw, next = advanceBreach(act, { ...IDLE_INPUT, yawDelta: Math.max(-0.1, Math.min(0.1, Math.atan2(Math.sin(turn), Math.cos(turn)))) })
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the night')
  act = next.state
  clock += 1 / TICK_HZ
  const view = breachView(act, next.events)
  if (view.taken !== undefined && last !== null) { from = last; last = view } else { last = view; night.show(view, animals, clock) }
}
if (from === null || last?.taken === undefined) throw new Error('nothing took him in 20 s')
const taken = last.taken

/** What is drawn, as `cut-view.ts` paints it: every corner in the world, its paint its own. */
function flat(of: T.Object3D, only?: string): T.Mesh[] {
  const out: T.Mesh[] = [], p = new T.Vector3()
  of.updateMatrixWorld(true)
  of.traverseVisible((o) => {
    const mesh = o as T.Mesh, { position, paint, flesh, skinIndex } = mesh.isMesh ? mesh.geometry.attributes : {}
    if (position === undefined || (paint === undefined && flesh === undefined) || (mesh as T.InstancedMesh).isInstancedMesh || (only !== undefined && skinIndex === undefined && o.userData.of === undefined)) return
    const index = mesh.geometry.index, n = index?.count ?? position.count, at = new Float32Array(n * 3), ink = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) {
      const k = index ? index.getX(i) : i
      p.fromBufferAttribute(position, k)
      if ((mesh as T.SkinnedMesh).isSkinnedMesh) (mesh as T.SkinnedMesh).applyBoneTransform(k, p)
      p.applyMatrix4(mesh.matrixWorld).toArray(at, i * 3)
      const of_ = (paint ?? flesh)!
      ink.set([of_.getX(k), of_.getY(k), of_.getZ(k), 0], i * 4)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(at, 3))
    g.setAttribute('paint', new T.BufferAttribute(ink, 4))
    out.push(new T.Mesh(g, new T.MeshBasicMaterial()))
  })
  return out
}
const pictures: Uint8Array[] = [], about: Uint8Array[] = []
let next = 0
for (let t = 0; next < times.length; t += 1 / 60) {
  const view = lastSight(from, t, taken)
  night.show(view, animals, clock + t)
  hands.draw(view.hands ?? null, night.camera, 1 / 60)
  if (t < times[next]!) continue
  const back = new T.Group(), own = new T.Group()
  back.matrixAutoUpdate = false
  back.matrix.copy(night.camera.matrixWorldInverse)
  const beasts = flat(night.root)
  back.add(...beasts)
  for (const m of flat(eye)) own.add(m)
  pictures.push(picture([back, own], { eye: [0, 0, 0], at: [0, 0, -1], fov: view.camera.fovDegrees, width, height, light, lamps: [[0.3, 0.5, 0.4, 1.3], [-0.9, 0.2, -0.3, 0.4]] }))
  if (next++ === 0) {
    // Round about it: its head in the middle.
    const e = view.entities.find((x) => x.key === taken.by)!.over!.eye
    for (const [x, y, z] of [[0.9, 0.3, 0.9], [-0.9, 0.3, 0.9], [1.3, 0.2, -0.5], [-1.3, 0.2, -0.5]] as const) about.push(picture(flat(night.root), { eye: [e.x + x, e.y + y, e.z + z], at: [e.x, e.y - 0.05, e.z], fov: 50, width, height, light: 'day' }))
  }
}
sheet(args[0]!, pictures, width, height, Number(opt('columns', '4')))
if (args.includes('--about')) sheet(args[0]!.replace(/\.png$/, '-about.png'), about, width, height, 2)
night.dispose()
