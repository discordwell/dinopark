// How long one can be out on a road's open country with no light to go by (2026-12-25; playtest far-5, 44:03 to 45:26 and 68:49 to 71:43: "black open ground with nothing on it", "one more lamp on every plain").
//
//   node tools/play/farLights.ts [--islands=1-24] [--jobs=3] [--without]
//
// Over every road of each island, from places eight metres apart that a walk comes to and that are more than `OFF` metres off the road: whether one who stands there and looks round sees a light or a lit thing that is
// true, with no ground between it and his eyes: a lamp that burns (to 120 m), one on a tall mark (to 250), a lit hut's front (to 255), the letters over a gate (to 110). Printed for each step of the night (how many areas he has seen to):
// - dark: the share of the open ground from which none is seen;
// - to a light: seconds at a walk from there to the nearest place that sees one, the median, the ninety-fifth of a hundred, the longest;
// - the longest straight walk with none in sight.
// `--without`: leaving out the lamps on the tall marks (R370).
import { spawn } from 'node:child_process'
import type { BreachAct } from '../../src/contract/game.ts'
import { TOWN_GATE } from '../../src/core/data/mapNight.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { groundOf, surfaceAt } from '../../src/core/land/ground.ts'
import { ROAD_GROUND } from '../../src/core/journey/roadLies.ts'
import { offLine } from '../../src/core/journey/roadLine.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { legsOfIsland } from './islandLegs.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const EVERY = 8, OFF = 12, EYE = 1.62
export interface Dark { readonly late: number; readonly places: number; readonly dark: number; readonly seconds: readonly number[]; readonly straight: number; readonly worst: string; readonly lights: number; readonly marks: number }
interface Light { readonly x: number; readonly y: number; readonly z: number; readonly far: number }

function lightsOf(act: BreachAct, without: boolean): Light[] {
  const { level } = act, out: Light[] = [], had = new Set<string>()
  // The frame names what burns near and far; asked from several places, for it leaves out what is far off.
  const { min, max } = ROAD_GROUND
  for (let x = min.x + 60; x < max.x; x += 120) for (let z = min.z + 60; z < max.z; z += 120) {
    const at = { x, z }, v = breachView({ ...act, breach: { ...act.breach, opening: null, player: { ...act.breach.player, at, feet: groundAt(level, at), inside: null, underground: null } } }, [])
    for (const l of v.lamps) if (l.on && !had.has(l.key) && !(without && l.key.startsWith('lamp:mark:')) && !l.key.startsWith('lamp:jeep')) { had.add(l.key); out.push({ x: l.at.x, y: l.lightY ?? l.at.y, z: l.at.z, far: l.key.startsWith('lamp:mark:') ? 250 : 120 }) }
  }
  for (const s of level.stations) if (!s.dark) { const c = cellCentreWorld(s.cell, level.cellWorldMetres); out.push({ x: c.x, y: groundAt(level, c) + 2.6, z: c.z, far: 255 }) }
  for (const e of level.road!.ends) out.push({ x: e.at.x, y: groundAt(level, e.at) + TOWN_GATE.gap.half + 4, z: e.at.z, far: 110 })
  return out
}
export function darkOf(act: BreachAct, without = false): Dark {
  const { level } = act, land = level.land!, g = groundOf(land), lines = level.road!.lines, lights = lightsOf(act, without), { min, max } = ROAD_GROUND
  const cols = Math.floor((max.x - min.x) / EVERY), rows = Math.floor((max.z - min.z) / EVERY), sees = new Int8Array(cols * rows).fill(-1)
  const clear = (x: number, y: number, z: number, l: Light): boolean => {
    const d = Math.hypot(l.x - x, l.z - z)
    if (d > l.far) return false
    for (let m = 3; m < d - 2; m += 2.5) { const t = m / d; if (surfaceAt(g, x + (l.x - x) * t, z + (l.z - z) * t) > y + (l.y - y) * t) return false }
    return true
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = min.x + (i + 0.5) * EVERY, z = min.z + (j + 0.5) * EVERY, y = surfaceAt(g, x, z)
    if (y < -1.2) continue
    const open = Math.min(...lines.map((l) => offLine(l, { x, z }).d)) > OFF
    const seen = lights.some((l) => clear(x, y + EYE, z, l))
    sees[j * cols + i] = seen ? 1 : open ? 0 : 2
  }
  const pace = PLAYER.walk, lit: [number, number][] = [], dark: [number, number][] = []
  for (let k = 0; k < sees.length; k++) { const p: [number, number] = [k % cols, Math.floor(k / cols)]; if (sees[k] === 1) lit.push(p); else if (sees[k] === 0) dark.push(p) }
  const to = dark.map(([i, j]) => { let d = Infinity; for (const [a, b] of lit) d = Math.min(d, (a - i) ** 2 + (b - j) ** 2); return (Math.sqrt(d) * EVERY) / pace }).sort((a, b) => a - b)
  let straight = 0, worst = ''
  for (const [di, dj] of [[1, 0], [0, 1], [1, 1], [1, -1]] as const) for (const [i, j] of dark) {
    if (sees[(j - dj) * cols + i - di] === 0 && i - di >= 0 && j - dj >= 0 && j - dj < rows) continue
    let n = 0
    while (i + di * n < cols && j + dj * n < rows && j + dj * n >= 0 && [0, 2].includes(sees[(j + dj * n) * cols + i + di * n]!)) n++
    const s = (n * EVERY * Math.hypot(di, dj)) / pace
    if (s > straight) { straight = s; worst = `${(min.x + (i + 0.5) * EVERY).toFixed(0)},${(min.z + (j + 0.5) * EVERY).toFixed(0)} toward ${di},${dj}` }
  }
  const open = dark.length + [...sees].filter((s, k) => s === 1 && Math.min(...lines.map((l) => offLine(l, { x: min.x + ((k % cols) + 0.5) * EVERY, z: min.z + (Math.floor(k / cols) + 0.5) * EVERY }).d)) > OFF).length
  return { late: level.road!.spec.late, places: open, dark: dark.length, seconds: to, straight, worst, lights: lights.length, marks: lights.filter((l) => l.far === 120).length }
}

