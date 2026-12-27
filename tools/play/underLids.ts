/**
 * What there is to see from under every lid of an island's areas with nothing alive about (R418, src/core/breach/underLid.ts): from each hatch, looking to eight sides, which of the sights fit, and how often none does.
 *
 *   node tools/play/underLids.ts [seeds=8] [days=22]
 */
import type { BreachAct } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { newArea } from '../../src/core/areas/site.ts'
import { areaOf } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { stepUnderLid } from '../../src/core/breach/underLid.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
import { HALL_IDS } from '../../src/core/data/halls.ts'
import { LID_SIGHTS, LIDS, type LidSight } from '../../src/core/data/lids.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'

const [seeds = '8', days = '22'] = process.argv.slice(2), all: Record<string, number> = {}
let looks = 0, none = 0
for (const seed of seeds.split(',').map(Number)) {
  const isle = playIsle(seed, landingZoo(seed), 'sensible', Number(days), { desk: 'good' }).isle, j = startJourney(isle)
  for (const area of ['landing', ...HALL_IDS] as HeartId[]) {
    const has = areaOf(isle, area) === undefined ? { ...isle, areas: [...isle.areas, newArea(seed, area, 0)] } : isle
    const act: BreachAct = area === 'landing' ? layLeg(has, j) : layLeg(has, { ...j, areas: ['landing', 'stables', area], seen: ['landing', 'stables', area], done: ['landing', 'stables'], leg: { kind: 'area', area } })
    const fits: Record<string, number> = {}, blind: string[] = []
    let n = 0
    for (const [hatch, h] of act.level.rooms![0]!.hatches.entries()) for (let k = 0; k < 8; k++) {
      const since = 5000 as Tick, at = (tick: number, had: readonly LidSight[]): BreachAct['breach'] => ({ ...act.breach, tick: tick as Tick, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...act.breach.player, at: h.at, yaw: (k * Math.PI) / 4, underground: h.pen }, rooms: { ...act.breach.rooms!, peek: { zone: 0, hatch, since }, lids: { had } } })
      const could = LID_SIGHTS.filter((s) => stepUnderLid(act.level, at(since + LIDS.begins * TICK_HZ, LID_SIGHTS.filter((x) => x !== s))).rooms!.lids!.now !== undefined)
      n++
      if (could.length === 0) blind.push(`${h.stall !== undefined ? 'stall' : h.fence}:${k}`)
      for (const s of could) fits[s] = (fits[s] ?? 0) + 1
    }
    looks += n; none += blind.length
    for (const [s, m] of Object.entries(fits)) all[s] = (all[s] ?? 0) + m
    console.log(`${seed} ${area}: ${n} looks, ${LID_SIGHTS.map((s) => `${s} ${fits[s] ?? 0}`).join(', ')}; none ${blind.length} (${blind.slice(0, 10).join(' ')})`)
  }
}
console.log(`all: ${looks} looks, ${JSON.stringify(all)}, none ${none}`)
