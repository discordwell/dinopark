/**
 * The park by day as something to walk in (R444): the very triangles that are drawn, by the metres of ground they lie over. What stops a man is what
 * stands between his knees and his crown where he goes, what carries him is the highest face under his feet; so there is nothing he bumps into that he does not see,
 * whatever anybody builds or draws. Whoever fills it says of each triangle what sort it is (game/areas/footing.ts).
 */
export const SORT = {
  /** A house, a fence, a bench, a bank: it stops him and it carries him. */
  thing: 0,
  /** What grows: its stem and its crown stop him, he wades through its leaves, and it carries nobody. */
  plant: 1,
  /** Water: he does not go in where it is deeper than his soles. */
  water: 2,
} as const
export type Sort = (typeof SORT)[keyof typeof SORT]

export const MAN = {
  radius: 0.35,
  /** What a foot takes in its stride, as by night (data/ground.ts HEIGHTS.step), and how tall he is. */
  step: 0.45,
  tall: 1.72,
  /** Between these heights over his feet a plant stops him. */
  plant: { from: 0.9, to: 1.3 },
  /** Metres a second a second he falls by. */
  falls: 9.8,
} as const

/** Metres of a square of the net, and how high up anything can matter to one who walks. */
const NET = 1.5, TOP = 14
/** Flatter than this on the lawn it is paper on the ground: it matters only where it lies over water. */
const PAPER = 0.12
/** A share of a face's area that lies level: less, and nobody stands on it. */
const LEVEL = 0.5
/** So much of him may be left in a thing after he has been put out of it, and how far one push goes past it. */
const LEFT_IN = 0.02, SKIN = 1e-3
/** Metres he goes at a time. */
const STRIDE = 0.14

export interface DrawnWorld {
  /** Nine numbers a triangle. */
  readonly at: Float32Array
  readonly sort: Uint8Array
  /** Of water: how deep it is at each corner, any unit, below nothing where it is sand. Three a triangle. */
  readonly deep: Float32Array
  readonly x0: number
  readonly z0: number
  readonly cols: number
  readonly rows: number
  /** Where each square's triangles begin in `list`. */
  readonly from: Uint32Array
  readonly list: Uint32Array
  /** Others that lie beside it and are walked on with it, as one ground: the zones next to the one he is in. */
  readonly beside?: readonly Beside[]
}
/** Another ground, read by itself in metres of its own, and where those begin in this one's. */
export interface Beside { readonly w: DrawnWorld; readonly x: number; readonly z: number }
const ALONE: readonly Beside[] = []
export interface WorldMaker {
  add(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, sort: Sort, da?: number, db?: number, dc?: number): void
  /** Sorts them by the ground they lie over, a piece at each asking; and at once. */
  finish(): Generator<undefined, DrawnWorld>
  done(): DrawnWorld
}
/** Triangles in a piece of that. */
const PIECE = 12_000

