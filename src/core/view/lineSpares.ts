/**
 * Where a gondola's first station spares the guests of a pen the walk. That one fits by the pen is not enough: by one in seven of some hundred and forty pens that were too far to walk to there was such a place, and from it no line led nearer to
 * the gate; "Too far to walk" led there all the same, for some $10M (2027-01-02).
 */
import { act } from '../frontback/actions.ts'
import { postAt } from '../frontback/line.ts'
import { stationBy, stationSpots, type StationSpot } from '../frontback/lineAct.ts'
import { stationsTaken } from '../frontback/lineWay.ts'
import { W, isPath, penById, penEnds, type FbPark } from '../frontback/park.ts'
import { reachShare, stepsTo } from '../running/sights.ts'

/** From so much larger a share of its guests the walk to a pen counts as shorter. */
export const NEARER = 0.05
/** Whether the walk to a pen's front is too far for anybody. Whoever is sent on round the pen turns back as well, and for him nothing stands nearer: "Too far to walk: Otto" led to a gondola for $12.5M, and as many turned back (2027-01-02). */
export const tooFarFor = (share: number): boolean => share <= 1 - NEARER
/** So many places for its other end are tried, the nearest to where guests come from first: where a line spares a walk one of them does, but for two pens in 116. */
const TRIED = 6
/** `park`: with money enough for it; `homes`: the squares its guests set out from. */
export function lineSpares(park: FbPark, pen: number, homes: readonly number[]): StationSpot | null {
  const p = penById(park, pen), spot = p && stationBy(park, pen)
  if (!p || !spot) return null
  const { front } = penEnds(p), from = (on: FbPark): readonly Int16Array[] => homes.map((d) => stepsTo(on, d))
  const least = (all: readonly Int16Array[], cell: number): number => Math.min(...all.map((s) => (isPath(park.kind[cell]!) && s[cell]! >= 0 ? s[cell]! : Infinity))), share = (on: FbPark): number => { const n = least(from(on), front); return n === Infinity ? 0 : reachShare(n) }
  const was = share(park), now = from(park), off = ({ post: { door } }: StationSpot): number => Math.min(least(now, door), ...[1, -1, W, -W].map((d) => 1 + least(now, door + d)))
  let tried = 0
  for (const { s } of stationSpots(park).map((s) => ({ s, n: off(s) })).sort((a, b) => a.n - b.n)) {
    const end = stationsTaken(park, [spot.post], false, -1, postAt(s.post)).find((t) => t.post.corner === s.post.corner && t.post.turn === s.post.turn)
    if (!end) continue
    const out = act(park, { type: 'line', do: 'lay', id: null, posts: [spot.post, ...end.way, end.post], ring: false, set: { open: true } })
    if (out.ok && share(out.park) > was + NEARER) return spot
    if (++tried === TRIED) break
  }
  return null
}
