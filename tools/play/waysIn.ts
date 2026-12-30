/**
 * R402: which areas a night leads through and as which of its places, and what lies between an area's gate and its hall: each hatch, how far it is to walk to from the gate, whether that is
 * through a pen, and how long the way below is. No night is played: each area is laid as the journey lays it.
 *
 *   node tools/play/waysIn.ts --islands=1-24 [--days=18,20,22,24] [--part=0/3] [--rows]
 *
 * ISLES: a folder of islands ways.ts has kept. The last lines: how often each area is met, and as what.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { deserialize, serialize } from 'node:v8'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { tunnelLegs, onFoot } from '../../src/core/breach/roomPlace.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { openNear, PERSON, wayBetween } from '../../src/core/ground/ways.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { seedsOf } from './one-night.ts'

const args = process.argv.slice(2), said = (name: string, or: string): string => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const seeds = seedsOf(said('islands', '1-24')).filter((n) => n !== undefined), days = said('days', '18,20,22,24').split(',').map(Number), [part, of] = said('part', '0/1').split('/').map(Number) as [number, number]

function isleOf(seed: number, day: number): Isle {
  const dir = process.env.ISLES, file = `${dir}/${seed}-${day}.v8`
  if (dir && existsSync(file)) return deserialize(readFileSync(file)) as Isle
  const { isle } = playIsle(seed, landingZoo(seed), 'sensible', day, { desk: 'good' })
  if (dir) { mkdirSync(dir, { recursive: true }); writeFileSync(`${file}.${process.pid}`, serialize(isle)); renameSync(`${file}.${process.pid}`, file) }
  return isle
}

const met = new Map<HeartId, number[]>()
let nights = 0
for (const [n, seed] of seeds.entries()) {
  if (n % of !== part) continue
  const isle = isleOf(seed, days[n % days.length]!), j = startJourney(isle)
  nights++
  for (const [k, area] of j.areas.entries()) {
    met.set(area, [...(met.get(area) ?? []), k])
    const { level } = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } })
    const gate = level.way!.town.at, from = openNear(level, 'person', { ...gate, y: groundAt(level, gate) }, 14)
    for (const room of level.rooms ?? []) {
      const rows = room.pens.map((h) => {
        const to = h.fence === 'whole' ? onFoot(h).outside : h.gate.inside, goal = from === null ? null : openNear(level, 'person', { ...to, y: groundAt(level, to) }, 6), way = from === null || goal === null ? null : wayBetween(level, PERSON, from, goal, 600_000)
        return { pen: h.pen as number, in: h.stall === undefined ? 'pen' : 'heart', hold: h.hold, straight: Math.round(distance(gate, h.gate.inside)), walk: way?.there === true ? Math.round(way.metres) : null, tunnel: Math.round(tunnelLegs(h).reduce((s, [a, b]) => s + distance(a, b), 0)), fromHall: Math.round(distance(h.gate.inside, room.room.at)) }
      }).sort((a, b) => (a.walk ?? 9999) - (b.walk ?? 9999))
      const heart = rows.findIndex((r) => r.in === 'heart')
      console.log(JSON.stringify({ seed, area, nth: k, pens: rows.length, hall: Math.round(distance(gate, room.room.at)), nearest: rows[0], heart: heart < 0 ? null : { place: heart + 1, ...rows[heart] }, ...(args.includes('--rows') ? { rows } : {}) }))
    }
  }
}
for (const [area, as] of [...met].sort((a, b) => b[1].length - a[1].length)) console.log(`${area}: on ${as.length} of ${nights} islands, as area ${[0, 1, 2, 3].map((k) => `${k + 1}: ${as.filter((x) => x === k).length}`).join(', ')}`)
