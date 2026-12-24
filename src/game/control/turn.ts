/**
 * The turn of the chair (R248). The owner, 2026-12-19: "your view fuzzing and zomming out, indicating that your main
 * interface was a monitor, then your viewpoint moves to the side (you're moving your chair to another terminal) and then
 * zooms into the RTS control screen", and back the same way when it is over; it "acts as slight foreshadowning that you
 * are, in fact, a person."
 *
 * The room is one room, in metres: the builder's monitor stands on a side desk against the wall with the way in (a steel
 * door ajar, a jacket on its hook, a mug by the keyboard); the control screen stands on the console across from it, which
 * is where the player will find themselves standing (src/core/data/opening.ts OPENING_PLAN: the console ahead, the tunnel
 * behind). The two pictures are the page's own elements, laid on the two glasses by the same lens as the room, so each is
 * the very screen that is played, and nothing jumps when the glass fills the view.
 */
import { COMFORT } from '../../core/view/comfort.ts'
import { AmbientLight, BoxGeometry, BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Fog, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, PlaneGeometry, PointLight, Quaternion, Scene, SphereGeometry, SpotLight, TorusGeometry, Vector2, Vector3, type Material, type WebGLRenderer } from 'three'
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js'
import { compiled } from '../../gfx/compiled.ts'

/** Two seconds, his "cutscene" kept short: it is seen every time. */
export const TURN_SECONDS = 2
/** When each part of it begins and ends, in seconds of the two: the picture fuzzes, draws back, the chair turns, the other glass comes up. */
export const BEATS = { fuzz: [0, 0.34], back: [0.3, 0.92], round: [0.78, 1.52], into: [1.42, 2] } as const

const ease = (t: number, [a, b]: readonly [number, number]): number => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k) }

const FOV = 52
/** Which way round the room the way in is, from its middle (radians from +z). */
const DOOR = Math.PI - 0.6
/** The two glasses: middle, the way each faces (radians from facing +z), its height in metres. */
const EYE = 1.2
const BUILDER = { x: 0, y: EYE, z: -0.95, turn: 0, tall: 0.52 }
const CONTROL = { x: 1.42, y: EYE + 0.06, z: 1.72, turn: Math.PI + 0.52, tall: 0.74 }

export interface Turn {
  /** Draws the room at `t` seconds of the turn (backwards when `back`), under the two glasses. */
  draw(renderer: WebGLRenderer, t: number, back: boolean): void
  /** Draws it from the chair before the builder's monitor, `back` from it: 0 with its glass filling the view, 1 sat back; `seconds` for what never keeps still. */
  sit(renderer: WebGLRenderer, back: number, seconds: number): void
  fit(width: number, height: number): void
  dispose(): void
}

const lambert = (colour: number, more: object = {}): MeshLambertMaterial => new MeshLambertMaterial({ color: colour, flatShading: true, ...more })
const glow = (colour: number): MeshBasicMaterial => new MeshBasicMaterial({ color: colour, fog: false })

function box(into: Group, m: Material, x: number, y: number, z: number, w: number, h: number, d: number, turn = 0): Mesh {
  const mesh = new Mesh(new BoxGeometry(w, h, d), m)
  mesh.position.set(x, y, z)
  mesh.rotation.y = turn
  into.add(mesh)
  return mesh
}

/** The screen's own case: a lip round the glass, a foot, a small light. */
function monitor(steel: Material, dark: Material, at: typeof BUILDER, wide: number, lamp: number, broad: number): Group {
  const g = new Group()
  const w = wide, h = at.tall, lip = broad
  for (const s of [-1, 1]) {
    box(g, steel, s * (w / 2 + lip / 2), 0, -0.01, lip, h + lip * 2, 0.06)
    box(g, steel, 0, s * (h / 2 + lip / 2), -0.01, w + lip * 2, lip, 0.06)
  }
  box(g, dark, 0, 0, -0.09, w * 0.92, h * 0.9, 0.14)
  box(g, steel, 0, -h / 2 - 0.1, -0.09, 0.09, 0.2, 0.05)
  box(g, steel, 0, -h / 2 - 0.2, -0.05, 0.34, 0.02, 0.24)
  box(g, glow(lamp), w / 2 - 0.02, -h / 2 - lip / 2, 0.022, 0.018, 0.008, 0.004)
  g.position.set(at.x, at.y, at.z)
  g.rotation.y = at.turn
  return g
}

