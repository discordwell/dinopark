/**
 * The area as he left it, for the sheet in his hands (R445): the day's own scene of it (areas/areaStage.ts), seen by the builder's own angle,
 * and printed: its colours thinned onto the paper, and a line of ink round whatever stands. Nothing is drawn here that the day does not draw,
 * so what is on the paper is where it was in the park, and looks as it did.
 */
import { Color, DepthTexture, DoubleSide, Group, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, UnsignedIntType, Vector2, WebGLRenderTarget, type Object3D, type WebGLRenderer } from 'three'
import { heartAssets } from '../../assets/looks/brochure/areas/nightHeart.ts'
import { lookStock, tile } from '../../assets/looks/brochure/index.ts'
import { registerAssets } from '../../assets/registry.ts'
import type { PaperDay } from '../../contract/paper.ts'
import { readAlone } from '../../core/areas/reading.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { SLANT, slanted, unslanted } from '../../core/paper/slant.ts'
import { isoPictureCamera } from '../../gfx/rigs/iso.ts'
import { createAreaStage } from '../areas/areaStage.ts'
import { createCoasterScene } from '../builder/coasterScene.ts'
import { groundOnce } from '../builder/dayGround.ts'
import { createGondolaScene } from '../builder/gondolaScene.ts'

// An area's houses, which a night opened by itself has not.
registerAssets(heartAssets)

/** What of the picture's plane is taken, in its own metres (core/paper/slant.ts), and how many pixels a metre has. */
export interface Taken { readonly left: number; readonly top: number; readonly wide: number; readonly high: number; readonly scale: number }

const PRINT = {
  /** It is taken in pieces of so many pixels, each at twice that: the whole at once is a quarter of a gigabyte. */
  piece: 1024,
  /** Half the view's height, metres, that the day is drawn for: its animals are as large as they are from there. */
  half: 210,
  /** The eye's own reach, metres. */
  near: 1000, far: 3000,
  /** How much of its colour the ground keeps on the paper, and what stands. */
  ground: 0.44, stands: 0.76,
} as const

const FLAT = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }'

/** Which way each face looks, and what it is made of: what the lines are drawn from. */
const faces = (): ShaderMaterial => new ShaderMaterial({
  side: DoubleSide,
  vertexShader: `attribute vec4 paint; varying vec3 n; varying float kind;
    void main() {
      mat4 t = modelMatrix;
      #ifdef USE_INSTANCING
        t *= instanceMatrix;
      #endif
      n = mat3(t) * normal; kind = paint.w;
      gl_Position = projectionMatrix * viewMatrix * t * vec4(position, 1.);
    }`,
  // What is cut out of a printed sheet of the kit's has no edge of its own.
  fragmentShader: `varying vec3 n; varying float kind;
    void main() { if (kind > .5 && kind < 1.5) discard; gl_FragColor = vec4(normalize(gl_FrontFacing ? n : -n) * .5 + .5, (kind + 1.) / 255.); }`,
})

