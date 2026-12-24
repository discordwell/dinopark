/** What the player built for pleasure, written for the night (src/contract/ownPark.ts), where he put it to the metre. */
import type { SiteCell } from '../../contract/ids.ts'
import type { OwnCoaster, OwnCorners, OwnLine, OwnPark, OwnPiece } from '../../contract/ownPark.ts'
import { COASTER_RUN } from '../data/coaster.ts'
import { SCENERY } from '../data/scenery.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { LINE } from '../data/gondola.ts'
import * as exact from '../geom/exactMath.ts'
import { penId } from '../ids.ts'
import { postAt } from './line.ts'
import { WAY, endsOfStation, trainAt } from './coaster.ts'
import { postsOf, stationCells } from './coasterAct.ts'
import { readCoasters } from './coasterRead.ts'
import { pavingCode } from '../data/corners.ts'
import { cornersOf, pavingAt, wearsAt } from './corners.ts'
import { N, W, isPath, penById, squareCells, xOf, yOf, type FbPark } from './park.ts'
import { cellOfSpot, joinsOf, kindOn, middleOf, penAround, spotsOf, statueOf } from './pieces.ts'

/** His scenery and his gondolas, and the cells they and his coasters stand on; undefined for a park with none of the three. */
export function ownParkOf(park: FbPark): OwnPark | undefined {
  const pieces = (park.decor ?? []).map((p): OwnPiece => {
    const spec = SCENERY[p.kind], of = statueOf(park, p), pen = spec.place === 'pen' ? penAround(park, p.spot) : undefined
    return {
      id: p.id, kind: p.kind, ...middleOf(p), turn: p.turn, joins: spec.run ? joinsOf(p, kindOn(park.decor, spec.place === 'works')) : 0, look: p.look, ink: p.ink,
      ...(of === null ? {} : { of: { species: of.species, name: of.name, ...(of.coat ? { coat: of.coat } : {}), ...(of.genes ? { genes: of.genes } : {}), ...(of.moment ? { moment: of.moment } : {}) } }), ...(pen === undefined ? {} : { pen: penId(pen.id) }),
    }
  })
  const lines = (park.lines ?? []).map((l): OwnLine => ({
    id: l.id, name: l.name, ring: l.ring, cabin: l.cabin, cabins: l.cabins, ink: l.ink,
    posts: l.posts.map((p) => { const at = postAt(p), here = { x: at.x * M, z: at.y * M }; return p.what === 'station' ? { what: 'station', ...here, turn: p.turn } : { what: p.what === 'mouth' ? 'mouth' : p.high ? 'high' : 'low', ...here } }),
  }))
  return pieces.length === 0 && lines.length === 0 && !park.coasters?.length ? undefined : { pieces, ...(lines.length === 0 ? {} : { lines }), cells: [...ownCells(park)].sort((a, b) => a - b) as SiteCell[] }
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
      trains: Array.from({ length: c.trains }, (_, k) => trainAt(run, c.trains, k, 0).s * M), cars: COASTER_RUN.cars,
      ...(head ? { head: { species: head.species, name: head.name, ...(head.coat ? { coat: head.coat } : {}), ...(head.genes ? { genes: head.genes } : {}) } } : {}),
      answers: r.answers.flatMap((a) => (a.species === 'herd' ? [] : [{ ...a, species: a.species }])).map((a) => ({ pen: penId(a.pen), species: a.species, does: a.does, from: a.from * M, to: a.to * M })),
    }
  })
}

/** The cells his gondolas, his coasters' stations and posts, and his largest things (a statue, a fountain, an arch) stand on: what the night adds to a park goes elsewhere. A hedge gives way to it (ownScenery.ts `ownStands`). */
export const ownCells = (park: FbPark): Set<number> => new Set([
  ...(park.decor ?? []).flatMap((p) => (Math.max(...SCENERY[p.kind].spots) > 1 ? (spotsOf(p) ?? []).map(cellOfSpot) : [])),
  ...(park.lines ?? []).flatMap((l) => l.posts.flatMap((p) => (p.what === 'station' ? squareCells(p.corner, LINE.side)! : [p.cell]))),
  ...(park.coasters ?? []).flatMap((c) => [...stationCells(c.station), ...postsOf(park, c)]),
])
