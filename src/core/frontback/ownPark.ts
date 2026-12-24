/** What the player built for pleasure, written for the night (src/contract/ownPark.ts), where he put it to the metre. */
import type { SiteCell } from '../../contract/ids.ts'
import type { OwnCoaster, OwnLine, OwnPark, OwnPiece, OwnTunnel } from '../../contract/ownPark.ts'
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
import { cellOf, penById, squareCells, xOf, yOf, type FbPark } from './park.ts'
import { GLASS_ANSWERS } from '../data/tunnel.ts'
import { tunnelsOf } from './tunnel.ts'
import { cellOfSpot, joinsOf, kindOn, middleOf, penAround, spotsOf, statueOf } from './pieces.ts'

/** His scenery and his gondolas, and the cells they and his coasters stand on; undefined for a park with none of the three. */
export function ownParkOf(park: FbPark): OwnPark | undefined {
  const pieces = (park.decor ?? []).map((p): OwnPiece => {
    const spec = SCENERY[p.kind], of = statueOf(park, p), pen = spec.place === 'pen' ? penAround(park, p.spot) : undefined
    return {
      id: p.id, kind: p.kind, ...middleOf(p), turn: p.turn, joins: spec.run ? joinsOf(p, kindOn(park.decor, spec.place === 'works')) : 0, look: p.look, ink: p.ink,
      ...(of === null ? {} : { of: { species: of.species, name: of.name, ...(of.coat ? { coat: of.coat } : {}), ...(of.genes ? { genes: of.genes } : {}) } }), ...(pen === undefined ? {} : { pen: penId(pen.id) }),
    }
  })
  const lines = (park.lines ?? []).map((l): OwnLine => ({
    id: l.id, name: l.name, ring: l.ring, cabin: l.cabin, cabins: l.cabins, ink: l.ink,
    posts: l.posts.filter((p) => p.what !== 'mouth').map((p) => { const at = postAt(p), here = { x: at.x * M, z: at.y * M }; return p.what === 'station' ? { what: 'station', ...here, turn: p.turn } : { what: p.what === 'mast' && p.high ? 'high' : 'low', ...here } }),
  }))
  const tunnels = ownTunnelsOf(park)
  return pieces.length === 0 && lines.length === 0 && !park.coasters?.length ? undefined : { pieces, ...(lines.length === 0 ? {} : { lines }), ...(tunnels.length === 0 ? {} : { tunnels }), cells: [...ownCells(park)].sort((a, b) => a - b) as SiteCell[] }
}

/** Where his rides go through a pen in glass: from the point where each crosses its fence to where it crosses it again. */
function ownTunnelsOf(park: FbPark): readonly OwnTunnel[] {
  return tunnelsOf(park).flatMap((t): OwnTunnel[] => {
    const pen = t.place.kind === 'pen' ? penById(park, t.place.id) : undefined, c = park.coasters?.find((x) => x.id === t.ride), l = park.lines?.find((x) => x.id === t.ride)
    if (!pen) return []
    const isIn = (p: { readonly x: number; readonly y: number }): boolean => t.place.cells.has(cellOf(Math.floor(p.x), Math.floor(p.y))), first = t.points.findIndex(isIn), last = t.points.findLastIndex(isIn)
    // Where it crosses the fence, between a point in the pen and one out of it.
    const over = (p: { readonly x: number; readonly y: number }, q: { readonly x: number; readonly y: number } | undefined): { readonly x: number; readonly y: number }[] => {
      if (q === undefined) return []
      let [lo, hi] = [0, 1]
      for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (isIn({ x: p.x + (q.x - p.x) * m, y: p.y + (q.y - p.y) * m })) lo = m; else hi = m }
      return lo < 0.02 ? [] : [{ x: p.x + (q.x - p.x) * lo, y: p.y + (q.y - p.y) * lo }]
    }
    if (first < 0) return []
    const inside = [...over(t.points[first]!, t.points[first - 1]), ...t.points.slice(first, last + 1), ...over(t.points[last]!, t.points[last + 1])]

    const path = inside.map((p) => ({ x: cm(p.x * M), z: cm(p.y * M) }))
    return path.length < 3 ? [] : [{ ride: t.ride, pen: penId(pen.id), does: GLASS_ANSWERS[pen.species].does, path, ink: c ? { frame: c.ink.posts, trim: c.ink.rails } : { frame: l!.ink.towers, trim: l!.ink.cabins } }]
  })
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
