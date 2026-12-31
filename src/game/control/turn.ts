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
import { createRng } from '../../core/rng.ts'
import { COMFORT } from '../../core/view/comfort.ts'
import {
  AmbientLight, BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide,
  Float32BufferAttribute, Fog, Group, LatheGeometry, LinearFilter, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, PerspectiveCamera, PointLight, Quaternion, Scene, SpotLight, SRGBColorSpace,
  TorusGeometry, Vector2, Vector3, type Material, type WebGLRenderer,
} from 'three'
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

type Point = [number, number, number]
type Tile = [number, number, number, number]
const plain: Tile = [244, 244, 0, 0]
const plate: Tile = [1, 1, 150, 154]
const grain: Tile = [155, 1, 100, 154]
const oval: Tile = [1, 1, 126, 126]
const pad: Tile = [129, 1, 126, 126]
const strip: Tile = [1, 129, 126, 126]
const footprint: Tile = [129, 129, 126, 126]
const rows = ['QWERTYUIOP−+', 'ASDFGHJKL·↑↵', '↑ZXCVBNM,←↓→', '◆○◁      ▷○◆']
const cap = (i: number, row: number): Tile => [i * 20 + 1, 161 + row * 23, 18, 21]

function canvas(): CanvasRenderingContext2D {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 256
  return sheet.getContext('2d')!
}
function texture(ctx: CanvasRenderingContext2D): CanvasTexture {
  const map = new CanvasTexture(ctx.canvas)
  map.colorSpace = SRGBColorSpace
  map.minFilter = map.magFilter = LinearFilter
  map.generateMipmaps = false
  return map
}

// Use one sheet so the caps, steelwork and painted parts can share a draw.
function paintSheet(): CanvasTexture {
  const c = canvas(), rng = createRng(179)
  c.fillStyle = '#fff'
  c.fillRect(0, 0, 256, 256)
  c.fillStyle = '#e7e7e7'
  c.fillRect(0, 0, 152, 156)
  for (let i = 0; i < 1400; i++) {
    const x = rng.int(152), y = rng.int(156)
    c.fillStyle = rng.pick(['#00000012', '#ffffff58', '#00000009'])
    c.fillRect(x, y, 1 + rng.int(5), 1)
  }
  // The edges catch dirt under the lip, with a few nicks through the paint.
  for (let i = 0; i < 10; i++) {
    c.strokeStyle = 'rgba(0,0,0,' + (0.17 / (i + 1)) + ')'
    c.strokeRect(i + 0.5, i + 0.5, 151 - 2 * i, 155 - 2 * i)
  }
  c.fillStyle = '#fff'
  c.fillRect(3, 3, 146, 2)
  c.fillRect(3, 5, 1, 146)
  for (const x of [10, 142]) for (const y of [10, 146]) {
    c.fillStyle = '#fff'
    c.fillRect(x - 2, y - 1, 4, 4)
    c.fillStyle = '#656565'
    c.fillRect(x - 2, y - 2, 4, 4)
    c.fillStyle = '#bfbfbf'
    c.fillRect(x - 1, y - 1, 2, 1)
  }
  for (let i = 0; i < 410; i++) {
    c.fillStyle = rng.pick(['#381a090d', '#321c0b09', '#70401f08'])
    c.fillRect(154 + rng.int(94), rng.int(156), 4 + rng.int(66), 1 + rng.int(2))
  }
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = 'bold 14px sans-serif'
  c.fillStyle = '#26282a'
  rows.forEach((row, r) => [...row].forEach((key, i) => {
    const [x, y] = cap(i, r)
    c.fillText(key, x + 9, y + 10, 14)
  }))
  return texture(c)
}

// Keep the darkest part close to the foot of an object.
function shadowSheet(): CanvasTexture {
  const c = canvas(), pixels = c.createImageData(256, 256)
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = ((x % 128) - 63.5) / 62, v = ((y % 128) - 63.5) / 62
    const n = y < 128 ? 6 : 16
    const r = x >= 128 ? Math.pow(u ** n + v ** n, 1 / n) : y < 128 ? Math.hypot(u, v) : Math.abs(v)
    const falloff = x < 128 ? 1.15 : y < 128 ? 2 : 4.7
    const f = Math.min(1, Math.max(0, (1 - r) * falloff))
    pixels.data[(y * 256 + x) * 4 + 3] = 175 * f * f * (3 - 2 * f)
  }
  c.putImageData(pixels, 0, 0)
  return texture(c)
}

function finishes() {
  const paint = new MeshLambertMaterial({ map: paintSheet(), vertexColors: true, flatShading: true, side: DoubleSide })
  const shade = new MeshBasicMaterial({ map: shadowSheet(), transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true, fog: false })
  return { paint, shade }
}
type Finish = ReturnType<typeof finishes>

const sides = [-1, 1]
const steel = 0x74817f, trim = 0xa1aba5, dark = 0x252d2f, rubber = 0x12191b
const tau = Math.PI * 2

function pivot(into: Group, x: number, y: number, z: number, turn = 0): Group {
  const g = new Group()
  g.position.set(x, y, z)
  g.rotation.y = turn
  into.add(g)
  return g
}

// Batch in local space so a whole desk or wall bay can be culled at once.
class Faces {
  private readonly positions: number[] = []
  private readonly colors: number[] = []
  private readonly uv: number[] = []
  private readonly indices: number[] = []
  private readonly tint = new Color()

  face(color: number, a: Point, b: Point, c: Point, d?: Point, tile = plain): void {
    const i = this.positions.length / 3
    this.tint.setHex(color)
    const { r, g, b: blue } = this.tint
    const [x, y, w, h] = tile
    this.positions.push(...a, ...b, ...c)
    this.colors.push(r, g, blue, r, g, blue, r, g, blue)
    this.uv.push(x, y + h, x + w, y + h, x + w, y)
    this.indices.push(i, i + 1, i + 2)
    if (d) {
      this.positions.push(...d)
      this.colors.push(r, g, blue)
      this.uv.push(x, y)
      this.indices.push(i, i + 2, i + 3)
    }
  }

