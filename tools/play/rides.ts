// The drives of the island's night (R340): how long each is, what happens on it and how long nothing does.
//
//   node tools/play/rides.ts [--seeds=1-8] [--days=9,24] [--still]
//
// Every road of those islands' journeys whose jeep goes, driven by the scripted driver from the seat. `--still`: he never turns the wheel for one at his window.
// Something happens while an animal runs within 9 m of it, one is at his window, or a large one stands across the road.
import { advanceBreach } from '../../src/core/acts/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { goalsOf } from '../../src/core/journey/areas.ts'
import { wantOf } from '../../src/core/journey/jeep.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { FRESH_DRIVER, nextDriverStep } from '../../src/core/scripted/driverBot.ts'
import { seedsOf } from './one-night.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const still = process.argv.includes('--still'), all = { rides: 0, seconds: 0, windows: 0, bitten: 0, quiet: 0, worst: 0 }
for (const seed of seedsOf(arg('seeds', '1-8'))!) for (const days of arg('days', '9,24').split(',').map(Number)) {
  const isle = playIsle(seed!, landingZoo(seed!), 'sensible', days, { desk: 'good' }).isle
  let j = cutJourney(isle)?.act.journey
  while (j !== undefined) {
    const road = legAfter(isle, { ...j, done: [...j.done, j.seen.at(-1)!] }, 'road'), [to] = goalsOf(road)
    let act: BreachAct = layLeg(isle, road)
    const late = act.level.road!.spec.late, spec = act.level.road!.jeeps[0]
    if (spec !== undefined) {
      // In the seat, with all it wants.
      const n = act.breach.jeeps![0]!, b = act.breach
      if (wantOf(act.level.road!, n, 0) !== null) act = { ...act, breach: { ...b, jeeps: [{ ...n, has: true }] } }
      act = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: n.at, jeep: { id: 0, since: act.breach.tick, door: n.at } } } }
      let [t0, t, windows, quiet, worst, was, worstAt] = [null as number | null, 0, 0, 0, 0, false, 0], mind = FRESH_DRIVER
      for (; t < 180 * TICK_HZ; t++) {
        const step = nextDriverStep(act, 0.7, mind)
        mind = step.mind
        const next = advanceBreach(act, still && act.breach.jeeps![0]!.window !== undefined ? { ...step.input, moveX: 0 } : step.input)
        if (!next.ok || next.state.act !== 'breach') break
        act = next.state
        const m = act.breach.jeeps![0]!
        if (m.dead !== undefined) break
        if ((m.road?.pace ?? 0) > 1 && t0 === null) t0 = t
        if (t0 === null) continue
        if (m.window !== undefined && !was) windows++
        was = m.window !== undefined
        const something = was || (m.met !== undefined && m.met.gone !== true && m.met.actor !== null) || act.breach.actors.some((a) => a.mode !== 'dead' && a.pack !== null && distance(a.at, m.at) < 9)
        quiet = something ? 0 : quiet + 1
        if (quiet > worst) [worst, worstAt] = [quiet, t - t0]
      }
      const m = act.breach.jeeps![0]!, s = (t - (t0 ?? t)) / TICK_HZ
      console.log(`${seed}:${days} road ${late}: ${s.toFixed(0)} s, ${windows} at the window, ${m.bitten ?? 0} bit, hurt ${act.breach.hurt !== undefined}, longest nothing ${(worst / TICK_HZ).toFixed(0)} s (to ${(worstAt / TICK_HZ).toFixed(0)}), jeep ${m.dead !== undefined ? 'stopped' : 'NOT AT ITS END'}`)
      all.rides++; all.seconds += s; all.windows += windows; all.bitten += m.bitten ?? 0; all.quiet += worst / TICK_HZ; all.worst = Math.max(all.worst, worst / TICK_HZ)
    }
    j = to === undefined || to === 'town' ? undefined : legAfter(isle, road, to)
  }
}
console.log(`${all.rides} rides, ${(all.seconds / all.rides).toFixed(0)} s each, ${(all.windows / all.rides).toFixed(1)} at the window, ${(all.bitten / all.rides).toFixed(2)} bites; the longest nothing ${(all.quiet / all.rides).toFixed(0)} s in the middle, ${all.worst.toFixed(0)} at the worst`)
