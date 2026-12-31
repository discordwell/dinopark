import * as T from 'three'
import { keepsItsCorners } from '../../../gfx/form/bySize.ts'
import type { AssetInstance } from '../../../contract/assets.ts'
import type { Look as Traits } from '../../../core/data/genes.ts'

export const sea = '#136372',
  ink = '#123849',
  blue = '#2ec4c7',
  glass = '#107e96',
  gold = '#ffb928',
  lemon = '#ffe467',
  red = '#ed4034',
  orange = '#ff793a',
  brick = '#ae3537',
  paper = '#fff5d5',
  cream = '#ffdd99',
  mint = '#94ebe3',
  green = '#148363',
  lime = '#a7cf39'
export type V = [number, number, number]
export type Rect = [number, number, number, number]
export const PI = Math.PI,
  tau = 2 * PI
export function random(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export function arc(i: number, count: number) {
  return [Math.sin((tau * i) / count), Math.cos((tau * i) / count)] as const
}
export const tile = {
  enamel: 0,
  print: 1,
  lawn: 2,
  walk: 3,
  hide: 4,
  lit: 5,
  stop: 6,
  ad: 7,
  pin: 8,
  cap: 9,
  tooth: 10,
  enamelRed: 11,
  number: 12,
  skin: 13,
  paddock: 14,
  leaflet: 15,
  sky: 16,
  water: 17,
  bank: 18,
  kerb: 19,
  paving: 20,
  display: 21, // folded crest, quills or tongue
  flushed: 22, // the same tissue on a warning animal
  threshold: 23,
  tunnelFloor: 24,
  brush: 25,
  flank: 26,
  joint: 27,
  fence: 28,
  lantern: 29,
  cladding: 30,
  alarm: 31,
  lab: 32,
  dome: 33,
  rail: 34,
  wire: 35,
  moat: 36,
  lagoon: 37,
  glade: 38,
  summit: 39,
  shore: 41,
  shade: 42,
  slope: 43,
  gateSign: 44,
  outcrop: 45,
  pond: 46,
  security: 47,
  shutter: 48,
  awning: 49,
  conduit: 50,
  hatch: 51,
  pelt: 52,
  uniform: 53,
  scotchlite: 54,
  talon: 55,
  spoor: 56,
  evening: 57, // by day its own ink, whichever way it faces; as the evening comes it is lit from behind, warm (day only)
  runwaySign: 58,
  garden: 59,
  lens: 60, // backlit glass, with its own dark mask
  socket: 61,
  frontage: 62,
  apron: 63,
  rackGlass: 64,
  counterSign: 65,
  wayOut: 66,
  aircraft: 67,
  navigation: 68,
  cone: 69,
  track: 74,
  bankRail: 75,
  armour: 76,
  interlock: 77,
  wicket: 78,
  mast: 79,
  beaconWhite: 80,
  breath: 81,
  land: 82, // the land world's bare ground, src/game/scene/land.ts
  brook: 83, // and its stream
  sedge: 84, // reeds and ferns growing out of the land at a height of their own (the map's u), bending round you; a fern's leaves are cut (`frond`)
  leafage: 85, // a clipped hedge: small leaves over a flat face
  lip: 87, // the wet painted stone along an open drop (LAND.brink): the low sky lies on it, and the rain runs over
  stone: 95, // a stone of a walk that wears its pen (corner/walk.ts): the paving's own, in its own ink
  mound: 96, // the lawn drawn over something raised: the grass of the place, bright to the sun and dark away from it (day only)
  bankside: 97, // the lawn of a bank (game/builder/dayRelief.ts): the grass or sand of the place in a few flat tones, by how it lies to the sun (day only)
  farland: 88, // the lie of the land past the fog, dark against the lit air (src/game/scene/land.ts)
  skyline: 86, // a house of a heart past the fog: its outline against the lit air (built.far)
}
/** Over a surface's own number: what holds up something seen past the fog (tile.wicket). Lit as its kind is near by; in the fog it goes to dark iron as what it holds does, and no tank hangs in the air over legs the fog took. */
export const HOLDS = 0.12

export interface Press {
  night: boolean
  stock: T.ShaderMaterial
  /** The night's stock for what is mixed over what stands behind it (frontage.ts). */
  fades?: T.ShaderMaterial
  shadow?: T.ShaderMaterial
  /** Whose body is being cut: what its genes show (bodies/). Absent for a kind as it is drawn everywhere, and for all else. */
  traits?: Traits
}

/** Metres a leaf goes to and fro for each metre it is over its root, and how much less it is the higher it hangs: a flower by a hand's breadth, the top of a palm by half a metre. */
const SWAY = { near: 0.085, stiff: 0.13 } as const

/** A plant as `draw` has it, going with the wind from its root up (`Cut.grows`): from where it is drawn, or from the place it is given first. */
export const growing = <A extends unknown[]>(draw: (m: Cut, ...of: A) => void) => (m: Cut, ...of: A): void => m.grows(() => draw(m, ...of))
export const growingAt = <A extends unknown[]>(draw: (m: Cut, x: number, y: number, z: number, ...of: A) => void) => (m: Cut, x: number, y: number, z: number, ...of: A): void => m.grows(() => draw(m, x, y, z, ...of), [x, y, z])

// One buffer per rigid moving piece. Colours are display inks, never linear-light albedo.
export class Cut {
  readonly press: Press
  private p: number[] = []
  private c: number[] = []
  private uv: number[] = []
  private matrix = new T.Matrix4()
  private v = new T.Vector3()
  surface = tile.enamel
  /** Where the hide of an animal with traits of its own lies, three numbers a corner (`layHide`). */
  private pelt?: number[]
  /** What grows here goes with the wind by day: two numbers a corner, the metres it goes to and fro and the beat it does it to (press.ts `sway`). */
  private sway?: number[]
  private growing: { readonly foot: number; readonly beat: number } | null = null
  constructor(press: Press) {
    this.press = press
    if (press.traits) this.pelt = []
  }
  get vertexCount() {
    return this.p.length / 3
  }
  get night() {
    return this.press.night
  }
  at(center: V, yaw: number, draw: () => void, scale: number | V = 1, roll = 0, pitch = 0) {
    const m = this.matrix
    const local = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, 'YXZ'))
    local.scale(typeof scale === 'number' ? new T.Vector3(scale, scale, scale) : new T.Vector3(...scale))
    this.matrix = m.clone().multiply(local.setPosition(...center))
    draw()
    this.matrix = m
  }
  /** What `draw` cuts has its root where it stands and bends in the wind, the more the higher over it; of one plant in another, the outer one is the plant. */
  grows(draw: () => void, root: V = [0, 0, 0]) {
    if (this.night || this.growing) return draw()
    const [x, y, z] = this.v.set(...root).applyMatrix4(this.matrix).toArray()
    this.growing = { foot: y, beat: (x * 0.37 + z * 0.59) % tau }
    draw()
    this.growing = null
  }
  /** From here on all that is cut is one plant, whose root is on the ground there. */
  rooted(x = 0, z = 0) {
    if (!this.night) this.growing = { foot: 0, beat: (x * 0.37 + z * 0.59) % tau }
  }
  /** Another ink for each, while something cut for the night is printed for the day. */
  inks: ((ink: number) => number) | null = null
  private point(a: V, ink: number, u: number, v: number) {
    const n = this.inks === null ? ink : this.inks(ink)
    this.v
      .set(...a)
      .applyMatrix4(this.matrix)
      .toArray(this.p, this.p.length)
    this.c.push((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, this.surface)
    this.uv.push(u / 1024, 1 - v / 1024)
    this.pelt?.push(0, 0, 0)
    if (this.growing) {
      this.sway ??= new Array<number>(2 * (this.vertexCount - 1)).fill(0)
      const over = Math.max(0, this.p.at(-2)! - this.growing.foot)
      this.sway.push((SWAY.near * over) / (1 + SWAY.stiff * over), this.growing.beat)
    } else this.sway?.push(0, 0)
  }
  /**
   * Notes for the last six corners where each lies on the piece's own hide: across and up from its middle line, and along it.
   * The first ring-joined shape of a cut is its hide; horns, plates and claws that follow are not.
   */
  private skinned?: boolean
  hideOnce() {
    const first = this.pelt !== undefined && !this.skinned
    this.skinned = true
    return first
  }
  layHide(corners: readonly V[]) {
    const from = this.pelt!.length - 3 * corners.length
    corners.forEach((c, i) => c.forEach((v, j) => (this.pelt![from + 3 * i + j] = v)))
  }
  /** The corners of what was grown on it after its own cut. */
  crowned: readonly [first: number, last: number] = [0, 0]
  /** How far behind its own zero it reaches. */
  behind(): number {
    let z = 0
    for (let i = 2; i < this.p.length; i += 3) z = Math.min(z, this.p[i]!)
    return z
  }
  /** Every facet cut so far, its ink and its surface: for whoever sets it on a body of its own (src/game/horror/own.ts). */
  facets(each: (corners: readonly [V, V, V], ink: number, surface: number) => void) {
    const at = (i: number): V => [this.p[3 * i]!, this.p[3 * i + 1]!, this.p[3 * i + 2]!]
    for (let i = 0; i < this.vertexCount; i += 3) {
      const [r, g, b, w] = [0, 1, 2, 3].map((j) => this.c[4 * i + j]!) as [number, number, number, number]
      each([at(i), at(i + 1), at(i + 2)], (Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255), w)
    }
  }
  /** Moves every corner cut so far, or those since `from` were (`vertexCount`): an animal is made lean or stout before its joints are known, a stone's foot goes down to its ground. */
  reshape(move: (p: V) => V, from = 0) {
    for (let i = 3 * from; i < this.p.length; i += 3) move([this.p[i]!, this.p[i + 1]!, this.p[i + 2]!]).forEach((v, j) => (this.p[i + j] = v))
  }
  tri(color: string, a: V, b: V, c: V) {
    const n = parseInt(color.slice(1), 16)
    this.point(a, n, 0, 0)
    this.point(b, n, 0, 0)
    this.point(c, n, 0, 0)
  }
  // Blend from edge AB to DC. Keep a single print and shared edge values.
  wash(from: string, to: string, a: V, b: V, c: V, d: V) {
    const first = parseInt(from.slice(1), 16), last = parseInt(to.slice(1), 16)
    this.point(a, first, 0, 0)
    this.point(b, first, 0, 0)
    this.point(c, last, 0, 0)
    this.point(a, first, 0, 0)
    this.point(c, last, 0, 0)
    this.point(d, last, 0, 0)
  }
  quad(color: string, a: V, b: V, c: V, d: V, rect?: Rect) {
    const n = parseInt(color.slice(1), 16)
    const [u, v, w, h] = rect ?? [0, 0, 0, 0]
    this.point(a, n, u, v + h)
    this.point(b, n, u + w, v + h)
    this.point(c, n, u + w, v)
    this.point(a, n, u, v + h)
    this.point(c, n, u + w, v)
    this.point(d, n, u, v)
  }
  /** One piece of a fern's leaf (tile.sedge), growing at height `foot`: `along` the rib, 0 to 1, and `off` it, -1 to 1, at each corner, by which its leaflets are cut. */
  frond(color: string, foot: number, corners: readonly (readonly [at: V, along: number, off: number])[]) {
    const n = parseInt(color.slice(1), 16)
    const [a, b, c, d] = corners
    for (const [at, along, off] of [a!, b!, c!, a!, c!, d!]) this.point(at, n, foot * 1024, 1024 * (1 - (along + 2 * Math.round(101 + 100 * off))))
  }
  /** One corner of a reed (tile.sedge), growing at height `foot`; `says`, below 2 and never 1: which way it is broad and on which side of it the corner stands (land.ts `reeds`). */
  reed(color: string, foot: number, at: V, says: number) {
    this.point(at, parseInt(color.slice(1), 16), foot * 1024, 1024 * (1 - says))
  }
  label(rect: Rect, x: number, y: number, z: number, w: number, h: number, ad = false, bothSides = false) {
    const prev = this.surface
    const first = this.c.length
    this.surface = this.night && prev === tile.number ? tile.number : ad ? tile.ad : tile.print
    this.quad(
      '#ffffff',
      [x - w / 2, y - h / 2, z],
      [x + w / 2, y - h / 2, z],
      [x + w / 2, y + h / 2, z],
      [x - w / 2, y + h / 2, z],
      rect,
    )
    // A loose sign needs the same reading direction on each face. The unused red
    // channel holds the negative sum of the U bounds. Leave directional arrows alone.
    if (bothSides) {
      const axis = (2 * rect[0] + rect[2]) / 1024
      for (let i = first; i < this.c.length; i += 4) this.c[i] = -axis
    }
    this.surface = prev
  }
  panel(color: string, x: number, y: number, z: number, w: number, h: number) {
    this.quad(
      color,
      [x - w / 2, y - h / 2, z],
      [x + w / 2, y - h / 2, z],
      [x + w / 2, y + h / 2, z],
      [x - w / 2, y + h / 2, z],
    )
  }
  /**
   * Without its `under` face, a thin board at eye height keeps still at night: corners snap to quarters of a printed pixel, so its lower
   * edge often lies on the very middle of a row, where front and under-face are equally deep. The one cut last is printed there, and an
   * under-face seen from behind is lit as if it lay on top: a row of lamplight along the whole board, for one picture.
   */
  box(color: string, x: number, y: number, z: number, w: number, h: number, d: number, under = true) {
    const a = x - w / 2,
      b = x + w / 2,
      l = y - h / 2,
      t = y + h / 2,
      f = z + d / 2,
      k = z - d / 2
    this.quad(color, [a, l, f], [b, l, f], [b, t, f], [a, t, f])
    this.quad(color, [b, l, k], [a, l, k], [a, t, k], [b, t, k])
    this.quad(color, [a, l, k], [a, l, f], [a, t, f], [a, t, k])
    this.quad(color, [b, l, f], [b, l, k], [b, t, k], [b, t, f])
    this.quad(color, [a, t, f], [b, t, f], [b, t, k], [a, t, k])
    if (under) this.quad(color, [a, l, k], [b, l, k], [b, l, f], [a, l, f])
  }
  // Join horizontal rings from bottom up. A strip can be inked per sector.
  lathe(
    color: string | ((i: number, j: number) => string),
    rings: [number, number, number, number?, number?][],
    count = 10,
    caps = true,
  ) {
    const loops = rings.map(([y, rx, rz, x = 0, z = 0]) =>
      ring(count, (s, c) => [x + rx * s, y, z + rz * c]))
    joinRings(this, loops, (j, i) => typeof color === 'string' ? color : color(i, j), false, caps,
      () => rings.map(([y, rx, rz]) => ring(count, (s, c) => [rx * s, rz * c, y])))
  }
  post(col: string, x: number, y: number, z: number, r: number, h: number, top = r, n = 8) {
    this.lathe(
      col,
      [
        [y - h / 2, r, r, x, z],
        [y + h / 2, top, top, x, z],
      ],
      n,
    )
  }
  beam(col: string, a: V, b: V, width: number, depth = width) {
    const m = this.matrix,
      dir = new T.Vector3(...b).sub(new T.Vector3(...a))
    const length = dir.length()
    const rot = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())
    this.matrix = m.clone().multiply(new T.Matrix4().makeRotationFromQuaternion(rot).setPosition(...a))
    this.box(col, 0, length / 2, 0, width, length, depth)
    this.matrix = m
  }
  disc(col: string, x: number, y: number, z: number, rx: number, rz: number, n = 16, rough = 0) {
    const points = Array.from({ length: n }, (_, i): V => {
      const [s, c] = arc(i, n),
        f = 1 + rough * (0.57 * Math.sin((i * 6 * PI) / n) + 0.43 * Math.cos((i * 10 * PI) / n))
      return [x + s * rx * f, y, z + c * rz * f]
    })
    for (let i = 0; i < n; i++) this.tri(col, [x, y, z], points[i]!, points[(i + 1) % n]!)
  }
  /** Something in it lies otherwise than it looks (staffway/under.ts): from far off, too, it keeps all its corners (src/gfx/form/bySize.ts `keepsItsCorners`). */
  exact = false
  private shadowVertices?: number
  private silhouette?: number[]
  /** What casts this cut's shadow in place of its own shape: drawn where the cut is being drawn, and with what was given before. */
  shadowShape(draw: (m: Cut) => void) {
    const proxy = new Cut(this.press)
    proxy.matrix = this.matrix
    if (!this.night) draw(proxy)
    this.silhouette = [...(this.silhouette ?? []), ...proxy.p]
  }
  endShadow() {
    this.shadowVertices = this.p.length / 3
  }
  finish(cast = true) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    geo.setAttribute('paint', new T.Float32BufferAttribute(this.c, 4))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    if (this.sway) geo.setAttribute('sway', new T.Float32BufferAttribute(this.sway, 2))
    if (this.pelt) {
      geo.userData.pelt = this.pelt
      geo.userData.crowned = this.crowned
      geo.userData.half = this.pelt.reduce((w, x, i) => (i % 3 ? w : Math.max(w, x)), 0)
    }
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, this.press.stock)
    if (this.exact) keepsItsCorners(mesh)
    if (cast && !this.night) {
      if (this.silhouette) geo.userData.silhouette = new T.Float32BufferAttribute(this.silhouette, 3)
      geo.userData.casts = (this.silhouette?.length ?? this.p.length) / 3
      if (!this.silhouette && this.shadowVertices !== undefined) geo.userData.casts = this.shadowVertices
    }
    return mesh
  }
}