  front(color: number, x: number, y: number, z: number, width: number, height: number, tile?: Tile): void {
    const w = width / 2, h = height / 2
    this.face(color, [x - w, y - h, z], [x + w, y - h, z], [x + w, y + h, z], [x - w, y + h, z], tile)
  }

  top(color: number, x: number, y: number, z: number, width: number, depth: number, tile?: Tile): void {
    const w = width / 2, d = depth / 2
    this.face(color, [x - w, y, z + d], [x + w, y, z + d], [x + w, y, z - d], [x - w, y, z - d], tile)
  }

  box(color: number, x: number, y: number, z: number, width: number, height: number, depth: number): void {
    const w = width / 2, h = height / 2, d = depth / 2
    for (const s of sides) {
      this.front(color, x, y, z + d * s, width, height)
      this.top(color, x, y + h * s, z, width, depth)
      const end = x + w * s
      this.face(color, [end, y - h, z + d], [end, y - h, z - d], [end, y + h, z - d], [end, y + h, z + d])
    }
  }

  add(color: number, geo: BufferGeometry): void {
    const i = this.positions.length / 3, pos = geo.getAttribute('position')
    this.tint.setHex(color)
    for (let j = 0; j < pos.count; j++) {
      this.positions.push(pos.getX(j), pos.getY(j), pos.getZ(j))
      this.colors.push(this.tint.r, this.tint.g, this.tint.b)
      this.uv.push(plain[0], plain[1])
    }
    for (const j of geo.index!.array) this.indices.push(i + j)
    geo.dispose()
  }

  rod(color: number, start: Point, end: Point, radius: number, facets = 8): void {
    const a = new Vector3(...start), b = new Vector3(...end)
    const delta = b.clone().sub(a), mid = a.lerp(b, 0.5)
    const tube = new CylinderGeometry(radius, radius, delta.length(), facets)
    tube.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), delta.normalize()))
    this.add(color, tube.translate(mid.x, mid.y, mid.z))
  }

  mount(into: Group, material: Material): void {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    geo.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    geo.setAttribute('uv', new Float32BufferAttribute(this.uv.map((v, i) => i % 2 ? 1 - v / 256 : v / 256), 2))
    geo.setIndex(this.indices)
    into.add(new Mesh(geo, material))
  }
}

function lamp(into: Group, color: number, x: number, y: number, z: number, w: number, h: number, d: number): Mesh {
  const light = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color, fog: false }))
  light.position.set(x, y, z)
  into.add(light)
  return light
}

const MIDDLE = { x: 0.7, z: 1.1 }, RADIUS = 4.2, BAYS = 14

function skirting(wall: Faces, shadow: Faces, x: number, width: number): void {
  wall.box(0x222b2e, x, 0.068, 0.027, width, 0.144, 0.055)
  wall.box(0x606b6b, x, 0.144, 0.034, width, 0.019, 0.073)
  shadow.top(0, x, 0.002, 0.046, width, 0.53, strip)
  shadow.front(0, x, 0.138, 0.004, width, 0.197, strip)
}

function shell(into: Group, finish: Finish): void {
  const floor = new Faces(), rng = createRng(64)
  floor.top(0x141c1e, MIDDLE.x, -0.004, MIDDLE.z, 10, 10)
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
    if (Math.hypot(i, j) > 5.9) continue
    const color = rng.pick([0x465052, 0x424b4d, 0x454f50, 0x414b4e])
    floor.top(color, MIDDLE.x + i * 0.86, 0, MIDDLE.z + j * 0.86, 0.848, 0.848, plate)
  }
  floor.mount(into, finish.paint)

  const width = 2 * RADIUS * Math.tan(Math.PI / BAYS)
  for (let i = 0; i < BAYS; i++) {
    const a = i / BAYS * tau
    const bay = pivot(into, MIDDLE.x + Math.sin(a) * RADIUS, 0, MIDDLE.z + Math.cos(a) * RADIUS, a + Math.PI)
    const wall = new Faces(), shadow = new Faces()
    wall.face(0x343e40, [-width / 2, 2.6, 0], [width / 2, 2.6, 0], [width / 2, 4.59, 1.72], [-width / 2, 4.59, 1.72])
    const entrance = Math.abs(a - DOOR) < Math.PI / BAYS
    if (entrance) {
      doorway(bay, finish, width)
    } else {
      wall.front(0x1c2325, 0, 1.3, -0.006, width + 0.02, 2.6)
      for (const s of sides) {
        const x = s * width / 4
        wall.front(i % 3 === 1 ? 0x565f61 : 0x505b5c, x, 1.52, 0, width / 2 - 0.01, 1.41, plate)
        wall.front(0x434f52, x, 0.41, 0, width / 2 - 0.01, 0.78, plate)
      }
      wall.front(0x81261f, 0, 2.28, 0.003, width, 0.12)
      wall.front(0x444d4f, 0, 2.47, 0, width, 0.25)
      skirting(wall, shadow, 0, width)
      if (i === 4 || i === 8 || i === 1) {
        wall.box(dark, 0.39, 0.454, 0.018, 0.59, 0.374, 0.045)
        wall.front(0x101619, 0.39, 0.454, 0.043, 0.52, 0.3)
        for (let k = 0; k < 6; k++) wall.front(0x616c6b, 0.39, 0.34 + k * 0.046, 0.05, 0.51, 0.021)
        shadow.front(0, 0.4, 0.43, 0.008, 0.89, 0.66, pad)
      }
    }
    // Leave the corner with the coat free of ribs.
    if (Math.abs(a + Math.PI / BAYS - DOOR) > 0.36) {
      const post = -width / 2
      wall.box(0x485355, post, 1.62, 0.043, 0.14, 3.24, 0.185)
      wall.front(0x697675, post, 1.45, 0.137, 0.085, 2.88)
      for (const y of [0.18, 2.26]) {
        wall.box(0x394344, post, y, 0.075, 0.177, 0.285, 0.17)
        for (const off of [-0.093, 0.093]) wall.front(0x7b8480, post, y + off, 0.162, 0.038, 0.036)
      }
      shadow.front(0, post + 0.03, 1.32, 0.009, 0.372, 3.7, pad)
      shadow.top(0, post, 0.003, 0.15, 0.59, 0.54, oval)
    }
    if (i >= 3 && i <= 5) {
      // Both conduits turn up together beyond the coat.
      for (let k = 0; k < 2; k++) {
        const y = 0.93 + k * 0.096, x = -0.16 + k * 0.096
        const start = i === 5 ? x + 0.116 : -width / 2
        wall.rod(0x828a83, [start, y, 0.053], [width / 2, y, 0.053], 0.026)
        if (i === 5) {
          wall.rod(0x828a83, [start, y, 0.053], [x, y + 0.116, 0.053], 0.026)
          wall.rod(0x828a83, [x, y + 0.116, 0.053], [x, 2.59, 0.053], 0.026)
          for (const h of [1.29, 2.01, 2.43]) wall.box(trim, x, h, 0.048, 0.072, 0.038, 0.09)
        }
      }
      if (i === 5) {
        wall.box(0x687371, -0.114, 1.65, 0.068, 0.25, 0.28, 0.126)
        wall.front(trim, -0.114, 1.65, 0.133, 0.212, 0.24, plate)
        shadow.front(0, -0.12, 1.84, 0.003, 0.34, 1.84, pad)
      }
      for (const x of i === 5 ? [0.26, 0.76] : [-0.68, 0.68]) {
        wall.box(dark, x, 0.978, 0.023, 0.068, 0.254, 0.04)
        wall.box(trim, x, 0.978, 0.065, 0.044, 0.17, 0.055)
      }
      const span = i === 5 ? width / 2 : width
      shadow.front(0, (width - span) / 2, 0.957, 0.004, span, 0.335, strip)
    }
    wall.mount(bay, finish.paint)
    shadow.mount(bay, finish.shade)
  }
}

