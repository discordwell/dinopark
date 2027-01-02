/**
 * Where a place on one of the night's roads lies on the island's printed sheet (152: "it said I was at the side road when I was 150 m west of it"; R386, far-7: "the ring sits still at the
 * hatchery gate while I walk 100 m and more ... So the paper LIES when I am lost, and I had trusted it"; R437, far-11: "the paper lies about the island"). A road out there is a third of what it is on the
 * sheet, and turns where the printed one does (journey/asPrinted.ts), by less. So the ground is bent to the print as a cloth is, the road in it: from a copy of it that is only larger, in many small steps, in each of which the road
 * turns and stretches a little toward its printed shape and the land beside it goes along with the nearest of it. On the road the ring goes along the print and round its corners as he goes round his; off it the print goes on
 * beside it about as fast, who crosses from one arm to the next crosses on the paper too, and it never jumps. Which way he looks is read off the same map: where what he sees before him lies on the paper (`looksOnIsle`).
 * No such step folds the cloth, so it lies the right way up everywhere: who turns right sees his arrow turn right. (Till 2027-01-01 every few metres of the road held a stiff piece of the sheet, and a place lay where all of them said
 * on the average: that cut the printed corners, and on the outer side of a bend he who went away from the road came nearer to it on the paper, his arrow turning against him, on a tenth of the land.) Pure; metres of the island in and out.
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

/** The road's own places the land goes along with, as they are before a step and how far each goes in it, x and z by turns; and how much of the road each stands for, metres of the sheet as it is then. */
interface Step { readonly at: Float64Array; readonly goes: Float64Array; readonly much: Float64Array }
/** The arms of a road as the sheet has them: each one's line on the ground and its scale; what the ground is turned by and grown to (`x` along the ground's x, in sheet metres), and the steps that bend it from there. */
export interface Laid { readonly arms: readonly { readonly line: readonly Vec2[]; readonly scale: number }[]; readonly x: Vec2; readonly steps: readonly Step[] }