export function instance(
  root: T.Object3D,
  lengths: Record<string, number> = {},
  setPose: (clip: string, t: number) => void = () => {},
): AssetInstance {
  return {
    root,
    clips: Object.keys(lengths),
    setPose,
    clipLength: (clip) => (Object.hasOwn(lengths, clip) ? lengths[clip]! : 0),
    dispose() {
      const geometries = new Set<T.BufferGeometry>()
      root.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose()
        if (o instanceof T.Mesh) geometries.add(o.geometry)
      })
      for (const geo of geometries) geo.dispose()
    },
  }
}

export function ring(count: number, point: (s: number, c: number, i: number) => V) {
  return Array.from({ length: count }, (_, i) => point(...arc(i, count), i))
}

// Keep the same quad diagonals for both axes. Reverse winding on the Z sections.
function joinRings(m: Cut, rings: V[][], paint: (row: number, sector: number) => string, alongZ: boolean, caps: boolean, hide?: () => V[][]) {
  const n = rings[0]!.length
  const on = hide && m.hideOnce() ? hide() : undefined
  for (let j = 1; j < rings.length; j++) {
    const a = rings[j - 1]!, b = rings[j]!
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n
      if (alongZ) m.quad(paint(j - 1, i), a[i]!, b[i]!, b[k]!, a[k]!)
      else m.quad(paint(j - 1, i), a[i]!, a[k]!, b[k]!, b[i]!)
      if (!on) continue
      const p = on[j - 1]!, q = on[j]!, far = alongZ ? [q[i]!, q[k]!, q[k]!, p[k]!] : [p[k]!, q[k]!, q[k]!, q[i]!]
      m.layHide([p[i]!, far[0]!, far[1]!, p[i]!, far[2]!, far[3]!])
    }
  }
  if (!caps) return
  for (const j of [0, rings.length - 1]) {
    const r = rings[j]!, reverse = Boolean(j) === alongZ
    for (let i = 1; i < n - 1; i++)
      m.tri(paint(Math.max(0, j - 1), i), r[0]!, r[reverse ? i + 1 : i]!, r[reverse ? i : i + 1]!)
  }
}

// A cross section along Z, listed from the far end towards the viewer. The
// centre can wander in both axes, e.g. from the radius to the metacarpals.
export type Section = [z: number, y: number, w: number, h: number, x?: number]
export function loft(
  m: Cut,
  sections: Section[],
  color: string | ((row: number, sector: number) => string),
  count = 8,
) {
  const rings = sections.map(([z, y, w, h, x = 0]) =>
    ring(count, (s, c) => [x + w * s, y + h * c, z]))
  joinRings(m, rings, (j, i) => typeof color === 'string' ? color : color(j, i), true, true,
    () => sections.map(([z, , w, h]) => ring(count, (s, c) => [w * s, h * c, z])))
}
