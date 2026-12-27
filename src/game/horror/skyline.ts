/**
 * R381: what he built, black against the sky from the road (core/journey/skyline.ts): his coaster's rails, the towers of his gondola and the cable between them, the masts of the cliffs, his houses. The night's
 * air lets nothing be seen past some thirty metres, so, as the names over the gates (skyNames.ts) and the smoke, each stands on its true bearing, drawn at the edge of what is drawn, and whatever stands
 * near him is before it. Its lamps and windows are points of light (core/view/skylineView.ts). One mesh, no light of its own: it costs a draw.
 */
import * as T from 'three'
import type { Skyline } from '../../contract/journey.ts'
import { lookStock } from '../../assets/looks/brochure/press.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { SKYLINE as K } from '../../core/data/skyline.ts'
import { SAYS } from '../../assets/looks/brochure/illumination.ts'
import { stripGLSL } from './dark.ts'
import { wetGLSL } from './wetSkin.ts'

/** Behind the smoke's and the names' own distance, inside the clip planes. */
const DRAWN = NIGHT_PRINT.far * 0.95

type P = readonly [x: number, y: number, z: number]
/** Its triangles: each corner where it is (`position`), and for a bar the bar's other end, the hand it lies to and how thick it is (`other`, `by`); a wall's corner has no thickness. */
export function drawnSkyline({ bars, blocks }: Pick<Skyline, 'bars' | 'blocks'>): { readonly position: Float32Array; readonly other: Float32Array; readonly by: Float32Array } {
  const position: number[] = [], other: number[] = [], by: number[] = []
  const corner = (p: P, q: P, hand: number, thick: number): void => { position.push(...p); other.push(...q); by.push(hand, thick) }
  for (const { a, b, thick } of bars) {
    // The hand is reversed at the far end, where the bar runs the other way.
    corner(a, b, 1, thick); corner(a, b, -1, thick); corner(b, a, 1, thick)
    corner(a, b, 1, thick); corner(b, a, 1, thick); corner(b, a, -1, thick)
  }
  const wall = (...c: readonly P[]): void => { for (let i = 2; i < c.length; i++) for (const p of [c[0]!, c[i - 1]!, c[i]!]) corner(p, p, 0, 0) }
  for (const { at, half: [hx, hz], turn, high, top } of blocks) {
    const [c, s] = [Math.cos(turn), Math.sin(turn)], p = (x: number, y: number, z: number): P => [at.x + x * c + z * s, y, at.z - x * s + z * c]
    const shrink = top === 'rock' ? 0.45 : 1, ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const
    ring.forEach(([x, z], i) => { const [u, w] = ring[(i + 1) % 4]!; wall(p(x * hx, 0, z * hz), p(u * hx, 0, w * hz), p(u * hx * shrink, high, w * hz * shrink), p(x * hx * shrink, high, z * hz * shrink)) })
    if (top !== 'roof') continue
    // A ridge along the longer side.
    const long = hx >= hz, up = high * (1 + K.roof), [r0, r1] = long ? [p(-hx * 0.9, up, 0), p(hx * 0.9, up, 0)] : [p(0, up, -hz * 0.9), p(0, up, hz * 0.9)]
    if (long) { for (const z of [-1, 1]) wall(p(-hx, high, z * hz), p(hx, high, z * hz), r1, r0); for (const [x, r] of [[-1, r0], [1, r1]] as const) wall(p(x * hx, high, -hz), p(x * hx, high, hz), r) }
    else { for (const x of [-1, 1]) wall(p(x * hx, high, -hz), p(x * hx, high, hz), r1, r0); for (const [z, r] of [[-1, r0], [1, r1]] as const) wall(p(-hx, high, z * hz), p(hx, high, z * hz), r) }
  }
  return { position: new Float32Array(position), other: new Float32Array(other), by: new Float32Array(by) }
}

export function skyline(of: Skyline, viewport: T.Vector2): { readonly object: T.Object3D; frame(under: boolean): void; dispose(): void } {
  const { position, other, by } = drawnSkyline(of), geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(position, 3))
  geometry.setAttribute('other', new T.BufferAttribute(other, 3))
  geometry.setAttribute('by', new T.BufferAttribute(by, 2))
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...lookStock('breach').lightUniforms, rows: { value: viewport } },
    vertexShader: `
      attribute vec3 other; attribute vec2 by; uniform vec2 rows; varying vec3 world; varying float away;
      // Where it is drawn: on its bearing at the edge of what is drawn, no lower to the eye than from ${K.as} m, its foot on the last of the ground.
      vec3 onSky(vec3 p, out float far) {
        vec2 d=p.xz-cameraPosition.xz; far=max(length(d),.01);
        float k=min(1.,${DRAWN.toFixed(1)}/far), high=p.y*clamp(far/${K.as.toFixed(1)},1.,${K.most.toFixed(1)});
        return vec3(cameraPosition.x+d.x*k, p.y<.5 ? cameraPosition.y-1.75 : cameraPosition.y+(high-cameraPosition.y)*k, cameraPosition.z+d.y*k);
      }
      void main() {
        float far, end; vec3 p=onSky(position,far); away=far; world=p;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        if(by.y>0.) {
          // A bar is as thick as it is from there, and never thinner than a point of the print.
          vec4 q=projectionMatrix*viewMatrix*vec4(onSky(other,end),1.);
          vec2 way=(q.xy/max(q.w,.001)-gl_Position.xy/max(gl_Position.w,.001))*vec2(rows.x/rows.y,1.);
          float k=min(1.,${DRAWN.toFixed(1)}/far), half_=max(.5*by.y*k*projectionMatrix[1][1]/max(gl_Position.w,.001),1.15/rows.y);
          vec2 out_=length(way)<1e-5 ? vec2(1.,0.) : normalize(vec2(-way.y,way.x));
          gl_Position.xy+=out_*by.x*half_*vec2(rows.y/rows.x,1.)*gl_Position.w;
        }
        if(far>${K.far.toFixed(1)}) gl_Position=vec4(0.,0.,2.,1.);
      }`,
    fragmentShader: `
      ${wetGLSL}
      ${stripGLSL}
      varying vec3 world; varying float away;
      void main() {
        vec3 eye=normalize(world-cameraPosition), air=stripAt(eye);
        // Blacker than the sky it stands on, and the farther the more of the night's air before it.
        float haze=max(.24*smoothstep(120.,${K.far.toFixed(1)},away),1.-smoothstep(${K.near[0].toFixed(1)},${K.near[1].toFixed(1)},away));
        if(away<${K.near[0].toFixed(1)}) discard;
        gl_FragColor=vec4(screen(mix(vec3(.004,.006,.008),air,haze),.5),${SAYS.far});
      }`,
  })
  const object = new T.Mesh(geometry, material)
  object.frustumCulled = false
  object.renderOrder = -2
  object.name = 'his skyline'
  return {
    object,
    frame(under) {
      object.visible = !under
    },
    dispose() {
      object.removeFromParent()
      geometry.dispose()
      material.dispose()
    },
  }
}
