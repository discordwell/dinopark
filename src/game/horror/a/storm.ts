import * as T from 'three'
import type { HorrorLook, HorrorStage } from '../look.ts'
import { lookStock } from '../../../assets/looks/brochure/press.ts'

export function storm(stage: HorrorStage): Pick<HorrorLook, 'lamps' | 'light' | 'grade' | 'frame' | 'dispose'> {
  const { lightUniforms: u } = lookStock('breach')
  const indoors = { value: false }
  const basis = { value: new T.Matrix3() }
  const origin = { value: new T.Vector3() }
  return {
    lamps: lights => lights,
    light: (base, { interior, flash }) => ({
      ...base,
      fog: { near: 8, far: 26, bank: .32, at: .025, sharpness: 2.55, colour: [.003,.006,.009] },
      ambient: .013, lambert: .029,
      mist: { height: .53, sharpness: 1.35, strength: .14, from: 5, by: 16 },
      lamp: { cap: interior ? .74 : 1.4, wrap: interior ? .025 : -.11, reach: interior ? 6.4 : 9.3, spread: interior ? .22 : .12 },
      glow: { strength: interior ? .014 : .074, from: 6, by: 23 },
      wet: { strength: .56, exponent: 76 },
      eye: { power: (interior ? .19 : .61) + 2.2 * flash, spread: 11 - 6 * flash, from: 1, by: 13 + flash * 6 },
    }),
    frame({ interior }) {
      indoors.value = interior
      stage.camera.updateWorldMatrix(true, false)
      origin.value.setFromMatrixPosition(stage.camera.matrixWorld)
      basis.value.setFromMatrix4(stage.camera.matrixWorld)
      for (let i = 0; i < u.lampCount.value; i++) {
        const c = u.tint.value[i]!
        if (c.x === 1 && c.z === 1 && !interior) c.set(1, .64, .32, c.w)
      }
    },
    grade: {
      uniforms: { indoors, basis, origin, seconds: u.time },
      glsl: `
      uniform bool indoors;
      uniform mat3 basis;
      uniform vec3 origin;
      uniform float seconds;
      vec3 grade(vec3 lit, vec2 uv, vec2 spot, float metres) {
        vec3 ray = basis * vec3(.975465 * spot,-1.);
        float r = length(ray)*metres;
        float edge = smoothstep(.27,1.04,length(spot));
        float y = dot(lit, vec3(.28,.60,.12));
        float amber = smoothstep(.02,.19,lit.r-lit.b);
        vec3 cold = vec3(.61,.92,1.09);
        vec3 sodium = vec3(1.39,1.,.62);
        vec3 c = mix(y*mix(cold,sodium,amber),lit,.36);
        if (indoors) {
          c = mix(c,lit,.12);
          c *= (.72+.26*smoothstep(.65,1.23,y))*(1.-.55*edge);
        } else {
          c *= 1.-.19*edge;
          float bank = smoothstep(8.,22.,r) * (1.-smoothstep(.02,.31,abs(ray.y)));
          c += vec3(.032,.051,.069)*bank;
        }
        return max(vec3(0.), c * (1.09 - .16*smoothstep(.63,1.2,y)) - .013);
      }`,
    },
    dispose() {},
  }
}
