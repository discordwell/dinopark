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
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, PerspectiveCamera, Scene, ShaderMaterial, Vector2, WebGLRenderer, type Texture } from 'three'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import { Cut, flesh, red, thumb } from '../../assets/looks/brochure/kit.ts'
import type { ParkPaper } from '../../contract/paper.ts'
import type { FirstPersonView } from '../../contract/view.ts'
import { MAP_FACE } from '../../core/data/look.ts'
import { LESSON } from '../../core/data/mapNight.ts'
import { brochure } from './brochure.ts'
import { drawGuess, drawLesson, drawMarks, guessOf, guessReach, marksKey, PEN_FACES, type Guess } from './ink.ts'
import { drawAhead } from './pictures.ts'
import { loadFaces, printSheet, scatter, SHEET, type SheetDrawing, type Printed } from './sheet.ts'

/** How the sheet is held. Lengths in shares of the window's height unless named otherwise. */
export const HOLD = {
  /** At arm's length the sheet's width as a share of the window's, and how far its middle hangs under the window's. [guess] */
  far: { width: 0.635, under: 0.165, tilt: 0.2 },
  /** At the face: how much of a site cell's 24 m the window's height holds, in cells. A 720 pixel window shows 72 pixels a cell. [guess] */
  near: { cellsDown: 10 },
  /** One notch of the wheel, of the way from arm's length (0) to the face (1). */
  notch: 0.34,
  /** Seconds it takes to come up and open, to go down, and for the lean to cross most of the way it is asked. */
  seconds: { up: 0.62, down: 0.3, lean: 0.11 },
  /** Past this much of a lean the mouse is the eyes on the paper. */
  reads: 0.04,
  /** The sheet moves this many window pixels for one of the mouse. */
  pan: 1.25,
  /** How far a fold stands from flat, radians: opened, and shut as it comes up. */
  fold: { open: 0.075, near: 0.02, shut: 1.42 },
  /** The torch on it: its least light at the window's edges, and the warmth of its middle. */
  light: { least: 0.52 },
  fov: 26,
} as const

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
  uniform vec2 uSize, uView, uPool;
  uniform vec4 uGuessAt;
  uniform float uLeast, uSharp, uDim;
  varying vec2 vAt;
  varying vec3 vNormal2;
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
    colour *= texture2D(uWet, uv).rgb;
    // The torch: a warm pool a little over the paper's middle, the night's own blue at its edges, never less than uLeast.
    vec2 p = gl_FragCoord.xy / uView.y - uPool;
    float pool = smoothstep(1.02, .1, length(p * vec2(.82, 1.)));
    vec3 light = mix(vec3(.80, .92, 1.06) * uLeast, vec3(1.02, .965, .85), pool);
    float relief = dot(normalize(vNormal2), normalize(vec3(-.5, .42, .8))) / .776;
    colour *= light * mix(1., relief, .85) * uDim;
    // Its edges are thumbed: never quite straight, and clear past them.
    vec2 in2 = min(vAt, uSize - vAt);
    float edge = min(in2.x, in2.y) - .5 - .9 * grain(vAt / 3.) * grain(vAt.yx / 7.);
    float corner = in2.x + in2.y - 4.5;
    float alpha = clamp(min(edge, corner * .7) / max(fwidth(vAt.x), .0001) + .5, 0., 1.);
    gl_FragColor = vec4(colour * alpha, alpha);
  }`

/** Any hand the kit cuts, lit by the same torch, in the paper's own light. */
const HAND_VERTEX = `
  attribute vec4 paint;
  varying vec3 vPaint, vN;
  void main() { vPaint = paint.rgb; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
const HAND_FRAGMENT = `
  varying vec3 vPaint, vN;
  uniform vec2 uView, uPool;
  uniform float uLeast, uDim;
  void main() {
    vec2 p = gl_FragCoord.xy / uView.y - uPool;
    float pool = smoothstep(1.02, .1, length(p * vec2(.82, 1.)));
    float lit = dot(normalize(vN), normalize(vec3(-.35, .5, .8)));
    // Three flat tones, as the kit prints a body.
    float tone = lit > .62 ? 1. : lit > .2 ? .74 : .46;
    vec3 light = mix(vec3(.62, .76, .95) * uLeast, vec3(1., .93, .8), pool * .85);
    gl_FragColor = vec4(vPaint * tone * light * uDim * .92, 1.);
  }`

/** One sheet a park in a page's life: a night begun again does not print it again. */
const printedOnce = new WeakMap<ParkPaper, { readonly canvas: HTMLCanvasElement; readonly printed: Printed; readonly drawing: SheetDrawing }>()

/** The sheet of `paper`, printed with the night's own graphics card (its pictures are the kit's models). */
export async function sheetOf(renderer: WebGLRenderer, paper: ParkPaper): Promise<{ readonly canvas: HTMLCanvasElement; readonly printed: Printed; readonly drawing: SheetDrawing }> {
  const known = printedOnce.get(paper)
  if (known) return known
  await loadFaces([...brochure.faces, ...PEN_FACES])
  const pixels = Math.min(SHEET.pixels, renderer.capabilities.maxTextureSize)
  // A task of the page's between two pictures: the night's frames go on.
  const pause = (): Promise<void> => new Promise((done) => setTimeout(done))
  const pictures = await drawAhead(renderer, (blank) => void printSheet(brochure, paper, blank, 64), pause)
  const made = { ...printSheet(brochure, paper, pictures, pixels), drawing: brochure }
  printedOnce.set(paper, made)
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

export function createHeldPaper(night: HTMLCanvasElement, made: { readonly canvas: HTMLCanvasElement; readonly printed: Printed; readonly drawing: SheetDrawing }): HeldPaper {
  const { shape } = made.drawing
  const [W, H] = [shape.width, shape.height]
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
  const [sheetTexture, marksTexture, guessTexture, wetTexture] = [texture(made.canvas, true), texture(marks.canvas, true), texture(guess.canvas, true), texture(wet.canvas, false)]
  const view2 = new Vector2(1, 1)
  const pool = new Vector2(0.9, 0.5)
  const dim = { value: 1 }
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    premultipliedAlpha: true,
    uniforms: {
      uSheet: { value: sheetTexture }, uMarks: { value: marksTexture }, uGuess: { value: guessTexture }, uWet: { value: wetTexture },
      uSize: { value: new Vector2(W, H) }, uView: { value: view2 }, uPool: { value: pool }, uGuessAt: { value: [0, 0, 1, 0] },
      uFold: { value: 0 }, uWave: { value: 0 }, uTime: { value: 0 }, uLeast: { value: HOLD.light.least }, uSharp: { value: -0.7 }, uDim: dim,
    },
  })
  const u = material.uniforms as Record<string, { value: unknown }>
  const sheet = new Mesh(gridOf(W, H), material)
  sheet.frustumCulled = false
  const held = new Group()
  held.add(sheet)
  const handInk = new ShaderMaterial({ vertexShader: HAND_VERTEX, fragmentShader: HAND_FRAGMENT, uniforms: { uView: { value: view2 }, uPool: { value: pool }, uLeast: { value: HOLD.light.least }, uDim: dim } })
  const grips = [-1, 1].map((side) => {
    const m = new Mesh(gripOf(side), handInk)
    m.frustumCulled = false
    held.add(m)
    return m
  })
  const scene = new Scene()
  scene.add(held)
  const camera = new PerspectiveCamera(HOLD.fov, 1, 10, 20000)

  // ---------------------------------------------------------------- what the player does with it

  let up = false
  let step = 0
  let pressed = false
  /** The point of the sheet the eyes are on when it is at the face, sheet units. */
  const eyes = { x: shape.map.x + shape.map.w / 2, y: shape.map.y + shape.map.h / 2 }
  const at = { ...eyes }
  let lean = 0
  let dragging = false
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
    Object.assign(eyes, { x: shape.map.x + (cell.x * shape.map.w) / 30, y: shape.map.y + (cell.y * shape.map.h) / 20 })
    Object.assign(at, onPaper(eyes, leaned()))
  }
  window.addEventListener('wheel', onWheel, { passive: false, capture: true })
  window.addEventListener('mousedown', onDown, true)
  window.addEventListener('mouseup', onUp, true)
  window.addEventListener('mousemove', onMove, true)
  window.addEventListener('contextmenu', onMenu, true)
  window.addEventListener('blur', away)

  const farZoom = (): number => (HOLD.far.width * Math.min(window.innerWidth, window.innerHeight * 1.78)) / W
  const nearZoom = (): number => (window.innerHeight / HOLD.near.cellsDown) / (shape.map.w / 30)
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
    guessNow = guessOf(shape, map)
    taught = night2.lesson ? (taught ?? guessNow) : null
    const key = marksKey(night2) + (taught === null ? '' : 'lesson')
    if (key !== marked) {
      marked = key
      const units = marks.canvas.width / W
      marks.setTransform(units, 0, 0, units, 0, 0)
      drawMarks(marks, shape, made.printed, night2)
      if (taught !== null) drawLesson(marks, shape, made.printed, taught, LESSON.margin)
      marksTexture.needsUpdate = true
    }
    if (guessNow) {
      const g = guessNow
      const now = `${g.r.toFixed(1)},${g.facing.toFixed(2)},${g.half.toFixed(2)}`
      if (now !== guessed) {
        guessed = now
        drawGuess(guess, guess.canvas.width, g)
        guessTexture.needsUpdate = true
      }
      u.uGuessAt!.value = [g.x, g.y, guessReach(g), 1]
    } else u.uGuessAt!.value = [0, 0, 1, 0]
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
      wet.fillStyle = `rgba(150,132,104,${(0.17 * strength).toFixed(3)})`
      wet.fill()
      wet.strokeStyle = `rgba(120,98,66,${(0.18 * strength).toFixed(3)})`
      wet.lineWidth = 1
      wet.stroke()
    }
    wetTexture.needsUpdate = true
  }

  // ---------------------------------------------------------------- how it hangs

  let raised = 0
  let hung = 0
  let time = 0
  let size = ''
  const fit = (): void => {
    const ratio = Math.min(window.devicePixelRatio, 2)
    const now = `${window.innerWidth}x${window.innerHeight}@${ratio}`
    if (now === size) return
    size = now
    renderer.setPixelRatio(ratio)
    renderer.setSize(window.innerWidth, window.innerHeight, false)
    view2.set(window.innerWidth * ratio, window.innerHeight * ratio)
    camera.aspect = window.innerWidth / window.innerHeight
    // One of the scene's units is one of the window's pixels where the sheet lies.
    camera.position.set(0, 0, window.innerHeight / 2 / Math.tan((HOLD.fov * Math.PI) / 360))
    camera.updateProjectionMatrix()
  }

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
      held.scale.setScalar(zoom)
      held.rotation.set(-(HOLD.far.tilt + hung * 0.75) * (1 - near), 0, sway * 0.006 * Math.sin(time * 0.6))
      u.uFold!.value = HOLD.fold.shut + (HOLD.fold.open + (HOLD.fold.near - HOLD.fold.open) * near - HOLD.fold.shut) * open
      u.uWave!.value = 1.5 * sway * open
      u.uTime!.value = time
      u.uSharp!.value = -0.75 + 0.55 * near
      dim.value = 0.985 + 0.015 * Math.sin(time * 11.3) * Math.sin(time * 3.7)
      pool.set((window.innerWidth / vh) * 0.5 + 0.02 * Math.sin(time * 0.8), 0.5 - 0.1 * (1 - near) + 0.015 * Math.sin(time * 1.1))
      // The hands keep to its edges, and slide back off the corners as it comes to the face.
      const reach = (W / 2) * Math.cos(u.uFold!.value as number)
      grips.forEach((g, i) => {
        const side = i === 0 ? -1 : 1
        g.position.set(side * (reach - 10 + near * 34), -H * 0.23 - near * 40, 6)
        g.rotation.set(0.12, side * -0.16, side * 0.05)
      })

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
      for (const t of [sheetTexture, marksTexture, guessTexture, wetTexture]) t.dispose()
      sheet.geometry.dispose()
      for (const g of grips) g.geometry.dispose()
      material.dispose()
      handInk.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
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

/** One of the player's hands on the sheet's edge, the kit's own cut (fp.map's grip): the forearm, its cuff, and the thumb over the paper. */
function gripOf(side: number): BufferGeometry {
  const m = new Cut(lookStock('builder'))
  m.lathe(
    flesh,
    [
      [-0.34, 0.034, 0.033, side * 0.012, 0],
      [-0.21, 0.031, 0.03, side * 0.009, 0],
      [-0.121, 0.033, 0.031, side * 0.008, 0],
      [-0.07, 0.03, 0.031, side * 0.006, -0.002],
      [-0.03, 0.02, 0.021, side * 0.002, 0.004],
    ],
    8,
  )
  m.post(red, side * 0.01, -0.215, 0, 0.036, 0.02, 0.036, 8)
  m.at([side * -0.012, 0.004, 0.012], -side * 0.18, () => thumb(m, side), 1, side * 0.43)
  const geometry = m.finish(false).geometry.toNonIndexed()
  geometry.scale(HAND, HAND, HAND)
  geometry.computeVertexNormals()
  return geometry
}

