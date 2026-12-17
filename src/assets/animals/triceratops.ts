import { trunk } from '../kit/trunk.ts'
import { coatPattern } from '../kit/hide.ts'
import * as T from 'three'
import type { AnimalRig, Ring } from '../kit/animal.ts'
import { hideFinishes } from '../kit/theropod.ts'
import { plantLeg, stepTarget } from '../kit/limbs.ts'
import { hoofLeg, stance } from '../kit/quadruped.ts'
import { stunnedPose, smooth, specimen, tau, vertebrae } from '../kit/specimen.ts'

/** Paired squamosals rise out of the cheeks into a fluted, back-swept shield.
 * Radial sections wrap over the lip and close across its shaded reverse. */
function shield(rig: AnimalRig, head: number) {
  const positions: number[] = [],
    colors: T.Color[] = [],
    indices: number[] = [],
    uv: number[] = []
  const sections = 80
  const tracks = [
    [0.008, 0.225],
    [0.32, 0.21],
    [0.58, 0.165],
    [0.72, 0.125],
    [0.84, 0.113],
    [0.945, 0.135],
    [1, 0.012],
    [0.963, -0.139],
    [0.82, -0.14],
    [0.56, -0.205],
    [0.25, -0.245],
    [0.008, -0.25],
  ]
  // The lateral wings curl aft around the cheeks; the underside roots in the
  // squamosal, while the crown leans back over the first cervical vertebrae.
  function shieldZ(x: number, y: number) {
    return 2.71 - (y > 2.68 ? 1.10 : .40)*(y-2.68) - .87*x*x
  }
  for (const [j, [radius, depth]] of (tracks as [number, number][]).entries()) {
    for (let i = 0; i <= sections; i++) {
      const angle = (i / sections) * tau,
        c = Math.cos(angle),
        s = Math.sin(angle)
      const flute = 0.5 + 0.5 * Math.cos(12 * angle)
      const r = radius * (1 + 0.082 * flute * radius ** 2)
      const x = 1.14 * r * c * (0.92 + 0.14 * s)
      const y = 2.68 + r * s * (s > 0 ? 1.09 : 0.81)
      const dome = .22*(1-radius*radius)
      const z = shieldZ(x,y) + 1.95*depth + dome + .065*flute*radius
      positions.push(x, y, z)
      uv.push(x, y)
      const color = new T.Color(j >= 7 ? '#e0d02b' : '#e2d741')
      color.lerp(new T.Color('#fffc79'), smooth((radius - 0.24) / 0.49) * (0.66 + 0.34 * flute))
      if ((j === 2 || j === 4) && s > -0.35) color.lerp(new T.Color('#697e46'), 0.9 * flute)
      if (j === 5 || j === 7) color.set('#676e46')
      if (j === 6) color.set('#ffe5a2')
      colors.push(color)
      if (i < sections && j < tracks.length - 1) {
        const k = j * (sections + 1) + i,
          n = k + sections + 1
        indices.push(k, n, k + 1, k + 1, n, n + 1)
      }
    }
  }
  for (let i = 0; i <= 8; i++) {
    const angle = ((i - 1) * Math.PI) / 6
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const r = 1 + .082*(.5+.5*Math.cos(12*angle))
    const x = 1.14*r*c*(.92+.14*s)
    const y = 2.68+r*s*(s>0 ? 1.09 : .81)
    const z = shieldZ(x,y)+.04
    rig.sweep(
      [
        [x * 0.97, y - 0.04 * s, z],
        [x * 1.06, y + 0.04 * s, z - 0.065],
        [x * 1.11, y + 0.12 * s, z - 0.13],
      ],
      [0.093, 0.075, 0.003],
      '#dace94',
      head,
      1,
      0,
      5,
    )
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  rig.add(g, '#ffffff', head)
  g.setAttribute(
    'color',
    new T.Float32BufferAttribute(
      colors.flatMap((c) => c.toArray()),
      3,
    ),
  )
}

export const triceratops = specimen(
  'animal.triceratops',
  [2.45, 3.85, 8.05],
  { idle: 4.4, roar: 2.6, eat: 5.2, walk: 2.15, charge: .73, run: 0.86, attack: 1.48, stunned: 3.1, death: 2.7 },
  (rig) => {
    const { joint, loft, oval, sweep } = rig
    const hip = joint([0, 2.8, 0]),
      chest = joint([0, 2.66, 1.22], hip)
    const neck = joint([0, 2.52, 1.83], chest),
      head = joint([0, 2.47, 2.57], neck)
    const jaw = joint([0, 2.26, 2.84], head)
    const tail = joint([0, 2.57, -0.72], hip),
      tip = joint([0, 2.13, -2.05], tail)
    const spine = vertebrae([
      [-2.65, tip],
      [-1.25, tail],
      [-0.1, hip],
      [1.31, chest],
      [2.15, neck],
      [2.84, head],
    ])
    const rings: Ring[] = [
      [-3.74, 1.84, 0.012, 0.012],
      [-3.19, 1.89, 0.102, 0.11],
      [-2.52, 2.03, 0.23, 0.25],
      [-1.82, 2.23, 0.39, 0.43],
      [-1.12, 2.37, 0.65, 0.67],
      [-0.58, 2.43, 0.89, 0.89],
      [0.05, 2.45, 1.01, 1.01],
      [0.73, 2.4, 1.1, 1.1],
      [1.35, 2.43, 1.04, 1.04],
      [1.81, 2.48, 0.82, 0.85],
      [2.16, 2.49, 0.64, 0.64],
      [2.59, 2.45, 0.58, 0.56],
      [2.9, 2.51, 0.47, 0.46],
      [3.09, 2.49, 0.03, 0.06],
    ]
    const flank = new T.Color('#a4c4ae'),
      belly = new T.Color('#c9d8af'),
      back = new T.Color('#83a89c')
    const pigment = (p: T.Vector3) => belly.clone().lerp(flank, smooth((p.y-1.5)/.8))
      .lerp(back, smooth((p.y-2.3)/1.0))
    const torso = trunk(rig, rings, spine, pigment, 28, 4)
    shield(rig, head)
    loft(
      [
        [2.42, 2.58, 0.14, 0.21],
        [2.68, 2.54, 0.62, 0.57],
        [2.94, 2.48, 0.65, 0.58],
        [3.23, 2.4, 0.57, 0.49],
        [3.52, 2.28, 0.4, 0.34],
        [3.82, 2.19, 0.3, 0.27],
        [4.01, 2.14, 0.23, 0.19],
      ],
      head,
      (p) => new T.Color('#a7bc9a').lerp(back, smooth((p.y - 2.18) / 0.67)),
      { sides: 24, square: 0.84 },
    )
    loft(
      [
        [2.7, 2.23, 0.31, 0.28],
        [2.96, 2.16, 0.54, 0.31],
        [3.29, 2.08, 0.49, 0.24],
        [3.66, 1.99, 0.33, 0.15],
        [3.96, 1.98, 0.19, 0.1],
        [4.07, 2.02, 0.03, 0.06],
      ],
      jaw,
      '#aba476',
      { sides: 18 },
    )
    loft(
      [
        [3.67, 2.18, 0.26, 0.18],
        [3.78, 2.18, 0.3, 0.21],
        [3.96, 2.13, 0.26, 0.21],
        [4.1, 2.04, 0.12, 0.17],
        [4.16, 1.97, 0.015, 0.065],
      ],
      head,
      '#57544a',
      { sides: 18, square: 0.77 },
    )
    const horn = (p: T.Vector3) => new T.Color('#997b5d').lerp(new T.Color('#f4dfab'), smooth((p.z - 3.12) / 0.81))
    for (const s of [-1, 1]) {
      oval([s * 0.46, 2.85, 3.06], [0.33, 0.32, 0.46], '#758651', head, [-0.24, s * 0.13, 0])
      sweep(
        [
          [s * 0.46, 2.86, 2.94],
          [s * 0.52, 3.03, 3.16],
          [s * 0.58, 3.21, 3.58],
          [s * 0.66, 3.32, 4.01],
          [s * 0.72, 3.43, 4.38],
        ],
        [0.265, 0.246, 0.165, 0.084, 0.003],
        horn,
        head,
        1,
        1,
        14,
      )
      oval([s * 0.59, 2.58, 3.15], [0.069, 0.113, 0.14], '#42513f', head, [0.17, 0, 0])
      oval([s * 0.641, 2.59, 3.15], [0.034, 0.064, 0.075], '#cc9442', head, [0, 0, 0], 1)
      oval([s * 0.67, 2.6, 3.17], [0.014, 0.047, 0.034], '#2d3836', head, [0, 0, 0], 1, 8)
      sweep(
        [
          [s * 0.52, 2.65, 3.39],
          [s * 0.637, 2.72, 3.12],
          [s * 0.59, 2.68, 2.86],
        ],
        [0.03, 0.103, 0.05],
        '#819462',
        head,
      )
      sweep(
        [
          [s * 0.42, 2.42, 3.34],
          [s * 0.62, 2.31, 3.01],
          [s * 0.78, 2.26, 2.76],
          [s * 0.91, 2.18, 2.64],
        ],
        [0.09, 0.22, 0.17, 0.009],
        '#a29f6b',
        head,
      )
      oval([s * 0.289, 2.29, 3.76], [0.03, 0.055, 0.084], '#4a5545', head, [-0.23, s * 0.12, 0])
    }
    sweep(
      [
        [0, 2.49, 3.63],
        [0, 2.65, 3.7],
        [0, 2.88, 3.82],
        [0, 3.06, 3.92],
      ],
      [0.209, 0.176, 0.088, 0.004],
      horn,
      head,
      0.95,
      1,
      12,
    )
    const legs = [-1, 1].flatMap((s) => [
      hoofLeg(rig, hip, torso, s, false, -0.12, 2.7, 0.69, 0.46, pigment, '#789775'),
      hoofLeg(rig, hip, torso, s, true, 1.58, 2.6, 0.71, 0.425, pigment, '#789775'),
    ])
    const bindNeck = rig.bones[neck]!.position.clone()
    torso.build()
    const materials = hideFinishes(.016)
    coatPattern(materials[0]!, 2.8, 'shield', '#507c78', '#dbe6b9')
    const tailBones = [tail, tip]
    const target = new T.Vector3()
    // A short lead between the two feet in each pair gives the hindquarters
    // a push-off together. The forefeet reach for the next impact.
    function charge(b:T.Bone[], u:number) {
      const a=tau*u, drive=.5-.5*Math.cos(a), sway=Math.sin(a)
      b[hip]!.position.set(.056*sway,2.40-.064*drive,.36*drive)
      b[hip]!.rotation.set(.19+.041*drive,.014*sway,.023*sway)
      b[chest]!.rotation.x=.089+.017*sway
      b[neck]!.position.copy(bindNeck)
      b[neck]!.rotation.set(.030+.039*drive,0,.014*sway)
      b[head]!.rotation.set(.055-.043*drive,-.013*sway,0)
      b[jaw]!.rotation.x=.012
      b[tail]!.rotation.set(-.23,-.08*sway,0)
      b[tip]!.rotation.set(.02+.05*drive,-.15*Math.sin(a-.7),0)
      for(const leg of legs) {
        const phase=u+(leg.fore?.635:-.073)+(leg.fore?.108:.091)*leg.s
        const step=stepTarget(phase,.52,leg.fore?2.14:2.62,leg.fore?.42:.63)
        target.set(leg.x,.13+step.lift,leg.z+step.z+(leg.fore?.08:0))
        const push=leg.fore?0:.79*drive
        plantLeg({bones:b},hip,leg,target,.24*step.lift,push+.37*step.lift,leg.fore?-1:1)
      }
    }
    return { materials, pose(bones, clip, u) {
      if (clip === 'charge') return charge(bones,u)
      const a = tau * u,
        breath = Math.sin(a),
        walk = clip === 'walk',
        run = clip === 'run'
      const dead = clip === 'death' ? smooth((u - 0.04) / 0.43) : 0
      const call = clip === 'roar' ? Math.sin(Math.PI * u) ** 2 : 0
      const dazed = Number(clip === 'stunned'),
        fallen = dead
      const graze = Number(clip === 'eat'),
        hit = Number(clip === 'attack')
      // Wind the shield away, drive down, then rake the horns across the target.
      const jab = hit * smooth((u - .17) / .28) * (1 - smooth((u - .58) / .42))
      const hook = hit * smooth((u - .29) / .24) * (1 - smooth((u - .61) / .39))
      const load = hit * Math.sin(Math.PI * Math.min(1, u / 0.34)) ** 2
      const gait = Number(walk || run),
        pulse = (1 - dead) * breath
      bones[hip]!.position.set(
        0.1 * Math.cos(a) * (1 - dead) + 0.23 * dead - .44*dazed,
        2.8 -
          0.14 * gait +
          0.055 * gait * Math.cos(2 * a) +
          0.025 * pulse -
          0.15 * Number(run) -
          1.49 * dead -
          0.67 * dazed -
          0.08 * graze -
          0.40 * jab,
        0.60 * jab - 0.2 * load,
      )
      bones[hip]!.rotation.set(
        0.055 * gait + 0.085 * Number(run) + 0.07 * graze + .16 * jab,
        0.025 * pulse,
        0.026 * Math.cos(a) * (1 - dead) + 1.56 * dead + 0.33 * dazed,
      )
      bones[chest]!.rotation.x = 0.014 * pulse + 0.1 * graze + 0.1 * Number(run) + .08 * jab
      bones[neck]!.position.copy(bindNeck)
      bones[neck]!.position.x -= .04*dead
      bones[neck]!.position.y -= .25*dead
      bones[neck]!.rotation.set(
        -.47 * call + 0.032 * pulse + 0.59 * graze + 0.06 * Number(run) + .21 * load + .32 * jab + 0.12 * dazed - .07*dead,
        0.1 * pulse + .5 * dazed - 0.11 * dead - .44 * load + .76 * hook,
        -.28 * hook,
      )
      bones[head]!.rotation.set(
        -.30 * call + 0.024 * pulse + 0.39 * graze + 0.13 * Number(run) + .20 * jab - .13 * hook + 0.19 * dazed + .27*dead,
        0.045 * Math.cos(a) * (1 - dead) + .41 * hook,
        -.49 * dazed + .15*dead - .21 * hook,
      )
      bones[jaw]!.rotation.x = .72 * call + 0.025 + graze * (0.07 + 0.063 * Math.cos(3 * a)) + 0.09 * dead
      bones[tail]!.rotation.set(-0.06 - 0.05 * pulse - .386 * dead, 0.14 * pulse - 0.37 * jab, 0)
      bones[tip]!.rotation.set(-0.04 * pulse - .10*dead, 0.17 * Math.sin(a - 0.75) * (1 - dead) + 0.23 * dead - .44*dazed, 0)
      if (clip === 'stunned') stunnedPose(bones,hip,chest,neck,head,jaw,tailBones,u,1.97,.55,-.21)
      stance(
        bones,
        hip,
        legs,
        (u + 0.16) % 1,
        run ? 2.15 : walk ? 1.6 : 0,
        run ? 0.59 : walk ? 0.33 : 0,
        fallen,
        0.54 * jab + 0.37 * dazed + 0.19 * graze,
        run, dazed,
      )
    } }
  },
)
