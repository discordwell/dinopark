/**
 * What the running zoo works out again each time the cash passes a price or a click changes the park (runGame.ts
 * parkNow): the advisor's need, the ground a held part fits on, the animal that makes up for the walk. A hitch in a
 * picture that moves all day, so it is timed on the parks a scripted builder makes.
 *
 *   node tools/play/runningHitch.ts [seeds=4]
 */
import { moreDraw } from '../../src/core/running/advice.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { cashOf } from '../../src/core/running/state.ts'
import { FB_IDLE, fbFrame, fitCorners } from '../../src/core/view/fbView.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'

const seeds = Number(process.argv[2] ?? 4)
const took: Record<string, number[]> = { advisor: [], fits: [], more: [] }
const time = (name: string, f: () => unknown): void => {
  const from = performance.now()
  f()
  took[name]!.push(performance.now() - from)
}
for (let seed = 1; seed <= seeds; seed++) {
  playRunning(seed, 'follower', {
    onTick(run) {
      if (run.tick % 400) return
      const fresh = (): FbPark => ({ ...run.park, cashM: cashOf(run) })
      time('advisor', () => fbFrame(fresh(), FB_IDLE))
      time('fits', () => fitCorners(fresh(), { kind: 'part', part: { type: 'pen', species: 'gallimimus', fence: 'wire' } }, 'south'))
      time('more', () => moreDraw(fresh()))
    },
  })
}
for (const [name, ms] of Object.entries(took)) {
  const s = ms.sort((a, b) => a - b)
  console.log(`${name}: median ${s[s.length >> 1]!.toFixed(1)} ms, nine in ten under ${s[Math.floor(s.length * 0.9)]!.toFixed(1)}, most ${s.at(-1)!.toFixed(1)} (${s.length} parks)`)
}