const inks = (): ShaderMaterial => new ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { colour: { value: null }, faces: { value: null }, depth: { value: null }, one: { value: new Vector2() }, reach: { value: PRINT.far - PRINT.near }, metre: { value: 1 } },
  vertexShader: FLAT,
  fragmentShader: `
    uniform sampler2D colour, faces, depth; uniform vec2 one; uniform float reach, metre; varying vec2 v;
    bool is(float a, int what) { return int(a * 255. + .5) - 1 == what; }
    bool way(float a) { return is(a, ${tile.walk}) || is(a, ${tile.track}); }
    bool grass(float a) { return is(a, ${tile.lawn}) || is(a, ${tile.land}); }
    const vec3 PAPER = vec3(.969, .929, .804), NAVY = vec3(.071, .192, .235);
    float d(vec2 at) { return texture2D(depth, at).r * reach; }
    // How much of a line there is at a point: where one thing stands before another, where a face turns, and where one ground meets the next.
    float line(vec2 at) {
      vec2 x = vec2(one.x * 1.5, 0.), y = vec2(0., one.y * 1.5);
      float m = d(at), l = d(at - x), r = d(at + x), u = d(at + y), w = d(at - y);
      float step_ = max(abs(l + r - 2. * m), abs(u + w - 2. * m));
      vec4 a = texture2D(faces, at - x), b = texture2D(faces, at + x), c = texture2D(faces, at - y), e = texture2D(faces, at + y);
      float turns = max(1. - dot(a.xyz * 2. - 1., b.xyz * 2. - 1.), 1. - dot(c.xyz * 2. - 1., e.xyz * 2. - 1.));
      // A way has an edge of its own against the grass: by night it is what one looks for.
      float way_ = (way(a.a) && grass(b.a)) || (way(b.a) && grass(a.a)) || (way(c.a) && grass(e.a)) || (way(e.a) && grass(c.a)) ? .8 : 0.;
      return max(max(smoothstep(.9, 2.2, step_), way_), .5 * smoothstep(.35, .8, turns) * step(.2, step_));
    }
    void main() {
      vec4 sum = vec4(0.); float ink = 0.;
      for (int i = 0; i < 4; i++) {
        vec2 at = v + one * (vec2(float(i % 2), float(i / 2)) - .5);
        vec4 c = texture2D(colour, at), f = texture2D(faces, at);
        float up = smoothstep(.9, .99, f.y * 2. - 1.);
        vec3 p = mix(PAPER, c.rgb, mix(${PRINT.stands}, ${PRINT.ground}, up));
        float light = dot(c.rgb, vec3(.3, .59, .11));
        // The lawn in one ink, for all that lies on it to be read; the walks nearly bare paper.
        if (is(f.a, ${tile.lawn})) p = vec3(.76, .85, .59) + (light - .74) * .3;
        if (is(f.a, ${tile.walk})) p = mix(p, vec3(1., .985, .93), .75);
        sum += vec4(p, 1.) * c.a;
        ink += line(at) * max(c.a, .001);
      }
      if (sum.a <= 0.) discard;
      gl_FragColor = vec4(mix(sum.rgb / sum.a, NAVY, min(1., ink / 4.) * .74), sum.a / 4.);
    }`,
})

/** The day's scene of an area with his rides in it, as it stands there with nobody about. */
async function sceneOf(day: PaperDay): Promise<{ readonly root: Group; draw(high: number): void; bind(): void; dispose(): void }> {
  const { area, seed, breeds } = day, { site } = area
  const ground = await groundOnce({ seed, area })
  const stage = createAreaStage(area.id, () => ground)
  const still = new Group(), moving = new Group(), drops: (() => void)[] = []
  const common = { park: site, drawn: null, clock: 0, test: null, half: PRINT.half, mpp: 0.3 }
  if (site.lines?.length) { const s = createGondolaScene(); s.frame({ ...common, lines: site.lines, resting: new Set(site.lines.map((l) => l.id)) }, 0); still.add(s.still); moving.add(s.moving); drops.push(() => s.dispose()) }
  if (site.coasters?.length) { const s = createCoasterScene(); s.frame({ ...common, coasters: site.coasters, resting: new Set(site.coasters.map((c) => c.id)) }, 0); still.add(s.still); moving.add(s.moving); drops.push(() => s.dispose()) }
  const also = { still, moving, keys: { still: 'printed', moving: 'printed' } }
  return {
    root: stage.root,
    draw(high) {
      stage.draw(readAlone(area, breeds), 0, PRINT.half, high, { full: true, skip: -1, held: null, occupied: false, crates: [], also })
      // The boards over the pens: their names are printed.
      for (const b of stage.boards()) if (b.name === 'prop.sign.gate') b.visible = false
    },
    bind: () => stage.bind(),
    dispose() { for (const drop of drops) drop(); stage.dispose(); ground?.dispose() },
  }
}

/** Whether a square of the picture's plane has any of the site in it, or of what stands on it: up to 60 metres high. */
function touches(left: number, top: number, side: number, site: { readonly width: number; readonly height: number }): boolean {
  const seen = [[0, 0], [side, 0], [side, side], [0, side]].flatMap(([x, y]) => [0, 60 * SLANT.up].map((up) => unslanted({ x: left + x!, z: top + y! + up })))
  return !(seen.every((p) => p.x < 0) || seen.every((p) => p.x > site.width) || seen.every((p) => p.z < 0) || seen.every((p) => p.z > site.height))
}

