/**
 * Rain that shows distance. A drop is seen only where a light falls on it: a thin column of it under each lamp, a few
 * streaks close by in the light you carry, none in the dark between. So a lamp far off is a small lit shaft of falling
 * water, and what crosses it is seen to cross it.
 */
import * as T from 'three'
import { lampSlots, lookStock } from '../../../assets/looks/brochure/index.ts'
import { NIGHT_PRINT } from '../../../core/data/look.ts'

const DROPS = 5200
const ACROSS = 46
const HIGH = 14

export function createRain(): { readonly object: T.LineSegments; dispose(): void } {
  // A fixed scatter: the golden ratio's own spread, so no draw of a die is needed.
  const position = new Float32Array(DROPS * 6)
  const tip = new Float32Array(DROPS * 2)
  for (let i = 0; i < DROPS; i++) {
    const x = ((i * 0.754877666) % 1 - 0.5) * ACROSS
    const z = ((i * 0.569840291) % 1 - 0.5) * ACROSS
    const y = ((i * 0.438579) % 1) * HIGH
    position.set([x, y, z, x, y, z], i * 6)
    tip[i * 2 + 1] = 0.22 + 0.24 * ((i * 0.317) % 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('tip', new T.BufferAttribute(tip, 1))
  const { lamps, falloff, tint, lampCount, time } = lookStock('breach').lightUniforms
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { lamps, falloff, tint, lampCount, time },
    vertexShader: `
      attribute float tip;
      uniform vec4 lamps[${lampSlots}], falloff[${lampSlots}], tint[${lampSlots}];
      uniform int lampCount;
      uniform float time;
      varying vec3 lit;
      void main() {
        vec3 p=position;
        p.y=mod(p.y-time*11.5,${HIGH.toFixed(1)});
        p.xz=mod(p.xz-cameraPosition.xz+${(ACROSS / 2).toFixed(1)},${ACROSS.toFixed(1)})-${(ACROSS / 2).toFixed(1)}+cameraPosition.xz;
        p.x+=.16*p.y;
        vec3 at=p;
        p+=vec3(.16,1.,.05)*tip;
        lit=vec3(0.);
        for(int i=0;i<lampCount;i++) {
          vec3 to=lamps[i].xyz-at; float rr=dot(to,to);
          float cone=max(0.,1.-rr*falloff[i].x*1.25);
          // Under its shade only: the light of a lamp falls, it does not rise.
          lit+=tint[i].rgb*falloff[i].y*cone*cone/(1.+falloff[i].z*rr)*smoothstep(-.4,.6,to.y);
        }
        vec4 view=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        vec2 spot=gl_Position.xy/max(gl_Position.w,.01)*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.)*.5;
        float near=smoothstep(.7,1.6,-view.z)*(1.-smoothstep(3.,9.,-view.z));
        lit+=vec3(.62,.66,.62)*exp(-dot(spot,spot)*9.)*near*.55;
        lit*=.20*(1.-smoothstep(20.,${f(NIGHT_PRINT.far - 1)},-view.z))*smoothstep(.5,1.4,-view.z);
      }`,
    fragmentShader: 'varying vec3 lit; void main(){ gl_FragColor=vec4(lit,1.); }',
  })
  const object = new T.LineSegments(g, material)
  object.frustumCulled = false
  object.renderOrder = 3
  return {
    object,
    dispose() {
      g.dispose()
      material.dispose()
    },
  }
}

function f(n: number): string {
  return n.toFixed(2)
}