// A folded lip around a plate, with the corners clipped for the gasket.
function bevel(f: Faces, color: number, edge: number, x: number, y: number, z: number, w: number, h: number, lip: number, cut: number): void {
  const outline = (inset: number): Point[] => {
    const a = w / 2 - inset, b = h / 2 - inset, c = cut - inset * 0.5
    return [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]].map(([u, v]) => [x + u!, y + v!, z + inset])
  }
  const base = outline(0), front = outline(lip)
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    f.face(i === 0 ? dark : edge, base[i]!, base[j]!, front[j]!, front[i]!)
    f.face(color, [x, y, z + lip], front[i]!, front[j]!)
  }
}

function doorway(into: Group, finish: Finish, width: number): void {
  const frame = new Faces(), shadow = new Faces()
  for (const s of sides) {
    const rest = (width - 1.02) / 2
    const x = s * (0.51 + rest / 2)
    frame.front(0x495454, x, 1.3, 0, rest, 2.6)
    frame.front(dark, x, 0.808, 0.002, rest, 0.021)
    skirting(frame, shadow, x, rest)
    frame.box(0x30393a, s * 0.53, 1.05, -1.6, 0.04, 2.1, 3.2)
    frame.box(dark, s * 0.575, 1.088, 0.035, 0.16, 2.176, 0.16)
    frame.box(steel, s * 0.587, 1.054, 0.103, 0.113, 2.108, 0.097)
    frame.front(trim, s * 0.545, 1.054, 0.153, 0.012, 2.108)
    for (const y of [0.15, 0.64, 1.47, 2.01]) frame.rod(dark, [s * 0.597, y, 0.15], [s * 0.597, y, 0.167], 0.021, 6)
    shadow.front(0, s * 0.604, 1.07, 0.006, 0.36, 2.58, pad)
  }
  frame.front(0x455051, 0, 2.35, 0, 1.02, 0.5)
  frame.box(dark, 0, 2.145, 0.043, 1.32, 0.147, 0.16)
  frame.box(steel, 0, 2.158, 0.112, 1.286, 0.102, 0.079)
  frame.box(0x383f40, 0, 0, -1.6, 1.02, 0.024, 3.2)
  frame.box(0x313739, 0, 2.1, -1.6, 1.02, 0.02, 3.2)
  frame.box(steel, 0, 0.012, 0.044, 1.06, 0.023, 0.219)
  for (let j = 0; j < 4; j++) frame.top(dark, 0, 0.025, j * 0.034, 1, 0.014)
  shadow.top(0, 0, 0.003, 0.14, 1.79, 0.54, pad)
  lamp(into, 0x8d8f7e, 0, 2.04, -1.9, 0.5, 0.03, 0.09)
  const down = new PointLight(0xffe3b0, 1.3, 4, 1.5)
  down.position.set(0, 1.8, -1.9)
  into.add(down)
  frame.mount(into, finish.paint)
  shadow.mount(into, finish.shade)

  const hinge = pivot(into, -0.51, 0, 0.105, -1.05)
  const door = new Faces(), shade = new Faces(), rng = createRng(248)
  door.box(0x424e50, 0.51, 1.05, 0, 1.02, 2.05, 0.116)
  bevel(door, 0x94a19e, 0xbfc8bd, 0.51, 1.05, 0.057, 1.019, 2.049, 0.019, 0.043)
  bevel(door, 0x333e40, 0x525e61, 0.51, 1.05, 0.077, 0.883, 1.91, 0.018, 0.087)
  bevel(door, 0x7d8f90, 0xaeb8b0, 0.51, 1.05, 0.096, 0.835, 1.86, 0.024, 0.074)
  door.front(0x889797, 0.51, 1.05, 0.121, 0.727, 1.678, plate)
  for (const y of [0.48, 1.62]) {
    bevel(door, 0x475757, 0x5c6869, 0.51, y, 0.122, 0.688, 0.454, 0.013, 0.074)
    bevel(door, 0x718181, 0x313e40, 0.51, y, 0.136, 0.632, 0.4, 0.018, 0.055)
    bevel(door, 0x9ba7a2, 0xb3bcb3, 0.51, y, 0.154, 0.668, 0.116, 0.022, 0.041)
    shade.front(0, 0.51, y - 0.04, 0.155, 0.698, 0.115, pad)
    for (const end of [0.241, 0.779]) door.rod(0x576567, [end, y, 0.176], [end, y, 0.186], 0.02, 6)
  }
  for (const x of [0.043, 0.977]) for (let j = 0; j < 8; j++) {
    const y = 0.108 + j * 0.269
    door.rod(0x3c4748, [x, y, 0.076], [x, y, 0.082], 0.019, 6)
    door.rod(0xc2c6b6, [x, y, 0.082], [x, y, 0.092], 0.013, 6)
  }
  for (const y of [0.34, 1.05, 1.76]) {
    bevel(door, 0x505d5d, steel, 0.096, y, 0.121, 0.296, 0.153, 0.018, 0.04)
    door.rod(dark, [-0.015, y - 0.154, 0.123], [-0.015, y + 0.154, 0.123], 0.042)
    for (const offset of [-0.092, 0.073]) {
      door.rod(trim, [-0.015, y + offset - 0.052, 0.123], [-0.015, y + offset + 0.052, 0.123], 0.052)
    }
    for (const x of [0.092, 0.182]) door.rod(trim, [x, y, 0.14], [x, y, 0.159], 0.021, 6)
    door.box(dark, 1.023, y, 0, 0.014, 0.166, 0.087)
    door.box(0xa9aaa0, 1.036, y, 0, 0.023, 0.103, 0.059)
  }
  door.box(0xb9bcb0, 1.022, 1.05, 0.049, 0.005, 2.036, 0.015)
  door.box(dark, 1.021, 1.05, -0.024, 0.004, 2.033, 0.016)
  for (let i = 0; i < 52; i++) {
    const y = 0.1 + rng.next() * 1.9, w = 0.005 + rng.next() * 0.021
    door.front(rng.pick([0xeee4cc, 0x625f53]), 1 - w / 2, y, 0.078, w, rng.next() * 0.064)
  }
  // The locking bar sits behind the wheel and slides into the jamb.
  const cx = 0.566, cy = 1.048
  door.box(dark, 0.711, cy, 0.14, 0.51, 0.118, 0.034)
  door.box(trim, 0.726, cy, 0.165, 0.518, 0.064, 0.033)
  door.box(0x475452, 0.848, cy, 0.185, 0.075, 0.174, 0.056)
  door.rod(0x293435, [cx, cy, 0.12], [cx, cy, 0.174], 0.147, 12)
  door.rod(trim, [cx, cy, 0.174], [cx, cy, 0.189], 0.11, 12)
  door.rod(dark, [cx, cy, 0.189], [cx, cy, 0.274], 0.07)
  shade.front(0, cx - 0.035, cy - 0.051, 0.123, 0.687, 0.641, oval)
  for (let i = 0; i < 6; i++) {
    const a = i * tau / 6 + 0.24
    door.rod(0xb4b8aa, [cx, cy, 0.267], [cx + 0.194 * Math.cos(a), cy + 0.194 * Math.sin(a), 0.282], 0.017, 6)
  }
  door.add(0xaf4030, new TorusGeometry(0.193, 0.025, 7, 18).translate(cx, cy, 0.282))
  door.add(0xe17b55, new TorusGeometry(0.188, 0.005, 4, 18).translate(cx, cy, 0.304))
  door.rod(0x414e50, [cx, cy, 0.258], [cx, cy, 0.297], 0.065, 12)
  door.rod(0xd4cdb2, [cx, cy, 0.297], [cx, cy, 0.318], 0.048, 6)
  door.rod(0x525c58, [cx, cy, 0.318], [cx, cy, 0.325], 0.024, 6)
  shade.top(0, 0.51, 0.004, 0.02, 1.57, 0.61, pad)
  door.mount(hinge, finish.paint)
  shade.mount(hinge, finish.shade)
  jacket(into, finish, width / 2)
}
/** A jacket hung on a hook by its collar: a fall of cloth with two sleeves, a red band at each cuff, as the player's own hands wear it later (fp.hands). */
function jacket(into: Group, finish: Finish, corner: number): void {
  const rack = pivot(into, corner + 0.041, 1.74, 0.006, -Math.PI / BAYS)
  const cloth = new Faces(), shadow = new Faces()
  // Bend the shadow around the joint between the two wall panels.
  for (const s of sides) {
    const edge = s * 0.49, z = 0.01 + 0.49 * Math.tan(Math.PI / BAYS)
    shadow.face(0, [0, -1.09, 0.01], [edge, -1.09, z], [edge, 0.124, z], [0, 0.124, 0.01], [192, 1, 63, 126])
    shadow.front(0, s * 0.237, -0.478, 0.107, 0.342, 0.92, oval)
  }
  shadow.front(0, 0.032, 0.023, 0.118, 0.772, 0.17, pad)
  cloth.box(0x4f5751, 0.042, 0.047, 0.11, 0.674, 0.088, 0.039)
  cloth.front(0x969885, 0.042, 0.072, 0.131, 0.666, 0.009)
  for (const x of [-0.261, 0, 0.344]) cloth.rod(dark, [x, 0.047, 0.13], [x, 0.047, 0.147], 0.014, 6)
  cloth.rod(dark, [0, 0.026, 0.13], [0, 0.026, 0.239], 0.015)
  cloth.rod(steel, [0, 0.015, 0.239], [0, 0.079, 0.26], 0.016)
  cloth.rod(0xb8ac8d, [0, 0.06, 0.254], [0, 0.083, 0.262], 0.022)
  for (const s of sides) cloth.rod(0x76634b, [s * 0.041, -0.033, 0.209], [0, 0.047, 0.219], 0.012, 5)

  // The neck carries the weight. Let the creases drift out towards the uneven hem.
  const sections = [
    // height, centre, half width, depth, opening
    [0, 0, 0.074, 0.204, 0.054],
    [-0.127, 0.005, 0.186, 0.268, 0.063],
    [-0.219, 0.019, 0.227, 0.314, 0.011],
    [-0.373, 0.034, 0.208, 0.295, 0.004],
    [-0.515, 0.048, 0.226, 0.307, 0.004],
    [-0.751, 0.077, 0.252, 0.322, 0.012],
    [-0.78, 0.084, 0.259, 0.318, 0.018],
  ] as const
  const folds = [0, 0.005, -0.031, -0.012, -0.039, -0.026, -0.084, -0.143]
  const colors = [0xd3c5a9, 0xb6a88f, 0xc0b39d, 0x9e917c, 0xc7b9a2, 0xa69b88, 0x827562]
  cloth.face(0x473e32, [-0.072, -0.763, 0.174], [0.195, -0.763, 0.174], [0.081, -0.003, 0.183], [-0.07, -0.003, 0.183])
  for (const s of sides) {
    const front = (r: number, i: number): Point => {
      const [y, center, w, z, gap] = sections[r]!
      const t = i / 7, hanging = r / 6
      return [
        center + s * (gap + t * (w - gap)) + 0.009 * Math.sin(t * 4 + r + s) * t,
        y - s * (0.044 * t + 0.007) * hanging + (0.006 + 0.008 * hanging) * Math.sin(2 * i + s + r * 0.4) * t,
        z + folds[i]! * Math.min(1, r / 1.7) + 0.011 * Math.sin(i + r * 1.4 + s) + (s > 0 ? 0.012 : 0),
      ]
    }
    for (let r = 0; r < sections.length - 1; r++) for (let i = 0; i < 7; i++) {
      const a = front(r, i), b = front(r, i + 1), c = front(r + 1, i + 1), d = front(r + 1, i)
      const color = r === 5 ? 0x978a73 : colors[i]!
      cloth.face(color, a, b, d)
      cloth.face(color, d, b, c)
    }
    // Fold back the collar over the dark lining.
    const tip: Point = [s * 0.141, -0.165 - 0.016 * s, 0.357]
    const throat: Point = [0.018 + s * 0.012, -0.23, 0.351]
    const high: Point = [s * 0.063, 0.005, 0.232]
    const back: Point = [s * 0.111, -0.045, 0.25]
    cloth.face(0x82745f, high, back, front(1, 6), front(1, 1))
    cloth.face(0x695b49, back, tip, [0.023, -0.29, 0.338], front(2, 2))
    cloth.face(0xe1d3b6, high, back, tip)
    cloth.face(0xc1ae91, high, tip, throat)
    cloth.face(0x83745f, high, throat, front(2, 0))
    if (s > 0) for (let i = 2; i < 6; i++) {
      const [x, y, z] = front(i, 0)
      cloth.rod(0x594f3f, [x + 0.014, y - 0.011, z + 0.001], [x + 0.014, y - 0.011, z + 0.012], 0.009, 6)
    }
    const x = s * 0.119 + 0.044, y = -0.487 - s * 0.019
    shadow.front(0, x, y - 0.087, 0.319, 0.169, 0.197, pad)
    cloth.face(0xa79b86, [x - 0.061, y - 0.14, 0.322], [x + 0.068, y - 0.147, 0.32], [x + 0.058, y, 0.32], [x - 0.071, y + 0.006, 0.32])
    cloth.front(0x756955, x - 0.005, y - 0.024, 0.325, 0.134, 0.044)
    cloth.face(0xc7b99d, [x - 0.07, y - 0.029, 0.342], [x + 0.059, y - 0.041, 0.336], [x + 0.062, y + 0.002, 0.322], [x - 0.077, y + 0.014, 0.322])
    sleeve(cloth, s)
  }
  cloth.mount(rack, finish.paint)
  shadow.mount(rack, finish.shade)
}

