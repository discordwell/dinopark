import * as T from 'three'
import type { AnimalRig, Ring } from './animal.ts'
import type { Trunk } from './trunk.ts'
import { hindLimb, plantLeg, stepTarget } from './limbs.ts'

/** A continuous shoulder/haunch down to a short, padded, nail-bearing foot.
 * Fore elbows point aft. Hind knees point forward into the flank. */
export function hoofLeg(
  rig: AnimalRig,
  hip: number,
  trunk: Trunk,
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
  const rings: Ring[] = [
    [height * 1.19, z, 0.025, 0.05],
    [height * 1.09, z, bulk * 0.67, bulk * 1.19],
    [height * 0.93, z, bulk, bulk * 1.55],
    [height * 0.76, z + bend * bulk * 0.29, bulk * 0.91, bulk * 1.27],
    [height * 0.64, z + bend * bulk * 0.64, bulk * 0.78, bulk * 1.01],
    [height * 0.54, kneeZ, bulk * 0.65, bulk * 0.74],
    [height * 0.475, kneeZ - bend * bulk * 0.22, bulk * 0.6, bulk * 0.67],
    [height * 0.41, (kneeZ + wristZ) / 2, bulk * 0.56, bulk * 0.65],
    [height * 0.3, wristZ + bend * bulk * 0.18, bulk * 0.48, bulk * 0.57],
    [height * 0.22, wristZ, bulk * 0.45, bulk * 0.5],
    [0.21, wristZ + 0.02, bulk * 0.54, bulk * 0.57],
    [0.115, wristZ + 0.07, bulk * 0.49, bulk * 0.51],
  ]
  const { thigh, shin, ankle, toe } = hindLimb(rig, hip, side, {
    joints: [
      [height, z],
      [height * 0.54, kneeZ],
      [height * 0.19, wristZ],
      [0.13, wristZ + 0.06],
    ],
    rings,
    hipWidth: width,
    flank: skin,
    footColor: sock,
    footScale: bulk,
    socket: { trunk, span: [z - bulk * 1.55, z + bulk * 1.55] },
  })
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
  stagger = 0,
) {
  for (const leg of legs) {
    const phase = u + (leg.s > 0 ? 0.5 : 0) + (leg.fore ? (run ? 0.68 : 0.76) : 0.12)
    const { z: travel, lift: raised } = stepTarget(phase, run ? 0.48 : 0.66, stride, lift)
    const restZ = leg.s * (leg.fore ? -0.24 : 0.26)
    const buckle = stagger * Number(leg.fore && leg.s < 0)
    target.set(
      leg.x - 0.23 * buckle,
      0.13 + raised + 0.2 * buckle,
      leg.z + restZ + travel + (leg.fore ? brace : -brace) - 0.62 * buckle,
    )
    const hockPitch = raised * 0.31 + roll * (leg.fore ? -1.04 : 1.04)
    if (roll > 0) {
      // Stretch a resting leg along the floor from its actual rolled socket.
      // The lower socket has more horizontal reach than the upper one.
      const pelvis = bones[hip]!
      const start = bones[leg.thigh]!.position.clone().applyQuaternion(pelvis.quaternion).add(pelvis.position)
      const toeOffset = bones[leg.toe]!.position.clone().applyAxisAngle(new T.Vector3(1, 0, 0), hockPitch)
      const reach = bones[leg.shin]!.position.length() + bones[leg.ankle]!.position.length() - 0.045
      const dy = start.y + toeOffset.y - 0.13
      const slide = Math.sqrt(Math.max(0, reach * reach - dy * dy))
      const outward = leg.s > 0 ? 0.72 : -0.48
      target.lerp(
        new T.Vector3(
          start.x + slide * outward + toeOffset.x,
          0.13,
          start.z + slide * Math.sqrt(1 - outward * outward) * (leg.fore ? 1 : -1) + toeOffset.z,
        ),
        roll,
      )
    }
    plantLeg({ bones }, hip, leg, target, raised * 0.19, hockPitch, leg.fore ? -1 : 1, roll * 0.9)
  }
}
