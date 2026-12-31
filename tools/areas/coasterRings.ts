/**
 * The rings of a coaster in the hand: how soon it is known from which of them a way home is found, and what the search takes of a frame.
 *   node tools/areas/coasterRings.ts [--dir=DIR] [--zoos=1-6] [--tracks=6] [--all=1]
 * Tracks laid piece by piece without a plan in played zoos (DIR: as tools/areas/overStaff.ts keeps them). At each piece the hand stands still over one ring and the frames go by, as in game/running/coasterHand.ts: the track that lies, the piece
 * pointed at, and then (`--all=0`: not) the rings one by one. Milliseconds of the search in a frame, of the processor's own time, which a busy machine does not lengthen; frames until the piece is known and until all rings are; how many of the rings lead nowhere.
 */
import { readFileSync } from 'node:fs'
import { sameEnd } from '../../src/core/frontback/coaster.ts'
import { goalOf } from '../../src/core/frontback/coasterWay.ts'
import { stationSpots } from '../../src/core/frontback/lineAct.ts'
import type { CoasterStation, FbPark, TrackNode } from '../../src/core/frontback/park.ts'
import { createRng } from '../../src/core/rng.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { NO_COASTER, groundOf, halfOf, headsFor, type CoasterHold } from '../../src/core/view/coasterView.ts'
import { createHomeSeek } from '../../src/game/running/homeSeek.ts'
import { readPark } from '../play/readPark.ts'

/** Milliseconds this process has worked. */
const clock = (): number => { const u = process.cpuUsage(); return (u.user + u.system) / 1000 }
const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const dir = arg('dir', ''), [from, to] = arg('zoos', '1-6').split('-').map(Number) as [number, number], all = arg('all', '1') === '1'
const ms: number[] = [], piece: number[] = [], rings: number[] = []
let seen = 0, lost = 0, places = 0
for (let seed = from; seed <= to; seed++) {
  const park: FbPark = { ...(dir ? readPark<FbPark>(readFileSync(`${dir}/zoo-${seed}.json`, 'utf8')) : playRunning(seed, 'follower', { leaves: true }).run.park), cashM: 1000 }, rng = createRng(seed)
  const spots = stationSpots(park).flatMap((s): CoasterStation[] => (s.post.what === 'station' ? [{ corner: s.post.corner, turn: s.post.turn, door: s.post.door, flip: rng.next() < 0.5 }] : []))
  for (let k = 0; spots.length && k < Number(arg('tracks', '6')); k++) {
    const seek = createHomeSeek(clock)
    let hold: CoasterHold = { ...NO_COASTER, station: spots[rng.int(spots.length)]! }
    for (let i = 0; i < 9; i++) {
      const on = groundOf(park, hold)
      if (!on) break
      const half = halfOf(hold, on), ends = headsFor(park, hold).filter((n) => !sameEnd(n, goalOf(half)))
      if (!ends.length) break
      const add: readonly TrackNode[] = [ends[rng.int(ends.length)]!]
      places++
      let known = -1, comes: boolean | null = null
      for (let frame = 0; frame < 3000; frame++) {
        const t = clock()
        comes = seek.look(on.park, half, [])
        const next = comes && seek.look(on.park, half, add), open = comes && next !== null && all ? ends.find((n) => seek.knows(on.park, half, [n]) === null) : undefined
        if (open) seek.look(on.park, half, [open])
        ms.push(clock() - t)
        if (known < 0 && comes !== null && next !== null) { known = frame; piece.push(frame) }
        if (known >= 0 && !open) { rings.push(frame - known); break }
      }
      if (comes === false) break
      seen += ends.length; lost += ends.filter((n) => seek.knows(on.park, half, [n]) === false).length
      hold = { ...hold, before: [...hold.before, ...add] }
    }
  }
}
const at = (of: number[], share: number): string => { const s = [...of].sort((a, b) => a - b); return (s[Math.min(s.length - 1, Math.floor(s.length * share))] ?? 0).toFixed(1) }
console.log(`${places} places on tracks, ${seen} rings, ${lost} of them lead nowhere`)
console.log(`search in a frame, ms: half of them under ${at(ms, 0.5)}, 95 in 100 under ${at(ms, 0.95)}, 99 under ${at(ms, 0.99)}, the longest ${at(ms, 1)} (${ms.length} frames)`)
console.log(`frames until the piece he points at is known: half ${at(piece, 0.5)}, 95 in 100 ${at(piece, 0.95)}; from there until every ring is: half ${at(rings, 0.5)}, 95 in 100 ${at(rings, 0.95)}, the most ${at(rings, 1)}`)
