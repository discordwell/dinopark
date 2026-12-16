import * as T from 'three'
import type { AnimalRig, Ring, Weight } from './animal.ts'
import { plantLeg } from './limbs.ts'
import { smooth } from './specimen.ts'

/** A continuous shoulder/haunch down to a short, padded, nail-bearing foot.
 * Fore elbows point aft. Hind knees point forward into the flank. */
export function hoofLeg(
  rig: AnimalRig,
  hip: number,
  side: number,
  fore: boolean,
  z: number,
  height: number,
  width: number,
  bulk: number,
  skin: string | ((p: T.Vector3) => T.Color),
  sock: string,
) {
  const x = side * width,
    bend = fore ? -1 : 1
  const kneeZ = z + bend * bulk * 0.83,
    wristZ = z - bend * bulk * 0.31
  const thigh = rig.joint([x, height, z], hip)
  const shin = rig.joint([x, height * 0.54, kneeZ], thigh)
  const ankle = rig.joint([x, height * 0.19, wristZ], shin)
  const toe = rig.joint([x, 0.13, wristZ + 0.06], ankle)
  const rings: Ring[] = [
    [height * 1.19, z, 0.025, 0.05],
    [height * 1.09, z, bulk * 0.67, bulk * 1.19],
    [height * 0.93, z, bulk, bulk * 1.55],
    [height * 0.76, z + bend * bulk * 0.29, bulk * 0.91, bulk * 1.27],
    [height * 0.54, kneeZ, bulk * 0.69, bulk * 0.83],
    [height * 0.41, (kneeZ + wristZ) / 2, bulk * 0.67, bulk * 0.84],
    [height * 0.22, wristZ, bulk * 0.45, bulk * 0.5],
    [0.21, wristZ + 0.02, bulk * 0.54, bulk * 0.57],
    [0.115, wristZ + 0.07, bulk * 0.49, bulk * 0.51],
  ]
  const weight: Weight = (p) => {
    const h = p.y / height
    if (h > 0.71) return [thigh, hip, smooth((h - 0.71) / 0.43) * 0.9]
    if (h > 0.37) return [shin, thigh, smooth((h - 0.37) / 0.33)]
    return [ankle, shin, smooth((h - 0.13) / 0.18)]
  }
  const pigment = typeof skin === 'string' ? new T.Color(skin) : skin,
    dust = new T.Color(sock)
  rig.loft(
    rings,
    weight,
    (p) =>
      dust.clone().lerp(typeof pigment === 'function' ? pigment(p) : pigment, smooth((p.y / height - 0.18) / 0.56)),
    { leg: x, sides: 16 },
  )
  const padZ = wristZ + 0.11
  rig.oval([x, 0.155, padZ], [bulk * 0.67, 0.153, bulk * 0.76], sock, toe)
  for (const n of [-1, 0, 1]) {
    rig.oval(
      [x + n * bulk * 0.35, 0.1, padZ + bulk * (0.53 - Math.abs(n) * 0.1)],
      [bulk * 0.224, 0.096, bulk * 0.36],
      '#b5a17c',
      toe,
      [0, n * 0.22, 0],
      0,
      8,
    )
  }
  return { thigh, shin, ankle, toe, s: side, fore, x, z: wristZ + 0.06 }
}

type Hoof = ReturnType<typeof hoofLeg>
const target = new T.Vector3()
export function stance(
  bones: T.Bone[],
  hip: number,
  legs: Hoof[],
  u: number,
  stride: number,
  lift: number,
  roll: number,
  brace = 0,
  run = false,
  fallSide = 1,
) {
  for (const leg of legs) {
    const step = (u + (leg.s > 0 ? 0.5 : 0) + (leg.fore ? (run ? 0.68 : 0.76) : 0.12)) % 1
    const support = run ? 0.48 : 0.66
    const swing = Math.max(0, (step - support) / (1 - support))
    const travel = step < support ? 0.5 - step / support : smooth(swing) - 0.5
    const raised = Math.sin(Math.PI * swing) * lift
    const restZ = leg.s * (leg.fore ? -0.24 : 0.26)
    target.set(
      T.MathUtils.lerp(leg.x, leg.x * 0.53 + 2.02 * fallSide, roll),
      0.137 + raised + roll * (leg.s === fallSide ? 0.24 : 0),
      leg.z + restZ + stride * travel + (leg.fore ? brace : -brace) + roll * leg.s * 0.4,
    )
    plantLeg({ bones }, hip, leg, target, raised * 0.19, raised * 0.31 - roll * 0.58, leg.fore ? -1 : 1)
  }
}
