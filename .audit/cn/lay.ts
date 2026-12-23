// Lays the nights of scripted zoos with a coaster and says what came of it: heights, clearances, traps, time.
import { playRunning } from '../../src/core/running/play.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { furnished } from '../../src/core/testing/ownZoo.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { openingPoint } from '../../src/core/breach/opening.ts'
import { leadsBack, netOf, nodeCentre, PERSON, HUNTER, reached, isReached, wayBetween } from '../../src/core/ground/ways.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { onRails } from '../../src/core/breach/coasters.ts'
import { roundSeconds } from '../../src/core/breach/train.ts'
import { sentTo } from '../../src/core/breach/ownScenery.ts'
const D = { ...PERSON, drops: true }
for (const arg of process.argv.slice(2)) {
  const [n, full] = [Number(arg.replace('f', '')), arg.endsWith('f')]
  const [who, days] = ([['careful', 11], ['optimiser', 14], ['follower', 16]] as const)[n % 3]!
  const { park: p0 } = playRunning(n, who, { days, leaves: true, coasters: 'good', lines: 'good' }).run, park = full ? furnished(p0) : p0
  if (!park.coasters?.length) { console.log(n, who, 'no coaster'); continue }
  const t = performance.now(), night = withOneNight(atTheDoor(nightOf(park, n as never).act)), ms = performance.now() - t, { level } = night
  const on = (p: { x: number; z: number }) => ({ x: p.x, z: p.z, y: groundAt(level, p) }), st = on(openingPoint(level, { u: 0, v: -4 }))
  const gates = level.rooms!.flatMap((r) => r.hatches.filter((h) => h.fence === 'whole').map((h) => [on(h.gate.outside), on(h.gate.inside)] as const))
  const seen = reached(level, D, st, gates), back = leadsBack(level, D, [st]), net = netOf(level), pens = level.land!.pits.filter((p) => p.pen !== undefined).map((p) => p.box)
  let held = 0
  for (let k = 0; k < seen.length; k++) if (seen[k] === 1 && back[k] === 0) { const p = nodeCentre(net, k); if (!pens.some((b) => p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z)) held++ }
  const lost = sentTo(level).filter((g) => !isReached(level, seen, on(g.at), g.within)).length
  for (const c of level.own!.coasters!) {
    const s = c.station, foot = on(s.stair.foot), head = { ...c.top.at }
    const up = wayBetween(level, PERSON, foot, head, 60000), hunts = wayBetween(level, HUNTER('velociraptor'), foot, head, 60000)
    let low = Infinity, at = 0
    for (let m = 0; m < c.long; m += 2) { const p = onRails(c, m), g = p.y - groundAt(level, p); if (g < low) { low = g; at = m } }
    console.log(`${arg} ${who} laid ${ms.toFixed(0)} ms; long ${c.long.toFixed(0)}, round ${roundSeconds(c).toFixed(0)} s, top ${c.top.at.y.toFixed(1)} (highest rail ${Math.max(...c.path.map((p) => p.y)).toFixed(1)}), v ${Math.min(...c.path.map((p) => p.v)).toFixed(1)}-${Math.max(...c.path.map((p) => p.v)).toFixed(1)}; walk ${c.walk.at.length} pts; least over ground ${low.toFixed(1)} at ${at}; bents ${c.bents.length} (${c.bents.filter((b) => b.main).length} his of ${c.of.posts.length}); ladders ${c.ladders.length}${c.ladders[1] ? ` y ${c.ladders[1].top.y.toFixed(1)}` : ''}; up there ${up?.there} ${up?.metres.toFixed(0)} m, a raptor ${hunts?.there}`)
    console.log(`   station ${s.at.x},${s.at.z} out ${s.out.x},${s.out.z} front ${s.front.x},${s.front.z} deck ${s.deck.toFixed(1)} foot ${s.stair.foot.x.toFixed(1)},${s.stair.foot.z.toFixed(1)} brake ${s.brake.at.x.toFixed(1)},${s.brake.at.z.toFixed(1)}; foot reached ${isReached(level, seen, foot, 1)}; held ${held} lost ${lost}; broken ${level.own!.pieces.filter((p) => p.broken).length}/${level.own!.pieces.length}`)
  }
}
