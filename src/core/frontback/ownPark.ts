/** What the player built for pleasure, written for the night (src/contract/ownPark.ts), where he put it to the metre. */
import type { SiteCell } from '../../contract/ids.ts'
import type { OwnCoaster, OwnCorners, OwnLine, OwnPark, OwnPiece, OwnTunnel } from '../../contract/ownPark.ts'
import { COASTER_RUN } from '../data/coaster.ts'
import { SCENERY } from '../data/scenery.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { LINE } from '../data/gondola.ts'
import * as exact from '../geom/exactMath.ts'
import { penId } from '../ids.ts'
import { herdKey } from './answers.ts'
import { elsewhere, postAt } from './line.ts'
import { WAY, endsOfStation, trainRests } from './coaster.ts'
import { postsOf, stationCells } from './coasterAct.ts'
import { readCoasters } from './coasterRead.ts'
import { pavingCode } from '../data/corners.ts'
import { GLASS_ANSWERS } from '../data/tunnel.ts'
import { cornersOf, pavingAt, wearsAt } from './corners.ts'
import { N, W, cellOf, isPath, linesHere, penById, squareCells, xOf, yOf, type FbLine, type FbPark } from './park.ts'
import { tunnelsOf } from './tunnel.ts'
import { cellOfSpot, joinsOf, kindOn, middleOf, penAround, spotsOf, statueOf } from './pieces.ts'

/** His scenery and his gondolas, and the cells they and his coasters stand on; undefined for a park with none of the three. */
export function ownParkOf(park: FbPark): OwnPark | undefined {
  const pieces = (park.decor ?? []).map((p): OwnPiece => {
    const spec = SCENERY[p.kind], of = statueOf(park, p), pen = spec.place === 'pen' ? penAround(park, p.spot) : undefined
    return {
      id: p.id, kind: p.kind, ...middleOf(p), turn: p.turn, joins: spec.run ? joinsOf(p, kindOn(park.decor, spec.place === 'works')) : 0, look: p.look, ink: p.ink, ...(p.names ? { names: p.names } : {}),
      ...(of === null ? {} : { of: { species: of.species, name: of.name, ...(of.coat ? { coat: of.coat } : {}), ...(of.genes ? { genes: of.genes } : {}), ...(of.moment ? { moment: of.moment } : {}) } }), ...(pen === undefined ? {} : { pen: penId(pen.id) }),
    }
  })
  const lineOf = (l: FbLine): OwnLine => ({
    id: l.id, name: l.name, ring: l.ring, cabin: l.cabin, cabins: l.cabins, ink: l.ink,
    posts: l.posts.filter((p) => p.what !== 'mouth').map((p) => { const at = postAt(p), here = { x: at.x * M, z: at.y * M, ...(elsewhere(p) ? { away: true as const } : {}) }; return p.what === 'station' ? { what: 'station', ...here, turn: p.turn } : { what: p.what === 'mast' && p.high ? 'high' : 'low', ...here } }),
  })
  const lines = (park.lines ?? []).map(lineOf), within = (park.squares ?? [0, 1, 2, 3, 4, 5]).map((q) => ({ min: { x: (q % 3) * 10 * M, z: Math.floor(q / 3) * 10 * M }, max: { x: ((q % 3) + 1) * 10 * M, z: (Math.floor(q / 3) + 1) * 10 * M } }))
  const tunnels = ownTunnelsOf(park), passing = (park.farLines ?? []).map((l): OwnLine => ({ ...lineOf(l), within }))
  return pieces.length === 0 && lines.length === 0 && passing.length === 0 && !park.coasters?.length ? undefined : { pieces, ...(lines.length === 0 ? {} : { lines }), ...(passing.length === 0 ? {} : { passing }), ...(tunnels.length === 0 ? {} : { tunnels }), cells: [...ownCells(park)].sort((a, b) => a - b) as SiteCell[] }
}

