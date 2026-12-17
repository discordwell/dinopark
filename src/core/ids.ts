/**
 * Constructors for the branded ids and the site cell arithmetic. The only place outside tests
 * that writes `as` to a brand.
 */
import type {
  ActorId,
  AlarmId,
  FlareId,
  MemberId,
  PackId,
  PenId,
  RelayId,
  RiskActIndex,
  Seed,
  SiteCell,
  Tick,
  ViewId,
} from '../contract/ids.ts'
import { SITE } from './data/scale.ts'
import type { Vec2 } from './geom/vec2.ts'

export const seedOf = (n: number): Seed => (n >>> 0) as Seed
export const tickOf = (n: number): Tick => n as Tick
export const penId = (n: number): PenId => n as PenId
export const viewId = (n: number): ViewId => n as ViewId
export const memberId = (n: number): MemberId => n as MemberId
export const riskActIndex = (n: number): RiskActIndex => n as RiskActIndex
export const alarmId = (n: number): AlarmId => n as AlarmId
export const relayId = (n: number): RelayId => n as RelayId
export const packId = (n: number): PackId => n as PackId
export const actorId = (n: number): ActorId => n as ActorId
export const flareId = (n: number): FlareId => n as FlareId

/** A site cell from its column and row, or null off the site. */
export function cellAt(x: number, y: number): SiteCell | null {
  if (x < 0 || y < 0 || x >= SITE.width || y >= SITE.height) return null
  return (y * SITE.width + x) as SiteCell
}
export const cellX = (cell: SiteCell): number => cell % SITE.width
export const cellY = (cell: SiteCell): number => Math.floor(cell / SITE.width)

/** The centre of a site cell in world metres. */
export const cellCentreWorld = (cell: SiteCell, cellWorldMetres: number): Vec2 => ({
  x: (cellX(cell) + 0.5) * cellWorldMetres,
  z: (cellY(cell) + 0.5) * cellWorldMetres,
})

/** The site cell under a world point, or null off the site. */
export const cellOfWorld = (p: Vec2, cellWorldMetres: number): SiteCell | null =>
  cellAt(Math.floor(p.x / cellWorldMetres), Math.floor(p.z / cellWorldMetres))
