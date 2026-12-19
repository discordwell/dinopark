import * as T from 'three'
import {
  define, eyes, hide, instance, invisiblePivot, loft, paper, ring, sides, solveJoint, step, tau, tile,
  type Cut, type Press, type V,
} from '../kit.ts'
import { refresh } from '../batches.ts'
import { distant, distantResident } from '../distant.ts'

const adult = { hem: '#562535', shade: '#883627', wool: '#ac4827', sun: '#ca6025', curl: '#f6973e' }
const ginger = { hem: '#7f3029', shade: '#b74a22', wool: '#e46a25', sun: '#ff9e36', curl: '#ffbc4e' }
type Coat = typeof adult

// Sweep sections perpendicular to the curve, including the turn back
// towards the face. Widen the ivory at map distance to keep the hook.
function tusk(m: Cut, side: number, far: boolean) {
  m.surface = tile.tooth
  const path = [
    [0.35, -0.32, 0.47, 0.23], [0.54, -0.72, 0.71, 0.203], [0.73, -0.96, 1.08, 0.18],
    [0.88, -1.02, 1.47, 0.15], [0.94, -0.95, 1.84, 0.158], [0.92, -0.72, 2.14, 0.138],
    [0.79, -0.38, 2.31, 0.117], [0.59, -0.04, 2.32, 0.083], [0.36, 0.35, 2.1, 0.013],
  ] as const
  const n = far ? 5 : 9
  const loops = path.map(([x, y, z, r], i) => {
    const a = path[i - 1] ?? path[i]!, b = path[i + 1] ?? path[i]!
    const angle = Math.atan2(b[1] - a[1], b[2] - a[2])
    const w = r * (far ? 1.59 : 1)
    return ring(n, (s, c) => [side * x + s * w, y + c * w * Math.cos(angle), z - c * w * Math.sin(angle)])
  })
  for (let j = 1; j < loops.length; j++) {
    const a = loops[j - 1]!, b = loops[j]!
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n
      const outside = Math.cos((i + 0.5) * tau / n)
      const color = outside < -0.55 ? (far ? '#944528' : '#c78949') :
        outside < 0 ? '#ffd784' : j === 1 ? '#ffe2a1' : paper
      m.quad(color, a[i]!, b[i]!, b[k]!, a[k]!)
    }
  }
}

function face(m: Cut, p: Coat, calf: boolean, far: boolean) {
  const n = far ? 8 : 12
  m.lathe((i, j) => j < 2 ? p.shade : j >= 4 ? p.sun : j === 3 || i === 0 || i === n - 1 ? p.wool : p.shade, [
    [-0.79, 0.28, 0.33, 0, 0.08], [-0.51, 0.61, 0.63], [0, 0.78, 0.79],
    [0.46, 0.74, 0.73, 0, -0.05], [0.91, 0.56, 0.55, 0, -0.09], [1.16, 0.23, 0.25, 0, -0.09],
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
      const arch: V = [s * 0.59, 0.35, 0.53]
      m.tri(p.sun, [s * 0.76, 0.21, 0.29], arch, [s * 0.47, 0.28, 0.71])
    }
    if (!calf) tusk(m, s, far)
    m.surface = tile.hide
  }
  if (!far) {
    eyes(m, [0.597, 0.051, 0.55], calf ? 0.177 : 0.141, 0.88)
    // A swept fringe from the crown to the bridge of the trunk.
    for (let i = -2; i <= 2; i++) {
      const x = 0.19 * i, z = 0.81 - 0.045 * i * i
      m.lathe((_, j) => j === 0 ? p.wool : i % 2 ? p.sun : p.curl, [
        [0.25 + 0.12 * Math.abs(i), 0.018, 0.021, x - 0.08, z],
        [0.68, 0.18, 0.16, x, z - 0.22],
        [1.03 - 0.031 * i * i, 0.16, 0.185, x * 0.78 + 0.04, 0.23],
        [1.17 - 0.034 * i * i, 0.046, 0.09, x * 0.64 + 0.1, -0.11],
      ], 5)
    }
  }
}

