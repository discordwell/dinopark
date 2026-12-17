/**
 * The breach's night print (docs/art/looks/brochure.md, "Printing and projection"): the scene is
 * drawn without MSAA into a frame NIGHT_PRINT.rows high, its width following the window; one pass
 * then inks that frame as the look's copier does (grey paper, red the one colour left, darker toward
 * the edge, RGB555 with a 4x4 ordered Bayer threshold) into a canvas buffer of the same size, which
 * the page scales up to the window with hard pixels.
 *
 * Every pixel of the frame passes through the ink, whatever material drew it: the retired assets,
 * the picked look's own, the rain and the glows alike. The light on each surface is night.ts's.
 */
import * as T from 'three'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import type { Print } from '../../gfx/stage.ts'

const f = (n: number) => n.toFixed(4)
const v3 = (v: readonly number[]) => `vec3(${v.map(f).join(',')})`

export interface NightPrint extends Print {
  /** The frame's size in pixels, which the lit materials read for the eye light and the vertex snap. */
  readonly viewport: T.Vector2
  /** What the last frame's scene cost the renderer, before the ink's one triangle. */
  readonly cost: { calls: number; triangles: number }
  dispose(): void
}

export function createNightPrint(renderer: T.WebGLRenderer): NightPrint {
  const P = NIGHT_PRINT
  const viewport = new T.Vector2(1, 1)
  // Half float keeps the dark end smooth before the ink steps it; linear, as three.js writes a target.
  // Linear filtering only matters to the sight's soft taps: the centre tap lands on a pixel's centre.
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
    uniforms: { frame: { value: frame.texture }, depth: { value: frame.depthTexture }, size: { value: viewport }, near: clip.near, far: clip.far },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      uniform sampler2D frame, depth;
      uniform vec2 size;
      uniform float near, far;
      const float bayer[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
      const vec2 ring[${S.taps}] = vec2[${S.taps}](${taps.join(', ')});
      vec3 display(vec3 c) {
        c = clamp(c, 0., 1.);
        return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
      }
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
        vec3 c = display(lit);
        float value = dot(c, ${v3(P.luma)});
        vec3 paper = ${v3(P.paper[0])} + ${v3(P.paper[1])} * value + ${v3(P.paper[2])} * value * value;
        float red = smoothstep(${f(P.redShare[0])}, ${f(P.redShare[1])}, (c.r - max(c.g, c.b)) / max(c.r, 1e-4));
        vec3 printed = mix(paper, ${v3(P.signal)} * c.r, red);
        printed *= 1. - ${f(P.vignette.strength)} * smoothstep(${f(P.vignette.from)}, ${f(P.vignette.to)}, length(spot));
        ivec2 p = ivec2(gl_FragCoord.xy) % 4;
        float threshold = (bayer[p.x + 4 * p.y] + .5) / 16.;
        gl_FragColor = vec4(floor(clamp(printed, 0., 1.) * ${f(P.levels)} + threshold) / ${f(P.levels)}, 1.);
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

  return {
    viewport,
    cost,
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
    },
    dispose() {
      canvas.style.imageRendering = ''
      frame.depthTexture?.dispose()
      frame.dispose()
      ink.dispose()
      cover.dispose()
    },
  }
}
