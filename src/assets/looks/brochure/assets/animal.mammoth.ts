import * as T from 'three'
import {
  define, eyes, hide, instance, invisiblePivot, loft, paper, ring, sides, solveJoint, step, tau, tile,
  type Cut, type Press, type V,
} from '../kit.ts'
import { refresh } from '../batches.ts'
import { distant, distantResident } from '../distant.ts'

const adult = { hem: '#492338', shade: '#742e2b', wool: '#ac4827', sun: '#da702c', curl: '#f69237' }
const ginger = { hem: '#7f3029', shade: '#b74a22', wool: '#e46a25', sun: '#ff9e36', curl: '#ffbc4e' }
type Coat = typeof adult

// Sweep sections perpendicular to the curve, including the turn back
// towards the face. Widen the ivory at map distance to keep the hook.
function tusk(m: Cut, side: number, far: boolean) {
  m.surface = tile.tooth
  const path = [
    [0.35, -0.32, 0.47, 0.23], [0.54, -0.72, 0.71, 0.203], [0.73, -0.96, 1.08, 0.18],
    [0.88, -1.02, 1.47, 0.15], [0.94, -0.95, 1.84, 0.136], [0.92, -0.72, 2.14, 0.114],
    [0.79, -0.38, 2.31, 0.092], [0.59, -0.04, 2.32, 0.064], [0.36, 0.24, 2.18, 0.008],
  ] as const
  const n = far ? 5 : 9
  const loops = path.map(([x, y, z, r], i) => {
    const a = path[i - 1] ?? path[i]!, b = path[i + 1] ?? path[i]!
    const angle = Math.atan2(b[1] - a[1], b[2] - a[2])
    const w = r * (far ? 1.46 : 1)
    return ring(n, (s, c) => [side * x + s * w, y + c * w * Math.cos(angle), z - c * w * Math.sin(angle)])
  })
  for (let j = 1; j < loops.length; j++) {
    const a = loops[j - 1]!, b = loops[j]!
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n
      const color = j === 1 ? '#d99b59' : j === 2 ? '#ffe4a4' : paper
      m.quad(color, a[i]!, b[i]!, b[k]!, a[k]!)
    }
  }
}

function face(m: Cut, p: Coat, calf: boolean, far: boolean) {
  const n = far ? 8 : 12
  m.lathe((i, j) => j < 2 ? p.shade : j >= 4 ? p.sun : i === 0 || i === n - 1 ? p.wool : p.shade, [
    [-0.79, 0.28, 0.33, 0, 0.08], [-0.51, 0.61, 0.63], [0, 0.78, 0.79],
    [0.46, 0.74, 0.73, 0, -0.05], [0.88, 0.5, 0.51, 0, -0.09], [1.03, 0.21, 0.24, 0, -0.07],
  ], n)
  m.endShadow()
  for (const s of sides) {
    // Folded ears sit low against the cheek, with a darker turn inside.
    m.lathe((i, j) => j === 0 ? p.hem : i <= 1 ? p.wool : p.shade, [
      [-0.54, 0.08, 0.13, s * 0.84, -0.3],
      [-0.05, 0.21, 0.4, s * 0.83, -0.25],
      [0.43, 0.15, 0.33, s * 0.7, -0.21],
    ], far ? 4 : 8)
    if (!far) {
      m.lathe(p.wool, [
        [-0.31, 0.04, 0.08, s * 1.01, -0.31],
        [0.13, 0.095, 0.26, s * 0.96, -0.26],
        [0.39, 0.04, 0.21, s * 0.81, -0.2],
      ], 6)
      m.beam(p.sun, [s * 0.675, 0.23, 0.315], [s * 0.405, 0.33, 0.68], 0.12)
    }
    if (!calf) tusk(m, s, far)
    m.surface = tile.hide
  }
  if (!far) {
    eyes(m, [0.584, 0.071, 0.53], calf ? 0.175 : 0.134, 0.88)
    // A swept fringe from the crown to the bridge of the trunk.
    for (let i = -2; i <= 2; i++) {
      const x = 0.19 * i, z = 0.81 - 0.045 * i * i
      m.lathe((_, j) => j === 0 ? p.wool : i % 2 ? p.sun : p.curl, [
        [0.31 + 0.086 * Math.abs(i), 0.018, 0.021, x - 0.08, z],
        [0.67, 0.155, 0.144, x, z - 0.23],
        [0.97 - 0.035 * i * i, 0.097, 0.08, x * 0.76 + 0.08, 0.18],
      ], 5)
    }
  }
}

