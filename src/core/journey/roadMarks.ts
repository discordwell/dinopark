/**
 * What a place on the road is known by (R340): "long bare walks where nothing told me where I was" (playtest far-2, 246 to 494). Every hundred metres or so one
 * tall thing stands by it, and no two on a road are of one make while there are makes left: the ribs of a gate over the road itself, a tree killed standing,
 * what a quarry left, a hopper, a pump, a digger (src/game/scene/landPieces.ts `mark`). Which, and in what order, is the road's own. Pure.
 */
import type { LandCharacter, LandStand } from '../../contract/land.ts'
import type { RoadSpec } from '../../contract/journey.ts'
import { LAND } from '../data/land.ts'
import { ROAD_LIES } from '../data/journey.ts'
import { landmarkOf } from '../data/landmarks.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { createRng } from '../rng.ts'
import type { Lies } from './roadLies.ts'
import { metresOf, offLine, pointAlong, yawAlong } from './roadLine.ts'

const K = ROAD_LIES.marks

export function layMarks(spec: RoadSpec, lies: Lies, kept: readonly { readonly at: Vec2; readonly radius: number }[]): readonly LandStand[] {
  const rng = createRng(spec.seed).fork('marks')
  // The first as he comes out of a gate and the last before one are those that stand by those areas' roads by day (data/landmarks.ts, R394); the rest are dealt from what is left.
  const his = [landmarkOf(spec.from), ...spec.to.map(landmarkOf)]
  const deck: LandCharacter[] = K.makes.filter((k) => !his.includes(k))
  const next = (): LandCharacter => { if (deck.length === 0) deck.push(...K.makes); return deck.splice(rng.int(deck.length), 1)[0]! }
  const out: LandStand[] = []
  const trunk = lies.fork === null ? 0 : offLine(lies.lines[0]!, lies.fork).along
  const free = (at: Vec2, radius: number): boolean => kept.every((k) => distance(k.at, at) > k.radius + radius) && out.every((o) => distance(o.at, at) > K.every * 0.6) && offLine(lies.river, at).d > ROAD_LIES.river.half + radius + 1
  lies.lines.forEach((line, arm) => {
    const long = metresOf(line), begins = arm === 0 ? K.from : trunk + K.every * 0.5, last = begins + Math.floor((long - K.beforeEnd - begins - 1e-6) / K.every) * K.every
    const at_ = (s: number): LandCharacter | null => (s >= last ? landmarkOf(spec.to[arm]!) : arm === 0 && s === begins ? landmarkOf(spec.from) : null)
    let made: LandCharacter | null = null
    // The trunk is every arm's: its marks are laid once.
    for (let s = begins; s < long - K.beforeEnd; s += K.every) {
      const own = at_(s)
      made = own ?? made ?? next()
      for (const slide of [0, 9, -9, 18, -18, 27, -27]) {
        const q = pointAlong(line, s + slide), across = { x: -q.along.z, z: q.along.x }, straight = Math.abs(pointAlong(line, s + slide + 6).along.x * across.x + pointAlong(line, s + slide + 6).along.z * across.z)
        const over = made === 'garden' && straight < 0.12
        const hands = rng.next() < 0.5 ? [1, -1] : [-1, 1]
        const at = over ? q.at : hands.map((h) => add(q.at, scale(across, h * (K.off + K.radius * rng.next())))).find((p) => free(p, K.radius) && lies.lines.every((l) => offLine(l, p).d > K.off - 0.6))
        if (at === undefined || !free(at, K.radius)) continue
        out.push({ id: `mark:road:${out.length}`, kind: 'mark', at, radius: LAND.mark.radius, top: LAND.mark.top, yaw: over ? yawAlong(q.along) : rng.next() * 6.28, of: made })
        made = null
        break
      }
    }
  })
  return out
}
