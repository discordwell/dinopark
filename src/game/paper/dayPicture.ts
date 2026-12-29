/**
 * A place as he left it, for the sheet in his hands (R445): the day's own scene of it, seen by the builder's own angle, and printed: its colours
 * thinned onto the paper, and a line of ink round whatever stands. Nothing is drawn here that the day does not draw, so what is on the paper is
 * where it was in the park, and looks as it did.
 */
import { DepthTexture, DoubleSide, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, UnsignedIntType, Vector2, WebGLRenderTarget } from 'three'
import { lookStock, tile } from '../../assets/looks/brochure/index.ts'
import type { PaperDay, IslePaper } from '../../contract/paper.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import type { Bounds } from '../../core/geom/vec2.ts'
import { SLANT, slantBox, slanted, unslanted } from '../../core/paper/slant.ts'
import { isoPictureCamera } from '../../gfx/rigs/iso.ts'
import { areaScene, farLinesScene, isleScene, sampleScene, SITE_BOUNDS, zooScene, type DayScene } from './dayScenes.ts'
import { drawnIn, into, pileOf, step, type Press } from './press.ts'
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

/** A canvas to draw on that is never the card's: its points are read again and again. */
export function pageOf(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.imageSmoothingQuality = 'high'
  return ctx
}

/** Told of each bit of a picture as it is printed: the bit, and where its corner lies on the whole, pixels. */
export type Came = (bit: HTMLCanvasElement, x: number, y: number) => void

/** A scene printed on clear paper, square by square, each told as it comes: a large one while nobody plays, else a quarter of that. */
async function printed(press: Press, scene: DayScene, taken: Taken, came: Came): Promise<void> {
  const { renderer } = press, studio = new Scene(), print = new Scene(), flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const plates = (piece: number): { readonly colours: WebGLRenderTarget; readonly lines: WebGLRenderTarget; readonly out: WebGLRenderTarget } => {
    const big = piece * 2, plate = (): WebGLRenderTarget => new WebGLRenderTarget(big, big, { depthBuffer: true, stencilBuffer: true, minFilter: NearestFilter, magFilter: NearestFilter, generateMipmaps: false })
    const lines = plate()
    lines.stencilBuffer = false
    lines.depthTexture = new DepthTexture(big, big, UnsignedIntType)
    return { colours: plate(), lines, out: new WebGLRenderTarget(piece, piece, { depthBuffer: false }) }
  }
  const made = new Map<number, ReturnType<typeof plates>>(), face = faces(), ink = inks()
  studio.add(scene.root)
  const sheetOf = new Mesh(new PlaneGeometry(2, 2), ink)
  print.add(sheetOf)
  const u = ink.uniforms as Record<string, { value: unknown }>
  u.line!.value = PRINT.line * Math.min(1, Math.max(PRINT.least, taken.scale / PRINT.at))
  // The builder's own angle, its middle at the site's, pulled back past the sea's rim.
  const { min, max } = SITE_BOUNDS, centre = slanted({ x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 }), lens = isoPictureCamera(SITE_BOUNDS, 1), middle = lens.position.clone().set((min.x + max.x) / 2, 0, (min.z + max.z) / 2)
  lens.position.sub(middle).setLength(PRINT.eye).add(middle)
  lens.updateMatrixWorld()
  lens.near = PRINT.eye - PRINT.reach
  lens.far = PRINT.eye + PRINT.reach
  const wide = Math.round(taken.wide * taken.scale), high = Math.round(taken.high * taken.scale), touched = (x: number, y: number, piece: number): boolean => touches(taken.left + x / taken.scale, taken.top + y / taken.scale, piece / taken.scale, scene.bounds)
  const pile = pileOf(scene.root), shades = pile.over.filter((o) => o.name === 'shadows')
  // Every kind of thing in it has its program before the first of it is drawn.
  await renderer.compileAsync(studio, lens)
  const left: { x: number; y: number; piece: number }[] = []
  for (let y = 0; y < high; y += PRINT.piece) for (let x = 0; x < wide; x += PRINT.piece) left.push({ x, y, piece: PRINT.piece })
  for (let at = left.shift(); at !== undefined; at = left.shift()) {
    const { x, y, piece } = at
    if (x >= wide || y >= high || !touched(x, y, piece)) continue
    if (piece === PRINT.piece && !press.alone()) { const q = piece / 2; left.unshift({ x, y, piece: q }, { x: x + q, y, piece: q }, { x, y: y + q, piece: q }, { x: x + q, y: y + q, piece: q }); continue }
    let on = made.get(piece)
    if (on === undefined) made.set(piece, (on = plates(piece)))
    const { colours, lines, out } = on, side = piece / taken.scale, [px, py] = [taken.left + x / taken.scale - centre.x, taken.top + y / taken.scale - centre.z]
    lens.left = px; lens.right = px + side; lens.top = -py; lens.bottom = -(py + side)
    lens.updateProjectionMatrix()
    lookStock('builder').setLights({ sun: [...PLAN_LOOK.kitSun], time: PLAN_LOOK.pictureWaterSeconds })
    scene.bind()
    into(renderer, colours, () => renderer.clear())
    await drawnIn(press, colours, studio, lens, pile)
    for (const s of shades) s.visible = false
    studio.overrideMaterial = face
    into(renderer, lines, () => renderer.clear())
    await drawnIn(press, lines, studio, lens, pile)
    studio.overrideMaterial = null
    for (const s of shades) s.visible = true
    u.colour!.value = colours.texture
    u.faces!.value = lines.texture
    u.depth!.value = lines.depthTexture
    ;(u.one!.value as Vector2).set(1 / (2 * piece), 1 / (2 * piece))
    await step(press, 'ink', () => into(renderer, out, () => { renderer.clear(); renderer.render(print, flat) }))
    const read = new Uint8Array(piece * piece * 4)
    await renderer.readRenderTargetPixelsAsync(out, 0, 0, piece, piece, read)
    const bit = pageOf(piece, piece), image = bit.createImageData(piece, piece)
    for (let row = 0; row < piece; row++) image.data.set(read.subarray((piece - 1 - row) * piece * 4, (piece - row) * piece * 4), row * piece * 4)
    bit.putImageData(image, 0, 0)
    came(bit.canvas, x, y)
  }
  for (const { colours, lines, out } of made.values()) for (const t of [colours, lines, out]) t.dispose()
  sheetOf.geometry.dispose()
  face.dispose()
  ink.dispose()
  scene.dispose()
}