// Two layers of hanging guard hair over the sloping back. Keep the
// staggered lower points in silhouette, even on the far cut.
function coat(m: Cut, p: Coat, far: boolean) {
  const n = far ? 8 : 12
  loft(m, [
    [-2.76, 1.69, 0.36, 0.52], [-2.47, 1.75, 0.72, 0.9], [-2.03, 1.84, 0.9, 1.02],
    [-1.27, 1.92, 1, 1.1], [-0.61, 1.99, 1.04, 1.16], [-0.13, 2.05, 0.97, 1.15],
    [0.29, 2.06, 0.86, 0.97], [0.65, 2.1, 0.65, 0.78],
  ], (_, i) => {
    const h = Math.min(i, n - 1 - i)
    return h === 0 ? p.sun : h < n / 4 ? p.wool : h > n / 4 ? p.hem : p.shade
  }, n)
  m.endShadow()
  for (const s of sides) {
    for (let j = 0; j < 8; j++) {
      const z = -2.34 + 0.368 * j
      const w = 1.03 - 0.105 * (z + 1) ** 2
      const a: V = [s * w * 0.85, 2.32, z - 0.22]
      const b: V = [s * w * 0.86, 2.33, z + 0.23]
      const fold: V = [s * (w + 0.073), 1.58, z - 0.04]
      const tip: V = [s * (w - 0.06), 0.55 + 0.15 * (j % 3), z - 0.21]
      const left: V = [s * (w - 0.12), 1.12, z - 0.32]
      const right: V = [s * (w - 0.13), 1.05, z + 0.13]
      m.tri(p.wool, a, b, fold)
      m.tri(p.shade, a, left, fold)
      m.tri(j % 3 === 2 ? p.wool : p.shade, fold, right, b)
      m.tri(p.hem, left, tip, fold)
      m.tri(p.shade, tip, right, fold)
      if (far) continue
      const top: V = [s * w * 0.65, 2.69 + z * 0.12, z + 0.13]
      const point: V = [s * (w + 0.09), 1.32 + (j % 2) * 0.22, z - 0.23]
      const ridge: V = [s * (w + 0.076), 2.13, z + 0.065]
      for (const k of sides) {
        const edge: V = [s * (w + 0.02), 1.94, z + k * 0.23]
        m.tri(k > 0 ? p.sun : p.wool, top, ridge, edge)
        m.tri(k > 0 ? p.wool : p.shade, ridge, point, edge)
      }
    }
  }
}

// A flexible trunk of constant arc length. The tip unrolls onto the grass,
// then folds back under the chin between the tusks on the return stroke.
function nose(press: Press, p: Coat, far: boolean) {
  const m = hide(press)
  const count = far ? 9 : 16
  const length = 2.38 / count
  const joints = Array.from({ length: count + 1 }, () => new T.Matrix4())
  loft(m, joints.map((_, i) => {
    const f = i / count
    const r = 0.12 + 0.2 * (1 - f) ** 2 + (i === count ? 0.034 : 0)
    return [i * length, 0, r, r]
  }), (j, i) => j === count - 1 ? p.hem : i < 2 || i >= 6 ? (j % 3 ? p.wool : p.sun) : p.shade, far ? 5 : 8)
  const mesh = m.finish()
  const g = mesh.geometry
  const pos = g.getAttribute('position'), rest = pos.clone()
  const v = new T.Vector3(), angles = new T.Euler()
  mesh.name = 'trunk'
  mesh.position.set(0, 0.035, 0.56)
  function curl(wave: number, feed: number, lift: number) {
    v.set(0, 0, 0)
    for (let i = 0; i <= count; i++) {
      const f = i / count
      const arc = 0.54 * (1 - f) ** 3 - 0.12 * f + (2.73 + wave * 0.81) * f ** 4
      const down = 0.31 * (1 - f) + f ** 7
      const back = 0.52 - 5.52 * f ** 1.6
      const angle = arc + (down - arc) * feed + (back - arc) * lift
      const joint = joints[i]!
      joint.makeRotationFromEuler(angles.set(Math.PI / 2 - angle, 0, wave * f * 0.18, 'ZXY')).setPosition(v)
      v.set(0, 0, length).applyMatrix4(joint)
    }
    for (let i = 0; i < pos.count; i++) {
      const joint = joints[Math.round(rest.getZ(i) / length)]!
      v.set(rest.getX(i), rest.getY(i), 0).applyMatrix4(joint)
      pos.setXYZ(i, v.x, v.y, v.z)
    }
    pos.needsUpdate = true
    g.computeVertexNormals()
    g.boundingBox = null
    g.boundingSphere = null
  }
  return { mesh, curl }
}

