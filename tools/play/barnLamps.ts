/**
 * 590 (playtest day-6, 2026-12-27: the stables' barns "dark as a sack", a minute in them by ear): from how much of a house's floor one sees something to go to: a lamp that burns, and does not come and go, with
 * nothing between it and his eye; and by which lamp. On every island a barn is the same house, so it is laid by itself.
 *
 *   node tools/play/barnLamps.ts [--plans=barnA,barnB] [--map (a letter a metre: . a steady one is seen, - one that comes and goes, # none)]
 */
import type { House } from '../../src/contract/houses.ts'
import type { BreachLevel } from '../../src/contract/level.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { HEIGHTS } from '../../src/core/data/ground.ts'
import { PLANS } from '../../src/core/data/houses/plans.ts'
import { clear } from '../../src/core/ground/sight.ts'
import { fitsAt, worldOf } from '../../src/core/ground/world.ts'
import { builtColliders } from '../../src/level/built.ts'
import { corridorLevel } from '../../src/testing/levels.ts'

const said = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const flat = corridorLevel(), X = 100, Z = 100
for (const plan of said('plans', 'barnA,barnB').split(',')) {
  const house: House = { key: 'house', plan, at: { x: X, z: Z }, turn: 0 }, bounds = { min: { x: 0, z: 0 }, max: { x: 400, z: 400 } }
  const level = { ...flat, heights: true, geometry: { ...flat.geometry, bounds, colliders: builtColliders([house]), safeZones: [], groundSpeed: flat.geometry.groundSpeed.map(() => 1) }, tunnels: [], stations: [], grid: flat.grid.map(() => 'open' as const), houses: { area: [bounds], doors: [], houses: [house], rounds: [], feeds: [], gates: {} } } as BreachLevel
  const w = worldOf(level), lamps = (PLANS[plan]!.lamps ?? []).filter((l) => l.on && l.kind !== 'red'), by = lamps.map(() => 0), rows: string[] = []
  let [floor, none, never] = [0, 0, 0]
  for (let z = 6.5; z < 36; z++) {
    let row = ''
    for (let x = 3.5; x < 69; x++) {
      const p = { x: X + x, z: Z + z }
      if (!fitsAt(w, p, 0, PLAYER.radius, HEIGHTS.you.stand)) { row += ' '; continue }
      const seen = lamps.map((l) => clear(level, { ...p, y: PLAYER.eyeHeight }, { x: X + l.at.x, z: Z + l.at.z, y: l.y - 0.25 }))
      floor++
      seen.forEach((s, i) => { if (s) by[i]!++ })
      const steady = seen.some((s, i) => s && lamps[i]!.beat === undefined)
      if (!steady) none++
      if (!seen.some(Boolean)) never++
      row += steady ? '.' : seen.some(Boolean) ? '-' : '#'
    }
    rows.push(row)
  }
  console.log(`${plan}: ${floor} places, from ${none} (${Math.round((100 * none) / floor)} %) no steady lamp is seen, from ${never} (${Math.round((100 * never) / floor)} %) none that comes and goes either; by lamp: ${lamps.map((l, i) => `${l.beat ? 'now and then ' : ''}${l.kind} ${l.at.x},${l.at.z}: ${by[i]}`).join('; ')}`)
  if (process.argv.includes('--map')) console.log(rows.join('\n'))
}
