/**
 * Where a place on one of the night's roads lies on the island's printed sheet (152: "it said I was at the side road when I was 150 m west of it"; R386, far-7: "the ring sits still at the
 * hatchery gate while I walk 100 m and more ... So the paper LIES when I am lost, and I had trusted it"). A road out there is a third of what it is on the sheet, and its arms part once, where the
 * printed ones part each at a corner of its own; so the ground up to its fork goes on what the printed ways have in common, and each arm on the rest of its own. Off the road the print goes
 * on as it does along it: the whole of the ground is laid on the sheet at one scale and one turn, as near as that can be, and drawn from there so that every arm lies on its printed way
 * (`Warp`). So the ring goes off the road as fast as along it, who crosses from one arm to the next crosses on the paper too, and it never jumps. Which way he looks is read off the same map:
 * the way the ring would go. Pure; metres of the island in and out.
 */
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { metresOf, offLine, pointAlong } from '../journey/roadLine.ts'

export interface OnIsle {
  readonly at: Vec2
  /** Sheet metres for one of the ground's, over the whole of the way he is on. */
  readonly scale: number
  /** How far off the nearest road he stands, metres of the ground. */
  readonly off: number
}

/** The ground laid on the sheet: turned and drawn out by `turn` (as a complex number, x + iz), set at `from`, and pulled at each of `on` by its `pull`, the less the farther off. */
interface Warp { readonly turn: Vec2; readonly from: Vec2; readonly on: readonly Vec2[]; readonly pull: readonly Vec2[] }
interface Arm { readonly line: readonly Vec2[]; readonly scale: number; readonly warp: Warp }

const PRINT = {
  /** A pull every so many metres of a road, and how far one is felt. */
  every: 14,
  reach: 80,
  /** How far a pull gives, so that the land beside a bend is not folded over: next to nothing at the gates and at the fork. */
  gives: 0.06,
  holds: 0.002,
  /** The printed ways turn at square corners: rounded over so many metres of the sheet to either side. */
  rounds: 60,
  /** One reads which way he looks over so much ground before and behind. */
  looks: 12,
} as const

/** How far the ways run together from their first point, metres. */
export function together(ways: readonly (readonly Vec2[])[]): number {
  const first = ways[0]!
  let i = 1
  while (ways.every((w) => i < w.length && i < first.length && distance(w[i]!, first[i]!) < 0.5)) i++
  return metresOf(first.slice(0, i))
}

const times = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x * b.x - a.z * b.z, z: a.x * b.z + a.z * b.x })
const felt = (a: Vec2, b: Vec2): number => 1 / Math.sqrt(1 + (exact.square(a.x - b.x) + exact.square(a.z - b.z)) / exact.square(PRINT.reach))

interface Pin { readonly on: Vec2; readonly to: Vec2; readonly holds: boolean }

/** The map that takes each pin's place on the ground to its place on the sheet. */
function warpOf(pins: readonly Pin[]): Warp {
  const n = pins.length, mean = (of: (p: Pin) => Vec2): Vec2 => scale(pins.reduce((s, p) => add(s, of(p)), { x: 0, z: 0 }), 1 / n), m = mean((p) => p.on), q = mean((p) => p.to)
  let [re, im, all] = [0, 0, 0]
  for (const p of pins) { const [a, b] = [sub(p.on, m), sub(p.to, q)]; re += a.x * b.x + a.z * b.z; im += a.x * b.z - a.z * b.x; all += a.x * a.x + a.z * a.z }
  const turn = { x: re / Math.max(1e-9, all), z: im / Math.max(1e-9, all) }, from = sub(q, times(turn, m))
  // What is left to pull at each pin, so that all of them together take every one where it belongs: a row a pin, solved.
  const rows = pins.map((p, i) => { const left = sub(p.to, add(times(turn, p.on), from)); return [...pins.map((o, j) => felt(p.on, o.on) + (i !== j ? 0 : p.holds ? PRINT.holds : PRINT.gives)), left.x, left.z] })
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const at = rows[i]!, row = rows[j]!, k = row[i]! / at[i]!
    for (let c = i; c < n + 2; c++) row[c] = row[c]! - k * at[c]!
  }
  const pull: Vec2[] = Array.from({ length: n }, () => ({ x: 0, z: 0 }))
  for (let i = n - 1; i >= 0; i--) {
    const row = rows[i]!
    let [x, z] = [row[n]!, row[n + 1]!]
    for (let j = i + 1; j < n; j++) { x -= row[j]! * pull[j]!.x; z -= row[j]! * pull[j]!.z }
    pull[i] = { x: x / row[i]!, z: z / row[i]! }
  }
  return { turn, from, on: pins.map((p) => p.on), pull }
}

