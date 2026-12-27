/**
 * home/paper-map, 2026-12-22 (R240, R241): the printed map in the hands. It is a real sheet, folded four across and two
 * down, that opens as it comes up; it is drawn over the night's coarse picture on a canvas of its own at the window's own
 * pixels, so a line on it is as fine as it was printed. The night goes on behind it and nothing pauses.
 *
 * How it is read (R241): at arm's length it fills the lower part of the view and the mouse turns the head as ever. The wheel
 * brings it to the face a step at a time and lets it down again; the right button held brings it all the way and lets it
 * down when it is let go. While it is nearer than arm's length the mouse moves the eyes over the paper and not the head.
 * It comes up where the eyes last were on it, never where the player is: finding that is his.
 */
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, PerspectiveCamera, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer, type Texture } from 'three'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import { createHand, handFrame, sleeve } from '../../assets/looks/brochure/ownHands.ts'
import type { IslePaper, ParkPaper } from '../../contract/paper.ts'
import { drawIsleMarks, guessOnIsle, isleMarksKey, islandSheet } from './island.ts'
import type { FirstPersonView } from '../../contract/view.ts'
import { compiled } from '../../gfx/compiled.ts'
import { MAP_FACE } from '../../core/data/look.ts'
import { LESSON } from '../../core/data/mapNight.ts'
import { brochure, SHEET_SHAPE } from './brochure.ts'
import { drawGuess, drawLesson, drawMarks, guessOf, guessReach, marksKey, PEN_FACES, type Guess } from './ink.ts'
import { createPictures, drawAhead } from './pictures.ts'
import { loadFaces, onSheet, printSheet, scatter, SHEET, unitsOf, type SheetDrawing, type Printed, type SheetShape } from './sheet.ts'
import { CELL_WORLD_METRES as M, SITE } from '../../core/data/scale.ts'
import { SLANTED, slantedSheet } from './slantedSheet.ts'
import { dayPicture } from './dayPicture.ts'

/** An area's ground, metres. */
const GROUND = { width: SITE.width * M, height: SITE.height * M }

/** How the sheet is held. Lengths in shares of the window's height unless named otherwise. */
export const HOLD = {
  /**
   * At arm's length: as large as leaves the upper third of the view (R241), its width no more than so much of the window's and its height of the
   * window's, and how far its middle hangs under the window's. 2026-12-23: it was 0.635 of the width whatever the window's shape, and three
   * fresh players of four could not read its small names or its key.
   */
  far: { width: 0.72, tall: 0.665, under: 0.165, tilt: 0.2 },
  /** At the face: how much of a site cell's 24 m the window's height holds, in cells. A 720 pixel window shows 72 pixels a cell. [guess] */
  near: { cellsDown: 10 },
  /** One notch of the wheel, of the way from arm's length (0) to the face (1). */
  notch: 0.34,
  /** Seconds it takes to come up and open, to go down, and for the lean to cross most of the way it is asked. */
  seconds: { up: 0.62, down: 0.3, lean: 0.11, turn: 0.5 },
  /** Past this much of a lean the mouse is the eyes on the paper. */
  reads: 0.04,
  /** The sheet moves this many window pixels for one of the mouse. */
  pan: 1.25,
  /** How far a fold stands from flat, radians: opened, and shut as it comes up. */
  fold: { open: 0.075, near: 0.02, shut: 1.42 },
  /**
   * The light on it (R265): the night's own, cold, a little more of it where the eyes are, and a lamp's when one stands within `lampMetres`.
   * It is never lit as a screen is: at its brightest the paper gives back `most` of what it was printed at, at its least `least`, and
   * its lines keep their place in that, black on it. `atFace`, held close, where the eyes have only it. `colour`: how much of a print's colour is left on it wet.
   */
  light: { least: 0.34, most: 0.66, atFace: 0.74, lamp: 0.3, lampMetres: 11, colour: 0.62 },
  fov: 26,
} as const

/** What the night leaves of an ink on the paper, or of a hand: the light at `p` (window heights from the eyes' place) and the lamp's. */
const NIGHTLY = `
  uniform vec2 uView, uPool;
  uniform vec3 uLight;
  uniform vec3 uLamp;
  vec3 nightly(vec3 ink, float more) {
    vec2 p = gl_FragCoord.xy / uView.y - uPool;
    float pool = smoothstep(1.02, .1, length(p * vec2(.82, 1.)));
    ink = mix(vec3(dot(ink, vec3(.30, .59, .11))), ink, uLight.z);
    return ink * (mix(vec3(.86, 1.02, 1.08) * uLight.x, vec3(.97, 1., .98) * uLight.y, pool) * more + uLamp * (.4 + .6 * pool));
  }`