function sleeve(cloth: Faces, s: number): void {
  // One elbow is tucked forwards. Bunch the canvas above each cuff.
  const rings = [
    [0.133, -0.088, 0.194, 0.038], [0.183, -0.166, 0.21, 0.081],
    [0.219, -0.317, 0.226, 0.073], [0.23, -0.379, 0.225, 0.076],
    [0.233, -0.421, 0.238, 0.066], [0.239, -0.451, 0.249, 0.075],
    [0.242, -0.588, 0.27, 0.062], [0.236, -0.622, 0.275, 0.069],
    [0.231, -0.65, 0.279, 0.051], [0.227, -0.695, 0.285, 0.053],
    [0.222, -0.733, 0.289, 0.052],
  ] as const
  const point = (i: number, k: number): Point => {
    const [x, y, z, r] = rings[i]!, a = k * tau / 8 + 0.16 * Math.sin(i)
    const t = i / (rings.length - 1), forward = s > 0 ? t * t : 0
    return [
      s * (x + r * Math.cos(a)) + 0.037 * t - 0.099 * forward,
      y - s * (0.016 + 0.023 * t) + Math.cos(a) * (i === 4 ? 0.016 : -0.012) + 0.008 * Math.sin(a + i),
      z + 0.126 * forward + Math.sin(a) * r * 1.16,
    ]
  }
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < 8; k++) {
    const color = i === 8 ? 0xa3261d : i === 4 || i === 7 ? 0x91816b : i === 9 ? 0xab9e85 : 0xb9ad96
    cloth.face(color, point(i, k), point(i, k + 1), point(i + 1, k + 1), point(i + 1, k))
  }
}

