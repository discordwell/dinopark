import * as T from 'three'
import type { HindLegProfile } from '../kit/limbs.ts'
import { hindLeg, plantLeg } from '../kit/limbs.ts'
import { smooth, specimen, tau, vertebrae } from '../kit/specimen.ts'

export const gallimimus = specimen(
  'animal.gallimimus',
  [1.05, 3.27, 5.06],
  { idle: 3.2, graze: 3.75, walk: 1.34, run: 0.58, death: 1.7 },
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
    const light = new T.Color('#f2d9a4'),
      gold = new T.Color('#d7a044'),
      blue = new T.Color('#3763a7')
    const buff = new T.Color('#ffde98'),
      ochre = new T.Color('#a97d48')
    const coat = (p: T.Vector3) => {
      const neckHeight = smooth((p.z - 0.87) / 0.7)
      const level = p.y - neckHeight * 0.77
      const field = light.clone().lerp(gold, smooth((level - 1.6) / 0.46))
      field.lerp(ochre, 0.53 * smooth((-p.z - 0.38) / 0.5) * smooth((Math.cos(11 * p.z - 4 * p.y) - 0.04) / 0.81))
      const mantle = Math.abs((p.z - 0.43 + 0.16 * Math.abs(p.x)) / 0.57) + Math.max(0, 2.09 - p.y) * 2.65
      return field.lerp(buff, smooth((1.25 - mantle) / 0.23)).lerp(blue, smooth((1.01 - mantle) / 0.245))
    }
    loft(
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
      { sides: 16, steps: 2 },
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
      oval([s * 0.177, 3.134, 1.79], [0.041, 0.075, 0.083], '#48434b', head, [0.16, 0, 0], 0, 7)
      oval([s * 0.207, 3.14, 1.797], [0.021, 0.043, 0.049], '#e9ba6d', head, [0, 0, 0], 0, 6)
      oval([s * 0.223, 3.143, 1.807], [0.009, 0.031, 0.026], '#303743', head, [0, 0, 0], 0, 6)
      oval([s * 0.146, 3.082, 2.025], [0.011, 0.02, 0.03], '#65544d', head, [0, 0, 0], 0, 5)
      const shoulder = joint([s * 0.29, 2.07, 0.65], chest)
      arms.push(shoulder)
      sweep(
        [
          [s * 0.26, 2.08, 0.68],
          [s * 0.35, 1.96, 0.59],
          [s * 0.43, 1.73, 0.39],
          [s * 0.445, 1.65, 0.48],
          [s * 0.445, 1.58, 0.72],
          [s * 0.42, 1.53, 0.86],
        ],
        [0.113, 0.112, 0.074, 0.068, 0.052, 0.039],
        (p) => buff.clone().lerp(blue, smooth((p.y - 1.66) / 0.25)),
        shoulder,
        1,
        0,
        7,
      )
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
      flank: coat,
      footColor: '#b69771',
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
    return (bones, clip, u) => {
      const a = u * tau,
        walking = clip === 'walk',
        running = clip === 'run',
        gait = walking || running
      const run = Number(running),
        graze = Number(clip === 'graze'),
        dead = clip === 'death' ? smooth((u - 0.04) / 0.44) : 0
      const wave = Math.sin(a) * (1 - dead),
        rock = Math.cos(a) * (1 - dead)
      bones[hip]!.position.set(
        0.055 * rock + 0.13 * dead,
        1.9 + 0.021 * wave + Number(gait) * (-0.09 + 0.082 * Math.cos(2 * a)) - 0.2 * run - 0.3 * graze - 1.395 * dead,
        0,
      )
      bones[hip]!.rotation.set(0.1 * Number(gait) + 0.19 * run + 0.24 * graze, 0.022 * wave, 0.035 * rock + 1.7 * dead)
      bones[chest]!.rotation.x = 0.023 * wave + 0.13 * run + 0.11 * graze
      bones[neck]!.rotation.set(-0.065 * rock + 0.57 * run + 1.04 * graze, 0.12 * wave - 0.025 * dead, 0)
      bones[nape]!.rotation.set(0.055 * wave - 0.14 * run + 0.27 * graze, 0.09 * rock - 0.14 * dead, 0)
      bones[head]!.rotation.set(0.041 * rock - 0.58 * run + 0.18 * graze, 0.18 * wave + 0.13 * rock, -0.06 * wave)
      bones[jaw]!.rotation.x = 0.008 + graze * (0.085 + 0.074 * Math.cos(3 * a)) + 0.075 * run + 0.08 * dead
      bones[tail]!.rotation.set(-bones[hip]!.rotation.x - 0.041 * rock + 0.085 * dead, 0.12 * wave + 0.105 * dead, 0)
      bones[tip]!.rotation.set(0.041 * wave, 0.13 * Math.sin(a - 0.76) * (1 - dead) + 0.11 * dead, 0)
      for (const [i, b] of arms.entries()) {
        const s = i === 0 ? -1 : 1
        bones[b]!.rotation.set(
          -0.12 + 0.24 * s * rock * Number(gait) + 0.77 * run + 0.35 * graze,
          s * (0.05 + 0.17 * run),
          s * (0.11 + 0.7 * run + 0.31 * graze - 0.58 * dead),
        )
      }
      for (const leg of legs) {
        const step = (u + (leg.s < 0 ? 0.5 : 0) + (running ? 0.032 : 0.092)) % 1
        const support = running ? 0.42 : 0.62,
          swing = Math.max(0, (step - support) / (1 - support))
        const travel = step < support ? 0.5 - step / support : smooth(swing) - 0.5
        const lift = gait ? Math.sin(Math.PI * swing) * (running ? 0.89 : 0.45) : 0
        target.set(
          leg.s * 0.276 * (1 - dead) + (0.91 + leg.s * 0.17) * dead,
          0.108 + lift + 0.03 * dead,
          (gait ? travel * (running ? 2.76 : 1.66) : leg.s * 0.233) + leg.s * 0.39 * dead,
        )
        plantLeg({ bones }, hip, leg, target, 0.3 * lift - 0.22 * dead, 0.35 * lift - 0.41 * dead)
      }
    }
  },
)
