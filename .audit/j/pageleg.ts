// A leg as the page has it for ?areas=1&seed=S&days=D&leg=N: finds, and points of its houses in the world. node .audit/j/pageleg.ts SEED DAYS LEG [PLAN=x,z ...]
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { cutJourney, layingOf, onToLeg } from '../../src/core/journey/legs.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { placed } from '../../src/level/built.ts'
const [seed, days, legs, ...points] = process.argv.slice(2)
const isle = playIsle(Number(seed), landingZoo(Number(seed)), 'sensible', Number(days), { breeds: 'none' }).isle
const far = cutJourney(isle)!, first = far.act.journey!
const begun = { ...withOneNight(atTheDoor(far.act), { built: far.built, how: layingOf(isle, first) }), journey: first }
const act = Number(legs) === 0 ? begun : onToLeg(isle, begun, Number(legs)), { level } = act
console.log(act.journey.seen.at(-1), 'gate', JSON.stringify(level.way!.town.gate.at), 'finds', JSON.stringify(level.finds), 'houses', level.houses?.houses.map((h) => `${h.plan}@${h.at.x},${h.at.z}/${h.turn}`).join(' '))
for (const p of points) { const [plan, at] = p.split('='), [x, z] = at!.split(',').map(Number) as [number, number]; for (const h of level.houses!.houses.filter((q) => q.plan === plan)) { const w = placed(h, { x, z }); console.log(p, w.x.toFixed(1), w.z.toFixed(1)) } }