const VERTEX = `
  attribute vec2 at;
  uniform vec2 uSize;
  uniform float uFold, uWave, uTime;
  varying vec2 vAt;
  varying vec3 vNormal2;
  void main() {
    vAt = at;
    // Four panels across, bent like a screen: each fold stands toward the eye, then away.
    float wide = uSize.x / 4.;
    float i = min(floor(at.x / wide), 3.);
    float f = at.x - i * wide;
    float side = mod(i, 2.) < .5 ? 1. : -1.;
    float c = cos(uFold), s = sin(uFold);
    float z = side > 0. ? f * s : (wide - f) * s;
    float x = (at.x - uSize.x * .5) * c;
    float y = uSize.y * .5 - at.y;
    // And once down, the middle toward the eye.
    float t = uFold * .45;
    z -= abs(y) * sin(t);
    y *= cos(t);
    // It moves a little in the wind at arm's length.
    z += uWave * (sin(at.x * .011 + uTime * 1.7) + .6 * sin(at.y * .017 - uTime * 1.3 + at.x * .004));
    // A fold is a small round, not an edge.
    float bend = smoothstep(0., 5., min(f, wide - f));
    vNormal2 = normalize(vec3(-side * s * bend, sin(t) * clamp(y / 6., -1., 1.), 1.));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(x, y, z, 1.);
  }`

const FRAGMENT = `
  uniform sampler2D uSheet, uMarks, uGuess, uWet;
  uniform vec2 uSize;
  uniform vec4 uGuessAt;
  uniform float uSharp, uDim;
  varying vec2 vAt;
  varying vec3 vNormal2;
  ${NIGHTLY}
  // Ballpoint on a printed sheet: what is under a stroke shows a little through it, and the stroke stays blue on any print.
  vec3 inked(vec3 under, vec3 mark) {
    float laid = clamp((1. - mark.r) / .86, 0., 1.);
    return mix(under, mix(vec3(.10, .27, .93), under * vec3(.14, .34, 1.), .22), laid * .9);
  }
  float grain(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 uv = vec2(vAt.x / uSize.x, 1. - vAt.y / uSize.y);
    vec3 colour = texture2D(uSheet, uv, uSharp).rgb;
    colour = inked(colour, texture2D(uMarks, uv, -.5).rgb);
    vec2 g = (vAt - uGuessAt.xy) / uGuessAt.z;
    vec3 guess = texture2D(uGuess, vec2(g.x, -g.y) * .5 + .5).rgb;
    colour = inked(colour, mix(vec3(1.), guess, uGuessAt.w * step(max(abs(g.x), abs(g.y)), .995)));
    vec3 water = texture2D(uWet, uv).rgb;
    colour *= water;
    float relief = dot(normalize(vNormal2), normalize(vec3(-.5, .42, .8))) / .776;
    colour = nightly(colour, mix(1., relief, .85)) * uDim;
    // Rain has gone in at its edges and down its folds, and lies on it in drops that take the sky on one side.
    vec2 in2 = min(vAt, uSize - vAt);
    float fold = min(abs(mod(vAt.x + uSize.x * .125, uSize.x * .25) - uSize.x * .125), abs(vAt.y - uSize.y * .5));
    float ragged = 9. * grain(vAt / 23.) + 6. * grain(vAt.yx / 11.);
    colour *= 1. - .34 * smoothstep(26. + ragged, 4., min(in2.x, in2.y)) - .12 * smoothstep(9. + .5 * ragged, 1., fold);
    float drop = 1. - water.g;
    vec2 slope = vec2(dFdx(drop), dFdy(drop));
    colour += (vec3(.52, .70, .80) + uLamp) * min(.5, 3.2 * max(0., dot(slope, vec2(.62, -.78)))) * smoothstep(0., .02, drop);
    // Its edges are thumbed: never quite straight, and clear past them.
    float edge = min(in2.x, in2.y) - .5 - .9 * grain(vAt / 3.) * grain(vAt.yx / 7.);
    float corner = in2.x + in2.y - 4.5;
    float alpha = clamp(min(edge, corner * .7) / max(fwidth(vAt.x), .0001) + .5, 0., 1.);
    gl_FragColor = vec4(colour * alpha, alpha);
  }`

