import {
  BackSide,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  MeshBasicMaterial,
  RingGeometry,
  TorusGeometry,
} from 'three'
import { fadeInDaylight, halo, spill } from '../kit/practicals.ts'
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
  type Sections = readonly (readonly [number, number, number, number])[]
  function shell(profile: Sections, colour: (course: number, side: number) => string) {
    const point = (i: number, k: number, lift = 0): Vec => {
      const [z, y, w, h] = profile[i]!, a = k * Math.PI / 6
      return [Math.sin(a) * (w + lift), y + Math.cos(a) * (h + lift), z]
    }
    for (let i = 1; i < profile.length; i++) {
      for (let k = 0; k < 12; k++) {
        const geo = new BufferGeometry()
        const face = [point(i - 1, k), point(i, k), point(i, k + 1), point(i - 1, k + 1)]
        geo.setAttribute('position', new Float32BufferAttribute(face.flat(), 3))
        geo.setIndex([0, 1, 2, 0, 2, 3])
        geo.computeVertexNormals()
        part(hull.g, hull.m, geo, colour(i, Math.min(k, 11 - k)))
      }
    }
    for (const i of [0, profile.length - 1]) {
      const p = new BufferGeometry()
      p.setAttribute('position', new Float32BufferAttribute(Array.from({ length: 12 }, (_, k) => point(i, k)).flat(), 3))
      const ix: number[] = []
      for (let k = 1; k < 11; k++) ix.push(0, ...(i ? [k + 1, k] : [k, k + 1]))
      p.setIndex(ix)
      p.computeVertexNormals()
      part(hull.g, hull.m, p, colour(i, 0))
    }
    return point
  }
  const ring = shell(sections, (i, side) => {
    const glazing = i >= 5 && i <= 9 && side <= 2 && (side > 0 || i >= 8)
    if (glazing) return side === 2 ? '#295866' : side === 1 ? '#438795' : '#67a3a5'
    if (side >= 4) return cream
    if (side === 3 || i === 2 || (i === 7 && side === 0)) return ochre
    return sea
  })
  // A single transmission cover tapers down into the boom between the exhausts.
  // Paint a broad rescue band around the crown, clear of the rotor cross.
  shell([
    [-3.26, 2.42, .22, .205],
    [-2.32, 2.53, .53, .38],
    [-1.66, 2.73, .82, .53],
    [-1.26, 2.84, .95, .56],
    [-.54, 2.87, 1.01, .60],
    [.36, 2.90, .97, .53],
    [.74, 2.86, .82, .40],
  ], (i, side) => i === 4 ? ochre : side < 2 ? '#6ba3a0' : '#4b8184')
  for (const i of [4, 6, 7, 9]) {
    for (let k = -3; k < 3; k++) {
      hull.bar(steel, ring(i, k, .016), ring(i, k + 1, .016), .039, .039, 5)
    }
  }
  for (let i = 7; i <= 9; i++) hull.bar(cream, ring(i - 1, 0, .025), ring(i, 0, .025), .041, .041, 6)
  for (const s of [-1, 1]) {
    for (let i = 5; i <= 9; i++) hull.bar(pale, ring(i - 1, 3 * s, .02), ring(i, 3 * s, .02), .028, .028, 5)
    hull.box(cream, [s * 1.27, 1.75, .05], [.07, .09, .43])
    hull.bar('#9baa9f', [s * .49, 2.94, -1.46], [s * .54, 3.10, -2.14], .20, .24, 10)
    hull.bar('#34585e', [s * .54, 3.10, -2.14], [s * .55, 3.12, -2.18], .18, .18, 10)
    hull.box(steel, [s * .46, 3.05, .72], [.50, .26, .13])
    for (let i = 0; i < 3; i++) hull.box(footColor, [s * .46, 2.97 + i * .09, .794], [.46, .034, .045])
    for (const z of [-1.13, 1.69]) {
      hull.bar(steel, [s * .78, 1.17, z - .23], [s * 1.39, .16, z], .10, .08)
    }
    hull.bar(iron, [s * 1.39, .095, -1.93], [s * 1.39, .095, 2.46], .095)
    hull.bar(iron, [s * 1.39, .095, 2.46], [s * 1.37, .31, 2.85], .095, .063)
    const nav = s > 0 ? '#ff5038' : '#59ff9e'
    halo(hull, [s * 1.34, 2.03, .57], nav, 1.55, .78)
    hull.lit(nav, [s * 1.26, 2.03, .57], [.12, .12, .22])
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
  hull.box(cream, [0, 2.27, -4.72], [2.32, .12, .51])
  hull.bar(steel, [0, 3.1, .65], [0, 3.91, .65], .16, .13)
  hull.lit('#fff0c9', [0, 1.37, 3.56], [.41, .22, .13])
  halo(hull, [0, 1.37, 3.66], '#ffe6b7', 2.35, .78)
  spill(b, [0, .037, 4.70], '#ffdfaa', 4.25, 6.03, .85)
  hull.lit('#fff5dc', [0, 3.76, -6.28], [.18, .12, .19])
  const strobe = hull.group('strobe', [0, 3.76, -6.28])
  halo(strobe, [0, 0, 0], '#f1fffc', 1.75, .74)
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
  // Translucent swept sectors retain the ochre tip trace as the working rotor accelerates.
  const blur = hull.group('rotor sweep', [0, 3.92, .65])
  const air = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: .25,
    side: DoubleSide,
    shadowSide: BackSide,
    depthWrite: false,
  })
  air.forceSinglePass = true
  part(blur.g, air, new RingGeometry(.32, 5.82, 64).rotateX(-Math.PI / 2), '#66817e')
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2
    part(blur.g, air, new RingGeometry(.63, 5.81, 12, 1, a, .72).rotateX(-Math.PI / 2), '#9eaf9f')
    part(blur.g, air, new RingGeometry(5.59, 5.83, 12, 1, a, .85).rotateX(-Math.PI / 2), '#edc276')
  }
  const wash = b.group('downwash', [0, .032, .65])
  for (let i = 0; i < 8; i++) {
    const r = 4.1 + .38 * Math.sin(i * 2.4)
    part(
      wash.g,
      air,
      new RingGeometry(r, r + .10 + .06 * (i % 3), 13, 1, i * Math.PI / 4, .62).rotateX(-Math.PI / 2),
      '#d8d1b0',
    )
  }
  fadeInDaylight(b)
}, (root) => {
  const hull = root.getObjectByName('airframe')!,
    rotor = root.getObjectByName('main rotor')!,
    fan = root.getObjectByName('tail rotor')!
  const blur = root.getObjectByName('rotor sweep')!,
    wash = root.getObjectByName('downwash')!,
    strobe = root.getObjectByName('strobe')!
  return (clip, t) => {
    const fly = clip === 'takeoff'
    blur.visible = wash.visible = fly
    rotor.visible = !fly
    blur.rotation.y = t * 9.5
    wash.scale.setScalar(.88 + .16 * ((t * .93) % 1))
    strobe.scale.setScalar(t % 1.43 < .19 ? 1.18 : .42)
    const lift = fly ? easing(t - .22, 3.5) : 0
    hull.position.y = lift * 4.5
    hull.rotation.z = fly ? .105 * lift : 0
    hull.rotation.x = fly ? -.11 * lift : 0
    rotor.rotation.y = fly ? t * (4 + 14 * easing(t, 1.4)) : 0
    fan.rotation.x = fly ? t * 32 : 0
  }
}, { idle: 2, takeoff: 4 })
const footColor = '#929d99'
