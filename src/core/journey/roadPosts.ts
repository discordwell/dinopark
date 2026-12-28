/**
 * The road's signposts (R340): one where its arms part, before the fork and clear of every arm; on each arm one just past what stops a jeep, for he who got down
 * there left the road and looked for the gate in open country (the same player, 409 to 576); and one ahead of the hut beside it, so that whoever
 * drives reads in his lamps where the road goes before the hut's lit sign is there to be taken for a gate (playtest far-2: "the stables' gate went by on the
 * left", which was a hut). Pure.
 */
import type { RoadBlock, RoadPost } from '../../contract/journey.ts'
import { ROAD_LIES } from '../data/journey.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import type { Lies } from './roadLies.ts'
import { metresOf, offLine, pointAlong } from './roadLine.ts'

const P = ROAD_LIES.posts
const right = (d: Vec2): Vec2 => ({ x: -d.z, z: d.x })

/** The place beside a line `s` metres along it, on the hand asked for or the other, that lies clear of every arm and off the river; the clearest of them where none is clear enough. */
export function beside(lies: Pick<Lies, 'lines' | 'river'>, line: readonly Vec2[], along: readonly number[], hands: readonly (1 | -1)[]): Vec2 {
  let best = { at: line[0]!, clear: -Infinity }
  for (const s of along) for (const hand of hands) {
    const q = pointAlong(line, s), at = add(q.at, scale(right(q.along), hand * P.off))
    const clear = Math.min(...lies.lines.map((l) => offLine(l, at).d), offLine(lies.river, at).d - ROAD_LIES.river.half)
    if (clear >= P.clear) return at
    if (clear > best.clear) best = { at, clear }
  }
  return best.at
}

export function layPosts(lies: Lies, huts: readonly Vec2[], blocks: readonly Pick<RoadBlock, 'along' | 'what'>[]): readonly RoadPost[] {
  const out: RoadPost[] = []
  const trunk = lies.fork === null ? 0 : offLine(lies.lines[0]!, lies.fork).along
  if (lies.fork !== null) {
    const before = Array.from({ length: 8 }, (_, k) => trunk - P.beforeFork - 2 * k)
    out.push({ at: beside(lies, lies.lines[0]!, before, [1, -1]), fork: true, arms: lies.lines.map((_, i) => i) })
  }
  // R437: where a road leaves that is shut tonight, just before it and across from it.
  lies.stubs.forEach((s, stub) => {
    const line = lies.lines[s.arm]!, hand = offLine(line, add(s.at, scale(s.out, 10))).hand, trunks = lies.fork !== null && s.along < trunk
    out.push({ at: beside(lies, line, P.beforeStub.map((m) => s.along - m), [hand === 1 ? -1 : 1, hand]), fork: false, arms: trunks ? lies.lines.map((_, i) => i) : [s.arm], stub })
  })
  lies.lines.forEach((line, arm) => {
    // Beyond what stops a jeep, in its lamps: the road goes on, and to where.
    if (blocks[arm]!.what !== 'gate') out.push({ at: beside(lies, line, [0, 2, 4, 6].map((m) => blocks[arm]!.along + P.pastBlock + m), [-1, 1]), fork: false, arms: [arm] })
    const by = huts.map((h) => offLine(line, h)).filter((o) => o.d < P.hutWithin && o.along > trunk + P.pastFork).sort((a, b) => a.along - b.along)[0]
    if (by === undefined) return
    const from = Math.max(trunk + P.pastFork, by.along - P.beforeHut), tries = Array.from({ length: 6 }, (_, k) => from + 3 * k).filter((s) => s < Math.min(by.along - 6, metresOf(line)))
    // A hut close by the fork is told by the fork's own.
    if (tries.length === 0) return
    const at = beside(lies, line, tries, [by.hand, by.hand === 1 ? -1 : 1])
    if (out.every((p) => distance(p.at, at) > 12)) out.push({ at, fork: false, arms: [arm] })
  })
  return out
}
