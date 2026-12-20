/**
 * Seed 16 as the follower builds, to its first siren: the park the response screen opens on in desk-frames
 * (tools/desk-frames.ts) and the hand's proof (docs/proof/desk-1). The flow's own test finds it on Series A's second day.
 */
import { advice } from '../frontback/players.ts'
import { flowAct, flowRead, flowRunDay, flowStart, flowTick, type Flow } from '../view/fbFlow.ts'

function buildToOpen(f: Flow): Flow {
  for (let i = 0; i < 40; i++) {
    const a = advice(f.park).click
    const next = a && flowAct(f, a)
    if (!next) return f
    f = next
  }
  return f
}

export function firstSiren(seed = 16): Flow {
  let f = flowRead(flowStart(seed))
  for (let day = 0; day < 8 && f.beat.kind !== 'end'; day++) {
    f = flowRunDay(buildToOpen(f))
    for (let i = 0; i < 1000 && f.beat.kind === 'day'; i++) {
      if (f.beat.waiting) return f
      f = flowTick(f, 0.25)
    }
    while (f.beat.kind === 'closing') f = flowTick(f, 0.5)
    if (f.beat.kind === 'verdict') f = flowRead(f)
    if (f.beat.kind === 'letter') f = flowRead(f)
  }
  throw new Error('no siren')
}
