import { trunk } from '../kit/trunk.ts'
import { coatPattern } from '../kit/hide.ts'
import * as T from 'three'
import type { AnimalRig, Ring, Weight } from '../kit/animal.ts'
import { hideFinishes } from '../kit/theropod.ts'
import { hoofLeg, stance } from '../kit/quadruped.ts'
import { smooth, specimen, tau, vertebrae } from '../kit/specimen.ts'

/** A lenticular cross-section with a stout basal keel and a swept, thin apical edge.
 * The two faces swell along the middle and flute out towards the margin. */
function plate(rig: AnimalRig, spine: Weight, z: number, y: number, s: number, h: number, span: number) {
  const rows = [
    [-0.16, 0.64, 0.21, 0.0],
    [0.02, 0.78, 0.19, -0.02],
    [0.2, 0.91, 0.16, -0.06],
    [0.39, 1.04, 0.103, -0.15],
    [0.64, 0.79, 0.069, -0.37],
    [0.84, 0.39, 0.027, -0.64],
    [1, 0.012, 0.002, -0.83],
  ]
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const sides = 20,
    x = s * (0.028 + span * 0.23)
  for (const [j, [t, width, r, sweep]] of (rows as [number, number, number, number][]).entries()) {
    for (let i = 0; i < sides; i++) {
      const a = (i * tau) / sides,
        c = Math.cos(a),
        w = Math.sin(a)
      const ridge = 1 + 0.065 * Math.cos(4 * Math.PI * w)
      pos.push(
        x + s * Math.max(0, t) * h * 0.39 + c * r * h * .83 * ridge,
        y + t * h,
        z + (sweep + width * w) * span,
      )
      uv.push(i / sides, t)
      if (j < rows.length - 1) {
        const k = j*sides+i, next = j*sides+(i+1)%sides
        idx.push(k,k+sides,next,next,k+sides,next+sides)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  const base = new T.Color('#946987'),
    flesh = new T.Color('#cc86b9'),
    rim = new T.Color('#f2ceee')
  rig.add(
    g,
    (p) => {
      const t = (p.y - y) / h
      const vein = 0.5 + 0.5 * Math.cos((15 * ((p.z - z) / span + t * 0.36)) / (0.48 + 0.67 * t))
      return base
        .clone()
        .lerp(flesh, smooth((t + 0.03) / 0.42))
        .lerp(rim, smooth((t + 0.07) / 0.67) * (1 - 0.88 * vein ** 3 * (1 - smooth((t - 0.64) / 0.29))))
    },
    spine,
    1,
  )
}

export const stegosaurus = specimen(
  'animal.stegosaurus',
  [2.25, 4.15, 8.15],
  { idle: 5.1, roar: 2.6, eat: 5.8, walk: 2.72, run: 1.27, attack: 1.95, stunned: 3.7, death: 3.15 },
  (rig) => {
    const { joint, loft, oval, sweep } = rig
    const hip = joint([0, 2.6, 0]),
      chest = joint([0, 2.1, 1.07], hip)
    const neck = joint([0, 1.76, 1.76], chest),
      head = joint([0, 1.54, 2.55], neck)
    const jaw = joint([0, 1.47, 2.65], head)
    const tail1 = joint([0, 2.4, -0.68], hip),
      tail2 = joint([0, 2.03, -1.87], tail1)
    const tail3 = joint([0, 1.78, -3.08], tail2)
    const spine = vertebrae([
      [-3.4, tail3],
      [-2.06, tail2],
      [-1.03, tail1],
      [-0.08, hip],
      [1.22, chest],
      [1.99, neck],
      [2.66, head],
    ])
    const body: Ring[] = [
      [-4.75, 1.71, 0.012, 0.018],
      [-4.19, 1.77, 0.104, 0.135],
      [-3.54, 1.8, 0.16, 0.19],
      [-2.94, 1.85, 0.216, 0.252],
      [-2.32, 1.97, 0.31, 0.34],
      [-1.7, 2.1, 0.47, 0.5],
      [-1.13, 2.24, 0.69, 0.72],
      [-0.58, 2.3, 0.87, 0.87],
      [-0.06, 2.24, 0.952, 0.981],
      [0.57, 2.06, 0.94, 0.94],
      [1.08, 1.94, 0.83, 0.83],
      [1.52, 1.82, 0.67, 0.67],
      [1.88, 1.78, 0.43, 0.44],
      [2.19, 1.66, 0.29, 0.34],
      [2.49, 1.54, 0.25, 0.28],
      [2.72, 1.5, 0.22, 0.2],
      [2.89, 1.49, 0.02, 0.04],
    ]
    const plum = new T.Color('#a36db2'),
      belly = new T.Color('#e0a1c4')
    const pigment = (p: T.Vector3) => {
      const level = p.y + 0.18 * p.z
      return belly.clone().lerp(plum, smooth((level - .95) / 1.14))
    }
    const torso = trunk(rig, body, spine, pigment, 24, 3)
    // Empty intervals between the alternating rows keep each blade legible from the path.
    const plates = [
      [-3.24, 0.18, 0.14],
      [-2.82, 0.27, 0.205],
      [-2.4, 0.36, 0.25],
      [-1.97, 0.49, 0.32],
      [-1.51, 0.66, 0.36],
      [-1.04, 0.87, 0.43],
      [-0.52, 1.02, 0.47],
      [0.04, 0.98, 0.48],
      [0.56, 0.89, 0.44],
      [1.03, 0.73, 0.38],
      [1.46, 0.56, 0.32],
      [1.84, 0.4, 0.26],
      [2.14, 0.27, 0.205],
      [2.4, 0.18, 0.14],
    ]
    for (const [i, [z, h, span]] of (plates as [number, number, number][]).entries()) {
      const k = body.findIndex((r) => r[0] >= z),
        a = body[k - 1]!,
        b = body[k]!
      const top = T.MathUtils.lerp(a[1] + a[3], b[1] + b[3], (z - a[0]) / (b[0] - a[0]))
      plate(rig, spine, z, top - .035, i % 2 ? 1 : -1, h + .095, span)
    }
    const ivory = new T.Color('#eddac0'),
      sheath = new T.Color('#826979')
    for (const side of [-1, 1]) {
      for (const [i, z] of [-3.49, -4.06].entries()) {
        const s = side,
          y = 1.82 - i * 0.05,
          reach = 0.85 - i * 0.17
        sweep(
          [
            [s * 0.085, y, z],
            [s * 0.26, y + 0.09, z - 0.075],
            [s * reach * 0.77, y + 0.31, z - 0.28],
            [s * reach, y + 0.59 - i * 0.13, z - 0.51],
          ],
          [0.175 - i * 0.026, 0.145 - i * 0.021, 0.078, 0.003],
          (p) => sheath.clone().lerp(ivory, smooth((Math.abs(p.x) - 0.12) / 0.48)),
          tail3,
          1,
          1,
          11,
        )
      }
    }
    loft(
      [
        [2.43, 1.55, 0.14, 0.14],
        [2.61, 1.55, 0.3, 0.27],
        [2.79, 1.51, 0.31, 0.25],
        [3.0, 1.45, 0.24, 0.19],
        [3.21, 1.41, 0.178, 0.14],
        [3.37, 1.38, 0.091, 0.08],
        [3.4, 1.36, 0.011, 0.046],
      ],
      head,
      (p) => new T.Color('#a9959e').lerp(plum, smooth((p.y - 1.38) / 0.26)),
      { sides: 20, square: 0.85 },
    )
    loft(
      [
        [2.58, 1.4, 0.19, 0.15],
        [2.76, 1.36, 0.26, 0.14],
        [3.04, 1.3, 0.19, 0.095],
        [3.29, 1.3, 0.12, 0.075],
        [3.37, 1.32, 0.018, 0.044],
      ],
      jaw,
      '#cbad99',
      { sides: 16 },
    )
    loft(
      [
        [3.18, 1.42, 0.169, 0.119],
        [3.27, 1.41, 0.158, 0.118],
        [3.38, 1.37, 0.093, 0.09],
        [3.43, 1.34, 0.014, 0.039],
      ],
      head,
      '#736572',
      { sides: 16 },
    )
    for (const s of [-1, 1]) {
      oval([s * 0.291, 1.59, 2.78], [0.036, 0.072, 0.081], '#594c5d', head)
      oval([s * 0.318, 1.597, 2.79], [0.022, 0.046, 0.052], '#e1ab66', head, [0, 0, 0], 1)
      oval([s * 0.334, 1.601, 2.8], [0.011, 0.027, 0.025], '#343a42', head, [0, 0, 0], 1, 8)
      sweep(
        [
          [s * 0.23, 1.62, 2.97],
          [s * 0.294, 1.68, 2.79],
          [s * 0.26, 1.68, 2.6],
        ],
        [0.018, 0.053, 0.026],
        '#a58aa1',
        head,
      )
      oval([s * 0.171, 1.46, 3.2], [0.017, 0.03, 0.049], '#655665', head, [0, s * 0.18, 0], 0, 8)
      // Small gular ossicles follow the slope under the cheek.
      for (let i = 0; i < 6; i++) {
        oval(
          [s * (0.18 + 0.014 * Math.sin(i)), 1.43 - 0.02 * (i % 2), 2.42 + i * 0.077],
          [0.068, 0.055, 0.073],
          '#c5ada5',
          jaw,
          [0, 0, 0],
          0,
          7,
        )
      }
    }
    const legs = [-1, 1].flatMap((s) => [
      hoofLeg(rig, hip, torso, s, false, -0.12, 2.58, 0.58, 0.398, pigment, '#97659b'),
      hoofLeg(rig, hip, torso, s, true, 1.38, 1.96, 0.53, 0.323, pigment, '#97659b'),
    ])
    torso.build()
    const materials = hideFinishes(.016)
    materials[1]!.roughness = .54
    coatPattern(materials[0]!, 2.6, 'plates', '#603e7c', '#d69cc5')
    const tailBones = [tail1, tail2, tail3]
    return { materials, pose(bones, clip, u) {
      const a = u * tau,
        walk = Number(clip === 'walk'), run = Number(clip === 'run'),
        graze = Number(clip === 'eat')
      const call = clip === 'roar' ? Math.sin(Math.PI * u) ** 2 : 0
      const asleep = Number(clip === 'stunned'),
        dead = clip === 'death' ? smooth((u - 0.05) / 0.43) : 0
      const attack = Number(clip === 'attack')
      const wind = attack * Math.sin(Math.PI * Math.min(1, u / 0.37)) ** 2
      const lash = attack * smooth((u - 0.23) / 0.28) * (1 - smooth((u - 0.55) / 0.45))
      const breath = Math.sin(a) * (1 - dead),
        rock = Math.cos(a) * (1 - dead)
      if (asleep) {
        // Roll the plates away from the curled neck and the spike fan.
        bones[hip]!.position.set(-.38,1.70+.02*breath,0)
        bones[hip]!.rotation.set(.06,-.22,.92+.018*breath)
        bones[chest]!.rotation.set(.08,-.20,.095)
        bones[neck]!.rotation.set(1.08+.017*breath,.30,-.78)
        bones[head]!.rotation.set(.21,.46+.023*breath,-.22)
        bones[tail1]!.rotation.set(-.42,.06,-.42)
        bones[tail2]!.rotation.set(-.18,-.22,-.32)
        bones[tail3]!.rotation.set(.06,-.31+.016*breath,-.14)
        bones[jaw]!.rotation.x=.035+.012*breath
      } else {
        bones[hip]!.position.set(
          0.11 * rock + 0.19 * lash + 0.15 * dead,
          2.6 +
            0.033 * breath -
            0.12 * walk - .19*run +
            0.054 * walk * Math.cos(2 * a) -
            0.07 * graze -
            0.24 * lash -
            1.43 * dead,
          0,
        )
        bones[hip]!.rotation.set(
          -.31*call + 0.033 * walk + .19*run + 0.082 * graze + 0.1 * lash,
          0.035 * breath - 0.34 * lash + 0.13 * wind + .37*dead,
          0.035 * rock + 0.14 * lash + 1.54 * dead,
        )
        bones[chest]!.rotation.set(-.18*call + 0.035 * breath + 0.12 * graze, 0.23 * lash, 0)
        bones[neck]!.rotation.set(
          -.47 * call + 0.03 * breath + 0.38 * graze + .047*dead - 0.29 * lash,
          0.13 * breath + 0.51 * lash - .70 * dead,
          0,
        )
        bones[head]!.rotation.set(
          -.30 * call + 0.044 * rock + 0.22 * graze - 0.16 * lash,
          0.12 * breath + 0.4 * lash + 0.16 * dead,
          -0.09 * lash,
        )
        bones[jaw]!.rotation.x = .72 * call + 0.022 + graze * (0.09 + 0.077 * Math.cos(3 * a)) + 0.07 * dead
        for (const [i, b] of tailBones.entries()) {
          const wave = Math.sin(a - i * 0.69) * (1 - dead)
          bones[b]!.rotation.set(
            (i===0 ? .55 : .09)*call + .045*run + 0.045 * wave + 0.19 * lash - 0.09 * wind + - (i===0 ? .075 : .017)*dead,
            0.15 * wave + 0.055 * rock - (0.62 + 0.12 * i) * lash + 0.3 * wind - 0.026 * dead,
            0,
          )
        }
      }
      stance(
        bones,
        hip,
        legs,
        (u + .16 + .13*run) % 1,
        1.53 * walk + 2.65*run,
        0.35 * walk + .95*run,
        dead,
        0.35 * lash - 0.05 * asleep + 0.11 * graze,
        Boolean(run),
        asleep, call,
      )
    } }
  },
)
