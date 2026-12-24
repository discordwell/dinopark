// An area's gate as the driver meets it, all its jobs done: where he is each half second. node .audit/j/atgate.ts SEED DAYS LEGS [across]
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { goalsOf } from '../../src/core/journey/areas.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { gateFrame, gateParted } from '../../src/core/breach/gateWay.ts'
import { fromGateFrame } from '../../src/core/breach/gateLeave.ts'
import { legOver } from '../../src/core/journey/clock.ts'
import { FRESH_DRIVER, nextDriverStep } from '../../src/core/scripted/driverBot.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
const [seed, days, legs, across] = process.argv.slice(2).map(Number) as [number, number, number, number]
const isle = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle
let j = cutJourney(isle)!.act.journey!
for (let i = 0; i < legs; i++) j = j.leg.kind === 'road' ? legAfter(isle, j, goalsOf(j)[0]!) : legAfter(isle, { ...j, done: [...j.done, j.seen.at(-1)!] } as never, 'road')
let act: any = layLeg(isle, j)
const g = act.level.road?.ends[1] ?? act.level.way.town.gate, way = { town: { cell: 0 as never, at: g.at, gate: { at: g.at, yaw: g.yaw } } }
act = { ...act, breach: { ...act.breach, mapNight: { ...act.breach.mapNight, armedAt: 0, ...(act.level.road ? { gateUnlocked: 0 } : {}) }, armed: true, opening: null, phase: 'crossing', relaysOn: act.breach.relaysOn.map(() => true), map: act.breach.map ?? { raisedSeconds: 0, circle: null, notes: [] }, player: { ...act.breach.player, at: fromGateFrame(way, across || 0, 14), yaw: g.yaw + Math.PI, underground: null, inside: null } } }
let mind = FRESH_DRIVER
for (let i = 0; i < (Number(process.argv[6]) || 90) * 30; i++) {
  const s = nextDriverStep(act, 0.7, mind); mind = s.mind
  const n = advanceBreach(act, s.input)
  if (!n.ok || n.state.act !== 'breach') { console.log((i / 30).toFixed(1), 'over:', n.ok ? n.state.act : 'refused'); break }
  act = n.state
  const f = gateFrame(way, act.breach.player.at)
  for (const e of n.events) if (/^gate/.test(e.kind)) console.log((i / 30).toFixed(1), e.kind, 'out', f.out.toFixed(1))
  if (i % 60 === 0) console.log((i / 30).toFixed(1), 'out', f.out.toFixed(1), 'across', f.across.toFixed(1), 'parted', gateParted(act.breach).toFixed(2), act.journey?.through ? 'through' : '', act.breach.leaving ? 'leaving' : '')
  if (legOver(act)) { console.log((i / 30).toFixed(1), 'leg over, out', f.out.toFixed(1)); break }
}
const { tick, map, relaysOn, hands, opening, phase, armed } = act.breach
console.log(JSON.stringify({ tick, map, relaysOn, hands: hands !== undefined, opening, phase, armed, night: { ...act.breach.mapNight, bearings: 0 }, sockets: 0 }).slice(0, 900))
import { doorRelaysOf, socketsDone, socketsOf } from '../../src/core/breach/power.ts'
import { mapNightOn } from '../../src/core/breach/mapNight.ts'
console.log('door', doorRelaysOf(act.level), 'done', socketsDone(act.level, relaysOn), 'of', socketsOf(act.level), 'on', mapNightOn(act.level), 'relays', act.level.relays.map((r: any) => r.id), 'hatches', act.breach.rooms?.zones.length, 'bolts', act.level.rooms?.bolts)
