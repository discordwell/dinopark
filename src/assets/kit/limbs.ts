import * as T from 'three'
import type { AnimalRig, Ring, Weight } from './animal.ts'

import type { Trunk } from './trunk.ts'
import type { Vec } from './forms.ts'

import { smooth } from './specimen.ts'

export interface HindLegProfile {
  hipWidth: number
  /** Height and longitudinal position of the hip, knee, hock and toe pivot in bind space. */
  joints: [[number, number], [number, number], [number, number], [number, number]]
  /** Descending rings [height, longitudinal centre, half width, half length]. */
  rings: Ring[]
  flank: string | ((p: T.Vector3) => T.Color)
  footColor: string
  footScale: number
  /** Attach the upper muscle rings to the open skin of the trunk. */
  socket?: { trunk: Trunk; span: [number, number] }
  /** Omit individual toe scutes on flock animals. */
  lowDetail?: boolean
}

/** The pelvis, femur, tibia and hock share a continuous muscle envelope down to the toe pivot. */
export function hindLimb(rig: AnimalRig, hip: number, s: number, profile: HindLegProfile, roundHinges = false) {
  const { joint, bones, loft } = rig
  const [thighAt, kneeAt, hockAt, toeAt] = profile.joints
  const x = s * profile.hipWidth
  const attach = ([y, z]: [number, number], parent: number) => joint([x, y, z], parent)
  const thigh = attach(thighAt, hip),
    shin = attach(kneeAt, thigh)
  const ankle = attach(hockAt, shin),
    toe = attach(toeAt, ankle)
  bones[toe]!.name = 'digit-' + s
  const legBind: Weight = (p) => {
    const footBlend = (p.y - toeAt[0]) / (hockAt[0] - toeAt[0])
    if (profile.socket && footBlend < 0.51) return [toe, ankle, smooth(footBlend / 0.51)]

    const knee = (p.y - kneeAt[0]) / (thighAt[0] - kneeAt[0])
    const hock = (p.y - hockAt[0]) / (kneeAt[0] - hockAt[0])
    if (knee > 0.21) return [thigh, hip, 0.73 * smooth((knee - 0.48) / 0.87)]
    if (knee > -0.21) return [shin, thigh, smooth((knee + 0.21) / 0.42)]
    if (hock > 0.23) return [shin, shin, 0]
    return [ankle, shin, smooth((hock + 0.24) / 0.47)]
  }
  const pigment = (p: T.Vector3) =>
    new T.Color(profile.footColor).lerp(
      typeof profile.flank === 'string' ? new T.Color(profile.flank) : profile.flank(p),
      smooth(((p.y - hockAt[0] - 0.19 * profile.footScale) / (thighAt[0] - hockAt[0])) * 1.52),
    )
  if (profile.socket) {
    const knee = kneeAt[0],
      hock = hockAt[0]
    const rings: Ring[] = profile.rings
      .filter((r) => r[0] < thighAt[0] - 0.24 * (thighAt[0] - knee))
      .map(([y, z, width, length]) => {
        const calf = Math.max(0, Math.sin(Math.PI * T.MathUtils.clamp((y - hock) / (knee - hock), 0, 1)))
        const thigh = smooth((y - knee) / (thighAt[0] - knee))
        const foot = 1 - smooth((y - toeAt[0]) / (hock - toeAt[0]))
        return [
          y,
          z - calf * length * 0.42,
          width * (1.15 + 0.48 * thigh + 0.27 * calf + 0.22 * foot),
          length * (1.12 + 0.51 * thigh + 0.48 * calf + 0.18 * foot),
        ]
      })
    // A flexed runner shows both sides of the knee and heel. Put an extra
    // section either side of each pivot, where the bone weights change fastest.
    if (roundHinges) {
      const path = (offset: 0 | 2) =>
        new T.CatmullRomCurve3(
          rings.map((r) => new T.Vector3(r[offset], r[offset + 1], 0)),
          false,
          'catmullrom',
          0.38,
        )
      const centers = path(0),
        radii = path(2),
        intervals = rings.length - 1
      const hinges = [knee, hock].map((y) =>
        rings.reduce((best, r, i) => (Math.abs(r[0] - y) < Math.abs(rings[best]![0] - y) ? i : best), 0),
      )
      for (let i = intervals - 1; i >= 0; i--) {
        if (!hinges.includes(i) && !hinges.includes(i + 1)) continue
        const t = (i + 0.5) / intervals,
          c = centers.getPoint(t),
          r = radii.getPoint(t)
        rings.splice(i + 1, 0, [c.x, c.y, r.x, r.y])
      }
    }
    profile.socket.trunk.socket({
      side: s,
      span: profile.socket.span,
      rings,
      centerX: () => x,
      weight: legBind,
      pigment,
    })
  } else {
    loft(profile.rings, legBind, pigment, { leg: x, sides: 20, steps: 2 })
  }
  return { thigh, shin, ankle, toe, s }
}

