/**
 * The openings in the houses' walls that begin over a man's knee: windows without glass, a kitchen's hatch, a half door (555; day-6, 2026-12-27: "a wide open doorway that lets nobody through",
 * twelve knocks at a sill he did not see). For each plan, each such opening that stands open: how wide, its sill and head over the floor on either side, and what stands against it.
 *
 *   node tools/play/sills.ts [--all (with those filled by glass, bars or a door)]
 *   node tools/play/sills.ts --islands=1001-1006 [--areas=landing]
 *     in the areas of those islands' nights, as they are laid: each sill he gets over (src/core/ground/sills.ts), walked at from both sides; a line for one that lets him out where nobody gets otherwise,
 *     and from where neither the ground nor the same sill leads back; and one for a side from which he is held. ISLES: a folder islands are kept in.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { deserialize, serialize } from 'node:v8'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { Part } from '../../src/contract/houses.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { leansOn } from '../../src/core/breach/leansOn.ts'
import { movePlayer, stoppedShort } from '../../src/core/breach/player.ts'
import { walksOf } from '../../src/core/breach/wayThrough.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { HEIGHTS } from '../../src/core/data/ground.ts'
import { PLANS } from '../../src/core/data/houses/plans.ts'
import { TICK_HZ, TICK_SECONDS } from '../../src/core/data/scale.ts'
import { shapeBounds } from '../../src/core/geom/shapes.ts'
import type { Spot, Vec2 } from '../../src/core/geom/vec2.ts'
import { sillsOf } from '../../src/core/ground/sills.ts'
import { openNear } from '../../src/core/ground/ways.ts'
import { feetOf, fitsAt, floorAt, worldOf } from '../../src/core/ground/world.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { seedsOf } from './one-night.ts'

const said = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or

function plans(): void {
  const all = process.argv.includes('--all')
  const floor = (parts: readonly Part[], x: number, z: number, under: number): number => Math.max(0, ...parts.flatMap((p) => (p.k === 'slab' && p.walk && x >= p.min.x && x <= p.max.x && z >= p.min.z && z <= p.max.z && p.top <= under ? [p.top] : [])))
  let n = 0
  for (const [name, { parts }] of Object.entries(PLANS)) for (const [i, w] of parts.entries()) {
    if (w.k !== 'wall') continue
    const long = Math.hypot(w.b.x - w.a.x, w.b.z - w.a.z), u = { x: (w.b.x - w.a.x) / long, z: (w.b.z - w.a.z) / long }
    for (const o of w.open ?? []) {
      if (o.from <= HEIGHTS.step || (!all && o.fill !== 'open' && o.fill !== 'broken')) continue
      const at = { x: w.a.x + u.x * o.at, z: w.a.z + u.z * o.at }, sill = w.from + o.from, off = w.thick / 2 + 0.5
      const floors = [1, -1].map((s) => floor(parts, at.x - u.z * off * s, at.z + u.x * off * s, sill + 0.01))
      const by = parts.flatMap((p) => (p.k === 'box' && p.min.x < at.x + Math.abs(u.x) * (o.width / 2) + 0.8 && p.max.x > at.x - Math.abs(u.x) * (o.width / 2) - 0.8 && p.min.z < at.z + Math.abs(u.z) * (o.width / 2) + 0.8 && p.max.z > at.z - Math.abs(u.z) * (o.width / 2) - 0.8 && p.from < sill + 1 && p.to > w.from ? [`${p.skin} ${p.to}`] : []))
      n++
      console.log(`${name} #${i} ${w.skin} (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) ${o.fill} ${o.width} wide, sill ${floors.map((f) => (sill - f).toFixed(2)).join('/')}, room ${(o.to - o.from).toFixed(2)}, floors ${floors.join('/')}, thick ${w.thick}${by.length > 0 ? `; by it ${by.join(', ')}` : ''}`)
    }
  }
  console.log(`${n} openings`)
}

function isleOf(seed: number, day: number): Isle {
  const dir = process.env.ISLES, file = `${dir}/${seed}-${day}.v8`
  if (dir && existsSync(file)) return deserialize(readFileSync(file)) as Isle
  const { isle } = playIsle(seed, landingZoo(seed), 'sensible', day, { desk: 'good' })
  if (dir) { mkdirSync(dir, { recursive: true }); writeFileSync(`${file}.${process.pid}`, serialize(isle)); renameSync(`${file}.${process.pid}`, file) }
  return isle
}

/** He walks at `to` for so long: where he stands then, and whether his hand lay on something for a second. */
function goes({ level, breach }: BreachAct, from: Spot, to: Vec2, seconds: number): { readonly at: Spot; readonly hand: boolean } {
  let p: typeof breach.player = { ...breach.player, at: { x: from.x, z: from.z }, feet: from.y, yaw: Math.atan2(-(to.x - from.x), -(to.z - from.z)), pitch: 0, underground: null, inside: null, stance: 'walk' }, hand = 0
  for (let t = 0; t < seconds * TICK_HZ && Math.hypot(p.at.x - to.x, p.at.z - to.z) > 0.2; t++) {
    const given = { ...IDLE_INPUT, moveZ: 1 }, next = movePlayer(level, p, given, TICK_SECONDS).player, stop = stoppedShort(level, p, next, given, TICK_SECONDS), { stoppedMetres: _s, ...rest } = next
    p = { ...rest, ...(stop.stoppedMetres === undefined ? {} : { stoppedMetres: stop.stoppedMetres }) } as typeof p
    if (leansOn(level, p) !== null) hand++
  }
  return { at: { ...p.at, y: feetOf(level, p) }, hand: hand > TICK_HZ }
}

