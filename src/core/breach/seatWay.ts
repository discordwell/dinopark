/**
 * Unit `breach-core`. What stands in the way of whoever sits in the front car of one of his coasters tonight (R438): by day nothing does, but by night the rails lie lower and the night has put up things of its own. What it can leave out or set
 * elsewhere it does (coasters.ts clearOfTrains, railsNear, feetAt; tunnels.ts raised); where something is left all the same (a hut under rails that come down to a tunnel, a house) the front seat does not offer itself, and its bar stays shut.
 * Worked out once, as the night is made: a track is some hundreds of metres long.
 */
import { assetSpec, isAssetName } from '../../contract/asset-names.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Cableway, CoasterWay } from '../../contract/ownPark.ts'
import { CABIN, COASTER_STANDS as K, GLASS_STANDS } from '../data/ownNight.ts'
import { SEAT_NIGHT } from '../data/seat.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import { distance, type Spot } from '../geom/vec2.ts'
import { groundAt, worldOf } from '../ground/world.ts'
import { cellCentreWorld } from '../ids.ts'
import { carPose, inCar } from './seat.ts'
import { alongGlass, glassOf } from './tunnels.ts'

export interface InHisWay { readonly what: string; /** Metres along the rails, how high those are over the ground there, and how far off the room he takes it is (less than nothing: in it). */ readonly m: number; readonly up: number; readonly off: number }

const R = K.rider
/** The underside of the vault and of a gateway over the floor of his glass, as they are drawn (assets/looks/brochure/tunnel, at half their size); and how near his eyes it may come. */
const VAULT = { vault: 4.55, gate: 4, over: 0.65 } as const
/** How high a thing stands that says no height of its own: as high as it is drawn, or as a tree. */
const topOf = (id: string): number => { const name = id.startsWith('way:sign:') ? 'prop.sign.place' : /prop(?:\.[a-z-]+)+/.exec(id)?.[0]; return name !== undefined && isAssetName(name) ? assetSpec(name).size[1] : TALL }
const TALL = 7

/** Every solid of the night, every floor, the glass and the ground in the room he takes, each once. */
export function solidsInHisWay(level: BreachLevel, c: CoasterWay): InHisWay[] {
  const { set } = worldOf(level), out = new Map<string, InHisWay>(), own = glassOf(level).filter((g) => g.of.ride === c.of.id)
  for (let m = 0; m < c.long; m += 0.5) {
    const car = carPose(c, m), rail = car.at, ground = groundAt(level, rail), low = inCar(car, 0, R.from, 0), high = inCar(car, 0, R.to, 0), mid = inCar(car, 0, (R.from + R.to) / 2, 0), up = rail.y - ground
    const tell = (what: string, off: number): void => { const had = out.get(what); if (had === undefined || off < had.off) out.set(what, { what, m: Math.round(m), up, off }) }
    if (rail.y + 0.05 < ground) tell('ground', rail.y - ground)
    for (const s of collidersIn(set, { min: { x: mid.x - 1, z: mid.z - 1 }, max: { x: mid.x + 1, z: mid.z + 1 } }, (q) => (q.blocksMove || q.blocksSight) && !q.id.startsWith('glass:'))) {
      const { from, to } = s.band ?? { from: -Infinity, to: ground + topOf(s.id) }
      if (Math.min(to, s.top ?? Infinity) < low.y || from > high.y) continue
      const off = signedDistance(s.shape, mid).distance - R.wide
      if (off < 0) tell(s.id, off)
    }
    for (const f of level.own?.floors ?? []) if (f.strip === undefined && mid.x > f.box.min.x && mid.x < f.box.max.x && mid.z > f.box.min.z && mid.z < f.box.max.z && Math.max(f.y0, f.y1) > low.y && Math.min(f.y0, f.y1) < high.y) tell('floor', 0)
    // A hut's roof stands over its walls.
    for (const s of level.stations) { const at = cellCentreWorld(s.cell, level.cellWorldMetres), [w, h, d] = assetSpec('station.security').size, off = distance(at, mid) - Math.max(w, d) / 2 - R.wide; if (off < 0 && low.y < groundAt(level, at) + h - 0.2) tell(`hut:${s.cell}`, off) }
    const eye = inCar(car, 0, SEAT_NIGHT.eye.up, 0)
    for (const g of own) {
      const { m: at, off } = alongGlass(g, rail)
      if (Math.abs(off) > GLASS_STANDS.half || at <= 0.05 || at >= g.long - 0.05) continue
      const i = Math.max(1, g.ribs.findIndex((r) => r.m >= at)), [a, b] = [g.ribs[i - 1]!, g.ribs[i]!], rise = a.rise + ((b.rise - a.rise) * (at - a.m)) / Math.max(1e-6, b.m - a.m), end = at < 1.2 || at > g.long - 1.2
      // The same track where it goes over its own tunnel.
      if (rail.y > a.y + GLASS_STANDS.high + rise + 0.2) continue
      const over = a.y + (end ? VAULT.gate : VAULT.vault) + rise - eye.y - VAULT.over
      if (over < 0) tell(`${end ? 'gateway' : 'vault'}:${g.of.pen}`, over)
    }
  }
  return [...out.values()]
}

/** Whether a cabin of a gondola that hangs at `at`, its floor, is in the way of who rides this coaster. */
export const cabinInHisWay = (c: Pick<CoasterWay, 'path'>, at: Spot): boolean =>
  c.path.some((p) => p.y + R.to > at.y - 0.3 && p.y + R.from < at.y + CABIN.roof + 0.4 && distance(p, at) < CABIN.half.z + R.wide + 0.6)
/** And its cable, where that is taut across the rails. */
export const cableInHisWay = (c: Pick<CoasterWay, 'path'>, line: Pick<Cableway, 'path'>): boolean =>
  line.path.some((q) => c.path.some((p) => q.y > p.y + R.from && q.y < p.y + R.to && distance(p, q) < 1))

/** The night with each coaster told whether one can ride it: the last thing done to it, its heights given. */
export function withFreeSeats(level: BreachLevel): BreachLevel {
  const { own } = level
  if (own?.coasters === undefined) return level
  return { ...level, own: { ...own, coasters: own.coasters.map((c): CoasterWay => (solidsInHisWay(level, c).length === 0 && ![...(own.lines ?? []), ...(own.passing ?? [])].some((l) => cableInHisWay(c, l)) ? { ...c, free: true } : c)) } }
}
