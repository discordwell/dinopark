/**
 * How one in a pen sees his way out of it in the dark (631, 643; playtest day-6, 2026-12-27: "did not find the way through the hole for about 25 s: pressed against a bent bar and a post in the dark"; "crept the whole
 * length of the north wall looking for a gate ... about 80 s, ended by the map"). The green lamp that burns at the stairs out of a keepers' lane (LAND.up.lamp) burns by every way out of a pen as well: inside its keepers'
 * gate, where the fence stands, on a post as much taller as the pen is deep, for on its floor rocks and ferns hid it from three places in four; and where that lies broken, over the slope at its torn gate and where its wall fell in. By a big gate that is shut there is none: it is no way out. Pure.
 * 2027-01-01: but where that has a small door in its leaf (2026-12-30), that is the pen's way out to the park, and it had no lamp: whoever came up in a pen by its round door found the green lamp at the door he had come by, and none at the other.
 */
import type { LandLevel, LandRamp, LandTunnelDoor } from '../../contract/land.ts'
import type { PenId } from '../../contract/ids.ts'
import { LAND } from '../data/land.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import type { SitePen } from './place/site.ts'

/** Beside a keepers' gate: so far aside of its middle, clear of the leaf, and in from the fence; before a slope's head: so far out. */
const OUT = { aside: 1.35, in: 0.5, beyond: 0.6 } as const

/** `fronts`: the small doors in the pens' big gates, by pen: the middle of each and the unit step out of the pen. `stands`: what stands on the land already, a middle and how far round. */
export function outsOf(pens: readonly SitePen[], fronts: ReadonlyMap<PenId, { readonly at: Vec2; readonly out: Vec2 }>, doors: readonly LandTunnelDoor[], ramps: readonly LandRamp[], stands: readonly { readonly at: Vec2; readonly radius: number }[]): NonNullable<LandLevel['outs']> {
  const { off, over, high } = LAND.up.lamp
  /** On the side of the way where nothing stands. */
  const free = (at: (side: 1 | -1) => Vec2): 1 | -1 => (([1, -1] as const).find((s) => stands.every((t) => distance(t.at, at(s)) > t.radius + 0.3)) ?? 1)
  return pens.flatMap((p) => {
    if (p.whole) {
      const door = doors.find((d) => d.pen === p.id), its = [door === undefined ? p.gateBack : { at: door.at, out: scale(door.out, -1) }, fronts.get(p.id) ?? null]
      return its.flatMap((way) => {
        if (way === null) return []
        const { at: gate, out } = way, side = { x: -out.z, z: out.x }, at = (s: 1 | -1): Vec2 => add(gate, add(scale(side, s * OUT.aside), scale(out, -OUT.in))), post = at(free(at))
        return [{ pen: p.id, post, glass: add(post, scale(out, -over)), high }]
      })
    }
    return ramps.filter((r) => r.pit === `pen:${p.id}`).map((r) => {
      const head = { x: r.head[0], z: r.head[1] }, foot = { x: r.foot[0], z: r.foot[1] }, up = scale(sub(head, foot), 1 / Math.max(1e-6, distance(head, foot))), side = { x: -up.z, z: up.x }
      const at = (s: 1 | -1): Vec2 => add(head, add(scale(side, s * (r.half + off)), scale(up, OUT.beyond))), s = free(at)
      return { pen: p.id, post: at(s), glass: add(head, add(scale(side, s * (r.half + off - over)), scale(up, OUT.beyond))), high }
    })
  })
}
