/**
 * What goes through an iron grate over one of his keepers' tunnels (land/place/below.ts): the light that falls slantwise down it, and a look. Who stands down there in that light is seen from above by whoever looks in; beside it he is in the dark under a
 * closed ceiling. The light is the one that is drawn (game/scene/throughGrates.ts `throughGrate`), asked here for a place of his body.
 */
import type { PlayerState } from '../../contract/breach.ts'
import type { LandBelow, LandGrate } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { LAND, LAND_LOOK } from '../data/land.ts'
import { distance, type Spot, type Vec2 } from '../geom/vec2.ts'
import { halfOfGrate } from '../land/place/below.ts'

const [LEAN_X, UP, LEAN_Z] = LAND_LOOK.grate.to
const isIn = (g: LandGrate, x: number, z: number): boolean => { const h = halfOfGrate(g); return Math.abs(x - g.at.x) <= h.x && Math.abs(z - g.at.z) <= h.z }
/** Its tunnel's ceiling. */
const roofOf = (g: LandGrate): number => g.floor + LAND.tunnel.high

/** Whether the light that comes down through a grate falls on a place under it: the way from there to the light goes clear of the sides of its shaft. */
const lights = (g: LandGrate, p: Spot): boolean => p.y < g.top && [g.top, Math.max(p.y, roofOf(g))].every((y) => isIn(g, p.x + (LEAN_X * (y - p.y)) / UP, p.z + (LEAN_Z * (y - p.y)) / UP))

/** Where on him the light shows him: at his feet, on the floor it lies on, and at his shoulders. */
const SHOWS = { feet: 0.1, stand: 1.45, crouch: 0.7 } as const
/** The grate in whose light he stands, his feet at `feet` in a tunnel; null: in none. */
export const inItsLight = (level: Pick<BreachLevel, 'land'>, you: Pick<PlayerState, 'at' | 'stance'>, feet: number): LandGrate | null =>
  level.land?.below?.grates.find((g) => distance(g.at, you.at) < 4 && feet < g.top && [SHOWS.feet, you.stance === 'crouch' ? SHOWS.crouch : SHOWS.stand].some((over) => lights(g, { x: you.at.x, z: you.at.z, y: feet + over }))) ?? null

/** The nearest grate to a place in a tunnel, so near that what is done there is heard over it as it is (LAND.tunnel.heard); null: there is none. */
export const grateBy = (level: Pick<BreachLevel, 'land'>, at: Vec2): LandGrate | null =>
  (level.land?.below?.grates ?? []).reduce<LandGrate | null>((best, g) => (distance(g.at, at) <= LAND.tunnel.heard.grate && (best === null || distance(g.at, at) < distance(best.at, at)) ? g : best), null)

/** Where a straight line goes through the opening of a grate, as shares of its way, the nearer first: through the ground there and through the ceiling under it, clear of the sides. Null: through none. */
export function throughOpening(below: LandBelow, a: Spot, b: Spot): readonly [number, number] | null {
  const [low, high] = [Math.min(a.y, b.y), Math.max(a.y, b.y)]
  for (const g of below.grates) {
    const roof = roofOf(g)
    if (low >= roof || high <= g.top) continue
    const at = [g.top, roof].map((y) => (y - a.y) / (b.y - a.y))
    if (at.every((t) => isIn(g, a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t))) return [Math.min(...at), Math.max(...at)]
  }
  return null
}
