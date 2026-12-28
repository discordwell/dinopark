// node tools/play/seatWays.ts [--only=zoo-1,island-7] [--rides]   R438: what stands in the way of the front seat by night, on every coaster of the forty scripted zoos and islands kept for the day's rides (struck.parks.json.gz), each area of
// an island laid as a leg of its night. --rides: rides each of them too, by plain inputs and with the night's animals where they are: that he is home on his feet on the platform, and what hurt him.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Seed } from '../../src/contract/ids.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { besideCar } from '../../src/core/breach/seat.ts'
import { coastersOf } from '../../src/core/breach/train.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { atBrake, ride } from './frontSeat.ts'
import { inHisWay } from './seatWay.ts'
import { readPark } from './readPark.ts'

const flag = (k: string): string | undefined => process.argv.find((a) => a.startsWith(`--${k}`))?.split('=')[1]
export const keptParks = (): Record<string, unknown> => readPark<Record<string, unknown>>(gunzipSync(readFileSync(join(import.meta.dirname, 'struck.parks.json.gz'))).toString())

/** The nights of one of the forty that have a coaster of his in them. */
export function* nightsOf(name: string, made: unknown): Generator<{ readonly where: string; readonly act: BreachAct }> {
  const seed = Number(name.split('-')[1])
  if (name.startsWith('zoo')) {
    if (((made as FbPark).coasters ?? []).length > 0) yield { where: name, act: withOneNight(atTheDoor(nightOf(made as FbPark, seed as Seed).act)) }
    return
  }
  const isle = made as Isle, j = startJourney(isle), first = j.areas[0]!
  for (const a of isle.areas) {
    if ((a.site.coasters ?? []).length === 0 || !j.areas.includes(a.id)) continue
    const before = j.areas.slice(0, j.areas.indexOf(a.id))
    yield { where: `${name} ${a.id}`, act: layLeg(isle, a.id === first ? j : { ...j, seen: [...before, a.id], done: before, leg: { kind: 'area', area: a.id } }) }
  }
}

if (process.argv[1]!.endsWith('seatWays.ts')) {
  const only = flag('only')?.split(','), told = new Map<string, number>()
  let coasters = 0, bad = 0, free = 0
  for (const [name, made] of Object.entries(keptParks())) {
    if (only !== undefined && !only.includes(name)) continue
    try {
      for (const { where, act } of nightsOf(name, made)) {
        const own = coastersOf(act.level), struck = inHisWay(act.level)
        coasters += own.length
        for (const w of struck) { bad++; told.set(w.what, (told.get(w.what) ?? 0) + 1); console.log(`${where}: ${w.coaster}: ${w.told}`) }
        free += own.filter((c) => c.free === true).length
        if (process.argv.includes('--rides')) own.forEach((c, coaster) => {
          if (c.free !== true) return
          const seen: string[] = []
          let hurt = 0, ticks = 0
          try {
            const end = ride(atBrake({ ...act, breach: { ...act.breach, hurt: undefined } as never }, coaster), { coaster }, ({ n, events }) => { ticks = n; for (const e of events) { if (e.kind === 'hurt' || e.kind === 'reloaded') hurt++; if (e.kind === 'coaster' && ['springs', 'sky', 'stands'].includes(e.what)) seen.push(e.what); if (e.kind === 'pane') seen.push('pane') } })
            const p = end.breach.player, ok = p.up === undefined && distance(p.at, besideCar(c)) < 0.6 && Math.abs((p.feet ?? 0) - c.station.deck) < 0.1
            console.log(`${where}: rode ${c.of.name}, ${c.long.toFixed(0)} m, ${c.stands.length} trains, falls ${c.falls.metres.toFixed(0)} m: ${ok ? 'home' : 'NOT HOME'} after ${(ticks / 30).toFixed(0)} s, hurt ${hurt}; ${seen.join(' ')}`)
          } catch (e) { console.log(`${where}: rode ${c.of.name}: BROKE ${String(e).slice(0, 160)}`) }
        })
      }
    } catch (e) { console.log(`${name}: no night: ${String(e).slice(0, 200)}`) }
  }
  console.log(`${coasters} coasters, ${free} of them free to ride, ${bad} things in the way:`, [...told].sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ${n}`).join('; '))
}
