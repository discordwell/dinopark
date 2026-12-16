import * as T from 'three'
import type { AssetDef } from '../../contract/assets.ts'
import { animalRig, type Ring, type Weight } from '../kit/animal.ts'
import { stripedHide } from '../kit/hide.ts'
import { muzzle, tooth } from '../kit/jaws.ts'
import { hindLeg, type HindLegProfile, plantLeg } from '../kit/limbs.ts'
import { random } from '../kit/forms.ts'
import { giltjaw } from '../kit/palette.ts'
import { disposeTree } from '../kit/materials.ts'

const lengths = new Map<string, number>([
  ['idle', 3.8],
  ['walk', 1.46],
  ['run', .74],
  ['attack', 1.25],
  ['roar', 2.8],
  ['death', 2.2],
])
const smooth = (v: number) => T.MathUtils.smoothstep(v, 0, 1)
const tau = Math.PI * 2

export const apex: AssetDef = {
  name: 'animal.apex',
  size: [2.8, 5.9, 12.6],
  make() {
    const rig = animalRig()
    const { root, bones, joint, loft, oval, sweep, add } = rig
    const hip = joint([0, 3.65, 0]),
      chest = joint([0, 3.83, 1.1], hip),
      neck = joint([0, 4.28, 2.15], chest)
    const head = joint([0, 4.58, 2.94], neck),
      jaw = joint([0, 4.43, 3.13], head)
    const tail1 = joint([0, 3.74, -1.35], hip),
      tail2 = joint([0, 3.52, -3.28], tail1),
      tail3 = joint([0, 3.49, -4.95], tail2)
    const spine: Weight = (p) => {
      const joints = [
        [-5.7, tail3],
        [-3.55, tail2],
        [-1.65, tail1],
        [-0.32, hip],
        [1.3, chest],
        [2.45, neck],
        [3.35, head],
      ]
      for (let i = 1; i < joints.length; i++) {
        const [prev, a] = joints[i - 1]!,
          [next, b] = joints[i]!
        if (p.z <= next!) return [a!, b!, smooth((p.z - prev!) / (next! - prev!))]
      }
      return [head, head, 0]
    }
    const bodyRings: Ring[] = [
      [-7.06, 3.94, 0.008, 0.009],
      [-6.5, 3.85, 0.095, 0.105],
      [-5.45, 3.6, 0.19, 0.21],
      [-4.3, 3.5, 0.27, 0.3],
      [-3.2, 3.52, 0.38, 0.43],
      [-2.1, 3.72, 0.69, 0.70],
      [-1.22, 3.76, 0.99, 0.97],
      [-0.35, 3.62, 1.14, 1.22],
      [0.52, 3.44, 1.18, 1.33],
      [1.22, 3.49, 1.06, 1.24],
      [1.82, 3.77, 0.8, 0.85],
      [2.27, 4.02, 0.73, 0.86],
      [2.57, 4.38, 0.65, 0.75],
      [2.97, 4.57, 0.62, 0.68],
      [3.36, 4.66, 0.59, 0.52],
      [3.67, 4.63, 0.32, 0.34],
      [3.79, 4.63, 0.02, 0.04],
    ]
    function hide(p: T.Vector3) {
      const ring = bodyRings.reduce((a, b) => (Math.abs(p.z - a[0]) < Math.abs(p.z - b[0]) ? a : b))
      const h = (p.y - ring[1]) / ring[3]
      return new T.Color(giltjaw.belly)
        .lerp(new T.Color(giltjaw.flank), smooth((h + 0.65) * 1.3))
        .lerp(new T.Color('#cc4849'), smooth(h * 0.85))
    }
    loft(bodyRings, spine, hide, { steps: 2, sides: 28 })
    const skull: Ring[] = [
      [2.98, 4.72, 0.06, 0.07],
      [3.16, 4.77, 0.53, 0.38],
      [3.43, 4.76, 0.78, 0.61],
      [3.72, 4.78, 0.75, 0.54],
      [4.01, 4.7, 0.615, 0.43],
      [4.3, 4.69, 0.53, 0.365],
      [4.68, 4.67, 0.55, 0.36],
      [4.98, 4.62, 0.53, 0.31],
      [5.15, 4.56, 0.39, 0.27],
      [5.23, 4.48, 0.025, 0.14],
    ]
    const mandible: Ring[] = [
      [3.08, 4.34, 0.06, 0.04],
      [3.27, 4.31, 0.48, 0.2],
      [3.6, 4.25, 0.62, 0.23],
      [3.95, 4.23, 0.59, 0.21],
      [4.48, 4.23, 0.52, 0.17],
      [4.92, 4.23, 0.47, 0.15],
      [5.12, 4.25, 0.3, 0.105],
      [5.19, 4.28, 0.002, 0.003],
    ]
    skull.push([5.255, 4.445, 0.002, 0.002])
    const gum = (z: number, upper: boolean) => upper ? 4.397 + 0.018 * Math.sin(z * 5) : 4.335 + 0.014 * Math.cos(z * 3)
    function widthAt(rings: Ring[], z: number) {
      const i = Math.max(
          1,
          rings.findIndex((r) => r[0] >= z),
        ),
        a = rings[i - 1]!,
        b = rings[i]!
      return T.MathUtils.lerp(a[2], b[2], (z - a[0]) / (b[0] - a[0]))
    }
    // The oral and external surfaces share a cross-section. A tooth emerges
    // at the gum line even where the maxilla narrows behind the nares.

    muzzle(rig, skull, true, head, gum, { lip: '#bc674f', hide: giltjaw.flank, flesh: '#c6465e' })
    muzzle(rig, mandible, false, jaw, gum, { lip: '#be7355', hide: giltjaw.belly, flesh: '#dc596b' })
    // A fleshy tongue sits inside the dentary, with a median groove and shallow transverse folds.
    const tongue = new T.SphereGeometry(1, 24, 12)
    const tp = tongue.getAttribute('position')
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i)
      const groove = .045 * Math.exp(-x * x * 30) * Math.max(0, y)
      tp.setXYZ(
        i,
        x * (.42 - .04 * z),
        4.38 + .132 * y - groove + .012 * Math.cos(z * 25. + x * x * 4.) * Math.max(0, y),
        4.27 + .78 * z,
      )
    }
    tongue.computeVertexNormals()
    add(tongue, '#bd415b', jaw, 1)
    const curtain: Weight = (p) => [jaw, head, smooth((p.y - 4.18) / 0.37)]
    loft(
      [
        [3.19, 4.38, 0.01, 0.03],
        [3.35, 4.37, 0.48, 0.25],
        [3.54, 4.37, 0.49, 0.19],
        [3.69, 4.36, 0.42, 0.19],
        [3.76, 4.36, 0.003, 0.004],
      ],
      curtain,
      '#593b43',
      { sides: 24, steps: 2 },
    )
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.123,
        z = 5.117 - (0.13 * Math.abs(x)) / 0.4,
        l = 0.115 + (0.065 * Math.abs(x)) / 0.4
      tooth(
        rig,
        [
          [x, 4.426, z],
          [x, 4.38, z + 0.002],
          [x * 0.96, 4.426 - l, z - 0.03],
        ],
        [0.063, 0.047, 0.002],
        head,
        0.94,
      )
      tooth(
        rig,
        [
          [x * 0.9, 4.33, z - 0.045],
          [x * 0.9, 4.4, z - 0.051],
          [x * 0.88, 4.454, z - 0.075],
        ],
        [0.047, 0.033, 0.002],
        jaw,
        0.94,
      )
    }
    const rng = random(713)
    for (const side of [-1, 1]) {
      const s = side
      // Ocular shelf overhangs a recessed dark socket and wraps behind the jugal.
      oval([s * 0.679, 4.968, 3.79], [0.105, 0.129, 0.197], '#394137', head, [0.13, 0, 0])
      oval([s * 0.741, 4.975, 3.815], [0.054, 0.064, 0.08], '#c49543', head, [0.12, 0, 0], 1)
      oval([s * 0.787, 4.979, 3.832], [0.012, 0.043, 0.024], '#161b17', head, [0, -s * 0.23, 0], 1)
      oval([s * 0.799, 4.997, 3.839], [0.007, 0.009, 0.01], '#fff6d5', head, [0, 0, 0], 1)
      // A broad angular root fills the space between the skull table and the crest.
      const platePositions: number[] = [],
        plateUV: number[] = [],
        plateIndex: number[] = []
      const profile = [
        [3.06, 0.4, 5.005, 5.115],
        [3.25, 0.58, 5.035, 5.245],
        [3.42, 0.7, 5.025, 5.305],
        [3.63, 0.737, 5.015, 5.228],
        [3.8, 0.754, 5.035, 5.142],
        [4.0, 0.666, 4.98, 5.056],
        [4.19, 0.52, 4.89, 4.97],
      ]
      for (const [j, [z, edge, floor, top]] of (profile as [number, number, number, number][]).entries()) {
        const row = [
          [edge - 0.22, floor - 0.12],
          [edge - 0.15, top - 0.025],
          [edge - 0.055, top],
          [edge + 0.025, top - 0.061],
          [edge, floor],
          [edge - 0.18, floor - 0.13],
        ]
        for (const [i, [x, y]] of (row as [number, number][]).entries()) {
          platePositions.push(x * s, y, z)
          plateUV.push(i / 5, j / 6)
          if (j < 6 && i < 5) {
            const k = j * 6 + i,
              face = [k, k + 1, k + 6, k + 1, k + 7, k + 6]
            plateIndex.push(...(s < 0 ? face : face.reverse()))
          }
        }
      }
      const plate = new T.BufferGeometry()
      plate.setAttribute('position', new T.Float32BufferAttribute(platePositions, 3))
      plate.setAttribute('uv', new T.Float32BufferAttribute(plateUV, 2))
      plate.setIndex(plateIndex)
      plate.computeVertexNormals()
      add(plate, (p) => new T.Color(giltjaw.brow).lerp(new T.Color(giltjaw.ridge), smooth((p.y - 5.06) / 0.17)), head)
      sweep(
        [
          [s * 0.61, 5.025, 3.22],
          [s * 0.741, 4.83, 3.48],
          [s * 0.727, 4.815, 3.79],
          [s * 0.602, 4.86, 4.09],
        ],
        [0.017, 0.08, 0.057, 0.009],
        giltjaw.brow,
        head,
      )
      oval([s * 0.511, 4.74, 4.91], [0.035, 0.061, 0.122], '#242e29', head, [-0.18, s * 0.22, 0])
      // Temporal muscle and folded rear oral commissure tie the mandible into the neck.

      const web = new T.BufferGeometry(),
        webPos: number[] = [],
        webUV: number[] = [],
        webIndex: number[] = []
      for (let j = 0; j <= 12; j++) {
        const u = j / 12
        for (let i = 0; i <= 8; i++) {
          const v = i / 8
          webPos.push(
            s * (0.5 + 0.068 * u - 0.036 * Math.sin(v * Math.PI)),
            4.16 + 0.4 * v,
            3.38 + u * (0.6 + 0.19 * v) - 0.12 * Math.sin(v * Math.PI) * u,
          )
          webUV.push(u, v)
          if (j < 12 && i < 8) {
            const k = j * 9 + i
            const f = [k, k + 1, k + 9, k + 9, k + 1, k + 10]
            webIndex.push(...(s > 0 ? f : f.reverse()))
          }
        }
      }
      web.setAttribute('position', new T.Float32BufferAttribute(webPos, 3))
      web.setAttribute('uv', new T.Float32BufferAttribute(webUV, 2))
      web.setIndex(webIndex)
      web.computeVertexNormals()
      add(web, (p) => new T.Color('#7e4b50').multiplyScalar(0.8 + 0.17 * Math.cos(p.z * 66 + p.y * 8)), curtain, 1)
      for (let j = 0; j < 6; j++) {
        const z = 3.32 + j * 0.15
        sweep(
          [
            [s * (0.51 + 0.025 * Math.sin(j)), 5.11 - 0.027 * j, z - 0.07],
            [s * (0.63 + 0.024 * Math.sin(j)), 5.04 - 0.026 * j, z],
            [s * (0.675 - 0.017 * j), 4.98 - 0.022 * j, z + 0.095],
          ],
          [0.006, 0.041, 0.004],
          '#4bada1',
          head,
          0.64,
        )
      }
      // Pegged nasal scales and pressure pits run back from the nares.
      for (let j = 0; j < 8; j++) {
        const z = 3.94 + j * 0.147
        const x = 0.605 - 0.112 * Math.sin((j / 12) * Math.PI) - (0.09 * j) / 12
        oval(
          [s * x, 4.5 + 0.026 * Math.cos(j), z],
          [0.027, 0.02 + (j % 3) * 0.006, 0.045],
          '#a95d53',
          head,
          [-0.13, 0, 0],
          0,
          8,
        )
      }
      for (let i = 0; i < 12; i++) {
        const z = 3.59 + i * 0.13,
          x = widthAt(skull, z) * 0.83 * s,
          bottomX = widthAt(mandible, z) * 0.8 * s
        const base = gum(z, true) + 0.04,
          l = (0.138 + 0.158 * Math.sin(((i + 1) / 14) * Math.PI)) * (0.65 + rng() * 0.45)
        tooth(
          rig,
          [
            [x, base, z],
            [x * 1.015, base - l * 0.55, z - 0.01],
            [x * 0.98, base - l, z - 0.06],
          ],
          [0.079, 0.052, 0.003],
          head,
          0.83,
        )
        if (i > 0) {
          tooth(
            rig,
            [
              [bottomX, 4.326, z + 0.036],
              [bottomX * 0.99, 4.421, z + 0.026],
              [bottomX * 0.97, 4.473, z + 0.004],
            ],
            [0.056, 0.041, 0.002],
            jaw,
            0.9,
          )
        }
      }
      // Short two-fingered forelimbs, carried in front of the keel.

      sweep(
        [
          [s * 0.67, 3.86, 1.44],
          [s * 0.94, 3.40, 1.45],
          [s * 0.85, 3.14, 1.72],
          [s * 0.88, 3.11, 2.04],
        ],
        [0.27, 0.19, 0.095, 0.075],
        '#df8c5c',
        chest,
      )
      for (const f of [-1, 1]) {
        sweep(
          [
            [s * 0.88, 3.11, 2.0],
            [s * (0.88 + f * 0.045), 3.07, 2.18],
            [s * (0.9 + f * 0.06), 2.94, 2.25],
          ],
          [0.068, 0.044, 0.005],
          '#3e463c',
          chest,
        )
      }
    }
    // Shallow nuchal scutes break the skyline without creating a sail.
    for (let i = 0; i < 24; i++) {
      const z = -5.9 + i * 0.38
      const k = bodyRings.findIndex((r) => r[0] >= z),
        a = bodyRings[k - 1]!,
        b = bodyRings[k]!
      const y = T.MathUtils.lerp(a[1] + a[3], b[1] + b[3], (z - a[0]) / (b[0] - a[0]))
      const h = 0.06 + 0.115 * (0.5 + 0.5 * Math.cos(z * 1.65)) + 0.04 * rng()
      sweep(
        [
          [0, y - 0.05, z + 0.04],
          [0, y + h * 0.48, z],
          [0, y + h, z - 0.09],
        ],
        [0.12, 0.075, 0.004],
        giltjaw.saddle,
        spine,
        0.65,
      )
    }

    const legProfile: HindLegProfile = {
      hipWidth: .74,
      joints: [[3.64, -.10], [2.04, .63], [.91, -.38], [.22, -.05]],
      flank: giltjaw.flank,
      footColor: '#b68b61',
      footScale: 1,
      rings: [
        [4.22, -0.21, 0.055, 0.12],
        [4.0, -0.21, 0.39, 0.7],
        [3.73, -0.26, 0.56, 0.94],
        [3.19, -0.19, 0.55, 0.83],
        [2.75, 0.11, 0.43, 0.63],
        [2.33, 0.41, 0.34, 0.49],
        [2.04, 0.62, 0.31, 0.37],
        [1.83, 0.48, 0.31, 0.38],
        [1.56, 0.24, 0.3, 0.42],
        [1.24, -0.12, 0.205, 0.32],
        [0.94, -0.38, 0.165, 0.212],
        [0.82, -0.37, 0.145, 0.16],
        [0.51, -0.2, 0.135, 0.17],
        [0.25, -0.055, 0.185, 0.22],
        [0.17, 0.02, 0.14, 0.15],
      ],
    }
    const legs = [-1, 1].map((s) => hindLeg(rig, hip, s, legProfile))
    const skin = stripedHide(giltjaw.saddle, giltjaw.stripeEdge)
    const wet = new T.MeshStandardMaterial({ vertexColors: true, roughness: .19 })
    const skeleton = rig.bind([skin, wet])
    function setPose(clip: string, seconds: number) {
      const length = lengths.get(clip) ?? lengths.get('idle')!
      const once = clip === 'death' || clip === 'attack'
      const u = once ? T.MathUtils.clamp(seconds / length, 0, 1) : T.MathUtils.euclideanModulo(seconds / length, 1)
      const phase = tau * (clip === 'death' ? Math.min(u, .5) : u), breath = Math.sin(phase)
      const run = clip === 'run', gait = run || clip === 'walk'
      const lunge = clip === 'attack' ? Math.sin(Math.PI * u) ** 3 : 0
      const roar = clip === 'roar' ? Math.sin(Math.PI * u) ** 2 : 0
      const roll = clip === 'death' ? smooth((u - .05) / .44) : 0
      const pelvis = bones[hip]!
      pelvis.position.set(
        (gait ? .21 * Math.cos(phase) : .11 * Math.cos(phase)) + roll * .28,
        3.65 + (gait ? -.12 + .13 * Math.cos(phase * 2) : .027 * breath) - (run ? .40 : 0) -
          .35 * lunge - 2.32 * roll,
        .99 * lunge,
      )
      pelvis.rotation.set(
        (run ? .20 : 0) + .104 * lunge - .09 * roar,
        0,
        1.54 * roll + .028 * Math.cos(phase) * (1 - roll),
      )
      bones[chest]!.rotation.x = .017 * breath + .07 * lunge - .10 * roar
      bones[neck]!.rotation.set((run ? .12 : 0) + .21 * lunge - .34 * roar, .05 * breath - .247 * roll, 0)
      bones[head]!.rotation.set(-.09 * lunge - .25 * roar + .04 * roll, .08 * Math.sin(phase + .5), -.05 * breath)
      bones[jaw]!.rotation.x = -.035 + (run ? .28 : 0) + .93 * roar + .84 * smooth(u / .28) *
          (1 - smooth((u - .53) / .13)) * Number(clip === 'attack') +
        .22 * roll
      for (const [i, b] of [tail1, tail2, tail3].entries()) {
        bones[b]!.rotation.set(
          -.033 * Math.cos(phase - i * .6) - (i === 0 ? pelvis.rotation.x : 0) -
            .09 * roar - .046 * lunge,
          .116 * Math.sin(phase - i * .65) * (1 - roll) + .092 * roll - .26 * lunge,
          0,
        )
      }
      for (const leg of legs) {
        const step = (u + (leg.s < 0 ? .5 : 0) + (run ? .065 : .26)) % 1
        const stance = run ? .43 : .62, swing = (step - stance) / (1 - stance)
        const travel = step < stance ? .5 - step / stance : -.5 + smooth(swing)
        const lift = gait && step > stance ? Math.sin(Math.PI * swing) * (run ? 1.65 : .92) : 0
        const footZ = gait ? travel * (run ? 4.0 : 2.12) : leg.s * .50
        const target = new T.Vector3(
          leg.s * .79 * (1 - roll) + (leg.s > 0 ? 2.64 : 2.2) * roll,
          .201 + lift,
          footZ + leg.s * .93 * roll,
        )
        plantLeg(rig, hip, leg, target, (run ? .30 : .08) * lift, .25 * lift - .59 * roll)
      }
    }
    setPose('idle', 0)
    return {
      root,
      clips: [...lengths.keys()],
      clipLength: (clip) => lengths.get(clip) ?? 0,
      setPose,
      dispose() {
        skeleton.dispose()
        disposeTree(root)
      },
    }
  },
}