/** A jacket hung on a hook by its collar: a fall of cloth with two sleeves, a red band at each cuff, as the player's own hands wear it later (fp.hands). */
function jacket(): Group {
  const g = new Group()
  const cloth = lambert(0xb9b1a0, { side: DoubleSide }), red = lambert(0xa3261d)
  const rows = [[0, 0.1, 0.05], [-0.07, 0.2, 0.09], [-0.2, 0.23, 0.11], [-0.45, 0.22, 0.12], [-0.7, 0.25, 0.13]] as const
  const pos: number[] = [], n = 9
  const point = (r: number, i: number): [number, number, number] => { const [y, w, d] = rows[r]!; const a = (i / (n - 1)) * Math.PI; return [Math.cos(a) * w * (1 + 0.05 * Math.sin(i * 2.4 + r)), y, Math.sin(a) * d * (1 + 0.16 * Math.cos(i * 3.1))] }
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i + 1 < n; i++) { const [a, b, c, d] = [point(r, i), point(r, i + 1), point(r + 1, i + 1), point(r + 1, i)]; pos.push(...a, ...d, ...c, ...a, ...c, ...b) }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.computeVertexNormals()
  g.add(new Mesh(geo, cloth))
  for (const s of [-1, 1]) {
    const arm = new Group()
    const sleeve = new Mesh(new CylinderGeometry(0.052, 0.045, 0.56, 7), cloth)
    sleeve.position.y = -0.28
    const cuff = new Mesh(new CylinderGeometry(0.05, 0.05, 0.05, 7), red)
    cuff.position.y = -0.5
    arm.add(sleeve, cuff)
    arm.position.set(s * 0.21, -0.1, 0.06)
    arm.rotation.z = s * 0.1
    g.add(arm)
  }
  return g
}

function mug(): Group {
  const g = new Group()
  const red = lambert(0xc23a2b, { side: DoubleSide })
  const cup = new Mesh(new LatheGeometry([[0, 0], [0.04, 0], [0.043, 0.01], [0.043, 0.1], [0.038, 0.1], [0.038, 0.02]].map(([x, y]) => new Vector2(x, y)), 12), red)
  const tea = new Mesh(new CylinderGeometry(0.038, 0.038, 0.004, 12), lambert(0x2a160c))
  tea.position.y = 0.084
  const band = new Mesh(new CylinderGeometry(0.0438, 0.0438, 0.03, 12, 1, true), lambert(0xe9e2cf))
  band.position.y = 0.055
  g.add(cup, tea, band)
  const grip = new Mesh(new TorusGeometry(0.029, 0.0065, 6, 10, Math.PI), red)
  grip.position.set(0.04, 0.052, 0)
  grip.rotation.z = -Math.PI / 2
  g.add(grip)
  return g
}

function keyboard(dark: Material, keys: Material, wide: number): Group {
  const g = new Group()
  box(g, dark, 0, 0, 0, wide, 0.02, 0.16)
  const red = lambert(0xb52a20)
  for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) if (!(r === 3 && i > 2 && i < 9)) box(g, r === 0 && i > 9 ? red : keys, -wide / 2 + 0.022 + (i * (wide - 0.03)) / 12, 0.016, -0.056 + r * 0.036, (wide - 0.03) / 12 - 0.006, 0.014, 0.028)
  box(g, keys, 0, 0.016, 0.052, wide * 0.42, 0.014, 0.028)
  return g
}