type Pt = { readonly x: number; readonly y: number }
/**
 * Where his rides go through a pen in glass: from where each crosses its fence to where it crosses it again. A gondola that comes into it and turns back leaves by the
 * way it was going: at night one walks through.
 */
function ownTunnelsOf(park: FbPark): readonly OwnTunnel[] {
  return tunnelsOf(park).flatMap((t): OwnTunnel[] => {
    const pen = t.place.kind === 'pen' ? penById(park, t.place.id) : undefined, c = park.coasters?.find((x) => x.id === t.ride), l = park.lines?.find((x) => x.id === t.ride)
    const way = pen && acrossOf(t.points, (p) => t.place.cells.has(cellOf(Math.floor(p.x), Math.floor(p.y))))
    if (!pen || !way) return []
    const path = way.map((p) => ({ x: cm(p.x * M), z: cm(p.y * M) }))
    return [{ ride: t.ride, pen: penId(pen.id), does: GLASS_ANSWERS[pen.species].does, path, ink: c ? { frame: c.ink.posts, trim: c.ink.rails } : { frame: l!.ink.towers, trim: l!.ink.cabins } }]
  })
}
/** The longest stretch of a way in a pen without a turn back, on to the fence at both ends, a point every couple of metres; null for one that only touches it. */
function acrossOf(points: readonly Pt[], isIn: (p: Pt) => boolean): readonly Pt[] | null {
  const gap = (a: Pt, b: Pt): number => exact.hypot2(b.x - a.x, b.y - a.y), runs: Pt[][] = [[]], back = (a: Pt, b: Pt, c: Pt): boolean => (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y) < 0
  points.forEach((p, i) => {
    const run = runs.at(-1)!, before = points[i - 1], on = points[i + 1]
    if (before !== undefined) for (let k = 1; k < 4; k++) { const q = { x: before.x + ((p.x - before.x) * k) / 4, y: before.y + ((p.y - before.y) * k) / 4 }; if (isIn(q)) runs.at(-1)!.push(q); else if (runs.at(-1)!.length > 0) runs.push([]) }
    if (isIn(p)) runs.at(-1)!.push(p)
    else if (run.length > 0) runs.push([])
    if (before !== undefined && on !== undefined && back(before, p, on)) runs.push([])
  })
  const long = (r: readonly Pt[]): number => (r.length < 2 ? 0 : r.slice(1).reduce((m, q, i) => m + gap(r[i]!, q), 0)), best = runs.reduce((a, b) => (long(b) > long(a) ? b : a))
  if (long(best) < 0.8) return null
  /** On from an end the way it goes there, as far as the fence. */
  const out = (end: Pt, from: Pt): Pt[] => {
    const l = gap(from, end) || 1, u = { x: (end.x - from.x) / l, y: (end.y - from.y) / l }, more: Pt[] = []
    let m = 0
    while (m < 8 && isIn({ x: end.x + u.x * (m + 0.02), y: end.y + u.y * (m + 0.02) })) { m += 0.02; if (Math.round(m / 0.02) % 5 === 0) more.push({ x: end.x + u.x * m, y: end.y + u.y * m }) }
    return m === 0 ? [] : [...more, { x: end.x + u.x * m, y: end.y + u.y * m }]
  }
  const n = best.length, all = [...out(best[0]!, best[Math.min(n - 1, 4)]!).reverse(), ...best, ...out(best[n - 1]!, best[Math.max(0, n - 5)]!)], kept: Pt[] = [all[0]!]
  for (const p of all.slice(1, -1)) if (gap(kept.at(-1)!, p) > 0.09 && gap(p, all.at(-1)!) > 0.05) kept.push(p)
  return [...kept, all.at(-1)!]
}
/** The walks that wear their pens' looks; undefined for a park with none. */
export function ownCornersOf(park: FbPark): OwnCorners | undefined {
  const corners = cornersOf(park)
  if (corners.size === 0) return undefined
  const joins = (c: number): number => [c - W, c % W < W - 1 ? c + 1 : -1, c + W, c % W > 0 ? c - 1 : -1].reduce((m, n, i) => (n >= 0 && n < N && isPath(park.kind[n]!) ? m | (1 << i) : m), 0)
  // The squares beside a corner have some of its stones.
  const walk = Array.from({ length: N }, (_, c) => c).filter((c) => isPath(park.kind[c]!)).flatMap((c) => {
    const pen = corners.get(c)?.pen, paving = pavingAt(park, corners, c)
    return pen || paving ? [{ cell: c as SiteCell, joins: joins(c), paving: paving ? pavingCode(paving) : 0, lamps: wearsAt(pen, 'lamps'), stands: wearsAt(pen, 'stall'), edge: wearsAt(pen, 'paving') }] : []
  })
  return { walk, pens: park.pens.flatMap((p) => (p.look?.walk ? [{ pen: penId(p.id), ground: p.look.ground, plants: p.look.plants, roof: wearsAt(p, 'roof') }] : [])) }
}

