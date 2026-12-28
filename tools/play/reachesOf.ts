// Run by reaches.ts beside this.
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { picture, sheet } from '../look/cut-view.ts'
import { clipper, type Sight } from './clipsOf.ts'
import { begun } from './clipsNight.ts'
import { usableOf } from '../../src/core/breach/usable.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { legOver } from '../../src/core/journey/clock.ts'
import { nextLeg } from '../../src/core/journey/legs.ts'
import { FRESH_DRIVER, nextDriverStep } from '../../src/core/scripted/driverBot.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? '.audit/reaches', each = Number(arg('each', '2')), w = Number(arg('width', '480')), h = Math.round((w * 9) / 16)
const nights = [...arg('places', '').split(','), ...arg('journeys', '').split(',').map((x) => x.replace(':', '>')), ...arg('kept', '').split(',').map((x) => (x === '' ? '' : `kept=${x}`))].filter((x) => x !== '')

/** What his hands do now; the piece is the nearest thing drawn within a hand of where he reaches. */
function doing({ view, world }: Sight): string | null {
  const hands = view.hands
  if (hands == null) return null
  if (hands.reach !== null) {
    const { x, y, z } = hands.reach.at, r = 0.3, near = world({ min: { x: x - r, y: y - r, z: z - r }, max: { x: x + r, y: y + r, z: z + r } }), t = near.tri, p = new T.Vector3(x, y, z), tri = new T.Triangle(), q = new T.Vector3()
    let [least, what] = [r, 'nothing drawn']
    for (let i = 0, k = 0; i < t.length; i += 9, k++) {
      tri.a.set(t[i]!, t[i + 1]!, t[i + 2]!); tri.b.set(t[i + 3]!, t[i + 4]!, t[i + 5]!); tri.c.set(t[i + 6]!, t[i + 7]!, t[i + 8]!)
      const d = tri.closestPointToPoint(p, q).distanceTo(p)
      if (d < least) { least = d; what = near.what[k]! }
    }
    return `${hands.reach.grip} on ${what}${hands.reach.done === null ? '' : ', working'}`
  }
  if (hands.wheel !== undefined && hands.wheel.share > 0.95) return hands.wheel.key ? 'the key' : 'the wheel he drives by'
  if (hands.binding !== null) return 'winds a bandage'
  if (hands.took !== null) return `has taken: ${hands.took.what}`
  if (hands.bottle !== undefined) return hands.bottle.held === undefined ? 'a bottle' : 'a bottle, held out'
  if (hands.lamp?.on === true) return `his lamp, ${hands.gun ?? 'no gun'}`
  return hands.open > 0.9 ? `looks into the ${hands.gun}` : null
}

const inkOf = (what: string): readonly [number, number, number] => { let n = 7; for (const c of what) n = (n * 31 + c.charCodeAt(0)) >>> 0; const k = (i: number): number => 0.3 + (((n >>> (i * 5)) & 31) / 31) * 0.32; return [k(0) * 0.9, k(1), k(2)] }
function drawn({ view, camera, hands, world }: Sight): Uint8Array {
  const eye = view.camera.at, r = 6, near = world({ min: { x: eye.x - r, y: eye.y - r, z: eye.z - r }, max: { x: eye.x + r, y: eye.y + r, z: eye.z + r } }), things: T.Object3D[] = []
  const add = (place: Float32Array, paint: Float32Array): void => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(place, 3)); g.setAttribute('paint', new T.BufferAttribute(paint, 4)); things.push(new T.Mesh(g, new T.MeshBasicMaterial())) }
  const paint = new Float32Array((near.tri.length / 3) * 4)
  near.what.forEach((what, k) => { const ink = inkOf(what); for (let j = 0; j < 3; j++) paint.set([...ink, 0], (k * 3 + j) * 4) })
  add(new Float32Array(near.tri), paint)
  hands.updateMatrixWorld(true)
  const p = new T.Vector3(), from = new T.Vector3(eye.x, eye.y, eye.z)
  hands.traverseVisible((o) => {
    const mesh = o as T.Mesh, at = mesh.isMesh ? mesh.geometry.getAttribute('position') : undefined, own = mesh.isMesh ? mesh.geometry.getAttribute('paint') : undefined
    if (at === undefined || own === undefined || /flash|smoke/.test(mesh.name)) return
    // Nearer to his eye on the same line: over everything. Not the arm that something hides.
    const [first, count] = [mesh.geometry.drawRange.start, Math.min(at.count - mesh.geometry.drawRange.start, mesh.geometry.drawRange.count)], k = mesh.userData.unheld !== undefined && mesh.material === mesh.userData.unheld ? 1 : 0.2, place = new Float32Array(count * 3), ink = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      p.fromBufferAttribute(at, first + i).applyMatrix4(mesh.matrixWorld).sub(from).multiplyScalar(k).add(from)
      place.set([p.x, p.y, p.z], i * 3)
      ink.set([own.getX(first + i), own.getY(first + i), own.getZ(first + i), own.getW(first + i)], i * 4)
    }
    add(place, ink)
  })
  const look = new T.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).add(from)
  return picture(things, { eye: [eye.x, eye.y, eye.z], at: [look.x, look.y, look.z], fov: camera.fov, light: 'day', width: w, height: h })
}

