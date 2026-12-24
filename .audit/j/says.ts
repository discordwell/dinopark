// The lines spoken over whole nights, and on which legs: node .audit/j/says.ts SEED DAYS
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { cutJourney, layLeg, nextLeg } from '../../src/core/journey/legs.ts'
import { legOver } from '../../src/core/journey/clock.ts'
import { FRESH_DRIVER, nextDriverStep } from '../../src/core/scripted/driverBot.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { spoken } from '../../src/core/view/speech.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
const [seed, days] = process.argv.slice(2).map(Number) as [number, number]
const isle = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle
let act: any = layLeg(isle, cutJourney(isle)!.act.journey!), mind: any = FRESH_DRIVER
act = atTheDoor(act)
const by = new Map<string, string[]>()
for (let i = 0; i < 100 * 1800; i++) {
  const s = nextDriverStep(act, 0.7, mind); mind = s.mind
  const n: any = advanceBreach(act, s.input); if (!n.ok || n.state.act !== 'breach') { console.log('ends', n.ok ? n.state.act : n.refusal); break }
  const leg = `${n.state.journey.seen.length}${n.state.journey.leg.kind[0]}`
  for (const c of spoken(n.state, n.events, [])) if (c.sound === 'voice.say') by.set(c.line!, [...(by.get(c.line!) ?? []), leg])
  act = n.state
  if (legOver(act)) { act = nextLeg(isle, act); mind = FRESH_DRIVER; console.log(`${(i / 1800).toFixed(0)} min on to`, act.journey.leg.kind, act.journey.seen.at(-1)) }
}
for (const [l, at] of [...by].sort((a, b) => b[1].length - a[1].length)) console.log(l.padEnd(18), at.length, at.join(' '))