/** To the centimetre, which keeps a night's save small. */
const cm = (m: number): number => Math.round(m * 100) / 100
/** His coasters as the night will want them; undefined for a park with none. */
export function ownCoastersOf(park: FbPark): readonly OwnCoaster[] | undefined {
  if (!park.coasters?.length) return undefined
  return park.coasters.map((c): OwnCoaster => {
    const r = readCoasters(park).get(c.id)!, { run } = r, { out } = endsOfStation(c.station), [dx, dy] = WAY[out.way]!, pen = c.head && penById(park, c.head.pen)
    const head = c.head && (pen?.species === c.head.species ? pen : c.head)
    return {
      id: c.id, name: c.name, look: c.look, ink: c.ink,
      station: { x: (xOf(c.station.corner) + 1) * M, z: (yOf(c.station.corner) + 1) * M, turn: c.station.turn, out: exact.atan2(dx, dy) },
      path: run.points.map((p) => ({ x: cm(p.x * M), z: cm(p.y * M), y: cm(p.h), m: cm(p.s * M), v: cm(p.v) })), long: run.long * M,
      chains: run.pieces.flatMap((q) => (q.chain ? [[run.points[q.a]!.s * M, run.points[q.b]!.s * M] as const] : [])),
      posts: postsOf(park, c).map((q) => ({ x: (xOf(q) + 0.5) * M, z: (yOf(q) + 0.5) * M })),
      trains: Array.from({ length: c.trains }, (_, k) => trainRests(run, k) * M), cars: COASTER_RUN.cars,
      ...(head ? { head: { species: head.species, name: head.name, ...(head.coat ? { coat: head.coat } : {}), ...(head.genes ? { genes: head.genes } : {}) } } : {}),
      // Whoever is loose on a range has no pen by night to answer from.
      answers: r.answers.flatMap((a) => (a.species === 'herd' || a.pen <= herdKey(0, 'herd') ? [] : [{ ...a, species: a.species }])).map((a) => ({ pen: penId(a.pen), species: a.species, does: a.does, from: a.from * M, to: a.to * M })),
    }
  })
}

/** The cells his gondolas, his coasters' stations and posts, and his largest things (a statue, a fountain, an arch) stand on: what the night adds to a park goes elsewhere. A hedge gives way to it (ownScenery.ts `ownStands`). */
export const ownCells = (park: FbPark): Set<number> => new Set([
  ...(park.decor ?? []).flatMap((p) => (Math.max(...SCENERY[p.kind].spots) > 1 ? (spotsOf(p) ?? []).map(cellOfSpot) : [])),
  ...linesHere(park).flatMap((l) => l.posts.flatMap((p) => (elsewhere(p) ? [] : p.what === 'station' ? squareCells(p.corner, LINE.side)! : [p.cell]))),
  ...(park.coasters ?? []).flatMap((c) => [...stationCells(c.station), ...postsOf(park, c)]),
])
