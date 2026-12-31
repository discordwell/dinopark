/**
 * What is heard in a keepers' tunnel of the ground over it, and by which way it comes: through the earth, dull, from above; or by an iron grate, which is open: from there, and as it is. By how near to a grate somebody up there goes: he hears a
 * dull foot, then one that is clear, then iron. The mirror of what they hear of him (core/breach/animals/prowl.ts `throughTheGround`): the same metres to a grate.
 */
import { LAND } from '../../core/data/land.ts'
import { TUNNEL_SOUND } from '../../core/data/sound.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'

/** He is in one (scene.ts sets it): the grates near him, how much of each is shut by what stands on it, whether it rains into them, and how near he is to the open, 0 to 1. */
export interface Under {
  readonly grates: readonly { readonly at: Vec2; readonly shut: number }[]
  readonly rain: boolean
  readonly open: number
  /** A path or a house lies over him: more earth. */
  readonly thick: boolean
  /** Who is down there with him, and heard as anybody is. */
  readonly within: readonly Vec2[]
}

export interface Through {
  readonly way: 'earth' | 'grate'
  /** Where it seems to come from, and how far over his ears that is, metres. */
  readonly at: Vec2
  readonly over: number
  /** What is left of its high notes, and how much quieter it is than in the open. */
  readonly hz: number
  readonly db: number
}

const apart = (a: Vec2, b: Vec2): number => Math.hypot(a.x - b.x, a.z - b.z)

/** By which way something at a place of the ground over him is heard; null: it is down there with him. */
export function throughEarth({ grates, thick, within }: Under, at: Vec2, ear: Vec2): Through | null {
  if (within.some((p) => apart(p, at) < 0.8)) return null
  const { grate: G, earth: E, over } = TUNNEL_SOUND, reach = LAND.tunnel.heard.grate
  const by = grates.filter((g) => apart(g.at, at) < reach).sort((p, q) => apart(p.at, at) + apart(p.at, ear) - apart(q.at, at) - apart(q.at, ear))[0]
  if (by === undefined) { const { hz, db } = thick ? E.thick : E.thin; return { way: 'earth', at, over, hz, db } }
  const off = apart(by.at, at), far = Math.max(0, off - G.whole) / (reach - G.whole)
  // Beside it, it is heard from the edge of the opening nearest to it.
  const k = off <= G.whole ? 1 : (G.whole + (off - G.whole) * G.slides) / off
  return { way: 'grate', at: { x: by.at.x + (at.x - by.at.x) * k, z: by.at.z + (at.z - by.at.z) * k }, over, hz: G.hz[0] * (G.hz[1] / G.hz[0]) ** far, db: G.db * far }
}