/** The area on clear paper. `pause`: between two pieces, so that whatever else is drawn goes on. */
export async function dayPicture(renderer: WebGLRenderer, day: PaperDay, taken: Taken, site: { readonly width: number; readonly height: number }, pause: () => Promise<void>): Promise<HTMLCanvasElement> {
  const made = await sceneOf(day), studio = new Scene(), print = new Scene(), flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const { piece } = PRINT, big = piece * 2, face = faces(), ink = inks()
  const plate = (): WebGLRenderTarget => new WebGLRenderTarget(big, big, { depthBuffer: true, stencilBuffer: true, minFilter: NearestFilter, magFilter: NearestFilter, generateMipmaps: false })
  const colours = plate(), lines = plate(), out = new WebGLRenderTarget(piece, piece, { depthBuffer: false })
  lines.stencilBuffer = false
  lines.depthTexture = new DepthTexture(big, big, UnsignedIntType)
  studio.add(made.root)
  print.add(new Mesh(new PlaneGeometry(2, 2), ink))
  const u = ink.uniforms as Record<string, { value: unknown }>
  u.colour!.value = colours.texture
  u.faces!.value = lines.texture
  u.depth!.value = lines.depthTexture
  ;(u.one!.value as Vector2).set(1 / big, 1 / big)
  const middle: Vec2 = { x: site.width / 2, z: site.height / 2 }, centre = slanted(middle)
  const lens = isoPictureCamera({ min: { x: 0, z: 0 }, max: { x: site.width, z: site.height } }, 1)
  lens.near = PRINT.near
  lens.far = PRINT.far
  const sheet = document.createElement('canvas')
  sheet.width = Math.round(taken.wide * taken.scale)
  sheet.height = Math.round(taken.high * taken.scale)
  const ctx = sheet.getContext('2d')!, side = piece / taken.scale
  made.draw(sheet.height)
  const quiet = (hide: boolean): void => made.root.traverse((o: Object3D) => { if (o.name === 'shadows') o.visible = !hide })
  for (let j = 0; j * piece < sheet.height; j++) for (let i = 0; i * piece < sheet.width; i++) {
    if (!touches(taken.left + i * side, taken.top + j * side, side, site)) continue
    await pause()
    const [x, y] = [taken.left + i * side - centre.x, taken.top + j * side - centre.z]
    lens.left = x; lens.right = x + side; lens.top = -y; lens.bottom = -(y + side)
    lens.updateProjectionMatrix()
    const was = { target: renderer.getRenderTarget(), alpha: renderer.getClearAlpha(), colour: renderer.getClearColor(new Color()) }
    lookStock('builder').setLights({ sun: [...PLAN_LOOK.kitSun], time: PLAN_LOOK.pictureWaterSeconds })
    made.bind()
    renderer.setClearColor(0x000000, 0)
    renderer.setRenderTarget(colours)
    renderer.clear()
    renderer.render(studio, lens)
    quiet(true)
    studio.overrideMaterial = face
    renderer.setRenderTarget(lines)
    renderer.clear()
    renderer.render(studio, lens)
    studio.overrideMaterial = null
    quiet(false)
    renderer.setRenderTarget(out)
    renderer.clear()
    renderer.render(print, flat)
    const read = new Uint8Array(piece * piece * 4), given = renderer.readRenderTargetPixelsAsync(out, 0, 0, piece, piece, read)
    renderer.setRenderTarget(was.target)
    renderer.setClearColor(was.colour, was.alpha)
    await given
    const image = new ImageData(piece, piece)
    for (let row = 0; row < piece; row++) image.data.set(read.subarray((piece - 1 - row) * piece * 4, (piece - row) * piece * 4), row * piece * 4)
    ctx.putImageData(image, i * piece, j * piece)
  }
  for (const t of [colours, lines, out]) t.dispose()
  face.dispose()
  ink.dispose()
  made.dispose()
  return sheet
}