const PRINT = {
  /** A place of the road every so many metres of the ground, and no farther apart than so much on the sheet: round some corners that runs twenty-five metres to one of the ground's. */
  every: 12, onSheet: 50,
  /** The land beside the road is grown by so much from the first: about as fast one goes off it on the sheet. */
  grown: 1.5,
  /** So many steps it is bent in, and so many more in which what has not come home yet does, `pulls` of it at a time. None of the road goes farther in one than such a share of `soft` past what the land about it does: pulled two ways at once harder than that, it would fold. */
  steps: 32, after: 18, pulls: 0.55, most: 0.3,
  /** A place of the road takes the land with it by its distance to the power of three; within so many metres of the sheet no nearer one is more to it. */
  soft: 55,
  /** His arrow goes by what lies so far before him, as far as he sees by night, asked all round in so many parts of the circle, from the half metre he stands on; and it turns with him by such a share at the least. */
  sees: 30, round: 16, stands: 0.5, turns: 0.15,
  /** But toward a gate of the road no farther off than `near` (and less and less to `far`; nearer than `by` he is at it) it points at that, and by so much of the circle to either side less and less. */
  gate: { by: 8, near: 80, far: 104, wide: 1.05 },
  /** Less of the sheet than this to a metre of the ground, and the way it goes there says nothing. */
  says: 0.3,
  /** Two arms the sheet prints as one road keep so far apart on it, metres of the sheet, each on its own side: less than his ring is wide. They part and meet over so much of the ground. */
  apart: 56, parts: 30,
  /** The printed ways turn at square corners: rounded over so much of the ground to either side, as the ground's own are, and over no more of the sheet than that; at the fork not at all, for there both arms' ways meet. */
  rounds: { ground: 28, sheet: 60 },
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

/** One arm on its way from the ground's shape to the print's: each length of it, and how it lies, on both; `first`: its first place that is not the trunk's, which the first arm has. */
interface Bent { readonly from: Vec2; readonly to: Vec2; readonly first: number; readonly edges: readonly { readonly ground: number; readonly paper: number; readonly lies: number; readonly turns: number }[] }
const wrapped = (a: number): number => exact.atan2(exact.sin(a), exact.cos(a))

/**
 * The arms of a road (`lines`, each from the gate he comes out of; `fork`, where they part) laid on the sheet's own `ways` between the same gates. R437: with `prints`, how many of its metres stand for how many
 * of the paper's, corner by corner, so that he comes to a corner on both at once; a road begun before that goes by its length, up to the fork and past it.
 */
export function armsOnIsle(lines: readonly (readonly Vec2[])[], fork: Vec2 | null, ways: readonly (readonly Vec2[])[], prints?: readonly Print[]): Laid {
  const shared = fork === null ? 0 : together(ways)
  // ---- the places of each arm, on the ground and on the print
  const laid = lines.map((line, i) => {
    const way = ways[i]!, long = metresOf(line), far = metresOf(way), parts = fork === null ? null : offLine(line, fork).along, n = Math.max(2, Math.round(long / PRINT.every))
    const own: Print = prints !== undefined ? prints[i]! : parts === null ? [[0, 0], [long, far]] : [[0, 0], [parts, shared], [long, far]], m = byPrint(own, way, far)
    /** The place of the print for one so far along the arm, its corners rounded. */
    const onWay = (s: number): Vec2 => {
      const most = Math.max(0, Math.min(PRINT.rounds.ground, s, long - s, parts === null ? Infinity : Math.abs(s - parts))), span = (m(s + most) - m(s - most)) / 2, by = span > PRINT.rounds.sheet ? (most * PRINT.rounds.sheet) / span : most, k = 6
      return scale(Array.from({ length: 2 * k + 1 }, (_, j) => pointAlong(way, m(s + (by * (j - k)) / k)).at).reduce(add), 1 / (2 * k + 1))
    }
    const along = [0, ...Array.from({ length: n }, (_, k) => { const [a, b] = [(long * k) / n, (long * (k + 1)) / n], parts = Math.max(1, Math.ceil((m(b) - m(a)) / PRINT.onSheet)); return Array.from({ length: parts }, (_, q) => a + ((b - a) * (q + 1)) / parts) }).flat()]
    return { arm: { line, scale: far / Math.max(1, long) }, long, parts: parts ?? 0, along, on: along.map((s) => pointAlong(line, s).at), to: along.map(onWay) }
  })
  // ---- of arms that run on one printed road each keeps to its own side of it, as they lie beside one another on the ground
  const sides = fork === null ? [] : sidesOf(lines, fork)
  const beside = laid.map(({ to, along, long, parts }, i) => to.map((p, k): Vec2 => {
    const s = along[k]!, free = Math.max(0, Math.min(1, (s - parts) / PRINT.parts, (long - s) / PRINT.parts))
    if (free === 0 || fork === null) return { x: 0, z: 0 }
    const t = unit(sub(to[Math.min(to.length - 1, k + 1)]!, to[k - 1]!))
    let aside = 0
    for (const [j, other] of laid.entries()) if (j !== i) { const d = offLine(other.to, p).d; if (d < PRINT.apart) aside += (sides.indexOf(i) < sides.indexOf(j) ? -1 : 1) * (PRINT.apart - d) / 2 }
    return scale({ x: -t.z, z: t.x }, aside * free)
  }))
  // ---- how each length of them turns and stretches
  const lengths = laid.map(({ on, to }) => on.slice(1).map((p, k) => {
    const g = sub(p, on[k]!), q = sub(to[k + 1]!, to[k]!), ground = distance(p, on[k]!), paper = exact.hypot2(q.x, q.z), lies = exact.atan2(g.z, g.x)
    // Where the paper all but stands still (a fork printed right at the gate) it does not say how the road turns.
    return { ground, paper, lies, says: paper < PRINT.says * ground ? null : wrapped(exact.atan2(q.z, q.x) - lies) }
  }))
  // At the fork: how the trunk's way there lies to the ground's, and how each arm's, by how far it turns off from the trunk's on both: so each goes round to the side it goes off to.
  const offAt = (way: readonly Vec2[], at: number, before: number, past: number): { readonly come: number; readonly off: number } => {
    const a = pointAlong(way, Math.max(0, at - before)).at, b = pointAlong(way, at).at, c = pointAlong(way, at + past).at, come = exact.atan2(b.z - a.z, b.x - a.x)
    return { come, off: wrapped(exact.atan2(c.z - b.z, c.x - b.x) - come) }
  }
  const forks = laid.map(({ parts }, i) => { const g = offAt(lines[i]!, parts, 12, 26), p = offAt(ways[i]!, shared, 6, 40), trunk = wrapped(p.come - g.come); return { trunk, arm: trunk + p.off - g.off } })
  const bent = laid.map(({ on, to, along: s, parts }, i): Bent => {
    const ls = lengths[i]!, turns = ls.map(() => 0), at = fork === null ? 0 : s.findIndex((m) => m >= parts - 1e-6)
    /** From one length on to the last, or back to the first: each on from the one before it, so that none goes round the long way; and between two that say it, evenly from the one to the other. */
    const goes = (begin: number, k0: number, by: 1 | -1): void => {
      let was = begin, from = k0 - by
      for (let k = k0; k >= 0 && k < ls.length; k += by) {
        const says = ls[k]!.says, now = says === null ? was : was + wrapped(says - was)
        turns[k] = now
        if (says === null) continue
        for (let m = from + by; m !== k; m += by) turns[m] = was + ((now - was) * (m - from)) / (k - from)
        ;[was, from] = [now, k]
      }
    }
    if (fork === null) goes(ls.find((e) => e.says !== null)?.says ?? 0, 0, 1)
    else { goes(forks[i]!.trunk, at - 1, -1); goes(forks[i]!.arm, at, 1) }
    return { from: on[0]!, to: to[0]!, first: i === 0 ? 0 : Math.max(1, on.findIndex((p) => offLine(lines[0]!, p).d > 1.5)), edges: ls.map(({ ground, paper, lies }, k) => ({ ground, paper, lies, turns: turns[k]! })) }
  })
  const edges = bent.flatMap((b) => b.edges), turned = edges.reduce((n, e) => n + e.turns, 0) / edges.length, { grown } = PRINT, x: Vec2 = { x: grown * exact.cos(turned), z: grown * exact.sin(turned) }
  const start = (p: Vec2): Vec2 => ({ x: p.x * x.x - p.z * x.z, z: p.x * x.z + p.z * x.x })
  /** The places of one arm, `share` of the way from the ground's shape to the print's, length by length. */
  const bends = (b: Bent, share: number): readonly Vec2[] => {
    let at = add(scale(start(b.from), 1 - share), scale(b.to, share))
    return [at, ...b.edges.map((e) => {
      const a = e.lies + turned + (e.turns - turned) * share, long = (1 - share) * grown * e.ground + share * e.paper
      return (at = { x: at.x + long * exact.cos(a), z: at.z + long * exact.sin(a) })
    })]
  }
  /** And what is wanting at the end of it to the print itself, and to its own side of that: it comes in with it. */
  const wants = bent.map((b, i) => bends(b, 1).map((p, k) => sub(add(laid[i]!.to[k]!, beside[i]![k]!), p)))
  const shape = (share: number): Float64Array => Float64Array.from(bent.flatMap((b, i) => bends(b, share).flatMap((p, k) => (k < b.first ? [] : [p.x + share * wants[i]![k]!.x, p.z + share * wants[i]![k]!.z]))))
  /** To which of its arm's neighbours each place has the road run on. */
  const runs = bent.flatMap((b, i) => Array.from({ length: b.edges.length + 1 - b.first }, (_, k) => ({ i, k }))), muchOf = (at: Float64Array): Float64Array => Float64Array.from(runs, (_, k) => { let sum = 0; for (const o of [k - 1, k + 1]) if (runs[o]?.i === runs[k]!.i) sum += exact.hypot2(at[2 * k]! - at[2 * o]!, at[2 * k + 1]! - at[2 * o + 1]!) / 2; return sum })
  const steps: Step[] = []
  let was = shape(0), at = was
  for (let s = 1; s <= PRINT.steps + PRINT.after; s++) {
    const next = shape(Math.min(1, s / PRINT.steps)), goes = next.map((v, k) => v - was[k]! + PRINT.pulls * (was[k]! - at[k]!)), step: Step = { at, much: muchOf(at), goes }, moved = new Float64Array(at.length)
    let held = false
    const asOne = goes.slice()
    for (let k = 0; k < at.length; k += 2) {
      const p = along(step, at[k]!, at[k + 1]!), x = p.x - at[k]!, z = p.z - at[k + 1]!, dx = goes[k]! - x, dz = goes[k + 1]! - z, d = Math.sqrt(dx * dx + dz * dz), most = PRINT.most * PRINT.soft
      moved[k] = p.x
      moved[k + 1] = p.z
      if (d > most) { asOne[k] = x + (dx * most) / d; asOne[k + 1] = z + (dz * most) / d; held = true }
    }
    if (held) {
      goes.set(asOne)
      for (let k = 0; k < at.length; k += 2) { const p = along(step, at[k]!, at[k + 1]!); moved[k] = p.x; moved[k + 1] = p.z }
    }
    steps.push(step)
    ;[was, at] = [next, moved]
  }
  return { arms: laid.map((l) => l.arm), x, steps }
}

/** The arms from left to right as he comes to the fork. */
function sidesOf(lines: readonly (readonly Vec2[])[], fork: Vec2): readonly number[] {
  const at = offLine(lines[0]!, fork).along, come = sub(fork, pointAlong(lines[0]!, Math.max(0, at - 12)).at), ahead = exact.atan2(come.z, come.x)
  const turn = lines.map((l) => { const d = sub(pointAlong(l, offLine(l, fork).along + 26).at, fork); return wrapped(exact.atan2(d.z, d.x) - ahead) })
  return turn.map((_, k) => k).sort((a, b) => turn[a]! - turn[b]! || a - b)
}

/** Where a place goes in one step: as the road's nearest places do. */
function along({ at, goes, much }: Step, px: number, pz: number): Vec2 {
  let x = 0, z = 0, all = 0
  for (let k = 0; k < at.length; k += 2) {
    const dx = px - at[k]!, dz = pz - at[k + 1]!, d2 = dx * dx + dz * dz + PRINT.soft * PRINT.soft, w = much[k >> 1]! / (d2 * Math.sqrt(d2))
    x += w * goes[k]!
    z += w * goes[k + 1]!
    all += w
  }
  return { x: px + x / all, z: pz + z / all }
}
const bentTo = ({ x, steps }: Laid, p: Vec2): Vec2 => steps.reduce((q, s) => along(s, q.x, q.z), { x: p.x * x.x - p.z * x.z, z: p.x * x.z + p.z * x.x })

/** Where `p` lies on the sheet. */
export function placeOnIsle(laid: Laid, p: Vec2): OnIsle {
  const each = laid.arms.map((a) => { const { d } = offLine(a.line, p); return { d, scale: a.scale, v: 1 / exact.powInt(d + 1, 6) } }), near = each.reduce((n, e) => n + e.v, 0)
  return { at: bentTo(laid, p), scale: each.reduce((n, e) => n + e.scale * e.v, 0) / near, off: Math.min(...each.map((e) => e.d)) }
}

/** How one who stands on a half metre of the ground looks on the sheet, by how he looks on the ground: for each part of the circle from east by south, and once round. */
interface Looks { readonly x: number; readonly z: number; readonly turns: readonly number[] }
/** The last of each road: he stands or walks while he reads, and mostly it is the same half metre as the frame before. */
const asked = new WeakMap<Laid, Looks>()
function looksFrom(laid: Laid, p: Vec2): readonly number[] {
  const S = PRINT.stands, [x, z] = [Math.round(p.x / S) * S, Math.round(p.z / S) * S], had = asked.get(laid)
  if (had !== undefined && had.x === x && had.z === z) return had.turns
  const n = PRINT.round, at = bentTo(laid, { x, z }), raw: number[] = [], G = PRINT.gate
  // The letters over a gate are what he sees from farther off than anything else, and where that lies on the sheet is known: between him and it the print may go round a corner the ground has no room for.
  const gates = laid.arms.flatMap(({ line }) => [line[0]!, line.at(-1)!]).flatMap((g) => { const to = sub(g, { x, z }), d = exact.hypot2(to.x, to.z); return d < G.by || d > G.far ? [] : [{ lies: exact.atan2(to.z, to.x), to: unit(sub(bentTo(laid, g), at)), much: Math.min(1, (G.far - d) / (G.far - G.near)) }] })
  const heads = Array.from({ length: n }, (_, k) => {
    const a = (2 * Math.PI * k) / n, before = unit(sub(bentTo(laid, { x: x + PRINT.sees * exact.cos(a), z: z + PRINT.sees * exact.sin(a) }), at))
    const q = gates.reduce((v, g) => { const w = g.much * Math.max(0, 1 - Math.abs(wrapped(a - g.lies)) / G.wide); return add(scale(v, 1 - w), scale(g.to, w)) }, before)
    return exact.atan2(q.z, q.x)
  })
  // Once round on the ground is once round on the paper. Where that has the land all but flat in one line, one part of the circle turns by more than half of it, and the shorter way round would be the wrong one: that part which seems to go back the farthest (2027-01-02: the whole circle was smeared by it, and the arrow lay up to half a turn off).
  const parts = heads.map((v, k) => wrapped(heads[(k + 1) % n]! - v)), order = parts.map((_, k) => k).sort((a, b) => parts[a]! - parts[b]! || a - b)
  for (let rounds = Math.round(parts.reduce((m, v) => m + v, 0) / (2 * Math.PI)), i = 0; rounds !== 1; rounds += Math.sign(1 - rounds), i++) parts[order[rounds < 1 ? i : n - 1 - i]!]! += rounds < 1 ? 2 * Math.PI : -2 * Math.PI
  for (let k = 0; k < 3 * n; k++) raw.push(k === 0 ? heads[0]! : raw[k - 1]! + parts[(k - 1) % n]!)
  // Who turns right sees his arrow turn right, by a share of it at the least: where what lies all round him is bent so far on the paper that it would go back, it goes on that slowly, half way between the two.
  const least = (2 * Math.PI * PRINT.turns) / n, up = raw.map((v, k) => v - k * least), down = [...up]
  for (let k = 1; k < up.length; k++) up[k] = Math.max(up[k]!, up[k - 1]!)
  for (let k = down.length - 2; k >= 0; k--) down[k] = Math.min(down[k]!, down[k + 1]!)
  const turns = Array.from({ length: n + 1 }, (_, k) => (up[n + k]! + down[n + k]!) / 2 + (n + k) * least)
  asked.set(laid, { x, z, turns })
  return turns
}

/**
 * The way one who stands at `p` and looks along `look` (a unit step) looks on the sheet, radians from east to south: to where on it lies what he sees before him. Until 2027-01-02 it was how the land turns at the very spot, and by a road how the
 * printed one does there: that begins at each gate with a few metres across the way out of it, and turns corners the ground has no room for. So at the beginning of a road, and sixty metres before the town's gate, the arrow lay a right angle
 * off from what he walked toward, and from the gate he looked at.
 */
export function looksOnIsle(laid: Laid, p: Vec2, look: Vec2): number {
  const turns = looksFrom(laid, p), a = exact.atan2(look.z, look.x), part = ((a < 0 ? a + 2 * Math.PI : a) / (2 * Math.PI)) * PRINT.round, k = Math.min(PRINT.round - 1, Math.floor(part))
  return wrapped(turns[k]! + (turns[k + 1]! - turns[k]!) * (part - k))
}