function monitor(into: Group, finish: Finish, w: number, h: number, lip: number, light: number): void {
  const shell = new Faces(), trimWidth = lip * 0.18
  shell.box(0x323d3d, 0, 0, -0.093, w + lip * 1.45, h + lip * 1.45, 0.15)
  shell.box(rubber, 0, 0, -0.012, w + lip * 2, h + lip * 2, 0.022)
  for (const s of sides) {
    const x = s * (w / 2 + lip / 2), y = s * (h / 2 + lip / 2)
    shell.box(0x59615f, x, 0, 0, lip, h + 2 * lip, 0.032)
    shell.box(0x59615f, 0, y, 0, w, lip, 0.032)
    // The inner bevel ends at the same plane as the glass.
    const u = s * w / 2, v = s * h / 2, d = s * trimWidth
    shell.face(0x29312f, [u, -h / 2, 0], [u + d, -h / 2, 0.022], [u + d, h / 2, 0.022], [u, h / 2, 0])
    shell.face(s > 0 ? dark : steel, [-w / 2, v, 0], [w / 2, v, 0], [w / 2, v + d, 0.022], [-w / 2, v + d, 0.022])
    shell.front(0x414c49, x + d * 2.1, 0, 0.017, trimWidth * 0.72, h + lip * 2)
    shell.front(s > 0 ? steel : 0x404948, 0, y + d * 2, 0.017, w + lip * 1.68, trimWidth)
    for (const t of sides) {
      shell.rod(0x414a47, [x, t * y, 0.016], [x, t * y, 0.018], 0.0047)
      shell.front(0x202623, x, t * y, 0.019, 0.0064, 0.0019)
    }
  }
  const y = -(h + lip) / 2
  for (let i = 0; i < 11; i++) shell.front(dark, -w / 2 + 0.014 + i * 0.009, y, 0.017, 0.004, lip * 0.34)
  for (let i = 0; i < 4; i++) {
    const x = w / 2 - 0.063 - i * 0.029
    shell.box(dark, x, y, 0.017, 0.024, 0.011, 0.004)
    shell.box(steel, x, y + 0.001, 0.021, 0.02, 0.007, 0.005)
  }
  shell.box(dark, w / 2 - 0.02, y, 0.018, 0.028, 0.015, 0.005)
  lamp(into, light, w / 2 - 0.02, y, 0.022, 0.018, 0.008, 0.004)
  shell.mount(into, finish.paint)
}

