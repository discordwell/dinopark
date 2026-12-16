import * as T from 'three'
import type { AnimalRig, Weight } from './animal.ts'

const smooth = (v: number) => T.MathUtils.smoothstep(v, 0, 1)

/** Three-toed digitigrade leg. The pelvis, femur, tibia and hock share a continuous muscle envelope. */
export function tyrantLeg(rig: AnimalRig, hip: number, s: number, thighColor: string) {
  const { joint, bones, loft, sweep, oval } = rig
const x = s * 0.74
const thigh = joint([x, 3.64, -0.1], hip),
  shin = joint([x, 2.04, 0.63], thigh)
const ankle = joint([x, 0.91, -0.38], shin),
  toe = joint([x, 0.22, -0.05], ankle)
bones[toe]!.name = 'digit-' + s
const legBind: Weight = (p) => {
  if (p.y > 2.37) return [thigh, hip, 0.73 * smooth((p.y - 2.8) / 1.4)]
  if (p.y > 1.7) return [shin, thigh, smooth((p.y - 1.7) / 0.67)]
  if (p.y > 1.16) return [shin, shin, 0]
  if (p.y > 0.64) return [ankle, shin, smooth((p.y - 0.64) / 0.52)]
  return [ankle, ankle, 0]
}
loft(
  [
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
  legBind,
  (p) => new T.Color('#b98556').lerp(new T.Color(thighColor), smooth((p.y - 1.1) / 1.8)),
  { leg: x, sides: 20, steps: 2 },
)
oval([x, 0.18, 0.04], [0.245, 0.16, 0.31], '#b78554', toe)
for (const f of [-1, 0, 1]) {
  const spread = f * 0.39,
    len = f === 0 ? 0.97 : 0.77
  sweep(
    [
      [x + f * 0.1, 0.2, 0.04],
      [x + spread * 0.64, 0.135, 0.37],
      [x + spread, 0.12, len - 0.17],
      [x + spread * 1.06, 0.103, len],
    ],
    [0.128, 0.112, 0.088, 0.054],
    '#b59366',
    toe,
  )
  for (let j = 0; j < 3; j++) {
    const u = (j + 1) * 0.22
    oval(
      [x + spread * u, 0.195 - 0.043 * u, 0.15 + u * (len - 0.14)],
      [0.083, 0.029, 0.052],
      '#d0ad7d',
      toe,
      [0, f * 0.22, 0],
      0,
      8,
    )
  }
  sweep(
    [
      [x + spread, 0.13, len - 0.15],
      [x + spread * 1.04, 0.13, len - 0.02],
      [x + spread * 1.08, 0.048, len + 0.115],
    ],
    [0.086, 0.06, 0.002],
    '#745d55',
    toe,
  )
}
sweep(
  [
    [x, 0.51, -0.24],
    [x + s * 0.09, 0.43, -0.42],
    [x + s * 0.12, 0.33, -0.53],
  ],
  [0.09, 0.065, 0.004],
  '#525c50',
  ankle,
)
return { thigh, shin, ankle, toe, s }
}

/** Solve against a toe target in asset space, including lateral pelvic tilt and body roll. */
export function plantLeg(rig: AnimalRig, hip: number, leg: ReturnType<typeof tyrantLeg>,
  target: T.Vector3, toePitch: number, hockPitch: number) {
  const pelvis = rig.bones[hip]!
  const thigh = rig.bones[leg.thigh]!, shin = rig.bones[leg.shin]!
  const ankle = rig.bones[leg.ankle]!, toe = rig.bones[leg.toe]!
  const start = thigh.position.clone().applyQuaternion(pelvis.quaternion).add(pelvis.position)
  const axisX = new T.Vector3(1, 0, 0)
  const ankleQ = new T.Quaternion().setFromAxisAngle(axisX, hockPitch)
  const hock = target.clone().sub(toe.position.clone().applyQuaternion(ankleQ))
  const axis = hock.clone().sub(start)
  const a = shin.position.length(), b = ankle.position.length()
  const distance = T.MathUtils.clamp(axis.length(), Math.abs(a - b) + .001, a + b - .001)
  axis.normalize()
  const pole = new T.Vector3(0, 0, 1)
  pole.addScaledVector(axis, -pole.dot(axis)).normalize()
  const along = (a * a - b * b + distance * distance) / (2 * distance)
  const knee = start.clone().addScaledVector(axis, along).addScaledVector(pole, Math.sqrt(Math.max(0, a*a - along*along)))
  const aim = (rest: T.Vector3, direction: T.Vector3) =>
    new T.Quaternion().setFromUnitVectors(rest.clone().normalize(), direction.normalize())
  const femurQ = aim(shin.position, knee.clone().sub(start))
  const tibiaQ = aim(ankle.position, hock.sub(knee))
  thigh.quaternion.copy(pelvis.quaternion).invert().multiply(femurQ)
  shin.quaternion.copy(femurQ).invert().multiply(tibiaQ)
  ankle.quaternion.copy(tibiaQ).invert().multiply(ankleQ)
  toe.quaternion.copy(ankleQ).invert().multiply(new T.Quaternion().setFromAxisAngle(axisX, toePitch))
}