/** `box`: the ground he can be on, metres. */
export function worldMaker(box: { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number }): WorldMaker {
  let at = new Float32Array(9 << 16), sort = new Uint8Array(1 << 16), deep = new Float32Array(3 << 16), n = 0
  const cols = Math.ceil((box.x1 - box.x0) / NET), rows = Math.ceil((box.z1 - box.z0) / NET)
  /** Flat on the lawn, and no water. */
  const isPaper = (t: number): boolean => sort[t] !== SORT.water && at[t * 9 + 1]! < PAPER && at[t * 9 + 4]! < PAPER && at[t * 9 + 7]! < PAPER
  const squares = (t: number, each: (c: number) => void): void => {
    const o = t * 9, x = (v: number): number => Math.min(cols - 1, Math.max(0, Math.floor((v - box.x0) / NET))), z = (v: number): number => Math.min(rows - 1, Math.max(0, Math.floor((v - box.z0) / NET)))
    const i0 = x(Math.min(at[o]!, at[o + 3]!, at[o + 6]!)), i1 = x(Math.max(at[o]!, at[o + 3]!, at[o + 6]!)), j0 = z(Math.min(at[o + 2]!, at[o + 5]!, at[o + 8]!)), j1 = z(Math.max(at[o + 2]!, at[o + 5]!, at[o + 8]!))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) each(j * cols + i)
  }
  return {
    add(ax, ay, az, bx, by, bz, cx, cy, cz, s, da = 0, db = 0, dc = 0) {
      if (Math.min(ay, by, cy) > TOP || Math.max(ax, bx, cx) < box.x0 || Math.min(ax, bx, cx) > box.x1 || Math.max(az, bz, cz) < box.z0 || Math.min(az, bz, cz) > box.z1) return
      if (n === sort.length) {
        const more = <T extends Float32Array | Uint8Array>(a: T, to: T): T => { to.set(a); return to }
        at = more(at, new Float32Array(at.length * 2)); sort = more(sort, new Uint8Array(sort.length * 2)); deep = more(deep, new Float32Array(deep.length * 2))
      }
      at.set([ax, ay, az, bx, by, bz, cx, cy, cz], n * 9)
      deep[n * 3] = da; deep[n * 3 + 1] = db; deep[n * 3 + 2] = dc
      sort[n++] = s
    },
    *finish() {
      const wet = new Uint8Array(cols * rows), from = new Uint32Array(cols * rows + 1), rests = (t: number): boolean => t % PIECE === PIECE - 1
      for (let t = 0; t < n; t++) if (sort[t] === SORT.water) squares(t, (c) => { wet[c] = 1 })
      yield
      // Paper on the lawn is of use where there is water under it: a bridge.
      const mine = (t: number, each: (c: number) => void): void => { if (isPaper(t)) squares(t, (c) => { if (wet[c] === 1) each(c) }); else squares(t, each) }
      const counts = (c: number): void => { from[c + 1]!++ }
      for (let t = 0; t < n; t++) { mine(t, counts); if (rests(t)) yield }
      for (let c = 0; c < cols * rows; c++) from[c + 1]! += from[c]!
      yield
      const list = new Uint32Array(from[cols * rows]!), next = from.slice()
      for (let t = 0; t < n; t++) { mine(t, (c) => { list[next[c]!++] = t }); if (rests(t)) yield }
      return { at: at.subarray(0, n * 9), sort: sort.subarray(0, n), deep: deep.subarray(0, n * 3), x0: box.x0, z0: box.z0, cols, rows, from, list }
    },
    done() { const it = this.finish(); let r = it.next(); while (!r.done) r = it.next(); return r.value },
  }
}

/** Whoever is in his way and moves himself: a round one, so many metres to its rim. */
export interface Round { readonly x: number; readonly z: number; readonly r: number }
export interface Stand {
  readonly x: number
  readonly z: number
  /** His feet, metres over the lawn, and how fast they fall. */
  readonly feet: number
  readonly falls: number
}

/** The squares of the net within `r` of a place. */
function* near(w: DrawnWorld, x: number, z: number, r: number): Generator<number> {
  const i0 = Math.max(0, Math.floor((x - r - w.x0) / NET)), i1 = Math.min(w.cols - 1, Math.floor((x + r - w.x0) / NET)), j0 = Math.max(0, Math.floor((z - r - w.z0) / NET)), j1 = Math.min(w.rows - 1, Math.floor((z + r - w.z0) / NET))
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) yield j * w.cols + i
}
/** Where a triangle is over a place: its corners' shares there; false where it is beside it, or stands on edge. */
const shares = [0, 0, 0]
function over(at: Float32Array, o: number, x: number, z: number): boolean {
  const ax = at[o]!, az = at[o + 2]!, bx = at[o + 3]!, bz = at[o + 5]!, cx = at[o + 6]!, cz = at[o + 8]!
  const all = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
  if (Math.abs(all) < 1e-7) return false
  const b = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / all, c = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / all
  if (b < -1e-6 || c < -1e-6 || b + c > 1 + 1e-6) return false
  shares[0] = 1 - b - c; shares[1] = b; shares[2] = c
  return true
}
const heightHere = (at: Float32Array, o: number): number => at[o + 1]! * shares[0]! + at[o + 4]! * shares[1]! + at[o + 7]! * shares[2]!
/** How level a triangle lies, 0 to 1. */
function level(at: Float32Array, o: number): number {
  const ux = at[o + 3]! - at[o]!, uy = at[o + 4]! - at[o + 1]!, uz = at[o + 5]! - at[o + 2]!, vx = at[o + 6]! - at[o]!, vy = at[o + 7]! - at[o + 1]!, vz = at[o + 8]! - at[o + 2]!
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz)
  return l < 1e-9 ? 0 : Math.abs(ny) / l
}

