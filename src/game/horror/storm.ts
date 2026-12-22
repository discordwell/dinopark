import { bunting } from './bunting.ts'
import { roofBy, squall } from './rain.ts'
import * as T from 'three'
import type { HorrorLook, HorrorStage } from './look.ts'
import { SAVE_LIGHT } from '../../core/data/look.ts'
import { lookStock } from '../../assets/looks/brochure/press.ts'

interface Shadows {
  clear(): void
  shade(root: T.Object3D, width: number, length: number): void
}

export function storm(stage: HorrorStage): Shadows & Pick<HorrorLook, 'lamps' | 'light' | 'grade' | 'frame' | 'dispose'> {
  const { lightUniforms: u } = lookStock('breach')
  // The print stock is shared across visits, including nights without this look.
  const initialLight = structuredClone(u.dp.value)
  const span = { value: 1 }
  // At the wheel the player is outdoors, still looking into the tunnel.
  const passage = { value: false }
  const cloth = bunting(stage.root)
  const { drops, shelter } = squall()
  stage.root.add(drops)
  const indoors = { value: false }
  const basis = { value: new T.Matrix3() }
  const origin = { value: new T.Vector3() }
  const shadows = { value: Array.from({ length: 8 }, () => new T.Vector4()) }
  const widths = { value: new Float32Array(8) }
  const count = { value: 0 }
  return {
    clear() {
      count.value = 0
    },
    shade(root, width, length) {
      if (count.value >= 8) return
      const { x, z } = root.position
      const angle = root.rotation.y
      shadows.value[count.value]!.set(x, z, Math.sin(angle) / length, Math.cos(angle) / length)
      widths.value[count.value++] = 1 / width
    },
    // Fixtures are sorted by distance. Beyond the fog and the edge of
    // the largest pool there is no spill to integrate, even on the path.
    lamps(lights, { interior }) {
      const { x, y, z } = stage.camera.position
      const reach = interior ? 33 : 41
      let n = lights.length
      while (n > 0) {
        const [lx, ly, lz] = lights[n - 1]!
        if ((lx - x) ** 2 + (ly - y) ** 2 + (lz - z) ** 2 <= reach * reach) break
        n--
      }
      const near = n === lights.length ? lights : lights.slice(0, n)
      // The light a man brings to save you is on his own body (SAVE_LIGHT): in this dark a third of it is him, and all of it a bonfire.
      return near.map((l) => (l.length === 4 && l[3] === SAVE_LIGHT.power ? [l[0], l[1], l[2], l[3] * 0.22] : l))
    },
    light: (base, { interior, flash }) => ({
      ...base,
      fog: { near: 8, far: 26, bank: 0.32, at: 0.025, sharpness: 2.55, colour: [0.003, 0.006, 0.009] },
      // A look tool may light everything evenly, to look a body over (tools/look/horror-moments.ts --lit); play never sets it.
      ambient: (globalThis as { __fpLit?: boolean }).__fpLit === true ? 0.75 : 0.013,
      lambert: 0.029,
      mist: { height: 0.53, sharpness: 1.35, strength: 0.14, from: 5, by: 16 },
      lamp: { cap: interior ? 0.74 : 1.4, wrap: interior ? 0.025 : -0.11, reach: interior ? 6.4 : 9.3, spread: interior ? 0.22 : 0.12 },
      glow: { strength: interior ? 0.014 : 0.074, from: 6, by: 23 },
      wet: { strength: 0.56, exponent: 76 },
      // Everything stands in the same rain, your own hands first; a lit inside is only damp.
      rain: { film: interior ? 0.16 : 0.5, held: interior ? 0.5 : 0.85, fill: interior ? 0.1 : 0.2 },
      eye: { power: (interior ? 0.19 : 0.61) + 2.2 * flash, spread: 11 - 6 * flash, from: 1, by: 13 + flash * 6 },
    }),
    frame({ interior, view }) {
      cloth.hang()
      drops.visible = view.rain && !interior
      shelter(roofBy(view.entities, stage.camera.position))
      passage.value = view.opening?.beat === 'door' || view.opening?.beat === 'tunnel'
      indoors.value = interior || passage.value
      stage.camera.updateWorldMatrix(true, false)
      origin.value.setFromMatrixPosition(stage.camera.matrixWorld)
      basis.value.setFromMatrix4(stage.camera.matrixWorld)
      span.value = 2 * stage.camera.projectionMatrixInverse.elements[5]
      for (let i = 0; i < u.lampCount.value; i++) {
        const c = u.tint.value[i]!
        const pool = u.falloff.value[i]!
        if (passage.value && c.x === 1 && c.z === 1) {
          c.set(0.61, 0.81, 0.88, c.w * 0.54)
          pool.y *= 0.9
        } else if (c.x === 1 && c.z === 1 && !interior) c.set(1, 0.64, 0.32, c.w)
      }
    },
    grade: {
      uniforms: {
        indoors,
        passage,
        count,
        shadows,
        widths,
        basis,
        origin,
        span,
        textureWear: { value: lookStock('breach').maps.patina },
        lamps: u.lamps,
        lampCount: u.lampCount,
        tint: u.tint,
      },
      glsl: `
      uniform bool indoors, passage;
      uniform mat3 basis;
      uniform vec3 origin;
      uniform float span;
      uniform int count, lampCount;
      uniform sampler2D textureWear;
      uniform vec4 lamps[16], tint[16];
      uniform vec4 shadows[8];
      uniform float widths[8];
      vec3 grade(vec3 lit, vec2 uv, vec2 spot, float metres) {
        vec3 ray = basis * vec3(span * spot,-1.);
        float r = length(ray)*metres;
        float edge = smoothstep(.27,1.04,length(spot));
        float y = dot(lit, vec3(.28,.60,.12));
        // Bare earth in the light you carry is brown, and is not a lamp: it stays cold.
        float amber = smoothstep(.075,.21,lit.r-lit.b);
        vec3 cold = vec3(.61,.92,1.09);
        vec3 sodium = vec3(1.39,1.,.62);
        vec3 c = mix(y*mix(cold,sodium,amber),lit,.36);
        if (indoors) {
          c = mix(c,lit,.12);
          if (passage) {
            c*=.96+.4*smoothstep(5.,11.,r);
            c+=vec3(.04,.078,.09)*smoothstep(6.,14.,r);
          }
          c *= (.72+.26*smoothstep(.65,1.23,y))*(1.-.55*edge);
        } else {
          c *= 1.-.19*edge;
          float range = smoothstep(19.,32.,r);
          c = mix(c, min(c,vec3(.134,.185,.209)), .78*range);
          vec3 pos=origin+metres*ray;
          if(abs(pos.y)<.14 && ray.y<-.04){
            // Use the low spots in the same wear map as the paving. A
            // lamp only makes a long streak when it is across the water.
            float patchTone = texture2D(textureWear,pos.xz/17.).r;
            float tooth = texture2D(textureWear,pos.zx/4.3).r;
            float damp = smoothstep(.58,.94,.83*patchTone+.17*tooth);
            float wet = smoothstep(-.54,-.12,ray.y)*(1.-smoothstep(10.,21.,r));
            c+=vec3(.043,.074,.091)*(.45+.77*damp)*wet;
            vec3 v=normalize(ray);
            for(int i=0;i<min(4,lampCount);i++){
              vec3 d=lamps[i].xyz-pos;
              float rr=dot(d,d);
              if(rr>120. || rr<.1)continue;
              vec3 h=normalize(normalize(d)-v);
              float crossRay=dot(h.xz,vec2(-v.z,v.x))+.053*(tooth-.5);
              float streak=max(0.,1.-16.*crossRay*crossRay);
              c+=tint[i].rgb*pow(max(0.,h.y),11.)*streak*streak*damp*.51*(1.-rr/120.);
            }
            for(int i=0;i<count;i++) {
              vec2 v=pos.xz-shadows[i].xy;
              vec2 axis=shadows[i].zw;
              float across=dot(v,normalize(vec2(-axis.y,axis.x)))*widths[i];
              float along=dot(v,axis);
              c*=.34+.66*smoothstep(.05,.79,across*across+along*along);
            }
          }
          float bank = smoothstep(8.,22.,r) * (1.-smoothstep(.02,.31,abs(ray.y)));
          c += vec3(.018,.026,.038)*bank;
        }
        // Blood on your own hands is dark too.
        float gore = smoothstep(.45,.72,(c.r-max(c.g,c.b))/max(.02,c.r))*(1.-smoothstep(1.1,1.9,metres));
        c *= 1.-.55*gore;
        return max(vec3(0.), c * (1.09 - .16*smoothstep(.63,1.2,y)) - .013);
      }`,
    },
    dispose() {
      Object.assign(u.dp.value, initialLight)
      cloth.dispose()
      drops.removeFromParent()
      drops.geometry.dispose()
      drops.material.dispose()
    },
  }
}
