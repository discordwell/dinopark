/**
 * How much that is lower than his chest holds whoever walks upright (447, 452; far-10, 2026-12-27: "stuck twice, 6 s each, sliding along low hedges I could see over but not climb"; "between a pillar and
 * the hotel's desk, 4 s"). By the ways of each area of many islands, and in their houses, he is stood every few metres and walks each of eight ways for as long as it takes to have gone three
 * metres: where he has not come half as far that way as he walked, and all that he then stands against is no higher over his feet than `--chest`, it held him.
 *
 *   node tools/play/lowThings.ts --islands=1-24 [--part=0/3] [--areas=landing,stables] [--chest=1.4] [--thin=12 (every twelfth place)] [--rows]
 *
 * A line an area: walks tried, how many a low thing held, and by what; the last line all of them. Run it on two commits to compare them. ISLES: a folder of islands ways.ts has kept.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { deserialize, serialize } from 'node:v8'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachLevel } from '../../src/contract/level.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { topOf } from '../../src/core/breach/pastThings.ts'
import { movePlayer, stoppedShort } from '../../src/core/breach/player.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { HEIGHTS } from '../../src/core/data/ground.ts'
import { TICK_HZ, TICK_SECONDS } from '../../src/core/data/scale.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { distance, forward, type Vec2 } from '../../src/core/geom/vec2.ts'
import { feetOf, fitsAt, groundAt, stopsAt, worldOf } from '../../src/core/ground/world.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { seedsOf } from './one-night.ts'

const args = process.argv.slice(2), said = (name: string, or: string): string => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const seeds = seedsOf(said('islands', '1-4')).filter((n) => n !== undefined), only = said('areas', '').split(',').filter(Boolean), chest = Number(said('chest', '1.4'))
const [part, of] = said('part', '0/1').split('/').map(Number) as [number, number], EVERY = 6, WAYS = 8, METRES = 3, THIN = Number(said('thin', '1'))

function isleOf(seed: number, day: number): Isle {
  const dir = process.env.ISLES, file = `${dir}/${seed}-${day}.v8`
  if (dir && existsSync(file)) return deserialize(readFileSync(file)) as Isle
  const { isle } = playIsle(seed, landingZoo(seed), 'sensible', day, { desk: 'good' })
  if (dir) { mkdirSync(dir, { recursive: true }); writeFileSync(`${file}.${process.pid}`, serialize(isle)); renameSync(`${file}.${process.pid}`, file) }
  return isle
}

/** Where he is stood: along every way one walks, on it and to both sides of it; and over the floors of the houses. */
function spots(level: BreachLevel): { readonly at: Vec2; readonly feet: number }[] {
  const out: { at: Vec2; feet: number }[] = [], w = worldOf(level)
  const put = (at: Vec2, feet: number): void => { if (fitsAt(w, at, feet, PLAYER.radius, HEIGHTS.you.stand)) out.push({ at, feet }) }
  for (const way of level.land?.ways ?? []) {
    if (way.kind !== 'walk' && way.kind !== 'drive' && way.kind !== 'track') continue
    let left = EVERY / 2
    for (let i = 0; i + 1 < way.at.length; i++) {
      const [a, b] = [way.at[i]!, way.at[i + 1]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = { x: (b[0] - a[0]) / Math.max(l, 1e-6), z: (b[1] - a[1]) / Math.max(l, 1e-6) }
      for (; left < l; left += EVERY) for (const off of [0, 3.2, -3.2, 6.5, -6.5]) { const p = { x: a[0] + u.x * left - u.z * off, z: a[1] + u.z * left + u.x * off }; put(p, groundAt(level, p)) }
      left -= l
    }
  }
  for (const h of level.houses?.houses ?? []) for (let x = -24; x <= 24; x += 2.5) for (let z = -24; z <= 24; z += 2.5) { const p = { x: h.at.x + x, z: h.at.z + z }; if (level.houses!.area.some((b) => p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z)) put(p, groundAt(level, p)) }
  return out
}

const kindOf = (id: string): string => id.replace(/#.*/, '').split(':').filter((s) => !/^-?[\d.,]+$/.test(s)).slice(0, 3).join(':').replace(/^built:[^:]+/, 'built')
const total = { walks: 0, held: 0, seconds: 0, by: new Map<string, number>() }
for (const [n, seed] of seeds.entries()) {
  if (n % of !== part) continue
  const isle = isleOf(seed, 20), j = startJourney(isle)
  for (const [k, area] of j.areas.entries()) {
    if (only.length > 0 && !only.includes(area)) continue
    const act = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } }), { level } = act, world = worldOf(level)
    const row = { walks: 0, held: 0, by: new Map<string, number>() }
    for (const s of spots(level).filter((_, i) => i % THIN === 0)) for (let q = 0; q < WAYS; q++) {
      const yaw = (q * 2 * Math.PI) / WAYS, dir = forward(yaw)
      let p = { ...act.breach.player, at: s.at, feet: s.feet, yaw, pitch: 0, underground: null, inside: null, stance: 'walk' as const }
      row.walks++
      // With nothing low by the line he walks, nothing low can hold him.
      const to = { x: s.at.x + dir.x * METRES, z: s.at.z + dir.z * METRES }, wide = PLAYER.radius + 0.4
      if (collidersIn(world.set, { min: { x: Math.min(s.at.x, to.x) - wide, z: Math.min(s.at.z, to.z) - wide }, max: { x: Math.max(s.at.x, to.x) + wide, z: Math.max(s.at.z, to.z) + wide } }, (c) => c.blocksMove && topOf(c) > s.feet + 0.4 && topOf(c) <= s.feet + chest + 0.6).length === 0) continue
      const ticks = Math.round((METRES / PLAYER.walk) * TICK_HZ)
      // Up on it and down again takes him about a second: three times what the open ground does.
      for (let t = 0; t < ticks * 3; t++) {
        const given = { ...IDLE_INPUT, moveZ: 1 }, next = movePlayer(level, p, given, TICK_SECONDS).player, stop = stoppedShort(level, p, next, given, TICK_SECONDS), { stoppedMetres: _s, ...rest } = next
        p = { ...rest, ...(stop.stoppedMetres === undefined ? {} : { stoppedMetres: stop.stoppedMetres }) } as typeof p
        if ((p.at.x - s.at.x) * dir.x + (p.at.z - s.at.z) * dir.z >= METRES * 0.8) break
      }
      if ((p.at.x - s.at.x) * dir.x + (p.at.z - s.at.z) * dir.z >= METRES * 0.5) continue
      const feet = feetOf(level, p), ahead = { x: p.at.x + dir.x * 0.15, z: p.at.z + dir.z * 0.15 }, R = PLAYER.radius, stops = stopsAt(world, p.at, feet, HEIGHTS.you.stand)
      const against = collidersIn(world.set, { min: { x: ahead.x - R, z: ahead.z - R }, max: { x: ahead.x + R, z: ahead.z + R } }, stops).filter((c) => signedDistance(c.shape, ahead).distance < R)
      if (against.length === 0 || !against.every((c) => topOf(c) - feet <= chest)) continue
      row.held++
      const by = [...new Set(against.map((c) => kindOf(c.id)))].sort().join(' + ')
      row.by.set(by, (row.by.get(by) ?? 0) + 1)
      if (args.includes('--rows')) console.log(JSON.stringify({ seed, area, at: [+p.at.x.toFixed(1), +p.at.z.toFixed(1)], yaw: +yaw.toFixed(2), by: against.map((c) => `${c.id} ${(topOf(c) - feet).toFixed(2)}`), went: +distance(p.at, s.at).toFixed(2) }))
    }
    total.walks += row.walks
    total.held += row.held
    for (const [by, count] of row.by) total.by.set(by, (total.by.get(by) ?? 0) + count)
    console.log(`${seed} ${area}: ${row.walks} walks, ${row.held} held (${((1000 * row.held) / row.walks).toFixed(1)} in a thousand)`)
  }
}
console.log(JSON.stringify({ part, walks: total.walks, held: total.held, by: Object.fromEntries([...total.by].sort((a, b) => b[1] - a[1]).slice(0, 24)) }))
