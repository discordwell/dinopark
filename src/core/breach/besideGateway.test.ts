/** 597's class (tools/play/gates.ts on day-6's kept night, 2026-12-27): where his glass meets a pen's fence aslant one walked out between the gateway's pier and the end of the fence, the pen whole and its gate shut. */
import { expect, it } from 'vitest'
import type { GlassWay, OwnTunnel } from '../../contract/ownPark.ts'
import type { PenId } from '../../contract/ids.ts'
import { GLASS_STANDS as S } from '../data/ownNight.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { besideGates } from './tunnels.ts'

/** A straight tunnel out of a pen that begins in its fence, on z = 0, and goes in at so many degrees off square. */
function aslant(degrees: number): GlassWay {
  const a = (degrees * Math.PI) / 180, ahead = { x: Math.sin(a), z: Math.cos(a) }, right = { x: ahead.z, z: -ahead.x }
  return { of: { pen: 3 as PenId } as unknown as OwnTunnel, long: 60, ribs: Array.from({ length: 21 }, (_, i) => ({ at: scale(ahead, i * 3), y: 0, rise: 0, ahead, right, m: i * 3 })) }
}
const near = (p: Vec2, [a, b]: readonly [Vec2, Vec2]): number => { const l = distance(a, b), t = Math.max(0, Math.min(l, ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / l)); return distance(p, add(a, scale({ x: b.x - a.x, z: b.z - a.z }, t / l))) }

it.each([0, 20, 45])('a gateway that stands %i degrees off square in a fence has the fence come up to both its piers, and nothing across it', (degrees) => {
  const way = aslant(degrees), level = { own: { glass: [way] } } as unknown as Parameters<typeof besideGates>[0]
  const left = besideGates(level, 3 as PenId, { x: -24, z: 0 }, { x: 24, z: 0 }), { at, right, ahead } = way.ribs[0]!
  for (const s of [1, -1]) expect(Math.min(...left.map((l) => near(add(at, scale(right, s * S.pier.off)), l))), `the pier ${s > 0 ? 'right' : 'left'} of the way`).toBeLessThan(S.pier.radius + 0.4)
  // Free is the way through it, as wide as he needs, from before it to a rib in.
  for (const m of [-3, -1.5, 0, 1.5, 3]) for (const off of [-1.5, 0, 1.5]) expect(Math.min(...left.map((l) => near(add(at, add(scale(ahead, m), scale(right, off))), l))), `${m} m on, ${off} aside`).toBeGreaterThan(0.5)
})
