// A night to be played by hand from where one comes into a zone, written as a night the page opens (`?state=`): for newcomer.ts, whose player is then asked one thing alone, the way down to that zone's keepers' room.
//
//   ISLES=... node tools/play/zoneNight.ts OUT.json --isle=sensible:10 --zone=landing|stables|woods|townroad|...
//
// The islands are tunnelDoors.ts's. In a zone he stands at its gate as he comes in by the road. On the landing the night is played by the scripted one who sneaks, out of the control room and to the radio at the airfield, till it has turned on the rooms (MapNight.lockdown): from there on he looks for the first.
import { writeFileSync } from 'node:fs'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { nextLeg } from '../../src/core/journey/legs.ts'
import { legsOfIsle } from './islandLegs.ts'
import { keptIsle } from './tunnelDoors.ts'
import { player } from './ways.ts'

/** Through the gate of that zone, as one who has walked so far: armed, with six rounds, and the rooms turned on. */
function comesIn(act: BreachAct, to: string): BreachAct {
  const { journey: j, breach: b } = act
  return nextLeg(isle, { ...act, journey: { ...j!, through: { to: to as HeartId, at: b.tick } }, breach: { ...b, armed: true, rounds: 6, opening: null, phase: 'crossing', ...(b.mapNight === undefined ? {} : { mapNight: { ...b.mapNight, armedAt: b.mapNight.armedAt ?? b.tick } }) } })
}
const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const out = process.argv[2]!, [builder, seed] = arg('isle', 'sensible:10').split(':') as [string, string], zone = arg('zone', 'landing')
const isle = await keptIsle(Number(seed), builder)
/** The leg before: the road he comes by. */
let road: (() => BreachAct) | undefined
for (const [leg, lay] of legsOfIsle(isle)) {
  if (!leg.startsWith(zone)) { road = lay; continue }
  let act: BreachAct = zone === 'landing' ? lay() : comesIn(road!(), leg), n = 0
  const hides = player('sneak')
  while (zone === 'landing' && act.breach.mapNight?.lockdown === undefined && n < 400 * TICK_HZ) {
    const next = advanceBreach(act, hides(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error(`the night ended at second ${(n / TICK_HZ).toFixed(0)}`)
    act = next.state
    n++
  }
  writeFileSync(out, JSON.stringify(act))
  const { at } = act.breach.player
  console.log(`${out}: island ${builder} ${seed}, ${leg}, ${(n / TICK_HZ).toFixed(0)} s played; he at ${at.x.toFixed(0)}, ${at.z.toFixed(0)}, lockdown ${act.breach.mapNight?.lockdown !== undefined}, armed ${act.breach.armed}, rounds ${act.breach.rounds}`)
  process.exit(0)
}
throw new Error(`no ${zone} on ${builder} ${seed}`)
