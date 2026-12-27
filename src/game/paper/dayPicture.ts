/**
 * A place as he left it, for the sheet in his hands (R445): the day's own scene of it, seen by the builder's own angle, and printed: its colours
 * thinned onto the paper, and a line of ink round whatever stands. Nothing is drawn here that the day does not draw, so what is on the paper is
 * where it was in the park, and looks as it did.
 */
import { Color, DepthTexture, DoubleSide, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, UnsignedIntType, Vector2, WebGLRenderTarget, type Object3D, type WebGLRenderer } from 'three'
import { lookStock, tile } from '../../assets/looks/brochure/index.ts'
import type { PaperDay, IslePaper } from '../../contract/paper.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import type { Bounds } from '../../core/geom/vec2.ts'
import { SLANT, slantBox, slanted, unslanted } from '../../core/paper/slant.ts'
import { isoPictureCamera } from '../../gfx/rigs/iso.ts'
import { areaScene, isleScene, SITE_BOUNDS, zooScene, type DayScene } from './dayScenes.ts'
import { onSheet, takenBy, type SheetShape } from './sheet.ts'

/** What of the picture's plane is taken, in its own metres (core/paper/slant.ts), and how many pixels a metre has. */
export interface Taken { readonly left: number; readonly top: number; readonly wide: number; readonly high: number; readonly scale: number }

const PRINT = {
  /** It is taken in pieces of so many pixels, each at twice that: the whole at once is a quarter of a gigabyte. */
  piece: 1024,
  /** The eye stands so far off, metres, and sees so far to either side of the middle: the island is five kilometres long as it lies there. */
  eye: 6000, reach: 3500,
  /** The highest thing there is, metres. */
  high: 60,
  /** How much of its colour the ground keeps on the paper, and what stands. */
  ground: 0.44, stands: 0.76,
  /** How dark a line is at so many pixels to a metre, as an area's sheet has; and on one that shows more ground, where its lines would lie on one another, no less than so much of that. */
  line: 0.74, at: 4.7, least: 0.3,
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
  uniforms: { colour: { value: null }, faces: { value: null }, depth: { value: null }, one: { value: new Vector2() }, reach: { value: 2 * PRINT.reach }, line: { value: PRINT.line } },
  vertexShader: FLAT,
  fragmentShader: `
    uniform sampler2D colour, faces, depth; uniform vec2 one; uniform float reach, line; varying vec2 v;
    bool is(float a, int what) { return int(a * 255. + .5) - 1 == what; }
    bool way(float a) { return is(a, ${tile.walk}) || is(a, ${tile.track}); }
    bool grass(float a) { return is(a, ${tile.lawn}) || is(a, ${tile.land}); }
    const vec3 PAPER = vec3(.969, .929, .804), NAVY = vec3(.071, .192, .235);
    float d(vec2 at) { return texture2D(depth, at).r * reach; }
    // How much of a line there is at a point: where one thing stands before another, where a face turns, and where one ground meets the next.
    float lineAt(vec2 at) {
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
        ink += lineAt(at) * max(c.a, .001);
      }
      if (sum.a <= 0.) discard;
      gl_FragColor = vec4(mix(sum.rgb / sum.a, NAVY, min(1., ink / 4.) * line), sum.a / 4.);
    }`,
})

/** Whether a square of the picture's plane has any of the ground in it, or of what stands there. */
function touches(left: number, top: number, side: number, { min, max }: Bounds): boolean {
  const seen = [[0, 0], [side, 0], [side, side], [0, side]].flatMap(([x, y]) => [0, PRINT.high * SLANT.up].map((up) => unslanted({ x: left + x!, z: top + y! + up })))
  return !(seen.every((p) => p.x < min.x) || seen.every((p) => p.x > max.x) || seen.every((p) => p.z < min.z) || seen.every((p) => p.z > max.z))
}

