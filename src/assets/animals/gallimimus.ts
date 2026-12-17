import { trunk } from '../kit/trunk.ts'
import { coatPattern } from '../kit/hide.ts'
import * as T from 'three'
import { drapeSpine, scaleHide } from '../kit/theropod.ts'
import type { HindLegProfile } from '../kit/limbs.ts'
import { foldOnFlank, hindLeg, plantLeg, runnerStep } from '../kit/limbs.ts'
import { smooth, specimen, tau, vertebrae } from '../kit/specimen.ts'

export const gallimimus = specimen(
  'animal.gallimimus',
  [1.05, 3.27, 5.06],
  { idle: 3.2, roar: 2.6, eat: 3.75, attack: .94, walk: 1.34, run: 0.58, stunned: 1.8, death: 1.7 },
  (rig) => {
    const { joint, loft, sweep, oval } = rig
    const hip = joint([0, 1.9, 0]),
      chest = joint([0, 1.97, 0.56], hip)
    const neck = joint([0, 2.03, 0.93], chest),
      nape = joint([0, 2.56, 1.29], neck)
    const head = joint([0, 3.04, 1.58], nape),
      jaw = joint([0, 3.0, 1.73], head)
    const tail = joint([0, 2.0, -0.59], hip),
      tip = joint([0, 2.04, -1.55], tail)
    const spine = vertebrae([
      [-1.88, tip],
      [-0.84, tail],
      [0, hip],
      [0.64, chest],
      [1.04, neck],
      [1.31, nape],
      [1.64, head],
    ])
    const light = new T.Color('#ffc075'),
      gold = new T.Color('#eda33b')
    const ochre = new T.Color('#a97d48')
    const coat = (p: T.Vector3) => {
      const neckHeight = smooth((p.z - 0.87) / 0.7)
      const level = p.y - neckHeight * 0.77
      const field = light.clone().lerp(gold, smooth((level - 1.6) / 0.46))
      field.lerp(ochre, 0.53 * smooth((-p.z - 0.38) / 0.5) * smooth((Math.cos(11 * p.z - 4 * p.y) - 0.04) / 0.81))
      return field
    }
    const body = trunk(rig,
      [
        [-2.64, 2.12, 0.007, 0.008],
        [-2.03, 2.07, 0.074, 0.065],
        [-1.47, 2.04, 0.126, 0.125],
        [-0.9, 2.01, 0.217, 0.204],
        [-0.47, 1.99, 0.321, 0.31],
        [-0.12, 1.98, 0.404, 0.393],
        [0.2, 1.95, 0.44, 0.447],
        [0.53, 1.94, 0.407, 0.43],
        [0.78, 1.98, 0.328, 0.37],
        [0.97, 2.1, 0.235, 0.3],
        [1.13, 2.32, 0.167, 0.296],
        [1.24, 2.51, 0.134, 0.276],
        [1.34, 2.72, 0.127, 0.25],
        [1.46, 2.9, 0.14, 0.21],
        [1.61, 3.04, 0.157, 0.158],
        [1.77, 3.09, 0.159, 0.145],
        [1.86, 3.06, 0.025, 0.045],
      ],
      spine,
      coat,
      16, 1,
    )
    loft(
      [
        [1.47, 3.05, 0.06, 0.095],
        [1.58, 3.1, 0.174, 0.183],
        [1.76, 3.11, 0.202, 0.166],
        [1.91, 3.065, 0.158, 0.121],
        [2.07, 3.043, 0.116, 0.085],
      ],
      head,
      (p) =>
        new T.Color('#f6dfad')
          .lerp(gold, smooth((p.y - 3.0) / 0.16))
          .lerp(ochre, 0.86 * smooth((0.088 - Math.abs(p.y - 3.11)) / 0.065)),
      { sides: 12, steps: 1 },
    )
    loft(
      [
        [1.88, 3.059, 0.145, 0.089],
        [1.99, 3.058, 0.156, 0.083],
        [2.17, 3.04, 0.133, 0.071],
        [2.32, 3.005, 0.091, 0.052],
        [2.39, 2.979, 0.012, 0.028],
      ],
      head,
      (p) => new T.Color('#8d7162').lerp(new T.Color('#d7b68a'), smooth((p.z - 1.97) / 0.32)),
      { sides: 10, steps: 1, square: 0.8 },
    )
    loft(
      [
        [1.68, 2.995, 0.142, 0.071],
        [1.89, 2.979, 0.141, 0.069],
        [2.08, 2.967, 0.12, 0.047],
        [2.28, 2.962, 0.077, 0.032],
        [2.35, 2.968, 0.013, 0.019],
      ],
      jaw,
      '#c5a273',
      { sides: 10, steps: 1 },
    )
    const arms: number[] = []
    for (const s of [-1, 1]) {
      oval([s * 0.171, 3.134, 1.79], [0.035, 0.045, 0.064], '#48434b', head, [0.16, 0, 0], 0, 7)
      oval([s * 0.194, 3.14, 1.797], [0.014, 0.028, 0.037], '#b87b36', head, [0, 0, 0], 0, 6)
      oval([s * 0.206, 3.143, 1.807], [0.005, 0.021, 0.016], '#303743', head, [0, 0, 0], 0, 6)
      oval([s * 0.146, 3.082, 2.025], [0.011, 0.02, 0.03], '#65544d', head, [0, 0, 0], 0, 5)
      sweep([[s*.143,3.168,1.67],[s*.19,3.179,1.765],[s*.19,3.162,1.82],[s*.156,3.13,1.9]],
        [.016,.039,.032,.009], '#ac7237',head)
      const shoulder = joint([s * 0.29, 2.07, 0.65], chest)
      arms.push(shoulder)
      body.arm(s, [.45,.86], chest, shoulder, [
        [1.77,.425,.421,.124,.162], [1.69,.427,.447,.09,.11],
        [1.625,.542,.45,.085,.132], [1.56,.74,.436,.061,.106], [1.53,.85,.42,.042,.054],
      ], coat)
      for (const f of [-1, 0, 1]) {
        const spread = f * 0.042
        sweep(
          [
            [s * (0.42 + spread * 0.45), 1.54, 0.85],
            [s * (0.42 + spread), 1.5, 0.94],
            [s * (0.41 + spread), 1.445, 0.995 - Math.abs(f) * 0.037],
          ],
          [0.028, 0.022, 0.004],
          '#b19a72',
          shoulder,
          1,
          0,
          4,
        )
      }
    }
    const profile: HindLegProfile = {
      hipWidth: 0.267,
      joints: [
        [1.9, -0.06],
        [1.19, 0.36],
        [0.6, -0.19],
        [0.12, 0.015],
      ],
      socket: {trunk: body, span: [-.50,.31]}, flank: coat,
      footColor: '#b96e36',
      footScale: 0.47,
      lowDetail: true,
      rings: [
        [2.2, -0.075, 0.08, 0.12],
        [2.07, -0.08, 0.186, 0.3],
        [1.88, -0.085, 0.217, 0.34],
        [1.64, 0.01, 0.19, 0.28],
        [1.43, 0.23, 0.14, 0.205],
        [1.2, 0.355, 0.115, 0.143],
        [1.07, 0.24, 0.107, 0.135],
        [0.91, 0.1, 0.117, 0.149],
        [0.74, -0.074, 0.083, 0.101],
        [0.595, -0.195, 0.062, 0.074],
        [0.45, -0.15, 0.048, 0.054],
        [0.25, -0.055, 0.045, 0.052],
        [0.117, 0.017, 0.063, 0.073],
      ],
    }
    const legs = [-1, 1].map((s) => hindLeg(rig, hip, s, profile))
    const target = new T.Vector3()
    body.build()
    const material = scaleHide(.012)
    coatPattern(material, 1.9, 'saddle', '#2447a1', '#ffe9a1')
    const tailBones = [tail, tip]
    const stunnedPose = drapeSpine({ hip, chest, neck, nape, head, jaw, tail:tailBones },
      { height:.94, roll:.97, pitch:1.39, turn:1.13, chin:.14, curl:-.94, slope:-.61 })
    return {materials: [material], pose(bones, clip, u) {
      const a = u * tau,
        walking = clip === 'walk',
        running = clip === 'run',
        gait = walking || running
      const run = Number(running),
        graze = Number(clip === 'eat'),
        dead = clip === 'death' ? smooth((u - 0.04) / 0.44) : 0
      const kick = clip === 'attack' ? Math.sin(Math.PI * u) ** 4 : 0
      const call = clip === 'roar' ? Math.sin(Math.PI * u) ** 2 : 0
      const dazed = Number(clip === 'stunned')
      const wave = Math.sin(a) * (1 - dead),
        rock = Math.cos(a) * (1 - dead)
      bones[hip]!.position.set(
        (running ? -.19 : walking ? .265 : .055) * rock + 0.13 * dead,
        1.9 + 0.021 * wave + Number(gait) * (-0.09 + 0.082 * Math.cos(2 * a)) - 0.2 * run - 0.3 * graze - 1.33 * dead - .84*dazed,
        .24*kick,
      )
      bones[hip]!.rotation.set(-.37*kick + 0.1 * Number(gait) + 0.19 * run + 0.24 * graze, 0.022 * wave, 0.035 * rock + 1.53 * dead + .23*dazed)
      bones[chest]!.rotation.x = -.14*kick + 0.023 * wave + 0.13 * run + 0.11 * graze
      bones[neck]!.rotation.set(-.47 * call + -0.065 * rock + 0.57 * run + 1.04 * graze + .48*dazed, .44*dazed + 0.12 * wave - .19 * dead, 0)
      bones[nape]!.rotation.set(0.055 * wave - 0.14 * run + 0.27 * graze, 0.09 * rock - .21 * dead, 0)
      bones[head]!.rotation.set(-.30 * call + 0.041 * rock - 0.58 * run + 0.18 * graze, 0.18 * wave + 0.13 * rock, -0.06 * wave + (.25+.13*wave)*dazed)
      bones[jaw]!.rotation.x = .72 * call + 0.008 + graze * (0.085 + 0.074 * Math.cos(3 * a)) + 0.075 * run + 0.08 * dead
      bones[tail]!.rotation.set(-bones[hip]!.rotation.x - 0.041 * rock + .27*kick + 0.085 * dead, 0.12 * wave + 0.19 * dead, 0)
      bones[tip]!.rotation.set(0.041 * wave, 0.13 * Math.sin(a - 0.76) * (1 - dead) + 0.035 * dead, 0)
      for (const [i, b] of arms.entries()) {
        const s = i === 0 ? -1 : 1
        bones[b]!.rotation.set(
          -0.12 - .6 * kick + 0.24 * s * rock * Number(gait) - .89 * run + 0.35 * graze + .55 * dazed,
          s * (0.05 + 0.17 * run),
          s * (0.11 + .07 * run + 0.31 * graze + .78 * call + .66 * kick - 0.58 * dead),
        )
      }
      if (clip === 'stunned') stunnedPose(bones, u)
      for (const leg of legs) {
        const step = runnerStep(walking ? u-.027 : u,leg.s,running,
          running ? .42 : .62, running ? 2.76 : 1.66, running ? .89 : .61)
        const lift = gait ? step.lift : 0
        target.set(
          leg.s * 0.276 * (1 - dead) + (0.91 + leg.s * 0.17) * dead,
          0.095 + lift + (leg.s > 0 ? 1.27 * kick : 0),
          (gait ? step.z : leg.s * 0.233) + (leg.s > 0 ? 1.65 * kick : 0) + leg.s * .82 * dead - .33*dazed,
        )
        plantLeg({ bones }, hip, leg, target, (walking?.22:.3) * lift, .60 * lift - .55 * dead - .19*dazed, 1, 0, leg.s<0?.40*dazed:0)
        if (dead) foldOnFlank(bones,leg,dead)
      }
    } }
  },
)