/** A place as he left it, for a sheet of `shape` so many pixels across. */
export async function dayPicture(press: Press, day: PaperDay, shape: SheetShape, pixels: number, came: Came): Promise<void> {
  const taken = takenBy(shape, pixels)
  await printed(press, 'zoo' in day ? zooScene(day.zoo) : await areaScene(day, taken.high * taken.scale, press.ground), taken, came)
}

/** The island for a sheet of `shape`, every area of his laid on it as it stands, the nearer over the farther. */
export async function islePicture(press: Press, isle: IslePaper, shape: SheetShape, pixels: number, came: Came): Promise<void> {
  const taken = takenBy(shape, pixels), { scale } = taken, across = pixels / shape.width
  await printed(press, isleScene(isle), taken, came)
  const { max } = SITE_BOUNDS, box = slantBox(max.x, max.z), room = 6
  for (const a of [...isle.asLeft ?? []].map((day) => ({ day, at: isle.areas.find((q) => q.id === day.area.id)!.at })).sort((p, q) => p.at.x + p.at.z - q.at.x - q.at.z)) {
    const [x, y] = onSheet(shape)(a.at), left = Math.floor(x * across + (box.left - room) * scale), top = Math.floor(y * across - PRINT.high * scale)
    const own: Taken = { left: (left - x * across) / scale, top: (top - y * across) / scale, wide: box.right - box.left + 2 * room, high: box.foot + PRINT.high + room, scale }
    await printed(press, await areaScene(a.day, own.high * scale, press.ground, false), own, (bit, bx, by) => came(bit, left + bx, top + by))
  }
  const lines = farLinesScene(isle, 1 / scale)
  if (lines) await printed(press, lines, taken, came)
}

/** A little of what every sheet is made of, printed once and thrown away: the card makes its programs then, in the dark before he plays, and not in a frame of the night's (40 to 80 ms each on a loaded Mac, 2026-12-27). */
export async function warmed(press: Press): Promise<void> {
  const { min, max } = SITE_BOUNDS, middle = { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 }, at = slanted(middle)
  await printed(press, sampleScene(middle), { left: at.x - 8, top: at.z - 8, wide: 16, high: 16, scale: 1 }, () => {})
}
