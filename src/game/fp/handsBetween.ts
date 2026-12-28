/**
 * The owner, 2026-12-27: "the FPS needs to be a polished game". His hands between two of the rules' 30 ticks a second, on a screen that draws oftener, as his eye is (app/hooks.ts betweenTicks): until then the gun, its sights
 * and all his hands do went in steps of a thirtieth of a second under an eye that did not.
 */
import type { OwnHandsView } from '../../contract/ownHands.ts'
import { GUN_ROOM } from '../../core/breach/gunRoom.ts'
import { TICK_SECONDS } from '../../core/data/scale.ts'

const to = (a: number, b: number, k: number): number => a + (b - a) * k
/** What only goes on: begun again it is not wound back. */
const on = (a: number, b: number, k: number): number => (b < a ? b : to(a, b, k))

/** `k` of the way from the hands as they were a tick ago to the hands now. What they are at, and with what, is always the present. */
export function handsBetween(was: OwnHandsView, now: OwnHandsView, k: number): OwnHandsView {
  // Another gun, or a night begun again.
  if (k >= 1 || was.gun !== now.gun || now.seconds < was.seconds || now.seconds - was.seconds > 0.2) return now
  return {
    ...now,
    drawn: to(was.drawn, now.drawn, k), raised: to(was.raised, now.raised, k), aim: { yaw: to(was.aim.yaw, now.aim.yaw, k), pitch: to(was.aim.pitch, now.aim.pitch, k) },
    // The hammer and the trigger go back slowly and fall at once.
    hammer: on(was.hammer, now.hammer, k), trigger: on(was.trigger, now.trigger, k),
    // Turned on by a whole chamber in between, what was before it is behind it.
    turn: now.shot !== null && (was.shot === null || now.shot < was.shot) ? now.turn : to(was.turn - within(now.turned - was.turned), now.turn, k),
    shot: was.shot === null || now.shot === null ? now.shot : on(was.shot, now.shot, k), open: to(was.open, now.open, k),
    loading: now.loading === null || was.loading?.of !== now.loading.of ? now.loading : { of: now.loading.of, share: on(was.loading.share, now.loading.share, k) },
    magazine: now.magazine === null || was.magazine === null ? now.magazine : { ...now.magazine, out: to(was.magazine.out, now.magazine.out, k) },
    took: now.took === null || was.took === null ? now.took : { ...now.took, seconds: on(was.took.seconds, now.took.seconds, k) }, binding: now.binding === null || was.binding === null ? now.binding : on(was.binding, now.binding, k),
    // R447: the wires in his fist, up before his eyes and falling.
    ...(now.torn === undefined || was.torn === undefined ? {} : { torn: { ...now.torn, seconds: on(was.torn.seconds, now.torn.seconds, k) } }),
    walk: { ...now.walk, metres: to(was.walk.metres, now.walk.metres, k) }, ...(was.ahead === undefined && now.ahead === undefined ? {} : { ahead: to(was.ahead ?? GUN_ROOM, now.ahead ?? GUN_ROOM, k) }), low: to(was.low, now.low, k), seconds: to(was.seconds, now.seconds, k),
  }
}
/** Chambers turned, on or back: a step back is counted as five on (cylinder.ts). */
const within = (chambers: number): number => ((chambers + 2) % 6) - 2

/** The hands as frames go: `hands` is another object at every tick. */
export function createHandsBetween(): (hands: OwnHandsView, seconds: number) => OwnHandsView {
  let was: OwnHandsView | null = null, now: OwnHandsView | null = null, since = 0
  return (hands, seconds) => {
    if (hands !== now) { was = now; now = hands; since = 0 }
    since += seconds
    return was === null ? hands : handsBetween(was, hands, since / TICK_SECONDS)
  }
}
