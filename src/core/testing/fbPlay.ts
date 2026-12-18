/**
 * The builder played as the advisor's follower plays it, through the same flow the page runs
 * (src/core/view/fbFlow.ts): every letter read, every click the advisor names, the day run when the
 * advisor has nothing left, each siren answered with its first answer, every verdict read. The run it
 * makes is what a page's save holds, so a check can feed it to the page step by step.
 */
import { advice } from '../frontback/players.ts'
import { flowAct, flowAnswer, flowRead, flowRunDay, flowStart, flowTick, type Flow } from '../view/fbFlow.ts'

/** Seconds a scripted day moves the clock each tick. */
const TICK = 0.25

/** One move of the follower on `f`, or null when the flow has ended. */
export function followerMove(f: Flow): Flow | null {
  const b = f.beat
  switch (b.kind) {
    case 'end':
      return null
    case 'letter':
    case 'verdict':
      return flowRead(f)
    case 'closing':
      return flowTick(f, TICK)
    case 'day':
      return b.waiting ? flowAnswer(f, b.waiting.answers[0]!) : flowTick(f, TICK)
    case 'build': {
      const click = advice(f.park).click
      return (click && flowAct(f, click)) ?? flowRunDay(f)
    }
  }
}

/** Plays from `f` (a new flow on `seed` by default) until `stop` holds or the flow ends. */
export function playFollower(seed: number, stop: (f: Flow) => boolean = () => false, from: Flow = flowStart(seed)): Flow {
  let f = from
  for (let moves = 0; moves < 100_000 && !stop(f); moves++) {
    const next = followerMove(f)
    if (!next) break
    f = next
  }
  return f
}