if (process.argv.includes('--one')) {
  for (const [leg, lay] of legsOfIsland(Number(arg('islands', '1')))) if (leg.startsWith('road')) console.log(`ROW ${JSON.stringify({ island: Number(arg('islands', '1')), leg, ...darkOf(lay(), process.argv.includes('--without')) })}`)
} else if (process.argv[1]?.endsWith('farLights.ts')) {
  const [a, b] = arg('islands', '1-24').split('-').map(Number) as [number, number?], todo = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i), rows: (Dark & { island: number; leg: string })[] = []
  await Promise.all(Array.from({ length: Number(arg('jobs', '3')) }, async () => {
    for (let n = todo.shift(); n !== undefined; n = todo.shift()) {
      const child = spawn(process.execPath, [import.meta.filename, '--one', `--islands=${n}`, ...(process.argv.includes('--without') ? ['--without'] : [])], { stdio: ['ignore', 'pipe', 'inherit'] })
      let out = ''
      child.stdout.on('data', (d) => { out += d })
      await new Promise((done) => child.on('close', done))
      rows.push(...out.split('\n').filter((l) => l.startsWith('ROW ')).map((l) => JSON.parse(l.slice(4)) as Dark & { island: number; leg: string }))
    }
  }))
  const at = (xs: readonly number[], q: number): number => (xs.length === 0 ? 0 : xs[Math.min(xs.length - 1, Math.floor(xs.length * q))]!)
  for (const late of [...new Set(rows.map((r) => r.late))].sort()) {
    const of = rows.filter((r) => r.late === late), all = of.flatMap((r) => r.seconds).sort((x, y) => x - y), places = of.reduce((n, r) => n + r.places, 0), w = of.reduce((x, y) => (y.straight > x.straight ? y : x))
    console.log(`after ${late} areas, ${of.length} roads: ${(of.reduce((n, r) => n + r.lights, 0) / of.length).toFixed(1)} lights a road; dark ${((100 * all.length) / places).toFixed(1)} % of the open ground; over ten seconds from a light ${((100 * all.filter((s) => s > 10).length) / places).toFixed(1)} %; to a light ${at(all, 0.5).toFixed(0)} s, ${at(all, 0.95).toFixed(0)} s, at the longest ${at(all, 1).toFixed(0)} s; the longest straight walk with none ${w.straight.toFixed(0)} s (island ${w.island}, ${w.leg}, ${w.worst})`)
  }
}
