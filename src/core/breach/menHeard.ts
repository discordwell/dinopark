/**
 * 342, 361 (playtest far-8, four sittings running, seventeen minutes of night: "Reyes, Abara, Dana, Marsh: still silent since 1:14. I miss them."): between the roll call and the first of his men who comes, where it
 * is quiet and nothing hunts him, one of them says on his radio that he is still there: "Reyes. Still here." It is the line recorded for those who are left when one is lost (R239), and true of whoever lives. Each
 * says it once, MEN_HEARD.after has how many and when, and it is no direction and no hint. Once one of them has come for him they are heard of by that, and this is over.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { RoomsEvent } from '../../contract/room.ts'
import { MEN_HEARD as M } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance } from '../geom/vec2.ts'
import { heartUp } from './aid.ts'
import { bigOneNear } from './animals/bigOneNight.ts'
import { nothingAfterHim } from './mapNight.ts'

/** Whether one of them has come for him tonight: the man in the control room fell before anybody was asked. */
const oneCame = (b: BreachState): boolean => b.hits.some((h) => h.takenBy !== 'player' && h.cause.kind !== 'opening')

/** He is out in the open on his feet with nothing after him and nothing that hunts near. */
const quiet = (b: BreachState): boolean =>
  b.player.underground === null && b.player.jeep === undefined && b.player.up === undefined && (b.wokeAt === undefined || b.tick - b.wokeAt > M.woke * TICK_HZ) && nothingAfterHim(b) && !heartUp(b) && !bigOneNear(b) && b.actors.every((a) => a.pack === null || a.mode === 'dead' || distance(a.at, b.player.at) > M.clear)

export function stepMenHeard(b: BreachState, seed: number, events: GameEvent[]): BreachState {
  const rooms = b.rooms
  if (rooms === undefined || b.hands === undefined || b.opening !== null || b.leaving !== undefined || b.withYou.length === 0) return b
  const said = (rooms.first ?? []).filter((f) => f === 'men').length, wait = M.after[said]
  if (wait === undefined || said >= b.withYou.length || oneCame(b)) return b
  // What he says himself, or hears said, is no moment for it either: the time is counted from that.
  const spoke = events.some((e) => e.kind === 'firstTime' || e.kind === 'lockdown' || e.kind === 'radio' || e.kind === 'jobPulled' || e.kind === 'wrecksFound')
  const since = rooms.men?.since ?? b.tick, calm = !quiet(b) || spoke ? b.tick : (rooms.men?.calm ?? b.tick)
  if (b.tick - since < wait * TICK_HZ || b.tick - calm < M.calm * TICK_HZ) return rooms.men !== undefined && calm === rooms.men.calm ? b : { ...b, rooms: { ...rooms, men: { since, calm } } }
  // Another each time.
  const by = b.withYou[(seed + said) % b.withYou.length]!
  events.push({ kind: 'manHeard', by } satisfies RoomsEvent)
  return { ...b, rooms: { ...rooms, first: [...(rooms.first ?? []), 'men'], men: { since: b.tick, calm: b.tick } } }
}