function legs(press: Press, parent: T.Group, p: Coat, far: boolean) {
  const a = hide(press), b = hide(press), c = hide(press)
  const n = far ? 4 : 8
  a.lathe((_, j) => j === 0 ? p.shade : p.wool, [
    [-1, 0.275, 0.32], [-0.56, 0.39, 0.41], [0.15, 0.365, 0.46],
  ], n)
  b.lathe(p.shade, [[-0.81, 0.235, 0.24], [-0.45, 0.26, 0.28], [0.18, 0.31, 0.34]], n)
  c.lathe((_, j) => j ? p.shade : p.hem, [
    [-0.25, 0.286, 0.33, 0, 0.05], [-0.12, 0.29, 0.35, 0, 0.05], [0.12, 0.23, 0.23],
  ], n)
  c.endShadow()
  if (!far) for (const x of [-1, 0, 1]) {
    const z = x ? 0.313 : 0.398
    c.lathe('#d6976a', [
      [-0.24, 0.075, 0.043, x * 0.154, z], [-0.145, 0.045, 0.03, x * 0.15, z - 0.01],
    ], 5, false)
  }
  function muscle(m: Cut, name: string) {
    const mesh = new T.InstancedMesh(m.finish().geometry, press.stock, 4)
    mesh.name = name
    parent.add(mesh)
    return mesh
  }
  const thigh = muscle(a, 'thigh'), shin = muscle(b, 'shin'), feet = muscle(c, 'feet')
  const hip = new T.Vector3(), knee = new T.Vector3(), ankle = new T.Vector3()
  const pole = new T.Vector3(), direction = new T.Vector3(), matrix = new T.Matrix4()
  function link(mesh: T.InstancedMesh, i: number, top: T.Vector3, bottom: T.Vector3) {
    matrix.makeRotationX(Math.atan2(top.z - bottom.z, top.y - bottom.y)).setPosition(top)
    mesh.setMatrixAt(i, matrix)
  }
  return (walk: boolean, cycle: number, bob: number) => {
    for (let i = 0; i < 4; i++) {
      const hind = i % 2 === 0
      const x = i < 2 ? -0.535 : 0.535, z = hind ? -1.99 : 0.083
      const { forward, lift } = step(cycle + i * 0.25, 0.66)
      hip.set(x, 1.78 + bob, z)
      ankle.set(x, 0.25 + (walk ? lift * 0.245 : 0), z + (walk ? forward * 0.56 : Math.sign(x) * 0.113))
      solveJoint(knee, hip, ankle, 0.89, 0.78, pole.set(0, 0, hind ? 1 : -1), direction)
      link(thigh, i, hip, knee)
      link(shin, i, knee, ankle)
      feet.setMatrixAt(i, matrix.makeTranslation(ankle))
    }
    refresh(thigh)
    refresh(shin)
    refresh(feet)
  }
}

export default define('animal.mammoth', (press, variant) => {
  const calf = variant === 1 || variant === distantResident + 1
  const far = variant === distantResident || variant === distantResident + 1
  const lengths = { idle: 4.2, walk: calf ? 1.03 : 1.48, eat: 5.4 }
  if (press.night) return invisiblePivot(press, lengths)
  const root = new T.Group(), rig = new T.Group()
  const p = calf ? ginger : adult
  root.add(rig)
  if (calf) rig.scale.setScalar(0.58)
  const wool = hide(press), skull = hide(press), tuft = hide(press)
  coat(wool, p, far)
  face(skull, p, calf, far)
  tuft.lathe((_, j) => j < 2 ? p.hem : p.wool, [
    [-1.22, 0.035, 0.035, 0, -0.24], [-0.99, 0.125, 0.134, 0, -0.27],
    [-0.74, 0.06, 0.06, 0, -0.21], [0, 0.092, 0.11],
  ], far ? 4 : 7)
  const body = wool.finish(), head = skull.finish(), tail = tuft.finish()
  const trunk = nose(press, p, far)
  body.name = 'coat'
  head.name = 'head'
  tail.name = 'tail'
  head.add(trunk.mesh)
  if (calf) {
    head.scale.set(1.12, 1.04, 1.12)
    trunk.mesh.scale.y = 0.95
  }
  tail.position.set(0, 2.1, -2.61)
  rig.add(body)
  body.add(head, tail)
  const stride = legs(press, rig, p, far)
  function pose(clip: string, seconds: number) {
    const walk = clip === 'walk'
    const cycle = seconds / lengths[clip as keyof typeof lengths]
    const phase = tau * cycle, wave = Math.sin(phase)
    const feed = clip === 'eat' ? Math.max(0, wave) ** 2 : 0
    const lift = clip === 'eat' ? Math.min(0, wave) ** 2 : 0
    const bob = walk ? 0.028 * Math.sin(phase * 2) : 0.017 * wave
    body.position.y = bob
    body.rotation.z = (walk ? 0.027 : 0.012) * wave
    head.position.set(0, 2.49, 0.795)
    head.rotation.set(0.044 * wave + 0.102 * feed - 0.113 * lift, 0.123 * wave, -0.039 * wave)
    tail.rotation.set(0.12 * wave, 0, 0.4 * Math.sin(phase + 0.25))
    trunk.curl(wave, feed, lift)
    stride(walk, cycle, bob)
  }
  pose('idle', 0)
  const animal = instance(root, lengths, pose)
  // The registry already presses variant 81 for every resident.
  return calf && far ? distant(animal) : animal
})