/** What carries him at a place whose feet are at `feet`: the highest face no more than a step over them, or the lawn. */
export function floorAt(w: DrawnWorld, x: number, z: number, feet: number): number {
  let best = 0
  for (const b of w.beside ?? ALONE) best = Math.max(best, floorAt(b.w, x - b.x, z - b.z, feet))
  for (const c of near(w, x, z, 0)) for (let k = w.from[c]!; k < w.from[c + 1]!; k++) {
    const t = w.list[k]!, o = t * 9
    if (w.sort[t] !== SORT.thing || !over(w.at, o, x, z)) continue
    const y = heightHere(w.at, o)
    if (y > best && y <= feet + MAN.step && level(w.at, o) >= LEVEL) best = y
  }
  return best
}
/** Whether he would stand in water there: it is deeper than his soles, and nothing lies over it. */
export function wetAt(w: DrawnWorld, x: number, z: number, feet: number): boolean {
  let { water, dry } = depthsAt(w, x, z, feet)
  for (const b of w.beside ?? ALONE) { const d = depthsAt(b.w, x - b.x, z - b.z, feet); water = Math.max(water, d.water); dry = Math.max(dry, d.dry) }
  return water > -Infinity && dry <= water + 0.004
}
/** The highest water he would stand in at a place, and the highest thing that would carry him over it. */
function depthsAt(w: DrawnWorld, x: number, z: number, feet: number): { readonly water: number; readonly dry: number } {
  let water = -Infinity, dry = -Infinity
  for (const c of near(w, x, z, 0)) for (let k = w.from[c]!; k < w.from[c + 1]!; k++) {
    const t = w.list[k]!, o = t * 9
    if (w.sort[t] === SORT.plant || !over(w.at, o, x, z)) continue
    const y = heightHere(w.at, o)
    if (y > feet + MAN.step) continue
    if (w.sort[t] === SORT.water) { if (w.deep[t * 3]! * shares[0]! + w.deep[t * 3 + 1]! * shares[1]! + w.deep[t * 3 + 2]! * shares[2]! > 0) water = Math.max(water, y) } else if (level(w.at, o) >= LEVEL) dry = Math.max(dry, y)
  }
  return { water, dry }
}

