import * as T from 'three'
import type { AnimalRig, Ring, Weight } from './animal.ts'
import type { Vec } from './forms.ts'
import { hindLimb, plantLeg, type HindLegProfile } from './limbs.ts'
import { pebble } from './hide.ts'

export const tau = Math.PI * 2
export const ease = (n: number) => T.MathUtils.smoothstep(n, 0, 1)
export const pulse = (u: number, begin: number, peak: number, end: number) =>
  ease((u - begin) / (peak - begin)) * (1 - ease((u - peak) / (end - peak)))

export function spineWeights(stations: [number, number][]): Weight {
  return p => {
    for (let i = 1; i < stations.length; i++) {
      const [z, b] = stations[i]!, [prev, a] = stations[i - 1]!
      if (p.z <= z) return [a, b, ease((p.z - prev) / (z - prev))]
    }
    const last = stations.at(-1)![1]
    return [last, last, 0]
  }
}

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
  sides: number, sickle = false, tiny = false) {
  const leg = hindLimb(rig, hip, s, profile, sides, 1)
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

/** Stance moves at constant speed under the hip. The hock folds during the return. */
export function stepTarget(phase: number, stance: number, stride: number, clearance: number) {
  const u = phase - Math.floor(phase), swing = (u - stance) / (1 - stance)
  return {
    z: stride * (u < stance ? .5 - u / stance : -.5 + ease(swing)),
    lift: u < stance ? 0 : Math.sin(Math.PI * swing) * clearance,
  }
}

export function placeFoot(bones: T.Bone[], hip: number, leg: Leg, x: number, y: number, z: number,
  pitch: number, hock: number) {
  plantLeg({ bones }, hip, leg, new T.Vector3(x, y, z), pitch, hock)
}

/** Paint paired oblique bars in bind space. Fade before the face and tail ornament. */
export function mantleBars(mat: T.MeshStandardMaterial, hipHeight: number, bar: string, edge: string,
  pattern: 'bars' | 'ocelli' = 'bars') {
  mat.customProgramCacheKey = () => pattern
  const markings = pattern === 'bars'
    ? 'float bands = cos(29.*p.z + 9.*v + 4.*abs(p.x) + .65*sin(13.*p.z+2.*v));'
    : `vec2 grid = vec2(5.1*p.z+1.8*v, 6.2*(v+.25*abs(p.x)));
       grid.x += .47*floor(grid.y) + .10*sin(11.*p.z+13.*v);
       vec2 cell = floor(grid);
       vec2 spot = fract(grid)-.5 + .075*cos(cell*5.31+cell.yx);
       spot.x *= 1.12 + .23*cos(cell.x*4.1-cell.y);
       spot.y += .06*cos(16.*p.z+7.*v);
       float bands = 1.-6.5*dot(spot,spot);`
  mat.onBeforeCompile = shader => {
    shader.uniforms.height = { value: hipHeight }
    shader.uniforms.barColor = { value: new T.Color(bar) }
    shader.uniforms.edgeColor = { value: new T.Color(edge) }
    shader.vertexShader = 'varying vec3 hidePosition;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nhidePosition = position;')
    shader.fragmentShader = 'varying vec3 hidePosition; uniform float height; uniform vec3 barColor, edgeColor;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec3 p = hidePosition / height;
        float v = p.y - .31*abs(p.x);
        float coverage = smoothstep(.85,1.08,v+.035*sin(28.*p.z)) *
          smoothstep(-1.13,-.85,p.z) * (1.-smoothstep(.48,.69,p.z));
        ${markings}
        diffuseColor.rgb = mix(diffuseColor.rgb,edgeColor,coverage*smoothstep(.12,.45,bands)*.84);
        diffuseColor.rgb = mix(diffuseColor.rgb,barColor,coverage*smoothstep(.48,.75,bands));
      `)
  }
}