function keyboard(into: Group, finish: Finish, width: number): void {
  const f = new Faces(), shadow = new Faces(), rng = createRng(47)
  f.box(0x3f4646, 0, 0.011, 0, width, 0.022, 0.174)
  f.top(rubber, 0, 0.023, 0, width - 0.017, 0.151)
  f.front(dark, 0, 0.008, 0.0875, width, 0.004)
  const step = (width - 0.023) / 12
  for (let row = 0; row < 4; row++) for (let i = 0; i < 12; i++) {
    if (row === 3 && i > 3 && i < 9) continue
    const space = row === 3 && i === 3, accent = row === 0 && i >= 10
    const x = space ? 0 : step * (i - 5.5), z = (row - 1.5) * 0.036
    const w = (space ? 6 : 1) * step - 0.0028, h = 0.036 + (3 - row) * 0.002
    const face = accent ? 0xbb3f2e : rng.pick([0x89918b, 0x8e948d, 0x838b87, 0x92988d])
    const edge = accent ? 0x802a21 : 0x5b6361
    for (const s of sides) {
      const a = w / 2, b = a - 0.003
      f.face(edge, [x - a, 0.023, z + s * 0.017], [x + a, 0.023, z + s * 0.017], [x + b, h, z + s * 0.014], [x - b, h, z + s * 0.014])
      f.face(edge, [x + s * a, 0.023, z - 0.017], [x + s * a, 0.023, z + 0.017], [x + s * b, h, z + 0.014], [x + s * b, h, z - 0.014])
    }
    f.top(face, x, h, z, w - 0.006, 0.028, space ? plain : cap(i, row))
  }
  shadow.top(0, 0, 0.0014, -0.004, width * 1.19, 0.251, footprint)
  f.mount(into, finish.paint)
  shadow.mount(into, finish.shade)
}

function mug(into: Group, finish: Finish): void {
  const cup = new Faces(), shade = new Faces()
  cup.add(0xc23a2b, new LatheGeometry([[0, 0], [0.04, 0], [0.043, 0.01], [0.043, 0.1], [0.038, 0.1], [0.038, 0.02]].map(([x, y]) => new Vector2(x, y)), 14))
  cup.add(0x35190d, new CylinderGeometry(0.038, 0.038, 0.004, 14).translate(0, 0.084, 0))
  cup.add(0xe9e2cf, new CylinderGeometry(0.0438, 0.0438, 0.03, 14, 1, true).translate(0, 0.055, 0))
  cup.add(0xe25b40, new TorusGeometry(0.041, 0.0023, 4, 14).rotateX(Math.PI / 2).translate(0, 0.1, 0))
  cup.add(0xbf3927, new TorusGeometry(0.029, 0.0065, 6, 10, Math.PI).rotateZ(-Math.PI / 2).translate(0.04, 0.052, 0))
  shade.top(0, 0, 0.0007, 0, 0.143, 0.14, oval)
  shade.top(0, 0.042, 0.0007, -0.028, 0.166, 0.126, oval)
  cup.mount(into, finish.paint)
  shade.mount(into, finish.shade)
}

