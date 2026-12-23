// The night cut on each heart of scripted islands: that a level comes of it, what lives in it, and that the plain night's
// scripted runner gets to its end. node tools/areas/nights.ts [seeds, 1,2,3] [days] [--play]
// `--play`: the landing's night, the map's way, played by the skilled scripted hands for up to 45 minutes: how it ended, and where they stood if it did not.
import { cutArea } from '../../src/core/areas/night.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { newArea } from '../../src/core/areas/site.ts'
import { areaOf } from '../../src/core/areas/state.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { OURS } from '../../src/core/data/areas.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { FRESH_MIND, nextBreachStep } from '../../src/core/scripted/breachBot.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { createSession } from '../../src/game/app/session.ts'

const play = process.argv.includes('--play')
const seeds = (process.argv[2] ?? '1,2,3').split(',').map(Number), days = Number(process.argv[3] ?? 14)
for (const seed of seeds) {
  let isle = playIsle(seed, landingZoo(seed), 'sensible', days).isle
  for (const h of OURS) if (!areaOf(isle, h)) isle = { ...isle, areas: [...isle.areas, newArea(seed, h, 0)] }
  if (play) {
    const session = createSession(withWay(cutArea(isle, 'landing')!.act, 'map'))
    let mind = FRESH_MIND, t = 0
    for (; t < 45 * 1800 && session.game.act === 'breach'; t++) {
      const s = nextBreachStep(session.game as BreachAct, NIGHT_PLAYERS.skilled, 'escape', 'skilled', mind)
      mind = s.mind
      session.act({ hold: s.input })
      session.tick()
    }
    const g = session.game
    if (g.act === 'breach') console.log(JSON.stringify({ mind, doing: g.breach.phase, map: g.breach.map, holding: g.breach.holding, inside: g.breach.player.inside, relays: g.level.relays.map((r) => [r.id, r.box, g.breach.relaysOn[r.id]]), near: g.breach.actors.filter((a) => a.mode !== 'dead' && Math.hypot(a.at.x - g.breach.player.at.x, a.at.z - g.breach.player.at.z) < 40).map((a) => [a.kind, a.mode, a.at]) }).slice(0, 1800))
    console.log(`seed ${seed} landing, ${(t / 1800).toFixed(1)} minutes: ${g.act === 'breach' ? `not out; ${g.breach.relaysOn.filter(Boolean).length} of ${g.level.relays.length} on, ${g.breach.reloads} times killed, at ${g.breach.player.at.x.toFixed(0)},${g.breach.player.at.z.toFixed(0)}` : 'out'}`)
    continue
  }
  for (const h of OURS) {
    try {
      const cut = cutArea(isle, h)!
      const l = cut.act.level
      const kinds = [...new Set(l.packs.map((p) => p.species))].map((s) => `${l.packs.filter((p) => p.species === s).reduce((n, p) => n + p.count, 0)} ${s}`).join(', ')
      // What the night may be filled from: the hunters and the herds that live in the area.
      const lives = areaOf(isle, h)!, own = [...lives.site.pens.map((p) => p.species), ...lives.ranges.flatMap((r) => [r.pack?.kind, r.prey?.kind].flatMap((k) => (k ? [`herd of ${k}`] : [])))]
      let map = 'map night ok'
      try { const w = withWay(cut.act, 'map'); map = `map night: ${w.level.way ? 'laid' : 'none'}` } catch (e) { map = `map night FAILS: ${(e as Error).message}` }
      console.log(`seed ${seed} ${h.padEnd(8)} jobs ${l.relays.length}, stations ${l.stations.length}, animals ${l.animals.length}, packs ${l.packs.length} (${kinds}), lives there: ${own.join(', ') || 'nothing'}; supplied ${cut.supplied.map((s) => s.what).join(',') || 'nothing'}; ${map}`)
    } catch (e) { console.log(`seed ${seed} ${h}: FAILS ${(e as Error).message}`) }
  }
}
