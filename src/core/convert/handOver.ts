/** What of a converted zone the night reads as the park's (contract/park.ts): his houses, his garden, his rides, and what lies and grows between them. Every place in it is the thing's own (kinds.ts `Place`). */
import type { SiteCell } from '../../contract/ids.ts'
import type { OwnCoaster, OwnCorners, OwnLine, OwnPark, OwnPiece, OwnTunnel } from '../../contract/ownPark.ts'
import type { DayHouse, Growth, LaidByDay, ParkStand, ParkState, PenDoor, TunnelSquare } from '../../contract/park.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { YAW } from '../frontback/meadow.ts'
import { TURNS, W, cellOf, type Turn } from '../frontback/park.ts'
import type { Vec2 } from '../geom/vec2.ts'
import type { ConvertedPark, Kind, NightThing } from './kinds.ts'

const turnOf = (facing: number): Turn => TURNS.find((t) => YAW[t] === facing)!
const cellAt = (p: Vec2): SiteCell => cellOf(Math.floor(p.x / M), Math.floor(p.z / M)) as SiteCell
/** The squares a thing covers, row by row. */
function squares({ at, covers: [w, d] }: Pick<NightThing, 'at' | 'covers'>): { readonly x: number; readonly y: number; readonly w: number; readonly d: number; readonly cells: SiteCell[] } {
  const [x, y, across, down] = [(at.x - w / 2) / M, (at.z - d / 2) / M, w / M, d / M]
  return { x, y, w: across, d: down, cells: Array.from({ length: across * down }, (_, i) => ((y + Math.floor(i / across)) * W + x + (i % across)) as SiteCell) }
}
const HOUSES: readonly Kind[] = ['resort', 'nursery', 'mast', 'crag', 'lookout', 'net']

/** `cells`: those his garden and his rides stand on (frontback/ownPark.ts `ownCells`), where the night puts nothing of its own. */
export function handedOver({ things }: ConvertedPark, cells: readonly SiteCell[]): { readonly stands: ParkStand[]; readonly laid: LaidByDay } & Pick<ParkState, 'own' | 'coasters' | 'corners'> {
  const stands: ParkStand[] = [], houses: DayHouse[] = [], pieces: OwnPiece[] = [], lines: OwnLine[] = [], passing: OwnLine[] = [], glass: OwnTunnel[] = [], coasters: OwnCoaster[] = [], pens: OwnCorners['pens'][number][] = [], wears: OwnCorners['walk'][number][] = []
  const walk: SiteCell[] = [], joins: number[] = [], lane: SiteCell[] = [], doors: SiteCell[] = [], bridges: NonNullable<LaidByDay['bridges']>[number][] = [], tunnels: TunnelSquare[] = [], penDoors: PenDoor[] = [], growth: Growth[] = [], trees: LaidByDay['trees'][number][] = [], lamps: LaidByDay['lamps'][number][] = [], beside: LaidByDay['beside'][number][] = []
  let ride: LaidByDay['ride'] = []
  for (const t of things.values()) {
    if (t.form === null) continue
    if (t.kind.startsWith('heart.') || HOUSES.includes(t.kind)) {
      const { key, what, walls, storeys, highM, inside, name } = (t as NightThing<'resort'>).is, { cells: under, ...box } = squares(t)
      stands.push({ key, what, cells: t.kind === 'net' ? (t as NightThing<'net'>).course : under, ...box, turn: turnOf(t.facing), walls, storeys, highM, inside, ...(name === undefined ? {} : { name }) })
    } else if (t.kind.startsWith('garden.')) {
      const { id, kind, ...is } = (t as NightThing<'garden.hedge'>).is
      pieces.push({ id, kind, x: t.at.x, z: t.at.z, turn: turnOf(t.facing), ...is })
    } else switch (t.kind) {
      case 'yard': case 'halt': case 'arch': houses.push({ key: t.is.key, what: t.is.what, at: t.at, facing: t.facing, scale: t.is.scale, cells: squares(t).cells }); break
      case 'line': case 'passing': { const { within, ...is } = t.is; (t.kind === 'line' ? lines : passing).push({ ...is, posts: t.course, ...(within === undefined ? {} : { within }) }); break }
      case 'glass': { const { ride: by, pen, does, ink } = t.is; glass.push({ ride: by, pen, does, path: t.course, ink }); break }
      case 'coaster': {
        const { id, name, look, ink, cars, head } = t.is, { out, path, long, chains, posts, trains, answers } = t.course
        coasters.push({ id, name, look, ink, station: { x: t.at.x, z: t.at.z, turn: turnOf(t.facing), out }, path, long, chains, posts, trains, cars, ...(head === undefined ? {} : { head }), answers })
        break
      }
      case 'pen': if (t.is.wears !== undefined) pens.push(t.is.wears); break
      case 'walk': walk.push(cellAt(t.at)); joins.push(t.is.joins); if (t.is.wears !== undefined) wears.push({ cell: cellAt(t.at), ...t.is.wears }); break
      case 'staff':
        if (t.is.way === 'tunnel') { const { way: _, ...is } = t.is; tunnels.push({ cell: cellAt(t.at), ...is }) } else { lane.push(cellAt(t.at)); if (t.is.door === true) doors.push(cellAt(t.at)) }
        break
      case 'bridge': bridges.push({ cell: cellAt(t.at), ...t.is }); break
      case 'keepersDoor': { const { on, ...is } = t.is; penDoors.push({ ...is, at: t.at, on: on === null ? null : (Number(/\d+/.exec(on)![0]) as SiteCell) }); break }
      case 'trail': ride = t.course; break
      case 'clump': growth.push({ cell: cellAt(t.at), at: t.at, yaw: t.facing, look: t.is.look }); break
      case 'tree': if (t.is.built === undefined) trees.push(t.at); else if (t.is.built === 'beside a walk') trees.push({ ...t.at, byWalk: true }); break
      case 'lamp': lamps.push({ cell: cellAt(t.at), at: t.at, facing: t.facing }); break
      case 'beside': beside.push({ key: t.is.key, asset: t.is.asset, at: t.at, facing: t.facing, variant: t.is.variant }); break
    }
  }
  const own: OwnPark | undefined = pieces.length + lines.length + passing.length + coasters.length === 0 ? undefined
    : { pieces, ...(lines.length === 0 ? {} : { lines }), ...(passing.length === 0 ? {} : { passing }), ...(glass.length === 0 ? {} : { tunnels: glass }), cells }
  return {
    stands, laid: { walk, joins, lane, doors, bridges, tunnels, penDoors, ride, growth, houses, trees, lamps, beside },
    ...(own === undefined ? {} : { own }), ...(coasters.length === 0 ? {} : { coasters }), ...(wears.length + pens.length === 0 ? {} : { corners: { walk: wears, pens } }),
  }
}
