// An island's areas with a coaster in them, cut to their nights: laid, reached, no traps.
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { cutArea } from '../../src/core/areas/night.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { openingPoint } from '../../src/core/breach/opening.ts'
import { PERSON, isReached, reached } from '../../src/core/ground/ways.ts'
import { sentTo } from '../../src/core/breach/ownScenery.ts'
import { onRails } from '../../src/core/breach/coasters.ts'
import { goodCoaster } from '../../src/core/running/coasterBuilders.ts'
import { act } from '../../src/core/frontback/actions.ts'
import { createRng } from '../../src/core/rng.ts'
const seed = Number(process.argv[2] ?? 4), { isle: bare } = playIsle(seed, landingZoo(seed), 'sensible', Number(process.argv[3] ?? 24), { breeds: 'goal' })
const isle = { ...bare, areas: bare.areas.map((a) => {
  const site = { ...a.site, cashM: 500 }, lay = goodCoaster(site as never, createRng(seed), 70, 40), done = lay && act(site as never, lay)
  return done?.ok ? { ...a, site: done.park } : a
}) } as typeof bare
for (const area of isle.areas) {
  const n = (area.site as { coasters?: unknown[] }).coasters?.length ?? 0
  if (!n) { console.log(area.id, 'no coaster'); continue }
  const cut = cutArea(isle, area.id)
  if (!cut) { console.log(area.id, 'no night'); continue }
  const t = performance.now(), night = withOneNight(atTheDoor(cut.act), { built: cut.park }), { level } = night
  const on = (p: { x: number; z: number }) => ({ x: p.x, z: p.z, y: groundAt(level, p) })
  const gates = level.rooms!.flatMap((r) => r.hatches.filter((h) => h.fence === 'whole').map((h) => [on(h.gate.outside), on(h.gate.inside)] as const)), seen = reached(level, { ...PERSON, drops: true }, on(openingPoint(level, { u: 0, v: -4 })), gates)
  for (const c of level.own?.coasters ?? []) {
    let low = Infinity
    for (let m = 0; m < c.long; m += 2) { const p = onRails(c, m), g = groundAt(level, p), k = Math.floor(p.z / 24) * 30 + Math.floor(p.x / 24); low = Math.min(low, p.y - g); if (p.y - g < 2.7) console.log('   low at', m, p.x.toFixed(0), p.z.toFixed(0), 'rail', p.y.toFixed(1), 'ground', g.toFixed(1), level.grid[k], act.length, cut.act.park.terrain[k], 'pen', level.animals.find((a) => (a.cells as number[]).includes(k))?.pen ?? '-') }
    console.log(area.id, (performance.now() - t).toFixed(0), 'ms', c.of.name, 'top', c.top.at.y.toFixed(1), 'least over ground', low.toFixed(1), 'foot reached', isReached(level, seen, on(c.station.stair.foot), 1.5), 'lost', sentTo(level).filter((g) => !isReached(level, seen, on(g.at), g.within)).length, 'answers', c.of.answers.map((a) => a.species).join(' '), 'bents', c.bents.length, 'ladders', c.ladders.length)
  }
}