// Two layers of hanging guard hair over the sloping back. Keep the
// staggered lower points in silhouette, even on the far cut.
function coat(m: Cut, p: Coat, far: boolean) {
  const n = far ? 8 : 12
  loft(m, [
    [-2.76, 1.57, 0.36, 0.46], [-2.47, 1.68, 0.72, 0.82], [-2.03, 1.74, 0.9, 0.98],
    [-1.27, 1.86, 1, 1.06], [-0.61, 1.99, 1.04, 1.16], [-0.13, 2.05, 0.97, 1.15],
    [0.29, 2.06, 0.86, 0.97], [0.65, 2.1, 0.65, 0.78],
  ], (_, i) => {
    const h = Math.min(i, n - 1 - i)
    return h === 0 ? p.sun : h < n / 4 ? p.wool : h > n / 4 ? p.hem : p.shade
  }, n)
  m.endShadow()
  for (const s of sides) {
    // Sweep the strands back from the shoulder in groups. Adjacent
    // folds meet at the root and share an uneven but continuous hem.
    const width = (z: number) => 1.045 - 0.12 * (z + 1) ** 2
    const h = [1.1, 0.85, 0.92, 0.83, 0.76, 0.92, 0.84, 0.95, 1.15]
    const root = (z: number): V => [s * width(z) * 0.68, 2.83 + z * 0.26, z]
    const hem = (z: number, i: number): V => [s * (width(z) - 0.032), h[i]!, z - 0.21]
    for (let j = 0; j < 8; j++) {
      const z = -2.45 + 0.36 * j, w = width(z + 0.18)
      const a = root(z), b = root(z + 0.36), left = hem(z, j), right = hem(z + 0.36, j + 1)
      const fold: V = [s * (w + 0.061), 1.7 + 0.15 * Math.sin(2 * j), z + 0.11]
      const tip: V = [s * (w + 0.014), h[j]! - (j % 3 === 0 ? 0.26 : 0.13), z - 0.09]
      m.tri(p.wool, a, b, fold)
      m.tri(p.shade, a, left, fold)
      m.tri(j % 3 ? p.wool : p.shade, fold, right, b)
      m.tri(p.shade, left, tip, fold)
      m.tri(p.shade, tip, right, fold)
      if (far) continue
      const ridge: V = [s * (w + 0.078), 2.09 + 0.15 * z, z + 0.14]
      const point: V = [s * (w + 0.08), 1.42 + 0.2 * Math.sin(j * 3.7), z + 0.01]
      const top: V = [s * (w * 0.5), 3.03 + 0.22 * z, z + 0.26]
      const edge: V = [s * (w + 0.048), 2.14 + 0.15 * z, z + 0.34]
      m.tri(p.wool, a, ridge, point)
      m.tri(j % 3 === 0 ? p.sun : p.wool, top, edge, ridge)
      m.tri(p.wool, ridge, edge, point)
      m.tri(p.sun, top, a, ridge)
      if (j % 3 === 1) m.tri(p.curl, top, [s * w * 0.86, 2.58 + 0.22 * z, z + 0.24], ridge)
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
  function curl(wave: number, feed: number, lift: number, reach: number) {
    v.set(0, 0, 0)
    for (let i = 0; i <= count; i++) {
      const f = i / count
      const arc = 0.54 * (1 - f) ** 3 + (2.46 + wave * 0.68) * f ** 4 + reach * Math.sin(Math.PI * f)
      const down = 0.31 * (1 - f) + f ** 7
      const back = 0.52 - 5.52 * f ** 1.6
      const angle = arc + (down - arc) * feed + (back - arc) * lift
      const joint = joints[i]!
      joint.makeRotationFromEuler(angles.set(Math.PI / 2 - angle, 0, wave * f * 0.13, 'ZXY')).setPosition(v)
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
    const cycle = seconds / (walk ? lengths.walk : clip === 'eat' ? lengths.eat : lengths.idle)
    const phase = tau * cycle, wave = Math.sin(phase)
    const feed = clip === 'eat' ? Math.max(0, wave) ** 2 : 0
    const lift = clip === 'eat' ? Math.min(0, wave) ** 2 : 0
    const bob = walk ? 0.028 * Math.sin(phase * 2) : 0.017 * wave
    body.position.y = bob
    body.rotation.z = (walk ? 0.027 : 0.012) * wave
    head.position.set(0, 2.49, 0.795)
    head.rotation.set(0.044 * wave + 0.102 * feed - 0.113 * lift - (calf && clip === 'idle' ? 0.21 * wave : 0), 0.123 * wave, -0.039 * wave)
    tail.rotation.set(0.12 * wave, 0, 0.4 * Math.sin(phase + 0.25))
    // An occasional greeting. The calf raises its whole trunk.
    const reach = clip === 'idle' ? Math.max(0, wave) ** 2 * (calf ? 1.93 : 0.74) : 0
    trunk.curl(wave, feed, lift, reach)
    stride(walk, cycle, bob)
  }
  pose('idle', 0)
  const animal = instance(root, lengths, pose)
  // The registry already presses variant 81 for every resident.
  return calf && far ? distant(animal) : animal
})
