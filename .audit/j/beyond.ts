// What is drawn and solid beyond each gate: node .audit/j/beyond.ts SEED DAYS LEGS
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { goalsOf } from '../../src/core/journey/areas.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { gateFrame } from '../../src/core/breach/gateWay.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { breachScenery } from '../../src/core/view/firstPersonView.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { fromGateFrame } from '../../src/core/breach/gateLeave.ts'
const [seed, days, legs] = process.argv.slice(2).map(Number) as [number, number, number]
const isle = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle
let j = cutJourney(isle)!.act.journey!
const area = process.argv[5]
if (area) j = { ...j, seen: ['landing', area], done: ['landing'], leg: { kind: 'area', area } } as never
else for (let i = 0; i < legs; i++) j = j.leg.kind === 'road' ? legAfter(isle, j, goalsOf(j)[0]!) : legAfter(isle, { ...j, done: [...j.done, j.seen.at(-1)!] } as never, 'road')
const act = layLeg(isle, j), { level } = act
const gates = level.road === undefined ? [{ to: 'road', ...level.way!.town.gate }] : level.road.ends
for (const g of gates) {
  const way = { town: { cell: 0 as never, at: g.at, gate: { at: g.at, yaw: g.yaw } } }
  console.log('==', j.leg.kind, '->', g.to, 'at', g.at.x.toFixed(0), g.at.z.toFixed(0), 'ground out', [0, -2, -4, -6, -8, -10, -12, -16, -24].map((o) => groundAt(level, fromGateFrame(way, 0, o)).toFixed(1)).join(' '), 'bounds', JSON.stringify(level.geometry.bounds))
  const at = fromGateFrame(way, 0, 0)
  const v = breachView({ ...act, breach: { ...act.breach, opening: null, player: { ...act.breach.player, at: fromGateFrame(way, 0, -2.4), yaw: g.yaw + Math.PI, underground: null, inside: null } } }, [])
  for (const e of [...v.entities, ...breachScenery(level, act.park).entities]) { const f = gateFrame(way, e.at); if (f.out < 4 && f.out > -30 && Math.abs(f.across) < 14) console.log('  ', e.key, e.asset, 'across', f.across.toFixed(1), 'out', f.out.toFixed(1), 'y', e.at.y.toFixed(1), e.length ?? '', e.clip ?? '') }
  void at
}
{
  const g = gates[0]!, way = { town: { cell: 0 as never, at: g.at, gate: { at: g.at, yaw: g.yaw } } }
  const v = breachView({ ...act, breach: { ...act.breach, opening: null, player: { ...act.breach.player, at: fromGateFrame(way, 0, -2.4), yaw: g.yaw + Math.PI, underground: null, inside: null } } }, [])
  const all = [...v.entities, ...breachScenery(level, act.park).entities]
  console.log('garden:', all.filter((e) => /garden|hedge/.test(e.asset)).map((e) => { const f = gateFrame(way, e.at); return `${e.key} ${e.asset} ${f.across.toFixed(0)},${f.out.toFixed(0)}` }).filter((s) => { const [a, o] = s.split(' ').at(-1)!.split(',').map(Number) as [number, number]; return Math.abs(a) < 40 && o < 10 && o > -60 }).slice(0, 14).join(' | '))
  const { worldOf } = await import('../../src/core/ground/world.ts'), { collidersIn } = await import('../../src/core/geom/colliders.ts')
  for (const o of [-4, -8, -12, -16]) for (const a of [-3, 0, 3]) { const p = fromGateFrame(way, a, o); console.log(a, o, collidersIn(worldOf(level).set, { min: { x: p.x - 1, z: p.z - 1 }, max: { x: p.x + 1, z: p.z + 1 } }, (c) => c.blocksMove).map((c) => c.id).slice(0, 4).join(' ')) }
}
{
  const g = gates[0]!, way = { town: { cell: 0 as never, at: g.at, gate: { at: g.at, yaw: g.yaw } } }
  console.log('gate', g.at, g.yaw, 'stands:', (level.land?.stands ?? []).map((s) => ({ s, f: gateFrame(way, s.at) })).filter(({ f }) => Math.abs(f.across) < 16 && f.out < 6 && f.out > -26).map(({ s, f }) => `${s.kind} ${s.id} ${f.across.toFixed(1)},${f.out.toFixed(1)} r${s.radius} ${s.half ?? ''}`).join(' | '))
  console.log('buildings', breachScenery(level, act.park).entities.filter((e) => /^building|^visitor/.test(e.key)).map((e) => { const f = gateFrame(way, e.at); return `${e.key} ${f.across.toFixed(0)},${f.out.toFixed(0)}` }).join(' | '))
}
