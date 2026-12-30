/**
 * 342, 361 (playtest far-8, four sittings running, seventeen minutes of night: "Reyes, Abara, Dana, Marsh: still silent since 1:14. I miss them."): between the roll call and the first of his men who comes, where it
 * is quiet and nothing hunts him, one of them says on his radio that he is still there: "Reyes. Still here." It is the line recorded for those who are left when one is lost (R239), and true of whoever lives. Each
 * says it once, MEN_HEARD.after has how many and when, and it is no direction and no hint. Once one of them has come for him they are heard of by that, and this is over. The time is the night's own: it goes on from
 * area to road and from road to area (387: far-8 heard nobody in 198 either, 144 s of the 150 in one area and then a road, where nobody could speak and from which every count began anew).
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { RoomsEvent } from '../../contract/room.ts'
import { MEN_HEARD as M } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { CALL, KNOCKER } from '../data/unasked.ts'
import { distance } from '../geom/vec2.ts'
import { tickOf } from '../ids.ts'
import { heartUp } from './aid.ts'
import { bigOneNear } from './animals/bigOneNight.ts'
import { nothingAfterHim } from './mapNight.ts'
import { underGround } from './aloft.ts'

/** Whether one of them has come for him tonight: the man in the control room fell before anybody was asked. */
const oneCame = (b: BreachState): boolean => b.hits.some((h) => h.takenBy !== 'player' && h.cause.kind !== 'opening')

/** He is out in the open on his feet with nothing after him and nothing that hunts near. */
export const quiet = (level: BreachLevel, b: BreachState): boolean =>
  !underGround(level, b.player) && b.player.jeep === undefined && b.player.up === undefined && (b.wokeAt === undefined || b.tick - b.wokeAt > M.woke * TICK_HZ) && nothingAfterHim(b) && !heartUp(level, b) && !bigOneNear(b) && b.actors.every((a) => a.pack === null || a.mode === 'dead' || distance(a.at, b.player.at) > M.clear)

export function stepMenHeard(level: BreachLevel, b: BreachState, seed: number, events: GameEvent[]): BreachState {
  if (b.mapNight === undefined || b.hands === undefined || b.opening !== null || b.leaving !== undefined) return b
  const heard = b.men?.heard ?? [], wait = M.after[heard.length], left = b.withYou.filter((m) => !heard.includes(m as number))
  if (wait === undefined || left.length === 0 || oneCame(b)) return b
  // What he says himself, or hears said, is no moment for it either: the time is counted from that.
  const spoke = events.some((e) => e.kind === 'firstTime' || e.kind === 'lockdown' || e.kind === 'radio' || e.kind === 'jobPulled' || e.kind === 'wrecksFound')
  // Taken back to an earlier tick by a lost night, it has waited since then.
  const since = tickOf(Math.min(b.men?.since ?? b.tick, b.tick)), calm = !quiet(level, b) || spoke ? b.tick : tickOf(Math.min(b.men?.calm ?? b.tick, b.tick))
  if (b.tick - since < wait * TICK_HZ || b.tick - calm < M.calm * TICK_HZ) return b.men !== undefined && calm === b.men.calm && since === b.men.since ? b : { ...b, men: { since, calm, heard } }
  // Another each time; the one who is near him last (hits.ts `manNear`): it is he who has more to say, down a pipe or a telephone.
  const others = left.filter((m) => m !== b.withYou[0]), of = others.length > 0 ? others : left, by = of[seed % of.length]! as number
  events.push({ kind: 'manHeard', by } satisfies RoomsEvent)
  return hasSpoken(b, by)
}

/** The man at the other end of the pipe (knocker.ts) says that he is there, once his knocks have come back; he is heard of by that. */
export function pipeAnswers(b: BreachState, events: GameEvent[]): BreachState {
  const k = b.pipe
  if (k === undefined || k.by === null || k.away === true || b.tick - k.at !== Math.round(KNOCKER.says * TICK_HZ) || !b.withYou.some((m) => (m as number) === k.by)) return b
  events.push({ kind: 'manHeard', by: k.by, there: true })
  return hasSpoken(b, k.by)
}
/** And whoever has rung (phone.ts), while he has the piece at his ear. */
export function phoneSpeaks(b: BreachState, events: GameEvent[]): BreachState {
  const c = b.call
  if (c === undefined || c.who === null || b.tick - c.at !== Math.round(CALL.says * TICK_HZ) || distance(c.place, b.player.at) > CALL.away || !b.withYou.some((m) => (m as number) === c.who)) return b
  events.push({ kind: 'manHeard', by: c.who })
  return hasSpoken(b, c.who)
}

/** One of them has been heard of: he is not again, and the time to the next is counted from here. */
const hasSpoken = (b: BreachState, by: number): BreachState => ({ ...b, men: { since: b.tick, calm: b.tick, heard: [...(b.men?.heard ?? []).filter((m) => m !== by), by] } })
