/**
 * What an animal's eyes give back. Nothing of their own: a point each, a pixel or two, and only while the light you carry
 * is on them and they are on you. They go out as the head turns, as it blinks, and as you look away.
 */
import * as T from 'three'

export interface EyePair {
  readonly left: T.Vector3
  readonly right: T.Vector3
  /** 0 to 1, how much of your light each sends back; an eye turned from you none. */
  readonly light: readonly [left: number, right: number]
  readonly ink: T.Color
  /** Metres across. */
  readonly size: number
}

const MOST = 48

export function createEyes(viewport: T.Vector2): { readonly object: T.Object3D; set(pairs: readonly EyePair[]): void; dispose(): void } {
  const g = new T.BufferGeometry()
  const middle = new T.BufferAttribute(new Float32Array(MOST * 2 * 3), 3)
  const half = new T.BufferAttribute(new Float32Array(MOST * 2 * 3), 3)
  const ink = new T.BufferAttribute(new Float32Array(MOST * 2 * 4), 4)
  g.setAttribute('position', middle)
  g.setAttribute('half_', half)
  g.setAttribute('ink', ink)
  const material = new T.ShaderMaterial({
    uniforms: { viewport: { value: viewport } },
    vertexShader: `
      attribute vec3 half_;
      attribute vec4 ink;
      uniform vec2 viewport;
      varying vec3 vInk;
      void main() {
        vInk=ink.rgb;
        vec4 centre=viewMatrix*vec4(position,1.);
        vec4 off=viewMatrix*vec4(half_,0.);
        vec4 at=centre+off;
        // Toward you by a hand's width, so its own brow does not put it out.
        at.xyz*=1.-.07/max(.6,-at.z);
        gl_Position=projectionMatrix*at;
        vec4 c=projectionMatrix*centre;
        vec2 px=viewport*.5*(gl_Position.xy/gl_Position.w-c.xy/c.w);
        // Two eyes are two points as far as they are seen at all.
        if(abs(px.x)<1. && dot(half_,half_)>0. && abs(off.x)>.35*length(half_)) gl_Position.x+=(sign(off.x)*1.-px.x)/(viewport.x*.5)*gl_Position.w;
        vec2 grid=viewport*.5;
        gl_Position.xy=(floor(gl_Position.xy/gl_Position.w*grid)+.5)/grid*gl_Position.w;
        gl_PointSize=ink.w<=0.?0.:clamp(floor(ink.w*projectionMatrix[1][1]*viewport.y*.5/gl_Position.w+.5),1.,4.);
        if(ink.w<=0.) gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader: 'varying vec3 vInk; void main(){ gl_FragColor=vec4(vInk,1.); }',
  })
  const object = new T.Points(g, material)
  object.frustumCulled = false
  object.renderOrder = 4
  return {
    object,
    set(pairs) {
      const n = Math.min(MOST, pairs.length)
      for (let i = 0; i < n; i++) {
        const p = pairs[i]!
        const both = p.light[0] > 0.03 && p.light[1] > 0.03
        for (const [k, a, b] of [[0, p.left, p.right], [1, p.right, p.left]] as const) {
          const at = i * 2 + k
          const light = p.light[k]
          // One alone is drawn where it is; two are kept two (the shader), however far off.
          if (both) {
            middle.setXYZ(at, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
            half.setXYZ(at, (a.x - b.x) / 2, (a.y - b.y) / 2, (a.z - b.z) / 2)
          } else {
            middle.setXYZ(at, a.x, a.y, a.z)
            half.setXYZ(at, 0, 0, 0)
          }
          ink.setXYZW(at, p.ink.r * light, p.ink.g * light, p.ink.b * light, light > 0.03 ? p.size : 0)
        }
      }
      g.setDrawRange(0, n * 2)
      middle.needsUpdate = half.needsUpdate = ink.needsUpdate = true
    },
    dispose() {
      g.dispose()
      material.dispose()
    },
  }
}