const poly = new Float64Array(24), cut = new Float64Array(24)
/** Keeps of a flat many-cornered face (x, y, z each) what is over (`up`) or under a height; how many corners are left. */
function clip(from: Float64Array, n: number, to: Float64Array, y: number, up: boolean): number {
  let m = 0
  for (let i = 0; i < n; i++) {
    const p = i * 3, q = ((i + 1) % n) * 3, a = from[p + 1]! - y, b = from[q + 1]! - y, inA = up ? a >= 0 : a <= 0, inB = up ? b >= 0 : b <= 0
    if (inA) { to[m * 3] = from[p]!; to[m * 3 + 1] = from[p + 1]!; to[m * 3 + 2] = from[p + 2]!; m++ }
    if (inA !== inB) { const k = a / (a - b); to[m * 3] = from[p]! + (from[q]! - from[p]!) * k; to[m * 3 + 1] = y; to[m * 3 + 2] = from[p + 2]! + (from[q + 2]! - from[p + 2]!) * k; m++ }
  }
  return m
}
const push = { x: 0, z: 0, by: 0 }
/** The deepest that anything is in him at a place, as the way out of it in `push`. */
function deepest(w: DrawnWorld, x: number, z: number, feet: number, rounds: readonly Round[]): void {
  const r = MAN.radius
  push.by = 0
  for (const q of rounds) {
    const dx = x - q.x, dz = z - q.z, d = Math.sqrt(dx * dx + dz * dz), by = q.r + r - d
    if (by > push.by) { push.by = by; push.x = d > 1e-6 ? dx / d : 1; push.z = d > 1e-6 ? dz / d : 0 }
  }
  deepestIn(w, x, z, feet)
  for (const b of w.beside ?? ALONE) deepestIn(b.w, x - b.x, z - b.z, feet)
}
/** What of one ground is deeper in him than `push` has it. */
function deepestIn(w: DrawnWorld, x: number, z: number, feet: number): void {
  const r = MAN.radius
  for (const c of near(w, x, z, r)) for (let k = w.from[c]!; k < w.from[c + 1]!; k++) {
    const t = w.list[k]!, o = t * 9, s = w.sort[t]
    if (s === SORT.water) continue
    const lo = feet + (s === SORT.plant ? MAN.plant.from : MAN.step), hi = feet + (s === SORT.plant ? MAN.plant.to : MAN.tall), { at } = w
    const y0 = at[o + 1]!, y1 = at[o + 4]!, y2 = at[o + 7]!
    if ((y0 <= lo && y1 <= lo && y2 <= lo) || (y0 >= hi && y1 >= hi && y2 >= hi)) continue
    if (Math.min(at[o]!, at[o + 3]!, at[o + 6]!) > x + r || Math.max(at[o]!, at[o + 3]!, at[o + 6]!) < x - r || Math.min(at[o + 2]!, at[o + 5]!, at[o + 8]!) > z + r || Math.max(at[o + 2]!, at[o + 5]!, at[o + 8]!) < z - r) continue
    for (let i = 0; i < 9; i++) poly[i] = at[o + i]!
    const m = clip(cut, clip(poly, 3, cut, lo, true), poly, hi, false)
    if (m < 2) continue
    // The nearest point of its shadow on the ground; within it he is put out by its nearest edge.
    let best = Infinity, bx = 0, bz = 0, sign = 0, inside = m > 2
    for (let i = 0; i < m; i++) {
      const p = i * 3, q = ((i + 1) % m) * 3, px = poly[p]!, pz = poly[p + 2]!, ex = poly[q]! - px, ez = poly[q + 2]! - pz, l2 = ex * ex + ez * ez
      const side = ex * (z - pz) - ez * (x - px)
      if (l2 > 1e-10) { if (Math.abs(side) < 1e-12) inside = false; else if (sign === 0) sign = Math.sign(side); else if (Math.sign(side) !== sign) inside = false }
      const u = l2 < 1e-10 ? 0 : Math.max(0, Math.min(1, ((x - px) * ex + (z - pz) * ez) / l2)), dx = x - px - ex * u, dz = z - pz - ez * u, d = dx * dx + dz * dz
      if (d < best) { best = d; bx = dx; bz = dz }
    }
    const d = Math.sqrt(best), by = inside && sign !== 0 ? r + d : r - d
    if (by <= push.by) continue
    push.by = by
    if (d < 1e-6) { push.x = 1; push.z = 0 } else { const f = inside && sign !== 0 ? -1 : 1; push.x = (f * bx) / d; push.z = (f * bz) / d }
  }
}
/** A place is on one of the grounds. */
const isOn = (w: DrawnWorld, x: number, z: number): boolean => (x >= w.x0 && z >= w.z0 && x <= w.x0 + w.cols * NET && z <= w.z0 + w.rows * NET) || (w.beside ?? ALONE).some((b) => isOn(b.w, x - b.x, z - b.z))
/** So far round a place there is ground everywhere, his own or that beside it. */
const isAmong = (w: DrawnWorld, x: number, z: number, r: number): boolean => isOn(w, x - r, z - r) && isOn(w, x + r, z - r) && isOn(w, x - r, z + r) && isOn(w, x + r, z + r)
/** Put out of whatever is in him, and back over the edge of what there is; null where there is no room for him. */
function clear(w: DrawnWorld, x: number, z: number, feet: number, rounds: readonly Round[]): { x: number; z: number } | null {
  const r = MAN.radius
  for (let i = 0; i < 10; i++) {
    if (!isAmong(w, x, z, r)) {
      // Of the ground he is on, or of his own.
      const b = w.beside?.find((q) => isOn(q.w, x - q.x, z - q.z)), on = b && !isOn({ ...w, beside: ALONE }, x, z) ? { ...b.w, x0: b.w.x0 + b.x, z0: b.w.z0 + b.z } : w
      x = Math.min(on.x0 + on.cols * NET - r, Math.max(on.x0 + r, x)); z = Math.min(on.z0 + on.rows * NET - r, Math.max(on.z0 + r, z))
    }
    deepest(w, x, z, feet, rounds)
    if (push.by <= SKIN) return { x, z }
    // In the middle of something he is not put out of it at the far side.
    if (push.by > MAN.radius * 2) return null
    x += push.x * (push.by + SKIN); z += push.z * (push.by + SKIN)
  }
  deepest(w, x, z, feet, rounds)
  return push.by < LEFT_IN ? { x, z } : null
}
/** Whether he has room to stand there, with dry ground under him. */
export const roomAt = (w: DrawnWorld, x: number, z: number, feet: number): boolean => { deepest(w, x, z, feet, []); return push.by <= LEFT_IN && !wetAt(w, x, z, feet) }

