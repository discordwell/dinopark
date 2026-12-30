/**
 * 354 (playtest far-8: he came out of a hatch, saw THE ROAD lit over the far wall, crossed the pen to it and stood in a pocket behind a wall and a wire fence): from every hatch of a night's areas, and from each
 * keeper's gate out of its pen, he walks straight to the lit name over the area's gate wherever he has it before him, as one does who follows a light: ahead, and along whatever stops him for as long as that brings him nearer.
 *
 *   node tools/play/boards.ts <seed>... [--rows] [--before]     ISLES: a folder with islands ways.ts has kept (SEED-16.v8). --before: he does not see the stiles.
 *
 * It ends `there` (under the letters), or `held`: for eight seconds he has come no nearer. `inPen`: held inside the pen he came up in.
 */
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import { IDLE_INPUT, type PlayerState } from '../../src/contract/breach.ts'
import type { BreachLevel } from '../../src/contract/level.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { movePlayer } from '../../src/core/breach/player.ts'
import { penGround, onFoot } from '../../src/core/breach/roomPlace.ts'
import { TICK_SECONDS } from '../../src/core/data/scale.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { clear } from '../../src/core/ground/sight.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { nameOverGate } from '../../src/core/view/roadView.ts'

/** A lit name draws whoever sees it from no farther than this. */
const READ = 180
export function followsTheLight(level: BreachLevel, from: PlayerState, to: Vec2): { readonly there: boolean; readonly at: Vec2; readonly metres: number; readonly seconds: number } {
  let p = from, best = distance(p.at, to), since = 0, t = 0
  // Held up at a fence, he sees a stile that stands near by along it, goes to its foot and over it, and on from there.
  const over: Vec2[] = []
  let took = false
  for (; t < 180 / TICK_SECONDS; t++) {
    // Straight to it; held up, a little to the one side and to the other, as one feels along a wall.
    if (!took && since > 1 / TICK_SECONDS) {
      const s = (process.argv.includes('--before') ? [] : level.stiles ?? []).find((x) => distance(x.at, p.at) < 25)
      if (s !== undefined) { const on = (m: number): Vec2 => ({ x: s.at.x + Math.sin(s.facing) * m, z: s.at.z + Math.cos(s.facing) * m }); over.push(on(-(s.within * 0.3 + 1.6)), on(0), on(s.without * 0.3 + 1.6)); took = true }
    }
    if (over.length > 0) {
      const at = over[0]!
      p = movePlayer(level, { ...p, yaw: Math.atan2(-(at.x - p.at.x), -(at.z - p.at.z)) }, { ...IDLE_INPUT, moveZ: 1 }, TICK_SECONDS).player
      if (distance(p.at, at) < 0.4) { over.shift(); best = distance(p.at, to); since = 0 } else if (++since > 14 / TICK_SECONDS) break
      continue
    }
    const held = since * TICK_SECONDS, turn = held < 1 ? 0 : (Math.floor(held) % 2 === 0 ? 1 : -1) * Math.min(1.3, 0.45 * Math.floor(held)), yaw = Math.atan2(-(to.x - p.at.x), -(to.z - p.at.z)) + turn
    p = movePlayer(level, { ...p, yaw }, { ...IDLE_INPUT, moveZ: 1 }, TICK_SECONDS).player
    const d = distance(p.at, to)
    if (d < 9) return { there: true, at: p.at, metres: d, seconds: t * TICK_SECONDS }
    if (d < best - 0.4) { best = d; since = 0 } else since++
    if (since > 8 / TICK_SECONDS) break
  }
  return { there: false, at: p.at, metres: distance(p.at, to), seconds: t * TICK_SECONDS }
}

if (process.argv[1]?.endsWith('boards.ts')) {
  const args = process.argv.slice(2), rows = args.includes('--rows'), sum = { hatch: { all: 0, sees: 0, there: 0, inPen: 0 }, gate: { all: 0, sees: 0, there: 0, inPen: 0 } }
  for (const seed of args.filter((a) => !a.startsWith('--'))) {
    const isle = deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, j = startJourney(isle)
    j.areas.forEach((area, k) => {
      const { level, breach } = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } }), gate = level.way!.town.gate, name = nameOverGate(gate, (p) => groundAt(level, p)).at
      for (const h of (level.rooms ?? []).flatMap((r) => r.pens)) for (const [what, at] of [['hatch', h.gate.inside], ['gate', onFoot(h).outside]] as const) {
        const row = sum[what], stands = { ...breach.player, at, feet: groundAt(level, at), underground: null, inside: null, stance: 'walk' as const }
        row.all++
        // Under a roof, or behind a bank, he has nothing of it.
        if (distance(at, name) > READ || !clear(level, { x: at.x, z: at.z, y: groundAt(level, at) + 1.62 }, { x: name.x - Math.sin(gate.yaw) * 1.5, z: name.z - Math.cos(gate.yaw) * 1.5, y: name.y + 9.4 })) continue
        row.sees++
        const end = followsTheLight(level, stands, gate.at), g = penGround(level, h), inPen = end.at.x > g.min.x && end.at.x < g.max.x && end.at.z > g.min.z && end.at.z < g.max.z
        if (end.there) row.there++
        else if (inPen) row.inPen++
        if (rows) console.log(seed, area, `pen ${h.pen}`, what, `${distance(at, gate.at).toFixed(0)} m from it:`, end.there ? `there in ${end.seconds.toFixed(0)} s` : `held ${end.metres.toFixed(0)} m from it${inPen ? ', in the pen' : ''} at ${end.at.x.toFixed(0)},${end.at.z.toFixed(0)}`)
      }
    })
  }
  for (const [k, r] of Object.entries(sum)) console.log(`from ${k === 'hatch' ? 'a hatch' : "outside a keeper's gate"}: ${r.all}, has the lit name before him ${r.sees}, comes to it straight ${r.there}, is held ${r.sees - r.there}, of them inside the pen ${r.inPen}`)
}