/** A scene printed on clear paper. `pause`: between two pieces, so that whatever else is drawn goes on. */
async function printed(renderer: WebGLRenderer, scene: DayScene, taken: Taken, pause: () => Promise<void>): Promise<HTMLCanvasElement> {
  const studio = new Scene(), print = new Scene(), flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const { piece } = PRINT, big = piece * 2, face = faces(), ink = inks()
  const plate = (): WebGLRenderTarget => new WebGLRenderTarget(big, big, { depthBuffer: true, stencilBuffer: true, minFilter: NearestFilter, magFilter: NearestFilter, generateMipmaps: false })
  const colours = plate(), lines = plate(), out = new WebGLRenderTarget(piece, piece, { depthBuffer: false })
  lines.stencilBuffer = false
  lines.depthTexture = new DepthTexture(big, big, UnsignedIntType)
  studio.add(scene.root)
  const sheetOf = new Mesh(new PlaneGeometry(2, 2), ink)
  print.add(sheetOf)
  const u = ink.uniforms as Record<string, { value: unknown }>
  u.colour!.value = colours.texture
  u.faces!.value = lines.texture
  u.depth!.value = lines.depthTexture
  ;(u.one!.value as Vector2).set(1 / big, 1 / big)
  u.line!.value = PRINT.line * Math.min(1, Math.max(PRINT.least, taken.scale / PRINT.at))
  // The builder's own angle, its middle at the site's, pulled back past the sea's rim.
  const { min, max } = SITE_BOUNDS, centre = slanted({ x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 }), lens = isoPictureCamera(SITE_BOUNDS, 1), middle = lens.position.clone().set((min.x + max.x) / 2, 0, (min.z + max.z) / 2)
  lens.position.sub(middle).setLength(PRINT.eye).add(middle)
  lens.updateMatrixWorld()
  lens.near = PRINT.eye - PRINT.reach
  lens.far = PRINT.eye + PRINT.reach
  const sheet = document.createElement('canvas')
  sheet.width = Math.round(taken.wide * taken.scale)
  sheet.height = Math.round(taken.high * taken.scale)
  const ctx = sheet.getContext('2d')!, side = piece / taken.scale
  const quiet = (hide: boolean): void => scene.root.traverse((o: Object3D) => { if (o.name === 'shadows') o.visible = !hide })
  for (let j = 0; j * piece < sheet.height; j++) for (let i = 0; i * piece < sheet.width; i++) {
    if (!touches(taken.left + i * side, taken.top + j * side, side, scene.bounds)) continue
    await pause()
    const [x, y] = [taken.left + i * side - centre.x, taken.top + j * side - centre.z]
    lens.left = x; lens.right = x + side; lens.top = -y; lens.bottom = -(y + side)
    lens.updateProjectionMatrix()
    const was = { target: renderer.getRenderTarget(), alpha: renderer.getClearAlpha(), colour: renderer.getClearColor(new Color()) }
    lookStock('builder').setLights({ sun: [...PLAN_LOOK.kitSun], time: PLAN_LOOK.pictureWaterSeconds })
    scene.bind()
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
  sheetOf.geometry.dispose()
  face.dispose()
  ink.dispose()
  scene.dispose()
  return sheet
}

/** A place as he left it, on a sheet of `shape` so many pixels across. */
export async function dayPicture(renderer: WebGLRenderer, day: PaperDay, shape: SheetShape, pixels: number, pause: () => Promise<void>): Promise<HTMLCanvasElement> {
  const taken = takenBy(shape, pixels)
  return printed(renderer, 'zoo' in day ? zooScene(day.zoo) : await areaScene(day, taken.high * taken.scale), taken, pause)
}

/** The island on a sheet of `shape`, every area of his laid on it as it stands, the nearer over the farther. */
export async function islePicture(renderer: WebGLRenderer, isle: IslePaper, shape: SheetShape, pixels: number, pause: () => Promise<void>): Promise<HTMLCanvasElement> {
  const taken = takenBy(shape, pixels), { scale } = taken, sheet = await printed(renderer, isleScene(isle), taken, pause), ctx = sheet.getContext('2d')!, across = pixels / shape.width
  const { max } = SITE_BOUNDS, box = slantBox(max.x, max.z), room = 6
  for (const a of [...isle.asLeft ?? []].map((day) => ({ day, at: isle.areas.find((q) => q.id === day.area.id)!.at })).sort((p, q) => p.at.x + p.at.z - q.at.x - q.at.z)) {
    const [x, y] = onSheet(shape)(a.at), left = Math.floor(x * across + (box.left - room) * scale), top = Math.floor(y * across - PRINT.high * scale)
    await pause()
    const own: Taken = { left: (left - x * across) / scale, top: (top - y * across) / scale, wide: box.right - box.left + 2 * room, high: box.foot + PRINT.high + room, scale }
    ctx.drawImage(await printed(renderer, await areaScene(a.day, own.high * scale), own, pause), left, top)
  }
  return sheet
}
