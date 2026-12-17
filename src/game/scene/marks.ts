/**
 * R57, R79: every light of the night drawn by its kind, so a person can name it from one frame
 * (docs/art/looks/brochure.md, "Finding the way at night"): a walk lamp one white point, the fence
 * breathing red dashes, a dead relay two red lights stacked with the upper blinking, a live relay a
 * white crossbar, a staffed station a pair of white panes, an empty one a short dim bar over its door
 * from near only, the torn dome a split red arch, the visitor center white wings round a red centre,
 * the strongpoint a white sweep seen from anywhere. The kit's `signalPrint` says each mark's
 * rectangles; this draws them over the printed frame (print.ts `over`) at whole frame pixels, after
 * the sight's blur, each mark whole or not at all by the scene's depth at its lens (the 1.6 m pull),
 * the strongpoint's beam by each pixel so it shows above a roof. The reference is Astra's proof
 * renderer, src/lookspage/night/signs.ts. A light with no fifth field (spill) has no mark.
 */
import * as T from 'three'
import type { Light } from '../../assets/looks/brochure/index.ts'
import { signalPrint, type Signal } from '../../assets/looks/brochure/signals.ts'
import { FAR_LIGHTS, NIGHT_PRINT } from '../../core/data/look.ts'
import type { NightPrint } from './print.ts'

/** A light that carries its kind. */
export type Tagged = readonly [number, number, number, number, Signal]
export const tagged = (l: Light): l is Light & Tagged => l[4] !== undefined

export interface Marks {
  /** Shows exactly these lights' marks this frame, seen by `camera` at `seconds` on the camera clock. */
  set(lights: readonly Tagged[], camera: T.Camera, seconds: number): void
  dispose(): void
}

export function createMarks(print: NightPrint): Marks {
  const geometry = new T.BufferGeometry()
  let capacity = 0
  let position = new Float32Array(0)
  let anchor = new Float32Array(0)
  let tint = new Float32Array(0)
  const grow = (vertices: number) => {
    if (vertices <= capacity) return
    capacity = Math.max(1024, vertices * 2)
    // Kept: a frame may grow the buffers part way through.
    const more = (old: Float32Array, size: number) => {
      const next = new Float32Array(capacity * size)
      next.set(old)
      return next
    }
    position = more(position, 3)
    anchor = more(anchor, 4)
    tint = more(tint, 3)
    geometry.setAttribute('position', new T.BufferAttribute(position, 3).setUsage(T.DynamicDrawUsage))
    geometry.setAttribute('anchor', new T.BufferAttribute(anchor, 4).setUsage(T.DynamicDrawUsage))
    geometry.setAttribute('tint', new T.BufferAttribute(tint, 3).setUsage(T.DynamicDrawUsage))
  }
  grow(1024)
  const P = NIGHT_PRINT
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    uniforms: { depth: { value: print.depth }, size: { value: print.viewport } },
    vertexShader: `
      attribute vec4 anchor;
      attribute vec3 tint;
      varying vec4 at;
      varying vec3 light;
      void main() {
        at = anchor;
        light = tint;
        gl_Position = vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D depth;
      uniform vec2 size;
      varying vec4 at;
      varying vec3 light;
      void main() {
        vec2 uv = at.w > .5 ? gl_FragCoord.xy / size : at.xy;
        float d = texture2D(depth, uv).r;
        float scene = ${(P.near * P.far).toFixed(4)} / (${P.far.toFixed(4)} - d * ${(P.far - P.near).toFixed(4)});
        if (d < 1. && scene < at.z) discard;
        const float bayer[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
        ivec2 p = ivec2(gl_FragCoord.xy) % 4;
        float threshold = (bayer[p.x + 4 * p.y] + .5) / 16.;
        gl_FragColor = vec4(floor(clamp(light, 0., 1.) * ${P.levels.toFixed(1)} + threshold) / ${P.levels.toFixed(1)}, 1.);
      }`,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.name = 'light marks'
  print.over.add(mesh)

  const view = new T.Vector3()
  const projected = new T.Vector3()
  const white = FAR_LIGHTS.white
  const red = P.signal
  return {
    set(lights, camera, seconds) {
      camera.updateMatrixWorld()
      const { x: w, y: h } = print.viewport
      let n = 0
      for (const [x, y, z, , kind] of lights) {
        view.set(x, y, z).applyMatrix4(camera.matrixWorldInverse)
        if (view.z >= 0) continue
        projected.copy(view).applyMatrix4((camera as T.PerspectiveCamera).projectionMatrix)
        // Off the frame by more than the widest mark: nothing of it shows.
        if (Math.abs(projected.x) > 1.3 || (kind !== 'rescue' && Math.abs(projected.y) > 1.3)) continue
        const u = (projected.x + 1) / 2
        const v = (projected.y + 1) / 2
        const range = Math.hypot(x - camera.position.x, z - camera.position.z)
        const sky = kind === 'rescue' ? 1 : 0
        signalPrint(kind, range, seconds, (dx, dy, width, height, value, isRed) => {
          if (value <= 0) return
          grow(n + 6)
          const left = Math.floor(u * w + dx - (width - 1) / 2)
          const bottom = Math.floor(v * h + dy - (height - 1) / 2)
          const c = isRed ? red : white
          for (const i of [0, 1, 3, 0, 3, 2]) {
            position[n * 3] = (2 * (left + (i % 2) * width)) / w - 1
            position[n * 3 + 1] = (2 * (bottom + (i >> 1) * height)) / h - 1
            position[n * 3 + 2] = 0
            anchor[n * 4] = u
            anchor[n * 4 + 1] = v
            anchor[n * 4 + 2] = -view.z - FAR_LIGHTS.pull
            anchor[n * 4 + 3] = sky
            tint[n * 3] = value * c[0]
            tint[n * 3 + 1] = value * c[1]
            tint[n * 3 + 2] = value * c[2]
            n++
          }
        })
      }
      for (const name of ['position', 'anchor', 'tint']) (geometry.getAttribute(name) as T.BufferAttribute).needsUpdate = true
      geometry.setDrawRange(0, n)
    },
    dispose() {
      mesh.removeFromParent()
      geometry.dispose()
      material.dispose()
    },
  }
}