function warped(w: Warp, p: Vec2): Vec2 {
  let { x, z } = add(times(w.turn, p), w.from)
  w.on.forEach((o, i) => { const f = felt(o, p); x += f * w.pull[i]!.x; z += f * w.pull[i]!.z })
  return { x, z }
}

/** The place `m` metres along a printed way, its corners rounded. */
function onWay(way: readonly Vec2[], long: number, m: number): Vec2 {
  const by = Math.min(PRINT.rounds, m, long - m), n = 6
  return scale(Array.from({ length: 2 * n + 1 }, (_, k) => pointAlong(way, m + (by * (k - n)) / n).at).reduce(add), 1 / (2 * n + 1))
}

/** Metres of the ground to metres of a way on the sheet, corner by corner. The page's ways set out from the gate as it is drawn, the prints from the halt before it: so much is before their first metre. */
function byPrint(print: readonly (readonly [ground: number, paper: number])[], way: readonly Vec2[], far: number): (m: number) => number {
  const lead = far > print.at(-1)![1] + 1 ? distance(way[0]!, way[1]!) : 0, at = print.map(([g, p], i): readonly [number, number] => [g, i === 0 ? 0 : i === print.length - 1 ? far : p + lead])
  return (m) => { let i = 1; while (i + 1 < at.length && at[i]![0] < m) i++; const [a, b] = [at[i - 1]!, at[i]!]; return a[1] + (Math.max(0, Math.min(1, (m - a[0]) / Math.max(1e-6, b[0] - a[0])))) * (b[1] - a[1]) }
}

/** Whether the paper can follow him over the open land from one arm to the other: not where it prints the two as one road past the fork (landEnds.ts shuts that land). */
export const crosses = (ways: readonly (readonly Vec2[])[], i: number, j: number): boolean => i === j || together([ways[i]!, ways[j]!]) < together(ways) + 1

/**
 * The arms of a road (`lines`, each from the gate he comes out of; `fork`, where they part) laid on the sheet's own `ways` between the same gates. R437: with `prints`, how many of its metres stand for how many
 * of the paper's, corner by corner, so that he comes to a corner on both at once; a road begun before that goes by its length, up to the fork and past it. The page's ways set out at the middle of an area's
 * gate as it is printed, a few steps before the halt the prints are reckoned from.
 */
export function armsOnIsle(lines: readonly (readonly Vec2[])[], fork: Vec2 | null, ways: readonly (readonly Vec2[])[], prints?: readonly (readonly (readonly [ground: number, paper: number])[])[]): readonly Arm[] {
  const shared = fork === null ? 0 : together(ways)
  const arms = lines.map((line, i) => {
    const way = ways[i]!, long = metresOf(line), far = metresOf(way), parts = fork === null ? 0 : offLine(line, fork).along, n = Math.max(2, Math.round(long / PRINT.every))
    const print = prints?.[i], onSheet = print !== undefined ? byPrint(print, way, far) : (m: number): number => (m < parts ? (m / parts) * shared : shared + ((m - parts) / Math.max(1, long - parts)) * (far - shared))
    const pins = Array.from({ length: n + 1 }, (_, k): Pin & { readonly past: boolean } => {
      const m = (long * k) / n
      return { on: pointAlong(line, m).at, to: onWay(way, far, onSheet(m)), holds: k === 0 || k === n || Math.abs(m - parts) <= PRINT.every / 2, past: m > parts + PRINT.every / 2 }
    })
    return { line, scale: far / Math.max(1, long), pins }
  })
  return arms.map(({ line, scale: by, pins }, i) => ({ line, scale: by, warp: warpOf([...pins, ...arms.flatMap((a, j) => (j !== i && crosses(ways, i, j) ? a.pins.filter((p) => p.past) : []))]) }))
}

/** Where `p` lies on the sheet: where the arm he is nearest to has it, and between two of them between what each says. */
export function placeOnIsle(arms: readonly Arm[], p: Vec2): OnIsle {
  const each = arms.map((a) => { const { d } = offLine(a.line, p); return { d, scale: a.scale, at: warped(a.warp, p), v: 1 / exact.powInt(d + 1, 6) } })
  const all = each.reduce((n, e) => n + e.v, 0), mean = (of: (e: (typeof each)[number]) => number): number => each.reduce((n, e) => n + of(e) * e.v, 0) / all
  return { at: { x: mean((e) => e.at.x), z: mean((e) => e.at.z) }, scale: mean((e) => e.scale), off: Math.min(...each.map((e) => e.d)) }
}

/** The way one who stands at `p` and looks along `look` (a unit step) looks on the sheet, radians from east to south: the way the ring would go. */
export function looksOnIsle(arms: readonly Arm[], p: Vec2, look: Vec2): number {
  const [a, b] = [-PRINT.looks, PRINT.looks].map((m) => placeOnIsle(arms, add(p, scale(look, m))).at) as [Vec2, Vec2]
  return exact.atan2(b.z - a.z, b.x - a.x)
}
