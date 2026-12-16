/**
 * Constructors for the branded ids and the site cell arithmetic. The only place outside tests
 * that writes `as` to a brand.
 */
import type {
  AnimalId,
  FlareId,
  IncidentId,
  MemberId,
  PackSiteId,
  PenId,
  RelayId,
  RiskActId,
  Seed,
  SiteCell,
  StationId,
  TeamId,
  Tick,
  TunnelId,
  ViewingPointId,
} from '../contract/ids.ts'
import type { Vec2 } from './geom/vec2.ts'

export const seedOf = (n: number): Seed => (n >>> 0) as Seed
export const tickOf = (n: number): Tick => n as Tick

export const penId = (n: number): PenId => `pen-${n}` as PenId
export const viewingPointId = (n: number): ViewingPointId => `view-${n}` as ViewingPointId
export const stationId = (n: number): StationId => `station-${n}` as StationId
export const tunnelId = (n: number): TunnelId => `tunnel-${n}` as TunnelId
export const memberId = (n: number): MemberId => `member-${n}` as MemberId
export const riskActId = (n: number): RiskActId => `risk-${n}` as RiskActId
export const incidentId = (n: number): IncidentId => `incident-${n}` as IncidentId
export const teamId = (n: number): TeamId => `team-${n}` as TeamId
export const animalId = (label: string): AnimalId => `animal-${label}` as AnimalId
export const relayId = (n: number): RelayId => `relay-${n}` as RelayId
export const packSiteId = (n: number): PackSiteId => `packs-${n}` as PackSiteId
export const flareId = (n: number): FlareId => `flare-${n}` as FlareId

/** A site cell from its column and row. The caller keeps x and y inside the site. */
export const cellAt = (width: number, x: number, y: number): SiteCell => (y * width + x) as SiteCell
export const cellX = (width: number, cell: SiteCell): number => cell % width
export const cellY = (width: number, cell: SiteCell): number => Math.floor(cell / width)

/** The centre of a site cell in world metres. */
export const cellCentreWorld = (width: number, cell: SiteCell, cellWorldMetres: number): Vec2 => ({
  x: (cellX(width, cell) + 0.5) * cellWorldMetres,
  z: (cellY(width, cell) + 0.5) * cellWorldMetres,
})

/** The site cell under a world point. */
export const cellOfWorld = (width: number, p: Vec2, cellWorldMetres: number): SiteCell =>
  cellAt(width, Math.floor(p.x / cellWorldMetres), Math.floor(p.z / cellWorldMetres))
