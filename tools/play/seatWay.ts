/**
 * R438: what stands in the way of whoever sits in the front car of one of his coasters by night: the land, a house, a tree, a lamp, the deck, the tower or the cabin of a gondola, another coaster's stair, the vault and the gateways of his
 * own glass. Goes along every track with the room a seated man takes and an arm's length about his head, and tells each thing once, with where along the track and how high.
 */
import type { AssetName } from '../../src/contract/asset-names.ts'
import { ASSETS, assetSpec } from '../../src/contract/asset-names.ts'
import type { BreachLevel } from '../../src/contract/level.ts'
import { cabinNow } from '../../src/core/breach/cableways.ts'
import { carPose, inCar } from '../../src/core/breach/seat.ts'
import { linesOf } from '../../src/core/breach/ride.ts'
import { coastersOf } from '../../src/core/breach/train.ts'
import { alongGlass, glassOf } from '../../src/core/breach/tunnels.ts'
import { CABIN, GLASS_STANDS } from '../../src/core/data/ownNight.ts'
import { SEAT_NIGHT } from '../../src/core/data/seat.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { signedDistance, type Collider } from '../../src/core/geom/shapes.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { groundAt, worldOf } from '../../src/core/ground/world.ts'

export interface InHisWay { readonly coaster: string; readonly what: string; readonly m: number; readonly up: number }

/** How far to each side of the middle of the car, from how high to how high over the rails: his body in the car, and an arm's length about his head. */
export const ROOM = [{ wide: 0.62, from: 0.35, to: 0.9 }, { wide: 0.8, from: 0.9, to: SEAT_NIGHT.eye.up + 0.75 }] as const
/** The underside of the vault and of a gateway over the floor of his glass, as they are drawn (assets/looks/brochure/tunnel, at half its size). */
const DRAWN = { vault: 4.55, gate: 4 } as const

const known = new Set<string>(ASSETS.map((a) => a.name))
/** How high a thing stands that says no height of its own: as high as it is drawn, or as a tree. */
function topOf(c: Collider): number {
  const name = /(?:prop|plant|sign|building|kiosk)\.[a-z-]+/.exec(c.id)?.[0]
  return name !== undefined && known.has(name) ? assetSpec(name as AssetName).size[1] * 1.1 : 8
}

export function inHisWay(level: BreachLevel): InHisWay[] {
  const { set } = worldOf(level), out: InHisWay[] = []
  coastersOf(level).forEach((c) => {
    const seen = new Set<string>(), tell = (what: string, m: number, up: number): void => { if (!seen.has(what)) { seen.add(what); out.push({ coaster: c.of.name, what, m: Math.round(m), up: Number(up.toFixed(1)) }) } }
    const cabins = linesOf(level).flatMap((l) => Array.from({ length: 60 }, (_, k) => ({ l, at: cabinNow(l, { run: (k * l.long) / 60, cabin: 0 } as never, 0) })))
    for (let m = 0; m < c.long; m += 0.5) {
      const car = carPose(c, m), rail = car.at, ground = groundAt(level, rail), eye = inCar(car, 0, SEAT_NIGHT.eye.up, 0)
      if (rail.y + 0.05 < ground) tell(`ground at ${Math.round(m / 8) * 8}`, m, rail.y - ground)
      for (const { wide, from, to } of ROOM) {
        const foot = inCar(car, 0, from, 0), head = inCar(car, 0, to, 0), [low, high] = [Math.min(foot.y, head.y), Math.max(foot.y, head.y)]
        const box = { min: { x: foot.x - 1, z: foot.z - 1 }, max: { x: foot.x + 1, z: foot.z + 1 } }
        for (const s of collidersIn(set, box, (q) => q.blocksMove || q.blocksSight)) {
          // His glass by itself, below.
          if (s.id.startsWith('glass:')) continue
          const band = s.band ?? { from: -Infinity, to: groundAt(level, foot) + topOf(s) }
          if (band.to < low || band.from > high || signedDistance(s.shape, foot).distance >= wide) continue
          tell(s.id.replace(/-?\d+/g, '#').replace(/#(?:[.:]#)+/g, '#'), m, low - ground)
        }
        for (const f of level.own?.floors ?? []) if (f.strip === undefined && foot.x > f.box.min.x && foot.x < f.box.max.x && foot.z > f.box.min.z && foot.z < f.box.max.z && Math.max(f.y0, f.y1) > low && Math.min(f.y0, f.y1) < high) tell('floor', m, low - ground)
        for (const { l, at } of cabins) if (distance(at, foot) < CABIN.half.z + wide && at.y - 0.3 < high && at.y + CABIN.roof + 0.4 > low) tell(`cabin of ${l.line.name}`, m, low - ground)
      }
      for (const g of glassOf(level)) {
        if (g.of.ride !== c.of.id) continue
        const { m: at, off } = alongGlass(g, rail)
        if (Math.abs(off) > GLASS_STANDS.half || at <= 0.05 || at >= g.long - 0.05) continue
        const i = Math.max(1, g.ribs.findIndex((r) => r.m >= at)), [a, b] = [g.ribs[i - 1]!, g.ribs[i]!], k = (at - a.m) / Math.max(1e-6, b.m - a.m), rise = a.rise + (b.rise - a.rise) * k
        const over = a.y + (at < 1.2 || at > g.long - 1.2 ? DRAWN.gate : DRAWN.vault) + rise - eye.y
        if (over < 0.7) tell(`${at < 1.2 || at > g.long - 1.2 ? 'gateway' : 'vault'} of pen ${g.of.pen}, ${over.toFixed(1)} m over his eyes`, m, rail.y - ground)
      }
    }
  })
  return out
}
