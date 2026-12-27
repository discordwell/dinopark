/**
 * 287, 316, 322, 325, 331: whether a hut's open side looks to the way that leads by it. For each hut of every area and road of a night: the nearest place of a way (a walk's or a keepers' road's paving, the road
 * itself), how far off the hut's middle that is, and the angle between the way there and the way its open side looks; how far one walks round it from that place to its doorstep.
 *
 *   node tools/play/huts.ts <seed>... [--south] [--rows]     --south: as they all stood until 2026-12-26. ISLES: a folder with islands ways.ts has kept (SEED-16.v8).
 */
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import type { BreachLevel } from '../../src/contract/level.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import type { SiteCell } from '../../src/contract/ids.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { offLine, pointAlong } from '../../src/core/journey/roadLine.ts'
import { hutStep, onHut } from '../../src/level/hutTurn.ts'

const args = process.argv.slice(2), south = args.includes('--south'), rows = args.includes('--rows')
const M = 24
/** The nearest place of a way to a hut: on a road its line, in an area the nearest cell that is paved; of two as near, the one its open side (`front`) looks to. */
function wayBy(level: BreachLevel, c: Vec2, front: Vec2): Vec2 | null {
  if (level.road !== undefined) { const near = level.road.lines.map((l) => ({ l, o: offLine(l, c) })).sort((a, b) => a.o.d - b.o.d)[0]!; return pointAlong(near.l, near.o.along).at }
  const paved = level.grid.flatMap((k, i) => (k === 'path' ? [cellCentreWorld(i as SiteCell, M)] : [])).filter((p) => distance(p, c) > 1), least = Math.min(...paved.map((p) => distance(p, c)))
  return paved.filter((p) => distance(p, c) < least + 1).sort((p, q) => (q.x - p.x) * front.x + (q.z - p.z) * front.z)[0] ?? null
}
const all: { off: number; round: number }[] = []
for (const seed of args.filter((a) => !a.startsWith('--'))) {
  const isle = deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, j = startJourney(isle)
  j.areas.forEach((area, k) => {
    const at = { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } } as typeof j
    for (const { level } of [layLeg(isle, at), layLeg(isle, legAfter(isle, { ...at, done: j.areas.slice(0, k + 1) }, 'road'))]) for (const s of level.stations) {
      if (s.cell === level.strongpoint) continue
      const c = cellCentreWorld(s.cell, M), turn = south ? undefined : s.turn, front = hutStep(turn, 0, 1), way = wayBy(level, c, front)
      if (way === null) continue
      const to = { x: way.x - c.x, z: way.z - c.z }, d = Math.hypot(to.x, to.z), off = (Math.acos((to.x * front.x + to.z * front.z) / d) * 180) / Math.PI
      // Round its corners from the side the way is on, to its doorstep.
      const near = { x: c.x + (to.x / d) * 4.4, z: c.z + (to.z / d) * 4.4 }, step = onHut(c, turn, -1.9, 3), round = off < 60 ? distance(near, step) : (off / 180) * Math.PI * 4.4
      all.push({ off, round })
      if (rows) console.log(seed, level.road === undefined ? area : 'road', s.cell, `way ${d.toFixed(0)} m off, open side ${off.toFixed(0)} degrees from it`)
    }
  })
}
const share = (f: (h: { off: number }) => boolean): string => `${all.filter(f).length} of ${all.length}`
console.log(`its open side looks to the way (within 50 degrees) ${share((h) => h.off <= 50)}; along it ${share((h) => h.off > 50 && h.off <= 130)}; away from it ${share((h) => h.off > 130)}; from the way round to its door ${(all.reduce((n, h) => n + h.round, 0) / all.length).toFixed(1)} m on average, at most ${Math.max(...all.map((h) => h.round)).toFixed(1)}`)