function desk(into: Group, finish: Finish, aspect: number): void {
  const w = BUILDER.tall * aspect
  monitor(pivot(into, BUILDER.x, BUILDER.y, BUILDER.z, BUILDER.turn), finish, w, BUILDER.tall, 0.035, 0xffb224)
  const desk = new Faces(), shade = new Faces()
  desk.box(0x453b31, 0.12, 0.757, -0.8, 1.9, 0.045, 0.78)
  desk.top(0x5b5248, 0.12, 0.78, -0.8, 1.9, 0.78, grain)
  desk.front(0x826f58, 0.12, 0.771, -0.409, 1.9, 0.007)
  for (const x of [-0.78, 1.02]) {
    desk.box(dark, x, 0.373, -0.85, 0.052, 0.738, 0.62)
    desk.box(rubber, x, 0.029, -0.85, 0.072, 0.058, 0.68)
    shade.top(0, x, 0.002, -0.85, 0.42, 1.06, pad)
  }
  shade.top(0, 0.12, 0.002, -0.8, 2.64, 1.54, pad)
  desk.box(0x454f4d, 0, 0.875, -1.025, 0.119, 0.165, 0.073)
  desk.front(0x68716c, 0, 0.875, -0.987, 0.086, 0.157)
  desk.box(dark, 0, 0.788, -0.962, 0.368, 0.016, 0.253)
  desk.box(0x57615b, 0, 0.801, -0.962, 0.351, 0.014, 0.235)
  desk.box(0x3a4441, 0, 0.816, -1.022, 0.151, 0.019, 0.092)
  shade.top(0, 0, 0.781, -0.968, 0.475, 0.343, footprint)
  shade.top(0, 0, 0.809, -1.018, 0.237, 0.13, pad)
  shade.front(0, 0, 0.921, -0.982, 0.117, 0.162, strip)
  keyboard(pivot(into, -0.02, 0.78, -0.623), finish, 0.44)
  const cord: Point[] = [[-0.115, 0.79, -0.7], [-0.12, 0.786, -0.748], [-0.147, 0.786, -0.776], [-0.239, 0.786, -0.8], [-0.273, 0.786, -0.846], [-0.257, 0.786, -0.92], [-0.133, 0.929, -1.05]]
  for (let i = 1; i < cord.length; i++) {
    const a = cord[i - 1]!, b = cord[i]!
    desk.rod(rubber, a, b, 0.0044, 6)
    const direction = Math.atan2(b[2] - a[2], b[0] - a[0])
    const point = (p: Point, s: number): Point => [p[0] + s * 0.013 * Math.sin(direction), 0.7806, p[2] - s * 0.013 * Math.cos(direction)]
    shade.face(0, point(a, -1), point(b, -1), point(b, 1), point(a, 1), strip)
  }
  // A couple of sheets have slipped sideways under the cup.
  const cupX = Math.min(0.872, w / 2 + 0.17), padX = -Math.min(0.649, w / 2 + 0.179)
  const sheets = pivot(into, cupX - 0.008, 0.78, -0.7, 0.3)
  const paper = new Faces(), under = new Faces()
  paper.box(0xb3ac99, 0.013, 0.001, -0.009, 0.21, 0.002, 0.288)
  paper.box(0xd5cebc, 0, 0.003, 0, 0.21, 0.002, 0.29)
  for (let k = 0; k < 14; k++) paper.top(0xa6a994, 0, 0.0043, k * 0.018 - 0.118, 0.178, 0.0011)
  paper.top(0xba9580, -0.069, 0.0043, 0, 0.0016, 0.263)
  paper.mount(sheets, finish.paint)
  under.top(0, 0.006, 0.0006, -0.004, 0.266, 0.341, footprint)
  under.mount(sheets, finish.shade)
  mug(pivot(into, cupX, 0.784, -0.66, -0.5), finish)
  const notes = pivot(into, padX, 0.78, -0.749, -0.17)
  const padTop = new Faces()
  padTop.box(0x737d72, 0, 0.005, 0, 0.218, 0.01, 0.299)
  padTop.box(0xb9c0b6, 0, 0.011, 0, 0.21, 0.007, 0.29)
  padTop.box(dark, 0, 0.016, -0.136, 0.213, 0.006, 0.02)
  padTop.rod(0xc28636, [-0.075, 0.022, 0.028], [0.046, 0.022, -0.061], 0.0065, 6)
  padTop.add(0xd3b78a, new CylinderGeometry(0.0065, 0.001, 0.018, 6).rotateZ(-Math.PI / 2).rotateY(0.636).translate(-0.082, 0.022, 0.033))
  padTop.rod(dark, [-0.089, 0.022, 0.038], [-0.092, 0.022, 0.041], 0.0017, 5)
  padTop.rod(trim, [0.046, 0.022, -0.061], [0.055, 0.022, -0.068], 0.007, 6)
  padTop.rod(0xb04434, [0.055, 0.022, -0.068], [0.063, 0.022, -0.074], 0.006, 6)
  padTop.mount(notes, finish.paint)
  const onDesk = new Faces()
  onDesk.top(0, 0, 0.0006, 0, 0.269, 0.349, footprint)
  onDesk.face(0, [-0.097, 0.015, 0.031], [0.056, 0.015, -0.082], [0.071, 0.015, -0.062], [-0.082, 0.015, 0.051], strip)
  onDesk.mount(notes, finish.shade)
  desk.mount(into, finish.paint)
  shade.mount(into, finish.shade)
}