function room(aspect: number): { readonly scene: Scene; readonly lights: { readonly builder: PointLight; readonly control: PointLight }; readonly blink: readonly Mesh[] } {
  const scene = new Scene()
  scene.background = new Color(0x050607)
  scene.fog = new Fog(0x050607, 3.5, 11)
  const g = new Group()
  scene.add(g)
  const steel = lambert(0x59615f), dark = lambert(0x23282a), wall = lambert(0x3a4143, { side: DoubleSide }), desk = lambert(0x4b4238), floor = lambert(0x24282a), red = lambert(0x7d1f18), keys = lambert(0x6d7473)
  // The dome's floor and its wall: ribs standing in to the middle, a red band round it at head height (OPENING_PLAN: eight metres in radius; the two desks near its edge).
  const MIDDLE = { x: 0.7, z: 1.1 }, RADIUS = 4.2
  const ground = new Mesh(new PlaneGeometry(14, 14).rotateX(-Math.PI / 2), floor)
  g.add(ground)
  const sides = 14
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2, wide = 2 * RADIUS * Math.tan(Math.PI / sides) + 0.02
    const x = MIDDLE.x + Math.sin(a) * RADIUS, z = MIDDLE.z + Math.cos(a) * RADIUS
    const door = Math.abs(((a - DOOR + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.23
    if (!door) {
      const panel = new Mesh(new PlaneGeometry(wide, 2.6), wall)
      panel.position.set(x, 1.3, z)
      panel.rotation.y = a + Math.PI
      g.add(panel)
      const band = new Mesh(new PlaneGeometry(wide, 0.12), red)
      band.position.set(MIDDLE.x + Math.sin(a) * (RADIUS - 0.012), 2.28, MIDDLE.z + Math.cos(a) * (RADIUS - 0.012))
      band.rotation.y = a + Math.PI
      g.add(band)
    } else doorway(g, x, z, a, steel, wide, wall)
    const lean = new Mesh(new PlaneGeometry(wide, 2.6), wall)
    lean.position.set(MIDDLE.x + Math.sin(a) * (RADIUS - 0.85), 3.62, MIDDLE.z + Math.cos(a) * (RADIUS - 0.85))
    lean.rotation.set(0.72, a + Math.PI, 0, 'YXZ')
    g.add(lean)
    const b = a + Math.PI / sides
    // None beside the way in: the jacket hangs there.
    if (Math.abs(((b - DOOR + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.36) continue
    box(g, steel, MIDDLE.x + Math.sin(b) * RADIUS, 1.7, MIDDLE.z + Math.cos(b) * RADIUS, 0.12, 3.4, 0.2, b)
  }
  // The builder's desk, against that wall.
  const wide = BUILDER.tall * aspect
  g.add(monitor(steel, dark, BUILDER, wide, 0xffb224, 0.035))
  box(g, desk, 0.12, 0.76, -0.8, 1.9, 0.04, 0.78)
  for (const x of [-0.78, 1.02]) box(g, dark, x, 0.38, -0.85, 0.05, 0.74, 0.62)
  const k = keyboard(dark, keys, 0.44)
  k.position.set(-0.02, 0.79, -0.56)
  g.add(k)
  const cup = mug()
  cup.position.set(wide / 2 + 0.17, 0.78, -0.66)
  cup.rotation.y = -0.5
  g.add(cup)
  // Papers under it, and a lamp turned down to the wall.
  box(g, lambert(0xcfc7b4), wide / 2 + 0.16, 0.782, -0.68, 0.21, 0.003, 0.29, 0.3)
  box(g, lambert(0xb9c0b6), -wide / 2 - 0.2, 0.784, -0.7, 0.21, 0.008, 0.29, -0.2)
  // The console across the room: the control screen over a slant of keys, a cabinet of lights either side (the opening's own set).
  const c = new Group()
  c.position.set(CONTROL.x, 0, CONTROL.z)
  c.rotation.y = CONTROL.turn
  g.add(c)
  const cw = CONTROL.tall * aspect
  const cased = monitor(steel, dark, { ...CONTROL, x: 0, z: 0, turn: 0 }, cw, 0xff4436, 0.055)
  c.add(cased)
  box(c, steel, 0, 0.42, 0.14, cw + 1.1, 0.84, 0.42)
  const slant = box(c, dark, 0, 0.83, 0.3, cw + 1.0, 0.05, 0.42)
  slant.rotation.x = 0.16
  const kb = keyboard(dark, keys, 0.5)
  kb.position.set(0, 0.875, 0.32)
  kb.rotation.x = 0.16
  c.add(kb)
  const blink: Mesh[] = []
  for (const s of [-1, 1]) {
    box(c, steel, s * (cw / 2 + 0.42), 1.05, 0.02, 0.52, 1.5, 0.4)
    box(c, dark, s * (cw / 2 + 0.42), 1.12, 0.225, 0.42, 1.16, 0.01)
    for (let i = 0; i < 7; i++) blink.push(box(c, glow(i === 5 && s > 0 ? 0xff4436 : 0xdfe9ea), s * (cw / 2 + 0.42) - 0.17 + i * 0.057, 1.62, 0.235, 0.03, 0.018, 0.004))
    for (let i = 0; i < 3; i++) { box(c, keys, s * (cw / 2 + 0.42) - 0.13 + i * 0.13, 1.18, 0.235, 0.03, 0.44, 0.004); box(c, steel, s * (cw / 2 + 0.42) - 0.13 + i * 0.13, 1.06 + ((i * 7 + (s > 0 ? 3 : 0)) % 5) * 0.06, 0.245, 0.07, 0.04, 0.02) }
  }
  scene.add(new AmbientLight(0x9fb4bb, 0.42))
  const lit = (at: typeof BUILDER, colour: number, power: number): PointLight => {
    const l = new PointLight(colour, power, 6, 1.6)
    l.position.set(at.x + Math.sin(at.turn) * 0.5, at.y + 0.05, at.z + Math.cos(at.turn) * 0.5)
    scene.add(l)
    return l
  }
  // A lamp over the door, warm: somebody works here.
  const over = new SpotLight(0xffdca6, 9, 5, 0.75, 0.7, 1.4)
  const da = DOOR
  over.position.set(MIDDLE.x + Math.sin(da) * (RADIUS - 0.7), 2.5, MIDDLE.z + Math.cos(da) * (RADIUS - 0.7))
  over.target.position.set(MIDDLE.x + Math.sin(da) * (RADIUS + 0.1), 0.7, MIDDLE.z + Math.cos(da) * (RADIUS + 0.1))
  scene.add(over, over.target)
  return { scene, lights: { builder: lit(BUILDER, 0xd7e9a8, 2.4), control: lit(CONTROL, 0xcfe4ea, 1.7) }, blink }
}

/** The way in: a steel door in its frame, ajar on a passage with one lamp far down it, and the jacket beside it. */
function doorway(into: Group, x: number, z: number, a: number, steel: Material, wide: number, wall: Material): void {
  const g = new Group()
  g.position.set(x, 0, z)
  g.rotation.y = a + Math.PI
  into.add(g)
  const w = 1.02, h = 2.1
  for (const s of [-1, 1]) {
    const rest = (wide - w) / 2
    const side = new Mesh(new PlaneGeometry(rest, 2.6), wall)
    side.position.set(s * (w / 2 + rest / 2), 1.3, 0)
    g.add(side)
    box(g, steel, s * (w / 2 + 0.05), h / 2, 0.04, 0.1, h + 0.1, 0.16)
  }
  const top = new Mesh(new PlaneGeometry(w, 2.6 - h), wall)
  top.position.set(0, h + (2.6 - h) / 2, 0)
  g.add(top)
  box(g, steel, 0, h + 0.05, 0.04, w + 0.2, 0.1, 0.16)
  // The passage behind.
  const inner = lambert(0x2f3537, { side: DoubleSide })
  for (const s of [-1, 1]) box(g, inner, s * (w / 2 + 0.02), h / 2, -1.6, 0.04, h, 3.2)
  box(g, inner, 0, 0.0, -1.6, w, 0.02, 3.2)
  box(g, inner, 0, h, -1.6, w, 0.02, 3.2)
  box(g, glow(0x8d8f7e), 0, h - 0.06, -1.9, 0.5, 0.03, 0.09)
  const down = new PointLight(0xffe3b0, 1.3, 4, 1.5)
  down.position.set(0, h - 0.3, -1.9)
  g.add(down)
  const leaf = new Group()
  leaf.position.set(-w / 2, 0, 0.06)
  leaf.rotation.y = -1.05
  const plate = lambert(0x6a7371)
  box(leaf, plate, w / 2, h / 2, 0, w, h, 0.07)
  box(leaf, steel, w / 2, h * 0.72, 0.045, w * 0.7, 0.05, 0.02)
  box(leaf, steel, w / 2, h * 0.24, 0.045, w * 0.7, 0.05, 0.02)
  const wheel = new Mesh(new TorusGeometry(0.15, 0.016, 6, 14), steel)
  for (const spoke of [0, 1, 2]) { const bar = box(leaf, steel, w * 0.62, h * 0.48, 0.07, 0.29, 0.02, 0.015); bar.rotation.z = (spoke * Math.PI) / 3 }
  wheel.position.set(w * 0.62, h * 0.48, 0.07)
  leaf.add(wheel)
  g.add(leaf)
  const coat = jacket()
  coat.position.set(w / 2 + 0.42, 1.72, 0.05)
  coat.scale.setScalar(1.12)
  g.add(coat)
  box(g, steel, w / 2 + 0.42, 1.75, 0.03, 0.03, 0.05, 0.08)
  const knob = new Mesh(new SphereGeometry(0.02, 6, 5), steel)
  knob.position.set(w / 2 + 0.42, 1.77, 0.08)
  g.add(knob)
}

/** The room made before the chair turns in it, its programs asked of the card, which has them by then. */
let kept: { readonly aspect: number; readonly made: ReturnType<typeof room> } | null = null
export function readyRoom(renderer: WebGLRenderer): void {
  const aspect = window.innerWidth / window.innerHeight
  if (kept?.aspect === aspect) return
  if (kept) free(kept.made.scene)
  kept = { aspect, made: room(aspect) }
  const shadows = renderer.shadowMap.enabled
  renderer.shadowMap.enabled = false
  void compiled(renderer, kept.made.scene, new PerspectiveCamera(FOV, aspect, 0.05, 40))
  renderer.shadowMap.enabled = shadows
}

/** Lays the turn over the page: `builder` and `control` are the two pictures, each the size of the window. */
export function createTurn(host: HTMLElement, builder: HTMLElement, control: HTMLElement): Turn {
  let width = window.innerWidth, height = window.innerHeight
  const camera = new PerspectiveCamera(FOV, width / height, 0.05, 40)
  let made = kept?.aspect === width / height ? kept.made : room(width / height)
  kept = null
  const css = new CSS3DRenderer()
  css.domElement.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden'
  host.append(css.domElement)
  const glasses = new Scene()
  const noise = document.createElement('div')
  noise.className = 'ctl-noise'
  const glass = (el: HTMLElement, at: typeof BUILDER): CSS3DObject => {
    const pane = document.createElement('div')
    pane.style.cssText = 'position:absolute;overflow:hidden;background:#07090b;backface-visibility:hidden'
    pane.append(el)
    const o = new CSS3DObject(pane)
    o.position.set(at.x, at.y, at.z + 0)
    o.rotation.y = at.turn
    glasses.add(o)
    return o
  }
  const left = glass(builder, BUILDER), right = glass(control, CONTROL)
  left.element.append(noise)
  const shade = [left, right].map((o) => { const s = document.createElement('div'); s.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0;pointer-events:none'; o.element.append(s); return s })
  const lay = (): void => {
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    css.setSize(width, height)
    for (const [o, at] of [[left, BUILDER], [right, CONTROL]] as const) {
      o.element.style.width = `${width}px`
      o.element.style.height = `${height}px`
      o.scale.setScalar(at.tall / height)
    }
  }
  lay()
  /** The eye that has a glass fill the view, and one sitting back from it. */
  const facing = (at: typeof BUILDER, back: number): { at: Vector3; turn: Quaternion } => {
    const d = at.tall / 2 / Math.tan((FOV * Math.PI) / 360) + back
    return { at: new Vector3(at.x + Math.sin(at.turn) * d, at.y, at.z + Math.cos(at.turn) * d), turn: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), at.turn) }
  }
  const pose = (t: number): void => {
    const a0 = facing(BUILDER, 0), a1 = facing(BUILDER, 0.72), b1 = facing(CONTROL, 0.62), b0 = facing(CONTROL, 0)
    const back = ease(t, BEATS.back), round = ease(t, BEATS.round), into = ease(t, BEATS.into)
    // The chair: back from the desk, round on its post by the right, and in.
    const seat = a0.at.clone().lerp(a1.at, back)
    seat.lerp(b1.at, round)
    seat.lerp(b0.at, into)
    seat.y += 0.05 * back * (1 - into) - 0.012 * Math.sin(Math.PI * round)
    camera.position.copy(seat)
    const turn = BUILDER.turn + (CONTROL.turn - Math.PI * 2 - BUILDER.turn) * round // to the right
    camera.rotation.set(-0.075 * back * (1 - into) - 0.03 * Math.sin(Math.PI * round), turn, 0.02 * Math.sin(Math.PI * round), 'YXZ')
    camera.updateMatrixWorld()
  }
  const show = (renderer: WebGLRenderer, seconds: number): void => {
    const was = { auto: renderer.autoClear, shadows: renderer.shadowMap.enabled }
    renderer.autoClear = true
    renderer.shadowMap.enabled = false
    made.blink.forEach((m, i) => { m.visible = (Math.floor(seconds * 7) * 13 + i * 5) % 11 > 2 })
    renderer.render(made.scene, camera)
    renderer.autoClear = was.auto
    renderer.shadowMap.enabled = was.shadows
    css.render(glasses, camera)
  }
  return {
    draw(renderer, seconds, back) {
      const t = back ? TURN_SECONDS - seconds : seconds
      pose(t)
      const fuzz = Math.max(0, Math.min(1, t / 0.1)) * (1 - ease(t, [0.5, 0.95]))
      // The snow of it stands still where a player wants fewer flashes.
      const beat = COMFORT.flash < 1 ? 0 : seconds
      noise.style.opacity = String(fuzz * 0.9 * COMFORT.flash)
      noise.style.backgroundPosition = `0 ${Math.round(beat * 1900) % 640}px, ${(Math.round(beat * 60) * 73) % 200}px ${(Math.round(beat * 60) * 131) % 200}px`
      builder.style.filter = fuzz > 0.02 ? `blur(${(fuzz * 1.6).toFixed(2)}px) saturate(${(1 - 0.45 * fuzz).toFixed(2)}) contrast(${(1 + 0.2 * fuzz).toFixed(2)})` : ''
      builder.style.transform = fuzz > 0.02 && !back ? `translate(${(Math.sin(seconds * 190) * 5 * fuzz * COMFORT.shake).toFixed(1)}px,${(Math.sin(seconds * 61) * 4 * fuzz * COMFORT.shake).toFixed(1)}px)` : ''
      // A glass seen in the room is a glass in a dark room.
      const near = [1 - ease(t, BEATS.back), ease(t, BEATS.into)]
      shade.forEach((s, i) => { s.style.opacity = String(0.16 * (1 - near[i]!)) })
      show(renderer, seconds)
    },
    sit(renderer, back, seconds) {
      const near = facing(BUILDER, 0), seat = facing(BUILDER, 0.52), k = back * back * (3 - 2 * back)
      camera.position.copy(near.at.lerp(seat.at, k))
      // Somebody sits there: a breath, and the weight on one arm or the other.
      camera.position.y += k * (0.045 + 0.004 * Math.sin(seconds * 1.3) * COMFORT.shake)
      camera.position.x += k * (0.1 + 0.012 * Math.sin(seconds * 0.31) * COMFORT.shake)
      camera.rotation.set(-0.07 * k, 0.02 * k, 0, 'YXZ')
      camera.updateMatrixWorld()
      noise.style.opacity = '0'
      show(renderer, seconds)
    },
    fit(w, h) {
      width = w
      height = h
      free(made.scene)
      made = room(w / h)
      lay()
    },
    dispose() {
      free(made.scene)
      css.domElement.remove()
    },
  }
}
function free(scene: Scene): void {
  scene.traverse((o) => {
    if (!(o instanceof Mesh)) return
    o.geometry.dispose()
    for (const m of [o.material].flat()) (m as Material).dispose()
  })
}
export const TURN_CSS = `body:has(.ctl-holder) .corner{visibility:hidden}
.ctl-noise{position:absolute;inset:0;pointer-events:none;opacity:0;background-image:linear-gradient(0deg,transparent 0 46%,rgba(235,255,250,.5) 50%,rgba(10,30,34,.55) 54%,transparent 60%),repeating-linear-gradient(0deg,rgba(3,14,18,.62) 0 2px,rgba(210,240,235,.06) 2px 4px);background-size:100% 640px,200px 200px}`