/** The player's own hands (ownhands/hand.ts), in the paper's own light and as wet. */
const HAND_VERTEX = `
  attribute vec4 paint;
  varying vec3 vPaint, vN;
  void main() { vPaint = paint.rgb; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
const HAND_FRAGMENT = `
  varying vec3 vPaint, vN;
  uniform float uDim;
  ${NIGHTLY}
  void main() {
    vec3 n = normalize(vN);
    float lit = dot(n, normalize(vec3(-.35, .6, .7)));
    vec3 colour = nightly(vPaint, .3 + .62 * max(0., lit)) * uDim;
    // Wet: the sky along what turns away, a lamp in the round of a knuckle.
    float side = 1. - max(0., n.z);
    colour += vec3(.52, .70, .80) * (.2 * side * side * (.3 + max(0., n.y)) + .07 * max(0., n.y));
    colour += uLamp * pow(max(0., dot(n, normalize(vec3(-.3, .7, .6)))), 14.) * .5;
    gl_FragColor = vec4(colour, 1.);
  }`

/** One sheet a park in a page's life: a night begun again does not print it again. */
const printedOnce = new WeakMap<ParkPaper, Promise<{ readonly canvas: HTMLCanvasElement; readonly printed: Printed; readonly drawing: SheetDrawing }>>()
const drawnAhead = new WeakMap<ParkPaper, ReturnType<typeof drawAhead>>()

const daysAhead = new WeakMap<ParkPaper, Promise<HTMLCanvasElement>>()
/** For the trial of 2026-12-27: `?paper=flat` in the address prints the plan he had till then. */
const flat = (): boolean => new URLSearchParams(location.search).get('paper') === 'flat'
/** Every sheet of a night is of one size. */
const shapeOfSheet = (): SheetShape => (flat() ? SHEET_SHAPE : SLANTED.shape)
/** The area as he left it, printed (R445). */
function dayOf(renderer: WebGLRenderer, paper: ParkPaper): Promise<HTMLCanvasElement> {
  let made = daysAhead.get(paper)
  if (made === undefined) daysAhead.set(paper, (made = dayPicture(renderer, paper.asLeft!, SLANTED.taken(Math.min(SHEET.pixels, renderer.capabilities.maxTextureSize)), GROUND, () => new Promise((done) => setTimeout(done)))))
  return made
}
/** Whatever takes long of a sheet that is wanted soon, begun ahead of it. */
export const aheadOf = (renderer: WebGLRenderer, paper: ParkPaper): Promise<unknown> => (paper.asLeft === undefined || flat() ? picturesFor(renderer, paper) : dayOf(renderer, paper))

/** The small pictures on a sheet, drawn one at a time between the page's frames: for a sheet that is wanted soon, asked for ahead of it. */
async function picturesFor(renderer: WebGLRenderer, paper: ParkPaper): Promise<Awaited<ReturnType<typeof drawAhead>>> {
  let pictures = drawnAhead.get(paper)
  if (pictures === undefined) {
    // A task of the page's between two pictures: the night's frames go on.
    const pause = (): Promise<void> => new Promise((done) => setTimeout(done))
    pictures = loadFaces([...brochure.faces, ...PEN_FACES]).then(() => drawAhead(renderer, (blank) => void printSheet(brochure, paper, blank, 64), pause))
    drawnAhead.set(paper, pictures)
  }
  return pictures
}

/** The sheet of `paper`, printed with the night's own graphics card (its pictures are the kit's models). */
export async function sheetOf(renderer: WebGLRenderer, paper: ParkPaper): Promise<{ readonly canvas: HTMLCanvasElement; readonly printed: Printed; readonly drawing: SheetDrawing }> {
  let made = printedOnce.get(paper)
  if (made === undefined) {
    const pixels = Math.min(SHEET.pixels, renderer.capabilities.maxTextureSize)
    made = paper.asLeft !== undefined && !flat() ? Promise.all([dayOf(renderer, paper), loadFaces([...brochure.faces, ...PEN_FACES])]).then(([day]) => { const drawing = slantedSheet(paper, day); return { ...printSheet(drawing, paper, createPictures(renderer), pixels), drawing } }) : picturesFor(renderer, paper).then((pictures) => ({ ...printSheet(brochure, paper, pictures, pixels), drawing: brochure }))
    printedOnce.set(paper, made)
  }
  return made
}

/** A sheet as it is printed: the area he is in, or on the back of it the island (R342). */
export interface MadeSheet { readonly canvas: HTMLCanvasElement; readonly printed: Printed; readonly drawing: SheetDrawing; readonly isle?: true }

const isles = new WeakMap<IslePaper, MadeSheet>()
/** The back of the paper, printed once a night. */
export async function isleOf(renderer: WebGLRenderer, isle: IslePaper): Promise<MadeSheet> {
  const known = isles.get(isle)
  if (known) return known
  await loadFaces([...brochure.faces, ...PEN_FACES])
  const drawing = islandSheet(isle), pixels = Math.min(SHEET.pixels * 0.75, renderer.capabilities.maxTextureSize)
  const pause = (): Promise<void> => new Promise((done) => setTimeout(done))
  // It is drawn in its own measure; what a sheet's drawing is told of a park is not asked.
  const none = { site: { width: 720, height: 480, cell: 24 } } as ParkPaper
  const pictures = await drawAhead(renderer, (blank) => void printSheet(drawing, none, blank, 64), pause)
  const made: MadeSheet = { ...printSheet(drawing, none, pictures, pixels), drawing, isle: true }
  isles.set(isle, made)
  return made
}

export interface HeldPaper {
  /** Draws the sheet as `view` holds it. Call once a frame, after the night is drawn or before: it has its own canvas. */
  frame(view: FirstPersonView, seconds: number): void
  /** How far it is brought to the face, 0 at arm's length to 1; for the look tools. */
  readonly lean: number
  dispose(): void
}

const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x))
const smooth = (x: number): number => {
  const t = clamp(x, 0, 1)
  return t * t * (3 - 2 * t)
}

/** What the paper is held by and drawn with, whatever is printed on it: a canvas over the night's, its programs, the hands. */
export interface PaperStand {
  readonly canvas: HTMLCanvasElement
  readonly renderer: WebGLRenderer
  readonly scene: Scene
  readonly camera: PerspectiveCamera
  readonly held: Group
  readonly grips: readonly Group[]
  readonly uniforms: Record<string, { value: unknown }>
  readonly pages: { readonly marks: CanvasRenderingContext2D; readonly guess: CanvasRenderingContext2D; readonly wet: CanvasRenderingContext2D }
  readonly textures: { readonly marks: Texture; readonly guess: Texture; readonly wet: Texture }
  print(sheet: HTMLCanvasElement): Texture
  fit(): void
  /** Its programs are made and have drawn once. */
  readonly ready: Promise<void>
  dispose(): void
}

/**
 * Made while the night's screen is, and drawn once with nothing on it: made with the sheet, it was whole only once that was printed, half a second after he took the control, and with programs the card
 * had never seen that frame stood 75 to 200 ms (far-faults 180, 2026-12-25).
 */
export function createPaperStand(night: HTMLCanvasElement, { width: W, height: H }: Pick<SheetShape, 'width' | 'height'> = shapeOfSheet()): PaperStand {
  const canvas = document.createElement('canvas')
  canvas.className = 'paper-map'
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;display:none'
  night.after(canvas)
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true })
  renderer.setClearColor(new Color(0), 0)
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

  const texture = (from: HTMLCanvasElement, mips: boolean): Texture => {
    const t = new CanvasTexture(from)
    t.colorSpace = NoColorSpace
    t.generateMipmaps = mips
    t.minFilter = mips ? LinearMipmapLinearFilter : LinearFilter
    t.magFilter = LinearFilter
    t.anisotropy = mips ? anisotropy : 1
    return t
  }
  const page = (w: number, h: number): CanvasRenderingContext2D => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, w, h)
    return ctx
  }
  const marks = page(2048, Math.round((2048 * H) / W))
  const guess = page(512, 512)
  const wet = page(1024, Math.round((1024 * H) / W))
  const blank = texture(page(4, 4).canvas, true)
  const textures = { marks: texture(marks.canvas, true), guess: texture(guess.canvas, true), wet: texture(wet.canvas, false) }
  const view = { value: new Vector2(1, 1) }, pool = { value: new Vector2(0.9, 0.5) }, dim = { value: 1 }
  const light = { value: new Vector3(HOLD.light.least, HOLD.light.most, HOLD.light.colour) }, lamp = { value: new Vector3() }
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    premultipliedAlpha: true,
    uniforms: {
      uSheet: { value: blank }, uMarks: { value: textures.marks }, uGuess: { value: textures.guess }, uWet: { value: textures.wet },
      uSize: { value: new Vector2(W, H) }, uView: view, uPool: pool, uGuessAt: { value: [0, 0, 1, 0] },
      uFold: { value: 0 }, uWave: { value: 0 }, uTime: { value: 0 }, uLight: light, uLamp: lamp, uSharp: { value: -0.7 }, uDim: dim,
    },
  })
  const sheet = new Mesh(gridOf(W, H), material)
  sheet.frustumCulled = false
  const held = new Group()
  held.add(sheet)
  const handInk = new ShaderMaterial({ vertexShader: HAND_VERTEX, fragmentShader: HAND_FRAGMENT, uniforms: { uView: view, uPool: pool, uLight: light, uLamp: lamp, uDim: dim } })
  const grips = [-1, 1].map((side) => {
    const grip = gripOf(side as 1 | -1)
    grip.traverse((o) => {
      if (o instanceof Mesh) [o.material, o.frustumCulled] = [handInk, false]
    })
    held.add(grip)
    return grip
  })
  const scene = new Scene()
  scene.add(held)
  const camera = new PerspectiveCamera(HOLD.fov, 1, 10, 20000)
  let size = '', gone = false
  const fit = (): void => {
    const ratio = Math.min(window.devicePixelRatio, 2)
    const now = `${window.innerWidth}x${window.innerHeight}@${ratio}`
    if (now === size) return
    size = now
    renderer.setPixelRatio(ratio)
    renderer.setSize(window.innerWidth, window.innerHeight, false)
    view.value.set(window.innerWidth * ratio, window.innerHeight * ratio)
    camera.aspect = window.innerWidth / window.innerHeight
    // One of the scene's units is one of the window's pixels where the sheet lies.
    camera.position.set(0, 0, window.innerHeight / 2 / Math.tan((HOLD.fov * Math.PI) / 360))
    camera.updateProjectionMatrix()
  }
  fit()
  return {
    canvas, renderer, scene, camera, held, grips, textures, fit,
    uniforms: material.uniforms,
    pages: { marks, guess, wet },
    print: (from) => texture(from, true),
    ready: compiled(renderer, scene, camera).then(() => { if (!gone) renderer.render(scene, camera) }),
    dispose() {
      gone = true
      for (const t of [blank, textures.marks, textures.guess, textures.wet]) t.dispose()
      sheet.geometry.dispose()
      for (const g of grips) g.traverse((o) => void (o instanceof Mesh && o.geometry.dispose()))
      material.dispose()
      handInk.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}

/** `sheets`: what is on the board, the one on top first; the wheel, turned toward him at arm's length, turns it over (R342). The stand is the paper's from here on. */
export function createHeldPaper(night: HTMLCanvasElement, stand: PaperStand, sheets: readonly [MadeSheet, ...MadeSheet[]]): HeldPaper {
  const { shape } = sheets[0].drawing
  let made: MadeSheet = sheets[0]
  const [W, H] = [shape.width, shape.height]
  const { canvas, renderer, scene, camera, held, grips, fit, uniforms: u, pages: { marks, guess, wet }, textures: { marks: marksTexture, guess: guessTexture, wet: wetTexture } } = stand
  const prints = sheets.map((s) => stand.print(s.canvas))
  u.uSheet!.value = prints[0]
  const pool = u.uPool!.value as Vector2, dim = u.uDim as { value: number }, light = u.uLight as { value: Vector3 }, lamp = u.uLamp as { value: Vector3 }

  // ---------------------------------------------------------------- what the player does with it

  let up = false
  let step = 0
  let pressed = false
  /** The point of the sheet the eyes are on when it is at the face, sheet units. */
  const eyes = { x: shape.map.x + shape.map.w / 2, y: shape.map.y + shape.map.h / 2 }
  const at = { ...eyes }
  let lean = 0
  let dragging = false
  /** How far the wheel has gone toward turning it over, and how far it is over, 0 to 1. */
  let over = 0
  let turning: number | null = null
  const wanted = (): number => (pressed ? 1 : step)
  const leaned = (): number => Math.max(wanted(), lean)
  const locked = (): boolean => document.pointerLockElement === night
  const onWheel = (e: WheelEvent): void => {
    if (!up) return
    // The map in the hands has the wheel and the other button, whatever they are to a gun.
    e.preventDefault()
    e.stopImmediatePropagation()
    // A mouse's notch is one step; a trackpad's small moves add up to it.
    const by = clamp(-e.deltaY / (e.deltaMode === 1 ? 3 : 100), -1, 1)
    // At arm's length already, one notch more turns the sheet over.
    if (sheets.length > 1 && by < 0 && step === 0 && !pressed) {
      over += -by
      if (over >= 0.9 && turning === null) [turning, over] = [0, 0]
      return
    }
    over = 0
    step = clamp(step + by * HOLD.notch, 0, 1)
    if (step < 0.05) step = 0
    if (step > 0.95) step = 1
  }
  const onDown = (e: MouseEvent): void => {
    if (e.button === 0) dragging = e.target === night
    if (e.button !== 2 || !up) return
    pressed = true
    e.stopImmediatePropagation()
  }
  const onUp = (e: MouseEvent): void => {
    if (e.button === 0) dragging = false
    if (e.button === 2) pressed = false
  }
  // Before the night's own listener (tech/input.ts bindInput, on the same window): what moves the eyes over the paper does
  // not also turn the head.
  const onMove = (e: MouseEvent): void => {
    if (!up || wanted() < HOLD.reads || !(locked() || dragging)) return
    e.stopImmediatePropagation()
    const zoom = zoomAt(Math.max(lean, 0.5))
    const from = onPaper(eyes, leaned())
    Object.assign(eyes, onPaper({ x: from.x + (e.movementX * HOLD.pan) / zoom, y: from.y + (e.movementY * HOLD.pan) / zoom }, leaned()))
  }
  const away = (): void => void (pressed = false)
  // The other button is the map's while it is up, not the page's own menu.
  const onMenu = (e: Event): void => {
    if (up || pressed) e.preventDefault()
  }
  // For the look tools (tools/paper/inhand.ts): the sheet brought to the face at once with the eyes on a site cell, or let
  // down (null); play never calls it.
  ;(window as unknown as { __paperLook?: unknown }).__paperLook = (cell: { x: number; y: number; lean?: number } | null): void => {
    step = lean = cell === null ? 0 : (cell.lean ?? 1)
    if (cell === null) return
    const [x, y] = onSheet(shape, GROUND)({ x: cell.x * M, z: cell.y * M })
    Object.assign(eyes, { x, y })
    Object.assign(at, onPaper(eyes, leaned()))
  }
  window.addEventListener('wheel', onWheel, { passive: false, capture: true })
  window.addEventListener('mousedown', onDown, true)
  window.addEventListener('mouseup', onUp, true)
  window.addEventListener('mousemove', onMove, true)
  window.addEventListener('contextmenu', onMenu, true)
  window.addEventListener('blur', away)

  const farZoom = (): number => Math.min((HOLD.far.width * window.innerWidth) / W, (HOLD.far.tall * window.innerHeight) / H)
  const nearZoom = (): number => (window.innerHeight / HOLD.near.cellsDown) / (unitsOf(shape, GROUND) * M)
  /** Window pixels to a sheet unit at a lean: even steps in size look even. */
  const zoomAt = (l: number): number => farZoom() * (nearZoom() / farZoom()) ** l
  /** A point of the sheet as near `p` as the eyes go at a lean: the paper's edge never comes far into the window. */
  const onPaper = (p: { readonly x: number; readonly y: number }, l: number): { x: number; y: number } => {
    const z = zoomAt(l)
    const [hx, hy] = [Math.max(0, W / 2 - window.innerWidth / (2 * z) + 26), Math.max(0, H / 2 - window.innerHeight / (2 * z) + 26)]
    return { x: clamp(p.x, W / 2 - hx, W / 2 + hx), y: clamp(p.y, H / 2 - hy, H / 2 + hy) }
  }

  // ---------------------------------------------------------------- what is on it

  let marked = ''
  let guessed = ''
  /** Where the first look found him: the lesson's few words are written there while it lasts. */
  let taught: Guess | null = null
  let guessNow: Guess | null = null
  const ink = (view: FirstPersonView): void => {
    const map = view.hud.map
    const night2 = map?.way
    if (!map || !night2) return
    if (made.isle === true) {
      penned(night2.isle === undefined ? null : guessOnIsle(night2.isle))
      if (night2.isle === undefined || marked === isleMarksKey(night2.isle)) return
      marked = isleMarksKey(night2.isle)
      const units = marks.canvas.width / W
      marks.setTransform(units, 0, 0, units, 0, 0)
      drawIsleMarks(marks, night2.isle)
      marksTexture.needsUpdate = true
      return
    }
    guessNow = guessOf(shape, map)
    taught = night2.lesson ? (taught ?? guessNow) : null
    const key = marksKey(night2) + (taught === null ? '' : 'lesson')
    if (key !== marked) {
      marked = key
      const units = marks.canvas.width / W
      marks.setTransform(units, 0, 0, units, 0, 0)
      const names = drawMarks(marks, shape, made.printed, night2)
      if (taught !== null) drawLesson(marks, shape, { ...made.printed, words: [...made.printed.words, ...names.map((box) => ({ text: '', of: 'pen', box }))] }, taught, LESSON.margin)
      marksTexture.needsUpdate = true
    }
    penned(guessNow)
  }
  /** The pen's guess where it stands now, drawn again when its shape has changed; none. */
  const penned = (g: Guess | null): void => {
    if (g === null) { u.uGuessAt!.value = [0, 0, 1, 0]; return }
    const now = `${g.r.toFixed(1)},${g.facing.toFixed(2)},${g.half.toFixed(2)},${g.says ?? ""}`
    if (now !== guessed) {
      guessed = now
      drawGuess(guess, guess.canvas.width, g)
      guessTexture.needsUpdate = true
    }
    u.uGuessAt!.value = [g.x, g.y, guessReach(g), 1]
  }

  // Rain: a drop darkens the paper where it lands; the sheet keeps the last few dozen.
  const chance = scatter(Math.round(W + made.printed.words.length * 97))
  const drops: { x: number; y: number; r: number }[] = []
  let due = 0.4
  const rain = (seconds: number): void => {
    due -= seconds
    if (due > 0) return
    due = 0.25 + chance() * 0.9
    const k = wet.canvas.width / W
    drops.push({ x: chance() * W * k, y: chance() * H * k, r: (1.6 + chance() * chance() * 6) * k })
    if (drops.length > 46) drops.shift()
    wet.setTransform(1, 0, 0, 1, 0, 0)
    wet.fillStyle = '#fff'
    wet.fillRect(0, 0, wet.canvas.width, wet.canvas.height)
    for (const [i, d] of drops.entries()) {
      // The oldest have all but dried.
      const strength = Math.min(1, (i + 6) / 24)
      wet.beginPath()
      wet.ellipse(d.x, d.y, d.r, d.r * 0.9, i, 0, Math.PI * 2)
      wet.fillStyle = `rgba(92,102,102,${(0.4 * strength).toFixed(3)})`
      wet.fill()
      wet.strokeStyle = `rgba(84,90,90,${(0.24 * strength).toFixed(3)})`
      wet.lineWidth = 1
      wet.stroke()
    }
    wetTexture.needsUpdate = true
  }

  // ---------------------------------------------------------------- how it hangs

  let raised = 0
  let hung = 0
  let time = 0
  let gone = false

  // Its big pictures go to the graphics card before he first asks for it, or the frame in which it comes up waits for them: each in a frame of its own.
  void (async () => {
    for (const p of prints) {
      await new Promise((done) => requestAnimationFrame(done))
      if (!gone) renderer.initTexture(p)
    }
  })()

  return {
    get lean() {
      return lean
    },
    frame(view, seconds) {
      const e = view.entities.find((x) => x.key === 'held:map')
      const scene2 = view.way?.scene != null
      up = !scene2 && e !== undefined && e.at.y >= MAP_FACE.way.lift - 1e-6
      const down = !scene2 && e !== undefined && !up
      if (!up) step = 0
      if (!up) pressed = false
      raised = clamp(raised + (up || down ? seconds / HOLD.seconds.up : -seconds / HOLD.seconds.down), 0, 1)
      hung = clamp(hung + (down ? seconds / 0.25 : -seconds / 0.35), 0, 1)
      if (raised <= 0) {
        canvas.style.display = 'none'
        lean = 0
        return
      }
      fit()
      time += seconds
      lean += (wanted() - lean) * (1 - Math.exp(-seconds / HOLD.seconds.lean))
      if (Math.abs(wanted() - lean) < 0.004) lean = wanted()
      // Let down, the sheet shows its middle; the place his eyes were on is kept for the next time it comes to his face.
      const to = onPaper(eyes, leaned())
      const follow = 1 - Math.exp(-seconds / 0.045)
      at.x += (to.x - at.x) * follow
      at.y += (to.y - at.y) * follow
      const there = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) < 0.05
      if (there) Object.assign(at, to)

      const zoom = zoomAt(lean)
      const near = smooth(lean / 0.75)
      // It comes up over the edge of the view as it opens, and goes down shut.
      const rise = 1 - (1 - raised) ** 3
      const open = smooth((raised - 0.12) / 0.88)
      const sway = 1 - near
      const vh = window.innerHeight
      const farY = -vh * (HOLD.far.under + (1 - rise) * 0.95 + hung * 0.6)
      const x = near * (W / 2 - at.x) * zoom + sway * Math.sin(time * 0.9) * 2.2
      const y = farY * (1 - near) + near * (at.y - H / 2) * zoom + sway * Math.sin(time * 1.35) * 1.8
      // At the face, and still, it lies on whole pixels.
      const still = lean === 1 && there
      held.position.set(still ? Math.round(x) : x, still ? Math.round(y) : y, 0)
      // Turned over in the hands: it narrows to its edge, and it is the other side that opens.
      if (turning !== null) {
        const was = turning
        turning = Math.min(1, turning + seconds / HOLD.seconds.turn)
        if (was < 0.5 && turning >= 0.5) {
          made = sheets[(sheets.indexOf(made) + 1) % sheets.length]!
          u.uSheet!.value = prints[sheets.indexOf(made)]
          marked = guessed = ''
          ink(view)
        }
        if (turning === 1) turning = null
      }
      const wide = turning === null ? 1 : Math.max(0.03, Math.abs(Math.cos(Math.PI * smooth(turning))))
      held.scale.set(zoom * wide, zoom, zoom)
      held.rotation.set(-(HOLD.far.tilt + hung * 0.75) * (1 - near), 0, sway * 0.006 * Math.sin(time * 0.6))
      u.uFold!.value = HOLD.fold.shut + (HOLD.fold.open + (HOLD.fold.near - HOLD.fold.open) * near - HOLD.fold.shut) * open
      u.uWave!.value = 1.5 * sway * open
      u.uTime!.value = time
      u.uSharp!.value = -0.75 + 0.55 * near
      dim.value = 0.985 + 0.015 * Math.sin(time * 11.3) * Math.sin(time * 3.7)
      light.value.y = HOLD.light.most + (HOLD.light.atFace - HOLD.light.most) * near
      pool.set((window.innerWidth / vh) * 0.5 + 0.02 * Math.sin(time * 0.8), 0.5 - 0.1 * (1 - near) + 0.015 * Math.sin(time * 1.1))
      // The hands keep to its edges, and slide back off the corners as it comes to the face.
      const reach = (W / 2) * Math.cos(u.uFold!.value as number)
      grips.forEach((g, i) => {
        const side = i === 0 ? -1 : 1
        g.position.set(side * (reach + near * 34), -H * 0.2 - near * 40, 0)
        g.rotation.set(0, 0, side * 0.03)
      })

      // The nearest lamp still lit, as far as its light goes.
      const eye = view.camera.at
      let nearest = Infinity
      for (const l of view.lamps) if (l.on) nearest = Math.min(nearest, Math.hypot(l.at.x - eye.x, l.at.z - eye.z))
      const lit = HOLD.light.lamp * clamp(1 - nearest / HOLD.light.lampMetres, 0, 1) ** 1.5
      lamp.value.set(1, 0.7, 0.4).multiplyScalar(lit)

      ink(view)
      if (view.rain && view.room?.below !== true) rain(seconds)
      canvas.style.display = 'block'
      renderer.render(scene, camera)
    },
    dispose() {
      window.removeEventListener('wheel', onWheel, true)
      window.removeEventListener('mousedown', onDown, true)
      window.removeEventListener('mouseup', onUp, true)
      window.removeEventListener('mousemove', onMove, true)
      window.removeEventListener('contextmenu', onMenu, true)
      window.removeEventListener('blur', away)
      gone = true
      for (const t of prints) t.dispose()
      stand.dispose()
    },
  }
}

/** The sheet as a grid fine enough to bend at its folds: points in the sheet's own units. */
function gridOf(W: number, H: number): BufferGeometry {
  const [cols, rows] = [32, 12]
  const at = new Float32Array((cols + 1) * (rows + 1) * 2)
  const index: number[] = []
  for (let r = 0; r <= rows; r++)
    for (let c = 0; c <= cols; c++) {
      const i = r * (cols + 1) + c
      at[2 * i] = (c / cols) * W
      at[2 * i + 1] = (r / rows) * H
      if (r < rows && c < cols) index.push(i, i + cols + 1, i + 1, i + 1, i + cols + 1, i + cols + 2)
    }
  const g = new BufferGeometry()
  g.setAttribute('at', new BufferAttribute(at, 2))
  // three wants a position; the shader places every point itself.
  g.setAttribute('position', new BufferAttribute(new Float32Array((at.length / 2) * 3), 3))
  g.setIndex(index)
  return g
}

/** Sheet units to a metre of the kit's hands: the sheet is a metre less a hand across. */
const HAND = 1180

/**
 * One of the player's own hands with the sheet's edge in it (the edge at x 0, the paper on its inner side at z 0): the fingers flat behind
 * the paper, the thumb over its front, the coat's cuff coming up from below.
 */
function gripOf(side: 1 | -1): Group {
  const press = lookStock('breach')
  const { mesh, write } = createHand(press, side)
  write({ index: [0.12, -0.1, 0.04, 0.02], middle: [0.02, -0.1, 0.04, 0.02], ring: [-0.08, -0.08, 0.05, 0.02], little: [-0.2, -0.04, 0.08, 0.04], thumb: [0.62, 0.86, 0.3, 0.12] })
  const wrist = new Vector3(side * 0.062, -0.03, -0.026)
  const along = new Vector3(-side * 0.93, 0.36, 0)
  const grip = new Group()
  mesh.applyMatrix4(handFrame(wrist, along, new Vector3(-side * 0.12, 0, 1)))
  const cuff = sleeve(press)
  cuff.applyMatrix4(handFrame(wrist, new Vector3(side * 0.5, -0.86, -0.06), new Vector3(0, 0, 1)))
  grip.add(mesh, cuff)
  grip.scale.setScalar(HAND)
  return grip
}
