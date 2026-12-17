import * as T from 'three'
import type { AnimalRig, Ring } from './animal.ts'
import type { Vec } from './forms.ts'
import { hindLimb, plantLeg, type HindLegProfile } from './limbs.ts'
import { pebble } from './hide.ts'

import { smooth as ease, tau } from './specimen.ts'
export { ease, tau }
export const pulse = (u: number, begin: number, peak: number, end: number) =>
  ease((u - begin) / (peak - begin)) * (1 - ease((u - peak) / (end - peak)))

/** Pigment follows the belly and rib cage through changes in cross section. */
export function countershade(rings: Ring[], belly: string, flank: string, mantle: string) {
  const low = new T.Color(belly), mid = new T.Color(flank), high = new T.Color(mantle)
  return (p: T.Vector3) => {
    const index = rings.findIndex(r => r[0] >= p.z)
    const i = index < 0 ? rings.length - 1 : Math.max(1, index)
    const a = rings[i - 1]!, b = rings[i]!
    const t = T.MathUtils.clamp((p.z - a[0]) / (b[0] - a[0]), 0, 1)
    const h = (p.y - T.MathUtils.lerp(a[1], b[1], t)) / T.MathUtils.lerp(a[3], b[3], t)
    return low.clone().lerp(mid, ease((h + .8) * 1.6)).lerp(high, ease(h))
  }
}

export function scaleHide(grain: number) {
  const scales = pebble()
  return new T.MeshStandardMaterial({ vertexColors: true, roughness: .62,
    map: scales, bumpMap: scales, bumpScale: grain, roughnessMap: scales })
}

export function hideFinishes(grain: number) {
  return [scaleHide(grain), new T.MeshStandardMaterial({ vertexColors: true, roughness: .27 })]
}

/** A keeled vane with a convex face, a curved shaft and a coloured outer third. */
export function plume(rig: AnimalRig, root: Vec, end: Vec, width: number, thickness: number,
  bone: number, colors: [string, string, string], sweepBack = 0) {
  const delta = new T.Vector3(...end).sub(new T.Vector3(...root))
  const across = new T.Vector3(-delta.z, 0, delta.x).normalize()
  const positions: number[] = [], indices: number[] = []
  const stations = [0, .27, .62, .83, 1], breadth = [.16, .84, 1, .69, .018]
  const shades: T.Color[] = []
  stations.forEach((t, row) => {
    const center = new T.Vector3(...root).addScaledVector(delta, t)
    center.z -= sweepBack * Math.sin(Math.PI * t)
    center.y += thickness * Math.sin(Math.PI * t)
    for (let j = 0; j < 6; j++) {
      const angle = j / 6 * tau
      const p = center.clone().addScaledVector(across, Math.cos(angle) * width * breadth[row]!)
      p.y += Math.sin(angle) * thickness * breadth[row]!
      positions.push(...p.toArray())
      shades.push(new T.Color(t >= .83 ? colors[2] : j === 1 || j === 2 ? colors[1] : colors[0]))
      if (row < stations.length - 1) {
        const k = row * 6 + j, next = row * 6 + (j + 1) % 6
        indices.push(k, next + 6, next, k, k + 6, next + 6)
      }
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setIndex(indices)
  let i = 0
  rig.add(g, () => shades[i++]!, bone)
}

type Leg = ReturnType<typeof hindLimb>

/** Light three-toed runner foot. Digit II can lift and carry a recurved ungual. */
export function runnerLeg(rig: AnimalRig, hip: number, s: number, profile: HindLegProfile,
  sickle = false, tiny = false) {
  const leg = hindLimb(rig, hip, s, profile, !tiny)
  const [y, z] = profile.joints[3], x = profile.hipWidth * s, scale = profile.footScale
  for (const digit of [-1, 0, 1]) {
    const curled = sickle && digit === -1
    const tip = digit === 0 ? 1 : .78
    const local = (w: number, h: number, l: number): Vec => [x + w * scale * s, y + h * scale, z + l * scale]
    const base = local(.09 * digit, .01, -.06)
    const knuckle = local(.29 * digit, curled ? .44 : -.06, .38)
    const end = local(.49 * digit, curled ? .59 : -.10, tip)
    rig.sweep([base, knuckle, end], [.16 * scale, .12 * scale, .072 * scale], profile.footColor, leg.toe, 1, 0, tiny ? 3 : 5, tiny ? 1 : 2)
    rig.sweep([end, local(.52 * digit, curled ? .56 : -.10, tip + .14),
      local(.54 * digit, curled ? .06 : -.18, tip + (curled ? .21 : .24))],
    [(curled ? .16 : .09) * scale, (curled ? .12 : .06) * scale, .001 * scale],
    curled ? '#edd8a8' : '#605552', leg.toe, .76, 0, tiny ? 3 : 5, tiny ? 1 : 2)
  }
  return leg
}

export function placeFoot(bones: T.Bone[], hip: number, leg: Leg, x: number, y: number, z: number,
  pitch: number, hock: number, kneeOut = 0) {
  plantLeg({ bones }, hip, leg, new T.Vector3(x, y, z), pitch, hock, 1, 0, kneeOut)
}

/** Author the drape in ground space. Turning a pitched local neck on a banked
 * pelvis alone can lift the jaw back up or hide the turn from above. */
export function drapeSpine(
  { hip, chest, neck, nape, head, jaw, tail }: {
    hip:number; chest:number; neck:number; nape?:number; head:number; jaw:number; tail:number[]
  },
  { height, roll, pitch, turn, chin, curl, slope }: {
    height:number; roll:number; pitch:number; turn:number; chin:number; curl:number; slope:number
  },
) {
  const rotation=new T.Euler(0,0,0,'YXZ')
  const parent=new T.Quaternion(), absolute=new T.Quaternion()
  function orient(bone:T.Bone, down:number, yaw:number, bank:number) {
    absolute.setFromEuler(rotation.set(down,yaw,bank))
    bone.quaternion.copy(parent).invert().multiply(absolute)
    parent.copy(absolute)
  }
  return (b:T.Bone[],u:number)=>{
    const breath=Math.sin(tau*u)
    const pelvis=b[hip]!
    pelvis.position.set(-.22*height,height*(1+.012*breath),0)
    pelvis.rotation.set(.09,-.11,roll+.017*breath)
    b[chest]!.rotation.x=.092+.019*breath
    parent.copy(pelvis.quaternion).multiply(b[chest]!.quaternion)
    orient(b[neck]!,pitch+.014*breath,turn,.23)
    if(nape!==undefined) orient(b[nape]!,pitch+.42,turn+Math.sign(turn)*.25,.46)
    orient(b[head]!,chin+.016*breath,turn+Math.sign(turn)*.37,roll-.24)
    b[jaw]!.rotation.x=.046+.016*breath

    parent.copy(pelvis.quaternion)
    for(let i=0;i<tail.length;i++) {
      const t=i/(tail.length-1)
      orient(b[tail[i]!]!,slope*(1-.50*t),curl*(.27+.73*t)+.013*breath,roll*(.62-.41*t))
    }
  }
}
