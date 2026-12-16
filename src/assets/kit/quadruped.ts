import * as T from 'three'
import type { AnimalRig, Ring, Weight } from './animal.ts'
import { plantLeg } from './limbs.ts'
import { smooth } from './specimen.ts'

/** A continuous shoulder/haunch down to a short, padded, nail-bearing foot.
 * Fore elbows point aft. Hind knees point forward into the flank. */
export function hoofLeg(rig: AnimalRig, hip: number, side: number, fore: boolean,
  z: number, height: number, width: number, bulk: number, skin: string | ((p: T.Vector3) => T.Color), sock: string) {
  const x = side * width, bend = fore ? -1 : 1
  const kneeZ = z + bend * bulk * .83, wristZ = z - bend * bulk * .31
  const thigh = rig.joint([x, height, z], hip)
  const shin = rig.joint([x, height * .54, kneeZ], thigh)
  const ankle = rig.joint([x, height * .19, wristZ], shin)
  const toe = rig.joint([x, .13, wristZ + .06], ankle)
  const rings: Ring[] = [
    [height * 1.19, z, .025, .05], [height * 1.09, z, bulk * .67, bulk * 1.19],
    [height * .93, z, bulk, bulk * 1.55], [height * .76, z + bend * bulk * .29, bulk * .91, bulk * 1.27],
    [height * .54, kneeZ, bulk * .69, bulk * .83], [height * .41, (kneeZ + wristZ) / 2, bulk * .67, bulk * .84],
    [height * .22, wristZ, bulk * .45, bulk * .50], [.21, wristZ + .02, bulk * .54, bulk * .57],
    [.115, wristZ + .07, bulk * .49, bulk * .51],
  ]
  const weight: Weight = p => {
    const h = p.y / height
    if (h > .71) return [thigh, hip, smooth((h - .71) / .43) * .9]
    if (h > .37) return [shin, thigh, smooth((h - .37) / .33)]
    return [ankle, shin, smooth((h - .13) / .18)]
  }
  const pigment = typeof skin === 'string' ? new T.Color(skin) : skin, dust = new T.Color(sock)
  rig.loft(rings, weight, p => dust.clone().lerp(typeof pigment === 'function' ? pigment(p) : pigment, smooth((p.y / height - .18) / .56)), { leg: x, sides: 16 })
  const padZ = wristZ + .11
  rig.oval([x, .155, padZ], [bulk * .67, .153, bulk * .76], sock, toe)
  for (const n of [-1, 0, 1]) {
    rig.oval([x + n * bulk * .35, .10, padZ + bulk * (.53 - Math.abs(n) * .10)],
      [bulk * .224, .096, bulk * .36], '#b5a17c', toe, [0, n * .22, 0], 0, 8)
  }
  return { thigh, shin, ankle, toe, s: side, fore, x, z: wristZ + .06 }
}

type Hoof = ReturnType<typeof hoofLeg>
const target = new T.Vector3()
export function stance(bones: T.Bone[], hip: number, legs: Hoof[], u: number, stride: number,
  lift: number, roll: number, brace = 0, run = false) {
  for (const leg of legs) {
    const step = (u + (leg.s > 0 ? .50 : 0) + (leg.fore ? (run ? .68 : .76) : .12)) % 1
    const support = run ? .48 : .66
    const swing = Math.max(0, (step - support) / (1 - support))
    const travel = step < support ? .5 - step / support : smooth(swing) - .5
    const raised = Math.sin(Math.PI * swing) * lift
    const restZ = leg.s * (leg.fore ? -.24 : .26)
    target.set(T.MathUtils.lerp(leg.x, leg.x * .53 + 2.02, roll),
      .137 + raised + roll * (leg.s > 0 ? .24 : 0),
      leg.z + restZ + stride * travel + (leg.fore ? brace : -brace) + roll * leg.s * .40)
    plantLeg({ bones }, hip, leg, target, raised * .19, raised * .31 - roll * .58, leg.fore ? -1 : 1)
  }
}
