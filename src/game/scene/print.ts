/**
 * The breach's frame (docs/art/looks/brochure.md, "Using the look in a scene"): the scene is drawn
 * without MSAA into a frame NIGHT_PRINT.rows high, its width following the window, where every
 * surface is already lit and inked in display values (the look's stock by itself, the stand-ins by
 * night.ts). One pass then softens it as night sight does and steps it to RGB555 by nearest rounding
 * (R102: the stock already dithers the pool edges and the fog, and prints solid black below its
 * floor, so a second full-frame Bayer here only speckled the flat dark), into a canvas buffer of the
 * same size that the page scales up to the window with hard pixels.
 */
import * as T from 'three'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import type { Print } from '../../gfx/stage.ts'
import type { HorrorLook } from '../horror/look.ts'
import { compiled } from '../../gfx/compiled.ts'
import { drawnOnce } from '../../gfx/drawnOnce.ts'
import { keepFrame } from './keepFrame.ts'

const f = (n: number) => n.toFixed(4)

export interface NightPrint extends Print {
  /** The frame's size in pixels, which the materials read for the eye light, the vignette and the vertex snap. */
  readonly viewport: T.Vector2
  /** What the last frame's scene cost the renderer, before the last pass's one triangle. */
  readonly cost: { calls: number; triangles: number }
  /** Drawn over the printed frame at its resolution with the scene's camera: the far lights (points.ts), which read the scene's depth themselves. */
  readonly over: T.Scene
  /** The scene's depth of the last frame. */
  readonly depth: T.Texture
  /** The camera's planes of that frame, by which its depth is read: from over the mist the far one lies farther out than NIGHT_PRINT's (R294). */
  readonly clip: { readonly near: { value: number }; readonly far: { value: number } }
  dispose(): void
}

/** `grade`: a look's own word on the picture before the last step (src/game/horror/look.ts); none today. */
export function createNightPrint(renderer: T.WebGLRenderer, grade?: HorrorLook['grade']): NightPrint {
  const P = NIGHT_PRINT
  const viewport = new T.Vector2(1, 1)
  // Half float keeps the soft taps' sums smooth before the last step. Linear filtering only matters to the sight's soft taps: the centre tap lands on a pixel's centre.
  let gone = false
  const frame = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, samples: 0 })
  frame.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType)
  const clip = { near: { value: P.near as number }, far: { value: P.far as number } }
  const S = P.sight
  const taps = Array.from({ length: S.taps }, (_, i) => {
    const a = (i / S.taps) * Math.PI * 2
    return `vec2(${f(Math.cos(a))}, ${f(Math.sin(a))})`
  })
  const ink = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { frame: { value: frame.texture }, depth: { value: frame.depthTexture }, size: { value: viewport }, near: clip.near, far: clip.far, ...grade?.uniforms },
    vertexShader: `${grade?.corner ?? ''}
      void main(){ ${grade?.corner === undefined ? '' : 'corner();'} gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `
      uniform sampler2D frame, depth;
      uniform vec2 size;
      uniform float near, far;
      const vec2 ring[${S.taps}] = vec2[${S.taps}](${taps.join(', ')});
      ${grade?.glsl ?? ''}
      void main() {
        vec2 uv = gl_FragCoord.xy / size;
        vec2 spot = (gl_FragCoord.xy - .5 * size) / size.y;
        // Night sight: what is far goes soft, more so toward the frame's edge; the centre stays sharpest.
        float d = texture2D(depth, uv).r;
        float metres = near * far / (far - d * (far - near));
        float edge = smoothstep(${f(S.edgeFrom)}, ${f(S.edgeTo)}, length(spot));
        float soft = max(smoothstep(${f(S.sharpMetres)}, ${f(S.softMetres)}, metres) * mix(${f(S.centre)}, 1., edge), edge * ${f(S.edge)});
        vec3 lit = texture2D(frame, uv).rgb;
        if (soft > .01) {
          vec3 around = vec3(0.);
          for (int i = 0; i < ${S.taps}; i++) around += texture2D(frame, uv + ring[i] * soft * ${f(S.pixels)} / size).rgb;
          lit = mix(lit, around / ${f(S.taps)}, min(1., soft * 1.5));
        }
        ${grade ? 'lit = grade(lit, uv, spot, metres);' : ''}
        gl_FragColor = vec4(floor(clamp(lit, 0., 1.) * ${f(P.levels)} + .5) / ${f(P.levels)}, 1.);
      }`,
  })
  // One triangle over the whole frame.
  const cover = new T.BufferGeometry()
  cover.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const sheet = new T.Mesh(cover, ink)
  sheet.frustumCulled = false
  const press = new T.Scene()
  press.add(sheet)
  const flat = new T.OrthographicCamera()
  const canvas = renderer.domElement
  const cost = { calls: 0, triangles: 0 }
  const over = new T.Scene()

  // The last frame as its last pass reads it, for the look tools (tools/look/see.ts); play never calls it.
  ;(window as unknown as { __fpKeep?: unknown }).__fpKeep = () => keepFrame(renderer, frame, ink)

  return {
    viewport,
    cost,
    over,
    depth: frame.depthTexture,
    clip,
    fit(width, height) {
      const rows = P.rows
      const cols = Math.max(1, Math.round((rows * width) / Math.max(1, height)))
      renderer.setPixelRatio(1)
      renderer.setSize(cols, rows, false)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      canvas.style.imageRendering = 'pixelated'
      frame.setSize(cols, rows)
      viewport.set(cols, rows)
    },
    render(scene, camera) {
      clip.near.value = camera.near
      clip.far.value = camera.far
      renderer.setRenderTarget(frame)
      renderer.render(scene, camera)
      cost.calls = renderer.info.render.calls
      cost.triangles = renderer.info.render.triangles
      renderer.setRenderTarget(null)
      renderer.render(press, flat)
      const clears = renderer.autoClear
      renderer.autoClear = false
      renderer.render(over, camera)
      renderer.autoClear = clears
    },
    compile(scene, camera) {
      // For the same target it will be drawn into, or they are other programs.
      renderer.setRenderTarget(frame)
      const all = [compiled(renderer, scene, camera)]
      renderer.setRenderTarget(null)
      all.push(compiled(renderer, press, flat), compiled(renderer, over, camera))
      return Promise.all(all).then(() => {
        if (gone) return
        renderer.setRenderTarget(frame)
        drawnOnce(renderer, scene, camera)
        renderer.setRenderTarget(null)
      })
    },
    dispose() {
      gone = true
      canvas.style.imageRendering = ''
      frame.depthTexture?.dispose()
      frame.dispose()
      ink.dispose()
      cover.dispose()
    },
  }
}