function consoleDesk(into: Group, finish: Finish, aspect: number, blink: Mesh[]): void {
  const c = pivot(into, CONTROL.x, 0, CONTROL.z, CONTROL.turn), w = CONTROL.tall * aspect
  monitor(pivot(c, 0, CONTROL.y, 0), finish, w, CONTROL.tall, 0.055, 0xff4436)
  const body = new Faces(), shade = new Faces(), width = w + 1.36
  body.box(0x4c5857, 0, 0.42, 0.14, width, 0.84, 0.42)
  body.box(dark, 0, 0.048, 0.133, width + 0.035, 0.096, 0.47)
  body.front(0x313c3c, 0, 0.739, 0.352, width, 0.018)
  shade.top(0, 0, 0.003, 0.135, width * 1.39, 1.09, pad)
  shade.front(0, 0, 0.754, 0.354, width, 0.078, [1, 192, 126, 63])
  for (const s of sides) {
    const x = s * (w / 2 + 0.42)
    body.box(0x505f5e, x, 1.05, 0.02, 0.52, 1.5, 0.4)
    body.front(dark, x, 1.322, 0.221, 0.461, 0.879)
    bevel(body, 0x1f282a, 0x71807c, x, 1.322, 0.222, 0.445, 0.86, 0.012, 0.035)
    body.front(0x616d6b, x, 0.402, 0.352, 0.479, 0.584, plate)
    body.box(dark, x, 0.596, 0.358, 0.214, 0.056, 0.016)
    body.box(steel, x, 0.611, 0.371, 0.197, 0.019, 0.031)
    shade.front(0, x, 0.575, 0.354, 0.29, 0.108, pad)
    body.box(0x354140, x, 1.324, 0.067, 0.524, 0.815, 0.022)
    for (const sign of sides) {
      body.front(steel, x + sign * 0.235, 1.34, 0.224, 0.006, 0.839)
      for (const y of [0.94, 1.704]) body.rod(trim, [x + sign * 0.187, y, 0.235], [x + sign * 0.187, y, 0.244], 0.009, 6)
      for (let i = 0; i < 7; i++) body.box(dark, x + sign * 0.26, 1.584 + i * 0.018, 0.14, 0.006, 0.01, 0.113)
    }
    for (let i = 0; i < 7; i++) {
      const at = x - 0.171 + i * 0.057
      body.box(rubber, at, 1.62, 0.239, 0.046, 0.036, 0.01)
      body.front(0x526462, at, 1.62, 0.245, 0.03, 0.018)
      blink.push(lamp(c, i === 5 && s > 0 ? 0xff4436 : 0xdfe9ea, at, 1.62, 0.248, 0.03, 0.018, 0.004))
    }
    for (let i = 0; i < 3; i++) {
      const at = x - 0.13 + i * 0.13, y = 1.138 + ((i * 7 + (s > 0 ? 3 : 0)) % 5) * 0.07
      body.front(0x596462, at, 1.276, 0.236, 0.039, 0.421)
      body.front(rubber, at, 1.276, 0.237, 0.016, 0.405)
      for (let j = 0; j <= 10; j++) body.front(trim, at - 0.04, 1.086 + 0.038 * j, 0.236, j % 5 ? 0.014 : 0.026, 0.005)
      body.box(steel, at, y, 0.258, 0.073, 0.044, 0.04)
      body.front(0xc1c0aa, at, y, 0.28, 0.069, 0.008)
      shade.front(0, at, y - 0.018, 0.238, 0.13, 0.093, pad)
      body.rod(rubber, [at, 0.979, 0.235], [at, 0.979, 0.255], 0.047, 12)
      body.rod(steel, [at, 0.979, 0.255], [at, 0.979, 0.288], 0.031, 10)
      body.front(0xd2d0b8, at, 0.995, 0.289, 0.006, 0.022)
      shade.front(0, at, 0.964, 0.236, 0.152, 0.142, oval)
    }
    for (let k = 0; k < 3; k++) body.front(rubber, x, 1.535 + 0.013 * k, 0.237, 0.365, 0.006)
  }
  body.mount(c, finish.paint)
  shade.mount(c, finish.shade)

  const slope = pivot(c, 0, 0.83, 0.3)
  slope.rotation.x = 0.16
  const deck = new Faces(), contact = new Faces()
  deck.box(0x313c3e, 0, 0, 0, width + 0.02, 0.05, 0.42)
  deck.front(0x556462, 0, 0.009, 0.211, width + 0.02, 0.008)
  contact.top(0, 0, 0.026, -0.143, width, 0.131, strip)
  for (const s of sides) {
    const side = Math.max(0.1, w / 2 - 0.23), x = s * (0.314 + side / 2)
    deck.top(0x3e494a, x, 0.026, 0.045, side, 0.263, plate)
    contact.top(0, s * (w / 2 + 0.382), 0.028, -0.083, 0.6, 0.216, pad)
  }
  deck.mount(slope, finish.paint)
  contact.mount(slope, finish.shade)
  keyboard(pivot(slope, 0, 0.025, 0.033), finish, 0.5)
}

function room(aspect: number): { readonly scene: Scene; readonly lights: { readonly builder: PointLight; readonly control: PointLight }; readonly blink: readonly Mesh[] } {
  const scene = new Scene()
  scene.background = new Color(0x050607)
  scene.fog = new Fog(0x050607, 3.5, 11)
  const g = new Group()
  scene.add(g)
  const finish = finishes(), blink: Mesh[] = []
  shell(g, finish)
  desk(g, finish, aspect)
  consoleDesk(g, finish, aspect, blink)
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
  // The window may have changed since the room was prepared.
  if (kept && kept.aspect !== width / height) free(kept.made.scene)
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
      // It is over before the whole monitor is in view: drawn back and still striped, the alarm on it could not be read (2026-12-31).
      const fuzz = Math.max(0, Math.min(1, t / 0.1)) * (1 - ease(t, [0.3, 0.56]))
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
  const materials = new Set<Material>()
  scene.traverse((o) => {
    if (!(o instanceof Mesh)) return
    o.geometry.dispose()
    materials.add(o.material)
  })
  for (const m of materials) {
    if (m instanceof MeshLambertMaterial || m instanceof MeshBasicMaterial) m.map?.dispose()
    m.dispose()
  }
}
export const TURN_CSS = `body:has(.ctl-holder) .corner{visibility:hidden}
.ctl-noise{position:absolute;inset:0;pointer-events:none;opacity:0;background-image:linear-gradient(0deg,transparent 0 46%,rgba(235,255,250,.5) 50%,rgba(10,30,34,.55) 54%,transparent 60%),repeating-linear-gradient(0deg,rgba(3,14,18,.46) 0 2px,rgba(210,240,235,.06) 2px 4px);background-size:100% 640px,200px 200px}`