const seen = new Map<string, number>(), pictures: { readonly said: string; readonly rgb: Uint8Array }[] = []
/** What E would do for him here, by its kind and what of it. */
function usedNow({ level, breach }: BreachAct): string | null {
  const u = usableOf(level, breach) as ({ readonly kind: string } & Readonly<Record<string, unknown>>) | null
  if (u === null) return breach.rooms?.move === undefined ? null : 'on a ladder'
  const more = ['part', 'what', 'does', 'piece'].map((k) => u[k]).filter((x) => typeof x === 'string')
  return [u.kind, ...more].join(' ')
}
/** That moment, apart from the night: he stands so for a second, and then holds E for `held` seconds; drawn at the end of each. */
function apart(act: BreachAct, said: string, held = [0.35, 1.2]): void {
  let last: Sight | null = null, now = act
  const looks = clipper(act, new Map(), (s) => { last = s }), step = (use: boolean): boolean => { const next = advanceBreach(now, { ...IDLE_INPUT, use }); if (!next.ok || next.state.act !== 'breach') return false; now = next.state; looks.looks(now, next.events, said); return true }
  const keep = (when: string): void => { if (last !== null) pictures.push({ said: `${said}, ${when}: ${doing(last) ?? 'nothing in hand'}`, rgb: drawn(last) }) }
  const waits = said.startsWith('on a ladder') ? 1 : 24
  for (let t = 0; t < waits && step(false); t++);
  keep('before it')
  let t = 0
  for (const until of held) { for (; t < until * TICK_HZ && step(true); t++); keep(`E held ${until} s`) }
  looks.dispose()
}
for (const night of nights) {
  const start = begun(night)
  let { act } = start, mind = FRESH_DRIVER, was: string | null = null
  for (let t = 0; t < Number(arg('minutes', '8')) * 60 * TICK_HZ; t++) {
    const s = nextDriverStep(act, 0.7, mind, start.isle !== null)
    mind = s.mind
    const next = advanceBreach(act, s.input)
    if (!next.ok || next.state.act !== 'breach') break
    act = next.state
    if (start.isle !== null && legOver(act)) { act = nextLeg(start.isle, act); mind = FRESH_DRIVER; was = null; continue }
    const now = act.breach.opening === null ? usedNow(act) : null
    if (now !== null && now !== was && (arg('only', '') === '' || arg('only', '').split(',').some((o) => now.includes(o)))) {
      const n = seen.get(now) ?? 0
      seen.set(now, n + 1)
      if (n < each) { const { x, y, z } = { y: act.breach.player.feet ?? 0, ...act.breach.player.at }; apart(act, `${now} (${night.slice(-22)} at ${x.toFixed(0)},${y.toFixed(0)},${z.toFixed(0)})`) }
    }
    was = now
  }
}
// States a page tool has kept (tools/look/lift-frames.ts --states and the like).
for (const file of arg('states', '').split(',').filter((x) => x !== '')) apart(JSON.parse(readFileSync(file, 'utf8')) as BreachAct, file.split('/').at(-1)!, [1.5])
if (pictures.length === 0) { console.log('nothing of that in these nights'); process.exit(0) }
const columns = Number(arg('columns', '6'))
sheet(`${out}/sheet.png`, pictures.map((x) => x.rgb), w, h, columns)
pictures.forEach((x, i) => console.log(`${Math.floor(i / columns) + 1}.${(i % columns) + 1}  ${x.said}`))
console.log([...seen].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n} x ${k}`).join('; '))
