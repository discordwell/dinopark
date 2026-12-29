// Whether his hunters are in the zones the night leads through, and whether they meet him there: a scripted night (journey.ts), and of each leg how many of them are on their feet or kept in its pens as he comes in, how many
// seconds he was above ground, and how many of those within thirty metres of one.
//   node tools/play/meets.ts [--seeds=1-3] [--days=42] [--player=squares|zoos] [--minutes=300]     a line of JSON a leg
import type { BreachAct, GameEvent } from '../../src/contract/game.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { areaOf } from '../../src/core/areas/state.ts'
import { keptPenOf } from '../../src/core/breach/roomPlace.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { isleOf, playJourney } from './journey.ts'
import { seedsOf } from './one-night.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
/** Those that hunt him: the two that go in pairs, and the large one. Compies are none. */
const HUNTS = new Set<string>(['velociraptor', 'dilophosaurus', 'tyrannosaurus'])
const NEAR = 30
interface Leg {
  readonly night: string; readonly leg: string; readonly zone: 'landing' | 'first' | 'later' | 'road'
  /** Pens of hunters he built there, ranges on which a pack runs, and those of the area's pens that have a hatch of the hall in them. */
  readonly pens: number; readonly ranges: number; readonly hatches: number; readonly huntersUnderIt: number
  /** As he comes in: on their feet and not kept, kept in a pen or eating there. */
  readonly out: number; readonly kept: number
  ground: number; near: number; nearOut: number; knows: number; nearest: number; hurts: number
}
for (const seed of seedsOf(arg('seeds', '1-3'))) for (const days of arg('days', '42').split(',').map(Number)) {
  const isle = isleOf(seed!, days, undefined, arg('player', 'squares') as IslePlayer)
  let now: Leg | null = null, key = ''
  const say = (): void => { if (now !== null) console.log(JSON.stringify({ ...now, ground: Math.round(now.ground), near: Math.round(now.near), nearOut: Math.round(now.nearOut), knows: Math.round(now.knows), nearest: Math.round(now.nearest) })) }
  const hear = (act: BreachAct, events: readonly GameEvent[]): void => {
    const { level, breach: b } = act, j = act.journey!, at = `${j.seen.length}:${j.leg.kind}`, hunters = b.actors.filter((a) => HUNTS.has(a.kind) && a.mode !== 'dead')
    if (at !== key) {
      say()
      key = at
      const room = level.rooms?.[0], area = j.leg.kind === 'area' ? areaOf(isle, j.leg.area) : undefined, kept = hunters.filter((a) => keptPenOf(level, a) !== null)
      now = {
        night: `${seed}:${days}`, leg: j.leg.kind === 'area' ? j.leg.area : 'road', zone: j.leg.kind === 'road' ? 'road' : j.seen.length === 1 ? 'landing' : room?.plan === undefined ? 'first' : 'later',
        pens: area?.site.pens.filter((p) => HUNTS.has(p.species)).length ?? 0, ranges: area?.ranges.filter((r) => r.pack !== undefined).length ?? 0, hatches: room?.hatches.length ?? 0,
        huntersUnderIt: room?.hatches.filter((h) => HUNTS.has(level.animals.find((a) => a.pen === h.pen)?.species ?? '')).length ?? 0,
        out: hunters.length - kept.length, kept: kept.length, ground: 0, near: 0, nearOut: 0, knows: 0, nearest: Infinity, hurts: 0,
      }
    }
    now!.hurts += events.filter((e) => e.kind === 'hurt').length
    if (b.player.underground !== null) return
    const off = hunters.map((a) => ({ d: distance(a.at, b.player.at), free: keptPenOf(level, a) === null })), s = 1 / TICK_HZ
    now!.ground += s
    if (off.some((o) => o.d < NEAR)) now!.near += s
    if (off.some((o) => o.d < NEAR && o.free)) now!.nearOut += s
    if (b.prowl?.some((m) => m.knows !== 'unaware' && hunters.some((a) => a.pack === m.pack)) === true) now!.knows += s
    now!.nearest = Math.min(now!.nearest, ...off.map((o) => o.d))
  }
  playJourney(isle, seed!, days, 'sneak', Number(arg('minutes', '300')), undefined, hear)
  say()
}
