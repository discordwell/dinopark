import type { Mesh, Object3D } from 'three'
import { ease } from './motion.ts'

export const flinchSeconds = 0.38
export const hurtVariant = 2

/** On an identity group under the eye. Let the ordinary action continue
 * underneath, including aim and the magazine. Also used by the solo clips. */
export function flinchHeld(mount: Object3D, t: number) {
  const lift = ease(t / 0.075) - ease((t - 0.075) / 0.17)
  const check = ease((t - 0.13) / 0.1) - ease((t - 0.23) / (flinchSeconds - 0.23))
  mount.position.set(-0.048 * lift + 0.014 * check, 0.042 * lift - 0.009 * check, 0.019 * lift)
  mount.rotation.set(0.032 * lift, 0.026 * lift, -0.127 * lift + 0.022 * check)
}

// Project a narrow, dragged thumbprint over the existing facets. Coordinates
// are local to each moving part. Leave the sights and the barrel bare.
export function smear(mesh: Mesh, part: 'hand' | 'sleeve' | 'rifle', side = 1) {
  const pos = mesh.geometry.getAttribute('position'), uv = mesh.geometry.getAttribute('uv')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    let u: number, v: number
    if (part === 'rifle') {
      u = (z + 0.05) / 0.114
      v = (y - 0.073 + 0.49 * x) / 0.054
    } else if (part === 'hand') {
      u = (side * x + 0.012 - 0.36 * y) / 0.05
      v = (y - (side < 0 ? 0.03 : 0.004) - 0.18 * z) / 0.056
    } else {
      u = (side * x + 0.014) / 0.063
      v = (y - 0.251 + 0.47 * side * x) / 0.044
    }
    uv.setXY(i, u, v - 16)
  }
}

// Narrow run from a broad smear, a second stroke and three drops left
// at the broken edge. All pass through the normal light, fog and print.
export const smearGLSL = `
  if(kind==15 && printUV.y < -8.) {
    vec2 p=printUV+vec2(0.,16.);
    float u=p.x+.31*p.y;
    float v=p.y-.18*p.x;
    float pool=abs(u+.08)*.84+abs(v-.12)*1.4;
    float streak=max(abs(u+.29)*6.5,abs(v+.36)*1.24);
    float swipe=max(abs(v+.12)*8.,abs(u-.28)*1.25);
    float drops=min(length(p-vec2(.68,.54))*6.,length(p-vec2(-.83,-.4))*8.);
    drops=min(drops,length(p-vec2(.3,-.58))*6.6);
    float bead=length(p-vec2(-.95,.54))*7.;
    float thin=max(abs(u-.14)*11.,abs(v+.42)*1.5);
    float stain=min(min(pool,streak),min(swipe,min(drops,min(bead,thin))));
    if(stain<1.) {
      float wet=stain<.74 ? (.69+.31*step(.25,abs(v+.13))) : .46;
      surface=vec3(.78,.042,.03)*wet*(.62+.35*min(1.4,light))+.17*shine;
    }
  }
`
