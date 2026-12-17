import { BufferGeometry, Float32BufferAttribute, TorusGeometry } from 'three'
import { part, type Vec } from '../kit/forms.ts'
import { cream, easing, iron, mint, ochre, pale, sea, steel, structure } from '../kit/buildings.ts'

export const helicopter = structure('vehicle.helicopter', (b) => {
  const hull = b.group('airframe')
  // Watertight longitudinal sections. The cockpit glazing follows the same compound curvature as the nose.
  const sections = [
    [-6.46, 2.28, .09, .14],
    [-5.74, 2.32, .19, .22],
    [-3.7, 2.30, .28, .32],
    [-2.25, 2.09, .52, .54],
    [-1.53, 1.92, .91, .99],
    [-.54, 1.91, 1.14, 1.12],
    [.45, 1.94, 1.25, 1.19],
    [1.49, 1.91, 1.22, 1.14],
    [2.51, 1.78, 1.06, .97],
    [3.14, 1.55, .79, .69],
    [3.51, 1.42, .37, .35],
    [3.57, 1.43, .06, .12],
  ] as const
  const ring = (i: number, k: number, lift = 0): Vec => {
    const [z, y, w, h] = sections[i]!, a = k * Math.PI / 6
    return [Math.sin(a) * (w + lift), y + Math.cos(a) * (h + lift), z]
  }
  for (let i = 1; i < sections.length; i++) {
    for (let k = 0; k < 12; k++) {
      const side = Math.min(k, 11 - k)
      const glazing = i >= 5 && i <= 9 && side <= 2 && (side > 0 || i >= 8)
      const pigment = glazing
        ? (side === 2 ? '#295866' : side === 1 ? '#438795' : '#67a3a5')
        : side >= 4
        ? cream
        : side === 3
        ? ochre
        : i === 2
        ? mint
        : sea
      const geo = new BufferGeometry()
      const face = [ring(i - 1, k), ring(i, k), ring(i, k + 1), ring(i - 1, k + 1)]
      geo.setAttribute('position', new Float32BufferAttribute(face.flat(), 3))
      geo.setIndex([0, 1, 2, 0, 2, 3])
      geo.computeVertexNormals()
      part(hull.g, hull.m, geo, pigment)
    }
  }
  for (const i of [4, 6, 7, 9]) {
    for (let k = -3; k < 3; k++) {
      hull.bar(steel, ring(i, k, .016), ring(i, k + 1, .016), .039, .039, 5)
    }
  }
  for (let i = 7; i <= 9; i++) hull.bar(cream, ring(i - 1, 0, .025), ring(i, 0, .025), .041, .041, 6)
  for (const s of [-1, 1]) {
    for (let i = 5; i <= 9; i++) hull.bar(pale, ring(i - 1, 3 * s, .02), ring(i, 3 * s, .02), .028, .028, 5)
    hull.box(cream, [s * 1.27, 1.75, .05], [.07, .09, .43])
    const nacelle = hull.course(steel, [s * .54, 3.00, -.88], [.74, .61, 2.46], .31)
    nacelle.rotation.x = -.06
    hull.box(iron, [s * .54, 3.09, .33], [.54, .32, .13])
    for (let i = 0; i < 3; i++) hull.box(footColor, [s * .54, 3.00 + i * .09, .41], [.49, .034, .045])
    for (const z of [-1.13, 1.69]) {
      hull.bar(steel, [s * .78, 1.17, z - .23], [s * 1.39, .16, z], .10, .08)
    }
    hull.bar(iron, [s * 1.39, .095, -1.93], [s * 1.39, .095, 2.46], .095)
    hull.bar(iron, [s * 1.39, .095, 2.46], [s * 1.37, .31, 2.85], .095, .063)
    hull.lit(s > 0 ? '#ff725d' : '#9fffc0', [s * 1.26, 2.03, .57], [.12, .12, .22])
  }
  for (const i of [0, sections.length - 1]) {
    const p = new BufferGeometry()
    p.setAttribute('position', new Float32BufferAttribute(Array.from({ length: 12 }, (_, k) => ring(i, k)).flat(), 3))
    const ix: number[] = []
    for (let k = 1; k < 11; k++) ix.push(0, ...(i ? [k + 1, k] : [k, k + 1]))
    p.setIndex(ix)
    p.computeVertexNormals()
    part(hull.g, hull.m, p, sea)
  }
  const fin = hull.group('tail fairing')
  fin.g.rotation.y = Math.PI / 2
  fin.relief(sea, [[4.56, 2.32], [5.51, 2.80], [5.82, 2.45], [6.40, 2.77], [6.50, 2.18], [5.69, 2.06]], .14, .28)
  fin.relief(cream, [[5.76, 3.36], [6.16, 3.40], [6.46, 3.83], [6.27, 3.85]], .10, .20)
  fin.bake()
  // Fenestron housing with an actual open bore and a fan that turns within it.
  const tail = hull.group('duct', [-.01, 2.89, -5.87])
  part(tail.g, tail.m, new TorusGeometry(.49, .125, 6, 22).rotateY(Math.PI / 2), mint)
  tail.bake()
  hull.bar(steel, [0, 2.35, -5.74], [0, 2.53, -5.85], .22, .15)
  const fan = hull.group('tail rotor', [0, 2.89, -5.87])
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3
    fan.box(cream, [.025, Math.cos(a) * .235, Math.sin(a) * .235], [.08, .47, .076]).rotation.x = a
  }
  hull.box(mint, [0, 2.27, -4.72], [2.32, .12, .51])
  hull.bar(steel, [0, 3.1, .65], [0, 3.91, .65], .16, .13)
  const rotor = hull.group('main rotor', [0, 3.91, .65])
  for (let i = 0; i < 4; i++) {
    const blade = rotor.group('blade')
    blade.g.rotation.y = i * Math.PI / 2
    blade.bar(iron, [0, 0, 0], [.95, 0, 0], .09, .063)
    blade.course(steel, [3.19, 0, .06], [4.96, .075, .32], .12)
    blade.box(ochre, [5.76, 0, .06], [.18, .083, .30])
    blade.box(mint, [4.85, .041, .06], [.65, .014, .32])
    blade.bake()
  }
  rotor.bar(pale, [0, -.08, 0], [0, .09, 0], .28, .23, 12)
}, (root) => {
  const hull = root.getObjectByName('airframe')!,
    rotor = root.getObjectByName('main rotor')!,
    fan = root.getObjectByName('tail rotor')!
  return (clip, t) => {
    const fly = clip === 'takeoff', lift = fly ? easing(t - .22, 3.5) : 0
    hull.position.y = lift * 4.5
    hull.rotation.z = fly ? .105 * lift : 0
    hull.rotation.x = fly ? -.11 * lift : 0
    rotor.rotation.y = fly ? t * (4 + 14 * easing(t, 1.4)) : 0
    fan.rotation.x = fly ? t * 32 : 0
  }
}, { idle: 2, takeoff: 4 })
const footColor = '#929d99'