export function hindLeg(rig: AnimalRig, hip: number, s: number, profile: HindLegProfile) {
  const { sweep, oval } = rig
  const leg = hindLimb(rig, hip, s, profile, Boolean(profile.socket))
  const { toe, ankle } = leg
  const x = s * profile.hipWidth,
    toeAt = profile.joints[3]
  const footScale = profile.footScale
  const footPoint = (p: Vec): Vec => [
    x + (p[0] - x) * footScale,
    toeAt[0] + (p[1] - 0.22) * footScale,
    toeAt[1] + (p[2] + 0.05) * footScale,
  ]
  const pad = (p: Vec, size: Vec, color: string, rot: Vec = [0, 0, 0], detail = 10) =>
    oval(footPoint(p), size.map((v) => v * footScale) as Vec, color, toe, rot, 0, profile.lowDetail ? 6 : detail)
  const digit = (points: Vec[], radii: number[], color: string, bone = toe) =>
    sweep(
      points.map(footPoint),
      radii.map((r) => r * footScale),
      color,
      bone,
      1,
      0,
      profile.lowDetail ? 5 : 7,
    )
  pad([x, 0.18, 0.04], [0.245, 0.16, 0.31], profile.footColor)
  for (const f of [-1, 0, 1]) {
    const spread = f * 0.39,
      len = f === 0 ? 0.97 : 0.77
    digit(
      [
        [x + f * 0.1, 0.2, 0.04],
        [x + spread * 0.64, 0.135, 0.37],
        [x + spread, 0.12, len - 0.17],
        [x + spread * 1.06, 0.103, len],
      ],
      [0.128, 0.112, 0.088, 0.054],
      profile.footColor,
    )
    for (let j = 0; j < (profile.lowDetail ? 0 : 3); j++) {
      const u = (j + 1) * 0.22
      pad(
        [x + spread * u, 0.195 - 0.043 * u, 0.15 + u * (len - 0.14)],
        [0.083, 0.029, 0.052],
        '#d0ad7d',
        [0, f * 0.22, 0],
        8,
      )
    }
    digit(
      [
        [x + spread, 0.13, len - 0.15],
        [x + spread * 1.04, 0.13, len - 0.02],
        [x + spread * 1.08, 0.048, len + 0.115],
      ],
      [0.086, 0.06, 0.002],
      '#745d55',
    )
  }
  digit(
    [
      [x, 0.51, -0.24],
      [x + s * 0.09, 0.43, -0.42],
      [x + s * 0.12, 0.33, -0.53],
    ],
    [0.09, 0.065, 0.004],
    '#525c50',
    ankle,
  )
  return leg
}