/** The ways he tries along a shore, as the cosine and the sine of how far each turns from the one he goes: 0, 30, 60 and 80 degrees to either side. */
const ALONG = [[1, 0], [0.866, 0.5], [0.866, -0.5], [0.5, 0.866], [0.5, -0.866], [0.174, 0.985], [0.174, -0.985]] as const

/** He goes by (dx, dz) metres in `dt` seconds: along what stands in his way, up and down what a foot takes, and down where nothing carries him. `rounds`: whoever else is about. */
export function goes(w: DrawnWorld, from: Stand, dx: number, dz: number, dt: number, rounds: readonly Round[] = []): Stand {
  const n = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dz * dz) / STRIDE))
  let { x, z, feet, falls } = from
  for (let i = 0; i < n; i++) {
    // Set down in water, he gets out of it.
    const sx = dx / n, sz = dz / n, dry = !wetAt(w, x, z, feet)
    for (const [c, s] of ALONG) {
      const to = clear(w, x + (sx * c - sz * s) * c, z + (sx * s + sz * c) * c, feet, rounds)
      // No room straight on is no room; water is gone along.
      if (!to) break
      if (dry && wetAt(w, to.x, to.z, feet)) continue
      x = to.x; z = to.z
      break
    }
    const floor = floorAt(w, x, z, feet)
    // Down a step at once; from higher he falls.
    if (floor >= feet - MAN.step && falls === 0) feet = floor
    else {
      const t = dt / n
      falls += MAN.falls * t
      feet -= falls * t
      if (feet <= floor) { feet = floor; falls = 0 }
    }
  }
  return { x, z, feet, falls }
}
/** The nearest place to this one where he has room to stand on the ground, which is `ground` metres over the lawn, `ok` saying where he may; null within `most` metres. */
export function standNear(w: DrawnWorld, x: number, z: number, ground: (x: number, z: number) => number, ok: (x: number, z: number) => boolean = () => true, most = 40): Stand | null {
  // Rounds of places a half metre apart, the nearest first.
  for (let d = 0; d <= most; d += 0.5) {
    const n = Math.max(1, Math.round(d * 8))
    for (let i = 0; i < n; i++) {
      // Round a square of that half side: no angles to reckon.
      const u = (i / n) * 4, side = Math.floor(u), v = (u - side) * 2 - 1, [ox, oz] = ([[v, -1], [1, v], [-v, 1], [-1, -v]] as const)[side]!
      const px = x + ox * d, pz = z + oz * d
      if (!isAmong(w, px, pz, 1) || !ok(px, pz)) continue
      const feet = floorAt(w, px, pz, ground(px, pz))
      if (roomAt(w, px, pz, feet)) return { x: px, z: pz, feet, falls: 0 }
    }
  }
  return null
}
