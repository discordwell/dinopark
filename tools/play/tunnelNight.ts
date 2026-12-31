// A night on an island with his keepers' tunnels, to be played by hand from its beginning, or from the mouth of one of them: written as a night the page opens (`?state=`).
//
//   node tools/play/tunnelNight.ts OUT.json [--seed=4] [--days=14] [--from=start|mouth] [--mouth=0]
//
// start: before the guard post, as a night goes on once its first scene is over. mouth: at the head of an arch's ramp, whose bars he has wound up.
import { writeFileSync } from 'node:fs'
import type { BreachAct } from '../../src/contract/game.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { pickUpMap } from '../../src/core/breach/map.ts'
import { add, scale } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { cutJourney, layingOf } from '../../src/core/journey/legs.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k!, v ?? ''] as const })), out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'tunnel-night.json'
const seed = Number(flags.get('seed') ?? 4), isle = playIsle(seed, landingZoo(seed), 'sensible', Number(flags.get('days') ?? 14), { keepers: 'tunnel' }).isle, cut = cutJourney(isle)
if (cut === null) throw new Error(`island ${seed} has no night`)
const landed: BreachAct = { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }, { level, breach: b } = landed, dug = level.land?.below
let act: BreachAct = { ...landed, breach: { ...b, map: b.map ?? pickUpMap(level, b.tick) } }
if (flags.get('from') === 'mouth') {
  const n = Number(flags.get('mouth') ?? 0), m = dug!.mouths[n]!, at = add(m.at, scale(m.out, m.long + 1))
  act = { ...act, breach: { ...act.breach, opening: null, rooms: { ...b.rooms!, arches: dug!.mouths.map((_, i) => (i === n ? 1 : 0)) }, player: { ...b.player, at, feet: groundAt(level, at), yaw: Math.atan2(m.out.x, m.out.z), pitch: -0.1, underground: null, inside: null } } }
}
writeFileSync(out, JSON.stringify(act))
console.log(`${out}: island ${seed}, ${dug?.grates.length ?? 0} grates, ${dug?.mouths.length ?? 0} arches; broken in before: ${act.breach.rooms?.grates?.length ?? 0}; he at ${act.breach.player.at.x.toFixed(0)}, ${act.breach.player.at.z.toFixed(0)}`)
