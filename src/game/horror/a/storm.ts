import { bunting } from './bunting.ts'
import { squall } from './rain.ts'
import * as T from 'three'
import type { HorrorLook, HorrorStage } from '../look.ts'
import { lookStock } from '../../../assets/looks/brochure/press.ts'

interface Shadows {
  clear(): void
  shade(root: T.Object3D, width: number, length: number): void
}

export function storm(stage: HorrorStage): Shadows & Pick<HorrorLook, 'lamps' | 'light' | 'grade' | 'frame' | 'dispose'> {
  const { lightUniforms: u } = lookStock('breach')
  // At the wheel the player is outdoors, still looking into the tunnel.
  const passage = { value: false }
  const cloth = bunting(stage.root)
  const drops = squall()
  stage.root.add(drops)
  const indoors = { value: false }
  const basis = { value: new T.Matrix3() }
  const origin = { value: new T.Vector3() }
  const shadows = { value: Array.from({length:8},()=>new T.Vector4()) }
  const widths = { value: new Float32Array(8) }
  const count = { value: 0 }
  return {
    clear() { count.value=0 },
    shade(root,width,length) {
      if(count.value>=8) return
      const { x, z }=root.position
      const angle=root.rotation.y
      shadows.value[count.value]!.set(x,z,Math.sin(angle)/length,Math.cos(angle)/length)
      widths.value[count.value++]=1/width
    },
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
    frame({ interior, view }) {
      cloth.hang()
      drops.visible = view.rain && !interior
      passage.value = view.opening?.beat==='door' || view.opening?.beat==='tunnel'
      indoors.value = interior || passage.value
      stage.camera.updateWorldMatrix(true, false)
      origin.value.setFromMatrixPosition(stage.camera.matrixWorld)
      basis.value.setFromMatrix4(stage.camera.matrixWorld)
      for (let i = 0; i < u.lampCount.value; i++) {
        const c = u.tint.value[i]!
        const pool=u.falloff.value[i]!
        if (passage.value && c.x===1 && c.z===1) {
          c.set(.47,.73,.84,c.w*.46)
          pool.y*=.52
        } else if (c.x === 1 && c.z === 1 && !interior) c.set(1, .64, .32, c.w)
      }
    },
    grade: {
      uniforms: { indoors, passage, count, shadows, widths, basis, origin, seconds: u.time },
      glsl: `
      uniform bool indoors, passage;
      uniform mat3 basis;
      uniform vec3 origin;
      uniform float seconds;
      uniform int count;
      uniform vec4 shadows[8];
      uniform float widths[8];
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
          if (passage) {
            c*=.78+.44*smoothstep(5.,11.,r);
            c+=vec3(.04,.078,.09)*smoothstep(6.,14.,r);
          }
          c *= (.72+.26*smoothstep(.65,1.23,y))*(1.-.55*edge);
        } else {
          c *= 1.-.19*edge;
          float range = smoothstep(19.,32.,r);
          c = mix(c, min(c,vec3(.134,.185,.209)), .78*range);
          vec3 pos=origin+metres*ray;
          if(abs(pos.y)<.14 && ray.y<-.04){
            float wave = sin(pos.x*5.3+pos.z*8.7+2.73*sin(3.9*pos.x+pos.z*6.))
                       + .5*sin(pos.z*32.+pos.x*5.1)+.32*sin(pos.x*27.+pos.z*54.+seconds*.3);
            float damp = smoothstep(-.57,1.44,wave);
            c+=vec3(.047,.081,.101)*(.35+damp)*smoothstep(-.51,-.19,ray.y)*(1.-smoothstep(10.,21.,r));
            for(int i=0;i<count;i++) {
              vec2 v=pos.xz-shadows[i].xy;
              vec2 axis=shadows[i].zw;
              float across=dot(v,normalize(vec2(-axis.y,axis.x)))*widths[i];
              float along=dot(v,axis);
              c*=.19+.81*smoothstep(.07,1.,across*across+along*along);
            }
          }
          float bank = smoothstep(8.,22.,r) * (1.-smoothstep(.02,.31,abs(ray.y)));
          c += vec3(.018,.026,.038)*bank;
        }
        return max(vec3(0.), c * (1.09 - .16*smoothstep(.63,1.2,y)) - .013);
      }`,
    },
    dispose() {
      cloth.dispose()
      drops.removeFromParent()
      drops.geometry.dispose()
      drops.material.dispose()
    },
  }
}
