/**
 * Where a place on one of the night's roads lies on the island's printed sheet (152: "it said I was at the side road when I was 150 m west of it"; R386, far-7: "the ring sits still at the
 * hatchery gate while I walk 100 m and more ... So the paper LIES when I am lost, and I had trusted it"; R437, far-11: "the paper lies about the island"). A road out there is a third of what it is on the
 * sheet, and turns where the printed one does (journey/asPrinted.ts), by less. So every few metres of it hold a piece of the sheet as it lies there: the place of the print they stand for, turned as the print
 * goes there. Where he stands lies where those pieces say, the nearest the loudest. On the road the ring goes along the print and round its corners as he goes round his; off it the print goes on as it does along
 * it, so the ring goes off the road about as fast as along it, who crosses from one arm to the next crosses on the paper too, and it never jumps. Which way he looks is read off the same map: the way the
 * ring would go. Pure; metres of the island in and out.
 */
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { metresOf, offLine, pointAlong, unit } from '../journey/roadLine.ts'
import { onPaper, type Print } from './print.ts'

export interface OnIsle {
  readonly at: Vec2
  /** Sheet metres for one of the ground's, over the whole of the way he is on. */
  readonly scale: number
  /** How far off the nearest road he stands, metres of the ground. */
  readonly off: number
}

/** A piece of the sheet as it lies on a place of a road: that place, the one it stands for, and what a step of a metre along the ground's x is on the sheet; one along its z is the same, a right angle on. */
interface Piece { readonly on: Vec2; readonly to: Vec2; readonly x: Vec2 }
interface Arm { readonly line: readonly Vec2[]; readonly scale: number; readonly pieces: readonly Piece[] }

const PRINT = {
  /** A piece every so many metres of a road; a metre off the road is so many of the sheet. */
  every: 4,
  metres: 1.5,
  /** Within so many metres of a piece one stands on it; farther off it counts by its distance to the power of two and a half. */
  soft: 3,
  /** The printed ways turn at square corners: rounded over so much of the ground to either side, as the ground's own are, and over no more of the sheet than that; at the fork not at all, for there both arms' ways meet. */
  rounds: { ground: 28, sheet: 60 },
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

/** Metres of the ground to metres of a way on the sheet, corner by corner. The page's ways set out from the gate as it is drawn, the prints from the halt before it: so much is before their first metre. */
function byPrint(print: Print, way: readonly Vec2[], far: number): (m: number) => number {
  const lead = far > print.at(-1)![1] + 1 ? distance(way[0]!, way[1]!) : 0, own: Print = print.map(([g, p], i) => [g, i === 0 ? 0 : i === print.length - 1 ? far : p + lead])
  return (m) => onPaper(own, m)
}

/** Whether the paper can follow him over the open land from one arm to the other: not where it prints the two as one road past the fork (landEnds.ts shuts that land). */
export const crosses = (ways: readonly (readonly Vec2[])[], i: number, j: number): boolean => i === j || together([ways[i]!, ways[j]!]) < together(ways) + 1

/**
 * The arms of a road (`lines`, each from the gate he comes out of; `fork`, where they part) laid on the sheet's own `ways` between the same gates. R437: with `prints`, how many of its metres stand for how many
 * of the paper's, corner by corner, so that he comes to a corner on both at once; a road begun before that goes by its length, up to the fork and past it.
 */
export function armsOnIsle(lines: readonly (readonly Vec2[])[], fork: Vec2 | null, ways: readonly (readonly Vec2[])[], prints?: readonly Print[]): readonly Arm[] {
  const shared = fork === null ? 0 : together(ways)
  return lines.map((line, i): Arm => {
    const way = ways[i]!, long = metresOf(line), far = metresOf(way), parts = fork === null ? null : offLine(line, fork).along, n = Math.max(2, Math.round(long / PRINT.every))
    const own: Print = prints !== undefined ? prints[i]! : parts === null ? [[0, 0], [long, far]] : [[0, 0], [parts, shared], [long, far]], m = byPrint(own, way, far)
    /** The place of the print for one so far along the arm, its corners rounded. */
    const onWay = (s: number): Vec2 => {
      const most = Math.max(0, Math.min(PRINT.rounds.ground, s, long - s, parts === null ? Infinity : Math.abs(s - parts))), span = (m(s + most) - m(s - most)) / 2, by = span > PRINT.rounds.sheet ? (most * PRINT.rounds.sheet) / span : most, k = 6
      return scale(Array.from({ length: 2 * k + 1 }, (_, j) => pointAlong(way, m(s + (by * (j - k)) / k)).at).reduce(add), 1 / (2 * k + 1))
    }
    const pieces = Array.from({ length: n + 1 }, (_, k): Piece => {
      const s = (long * k) / n, { at: on, along: t } = pointAlong(line, s), T = unit(sub(onWay(Math.min(long, s + 5)), onWay(Math.max(0, s - 5))))
      // The turn from the way the road goes here to the way the print goes there.
      return { on, to: onWay(s), x: scale({ x: T.x * t.x + T.z * t.z, z: T.z * t.x - T.x * t.z }, PRINT.metres) }
    })
    return { line, scale: far / Math.max(1, long), pieces }
  })
}

/** Where `p` lies on the sheet, as every piece of every arm has it. */
export function placeOnIsle(arms: readonly Arm[], p: Vec2): OnIsle {
  let x = 0, z = 0, all = 0
  for (const { pieces } of arms) for (const q of pieces) {
    const dx = p.x - q.on.x, dz = p.z - q.on.z, d2 = dx * dx + dz * dz + PRINT.soft * PRINT.soft, w = 1 / (d2 * Math.sqrt(Math.sqrt(d2)))
    x += w * (q.to.x + dx * q.x.x - dz * q.x.z)
    z += w * (q.to.z + dx * q.x.z + dz * q.x.x)
    all += w
  }
  const each = arms.map((a) => { const { d } = offLine(a.line, p); return { d, scale: a.scale, v: 1 / exact.powInt(d + 1, 6) } }), near = each.reduce((n, e) => n + e.v, 0)
  return { at: { x: x / all, z: z / all }, scale: each.reduce((n, e) => n + e.scale * e.v, 0) / near, off: Math.min(...each.map((e) => e.d)) }
}

/** The way one who stands at `p` and looks along `look` (a unit step) looks on the sheet, radians from east to south: the way the ring would go. */
export function looksOnIsle(arms: readonly Arm[], p: Vec2, look: Vec2): number {
  const [a, b] = [-PRINT.looks, PRINT.looks].map((m) => placeOnIsle(arms, add(p, scale(look, m))).at) as [Vec2, Vec2]
  return exact.atan2(b.z - a.z, b.x - a.x)
}