/** Solve against a toe target in asset space, including lateral pelvic tilt and body roll. */
export function plantLeg(
  rig: Pick<AnimalRig, 'bones'>,
  hip: number,
  leg: ReturnType<typeof hindLeg>,
  target: T.Vector3,
  toePitch: number,
  hockPitch: number,
  kneeDirection = 1,
  kneeLift = 0,
  kneeOut = 0,
) {
  const pelvis = rig.bones[hip]!
  const thigh = rig.bones[leg.thigh]!,
    shin = rig.bones[leg.shin]!
  const ankle = rig.bones[leg.ankle]!,
    toe = rig.bones[leg.toe]!
  const start = thigh.position.clone().applyQuaternion(pelvis.quaternion).add(pelvis.position)
  const axisX = new T.Vector3(1, 0, 0)
  const ankleQ = new T.Quaternion().setFromAxisAngle(axisX, hockPitch)
  const hock = target.clone().sub(toe.position.clone().applyQuaternion(ankleQ))
  const axis = hock.clone().sub(start)
  const a = shin.position.length(),
    b = ankle.position.length()
  const distance = T.MathUtils.clamp(axis.length(), Math.abs(a - b) + 0.001, a + b - 0.001)
  axis.normalize()
  const pole = new T.Vector3(leg.s * kneeOut, kneeLift, kneeDirection)
  pole.addScaledVector(axis, -pole.dot(axis)).normalize()
  const along = (a * a - b * b + distance * distance) / (2 * distance)
  const knee = start
    .clone()
    .addScaledVector(axis, along)
    .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)))
  const aim = (rest: T.Vector3, direction: T.Vector3) =>
    new T.Quaternion().setFromUnitVectors(rest.clone().normalize(), direction.normalize())
  const femurQ = aim(shin.position, knee.clone().sub(start))
  const tibiaQ = aim(ankle.position, hock.sub(knee))
  thigh.quaternion.copy(pelvis.quaternion).invert().multiply(femurQ)
  shin.quaternion.copy(femurQ).invert().multiply(tibiaQ)
  ankle.quaternion.copy(tibiaQ).invert().multiply(ankleQ)
  toe.quaternion.copy(ankleQ).invert().multiply(new T.Quaternion().setFromAxisAngle(axisX, toePitch))
}

/** Stance moves at constant speed under the hip. The hock folds during the return. */
export function stepTarget(phase: number, stance: number, stride: number, clearance: number) {
  const u = phase - Math.floor(phase),
    swing = (u - stance) / (1 - stance)
  return {
    z: stride * (u < stance ? 0.5 - u / stance : -0.5 + smooth(swing)),
    lift: u < stance ? 0 : Math.sin(Math.PI * swing) * clearance,
  }
}

/** Put mid-walk at single support, with the passing toes clearly ahead of the stance ankle. */
export function runnerStep(u: number, side: number, running: boolean, stance: number,
  stride: number, lift: number) {
  const phase = u + (side < 0 ? .5 : 0) + (running ? .54 : .345)
  return stepTarget(phase, stance, stride, lift)
}

const foldRotation = new T.Euler(), foldQuaternion = new T.Quaternion()

/** Once the rib cage bears the weight, the legs follow the rolled pelvis.
 * The upper leg folds farther forward and falls across the lower one. */
export function foldOnFlank(bones: T.Bone[], leg: ReturnType<typeof hindLimb>,
  roll: number, fore?: boolean) {
  const upper = leg.s > 0 ? 1 : 0
  const fold=(id:number, pitch:number, bank:number)=>{
    foldQuaternion.setFromEuler(foldRotation.set(pitch,0,bank))
    bones[id]!.quaternion.slerp(foldQuaternion,roll)
  }
  fold(leg.thigh, (fore ? -.21 : -.42)-.21*upper, (fore===undefined ? .055 : -.14)-.43*upper)
  fold(leg.shin, fore ? -.39 : .72, -.12*upper)
  fold(leg.ankle, fore ? .34 : -.57, 0)
  fold(leg.toe,.11,0)
}