function islands(): void {
  const total = { sills: 0, over: 0, seen: 0, held: 0, traps: 0 }, only = said('areas', '').split(',').filter(Boolean)
  for (const seed of seedsOf(said('islands', '1001')).filter((n) => n !== undefined)) {
    const isle = isleOf(seed, 20), j = startJourney(isle)
    for (const [k, area] of j.areas.entries()) {
      if (only.length > 0 && !only.includes(area)) continue
      const act = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } }), { level } = act, w = worldOf(level), { seen, back } = walksOf(level), sills = [...sillsOf(w).keys()]
      total.sills += sills.length
      for (const c of sills) {
        const { min, max } = shapeBounds(c.shape), alongX = max.x - min.x > max.z - min.z, long = alongX ? max.x - min.x : max.z - min.z, half = (alongX ? max.z - min.z : max.x - min.x) / 2, top = c.band!.to
        for (const share of long > 2 ? [0.25, 0.75] : [0.5]) for (const s of [1, -1]) {
          const mid = alongX ? { x: min.x + long * share, z: (min.z + max.z) / 2 } : { x: (min.x + max.x) / 2, z: min.z + long * share }
          const by = (off: number): Vec2 => (alongX ? { x: mid.x, z: mid.z + off * s } : { x: mid.x + off * s, z: mid.z })
          const from = by(half + 0.9), y = floorAt(w, from, top), start = { ...from, y }
          if (top - y > HEIGHTS.past.over || top - y <= HEIGHTS.step || !fitsAt(w, from, y, PLAYER.radius, HEIGHTS.you.stand) || openNear(level, 'person', start, 1, seen) === null) continue
          const went = goes(act, start, by(-half - 0.9), 6), beyond = alongX ? (mid.z - went.at.z) * s : (mid.x - went.at.x) * s, name = `${seed} ${area} ${c.id} at ${mid.x.toFixed(1)}, ${mid.z.toFixed(1)}`
          if (beyond < half + 0.3) { if (went.hand) total.seen++; else { total.held++; console.log(`HELD ${name}, from ${s}: ${beyond.toFixed(2)}, feet ${went.at.y.toFixed(2)}`) } continue }
          total.over++
          // Beyond it: ground one gets to anyway and off again, or he climbs back the way he came.
          const near = openNear(level, 'person', went.at, 1.5), home = near !== null && openNear(level, 'person', went.at, 1.5, back) !== null, again = goes(act, went.at, from, 8), returns = Math.hypot(again.at.x - from.x, again.at.z - from.z) < 0.6
          if (!home && !returns) { total.traps++; console.log(`TRAP ${name}, from ${s}: to ${went.at.x.toFixed(1)}, ${went.at.z.toFixed(1)}, feet ${went.at.y.toFixed(2)}, ${near === null ? 'no net there' : openNear(level, 'person', went.at, 1.5, seen) === null ? 'reached no other way' : 'no way back'}`) }
        }
      }
    }
    console.log(`${seed}: ${JSON.stringify(total)}`)
  }
}

if (said('islands', '') === '') plans()
else islands()
