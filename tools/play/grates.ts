// How often something goes over an iron grate where he can see it or hear it: he is in a tunnel by a grate of each area of his night, for so many seconds, on many islands.
//
//   node tools/play/grates.ts [--islands=1-15] [--seconds=170] [--days=14] [--jobs=4] [--stands=1] [--ways=walks,stands,lit,paces] [--keep=DIR]
//
// Four ways of being there. `walks`: through his tunnels from grate to grate, upright, with a stop of eight seconds beside each. `stands`: 2.5 m along the tunnel from one, `--stands` grates an area, each in another pen where there are so many. `lit`: the same, but under it, where its light falls. `paces`: to and fro by
// that one, upright, and so heard up there. A row an island and way: how often a pair, a pen's large one and the large one that goes about went over a grate he was by (within `NEAR`), and over any at all; and how often one growled down at him, and something heavy broke in by him (breach/breaksIn.ts). An island is `yes` where something went over his at least once. --keep: a folder the islands are kept in, for playing one to its last
// day takes a while. An area is laid once for all of them, and `--jobs` areas go side by side, each about a gigabyte: 15 islands take some two minutes with 4.
import { fork } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import { IDLE_INPUT, type Actor } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { LandGrate } from '../../src/contract/land.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { pickUpMap } from '../../src/core/breach/map.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { LAND_LOOK } from '../../src/core/data/land.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { tickOf } from '../../src/core/ids.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { floorBelow, halfOfGrate } from '../../src/core/land/place/below.ts'
import { onwardInTunnel, tunnelMetres } from '../../src/core/ground/tunnelNet.ts'
import { seedsOf } from './one-night.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k!, v ?? ''] as const }))
const number = (k: string, or: number): number => Number(flags.get(k) ?? or), seconds = number('seconds', 170), days = number('days', 14)
/** So near him a grate is his: its light is before him, and what goes over it is heard as it is. */
const NEAR = 12
/** From its middle he stands so far along the tunnel, and paces so far to either side of that. */
const BESIDE = 2.5, PACES = 2

const WAYS = ['walks', 'stands', 'lit', 'paces'] as const
type Way = (typeof WAYS)[number]
const ASKED = WAYS.filter((w) => (flags.get('ways') ?? 'walks,stands,lit,paces').split(',').includes(w))
interface Row { readonly seed: number; readonly way: Way; readonly stands: number; readonly his: Readonly<Record<string, number>>; readonly any: Readonly<Record<string, number>>; readonly growls: number; readonly hurts: number; /** Grates that gave under something heavy, that it came through, and came down on him by. */ readonly gave: number; readonly broke: number; readonly onHim: number }

function isleOf(seed: number): Isle {
  const dir = flags.get('keep'), file = dir === undefined ? null : join(dir, `grates-${seed}-${days}.v8`)
  if (file !== null && existsSync(file)) return deserialize(readFileSync(file)) as Isle
  const { isle } = playIsle(seed, landingZoo(seed), 'sensible', days, { keepers: 'tunnel' })
  if (file !== null) { mkdirSync(dir!, { recursive: true }); writeFileSync(file, serialize(isle)) }
  return isle
}

/** A place beside a grate, along its tunnel. */
function beside({ level }: BreachAct, g: LandGrate, by = BESIDE): { readonly at: Vec2; readonly feet: number; readonly yaw: number } | null {
  for (const s of [by, -by]) {
    const at = g.northSouth ? { x: g.at.x, z: g.at.z + s } : { x: g.at.x + s, z: g.at.z }, feet = floorBelow(level.land!.below, at.x, at.z)
    if (feet !== undefined) return { at, feet, yaw: Math.atan2(at.x - g.at.x, at.z - g.at.z) }
  }
  return null
}
const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const over = (a: { readonly at: Vec2 }, g: LandGrate): boolean => { const h = halfOfGrate(g); return Math.abs(a.at.x - g.at.x) <= h.x && Math.abs(a.at.z - g.at.z) <= h.z }

/** One area of an island's night, both ways. */
function areaOf(seed: number, n: number): Row[] {
  const isle = isleOf(seed), j = startJourney(isle), area = j.areas[n]
  if (area === undefined) return []
  const laid = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area } }), { level, breach: b } = laid, dug = level.land?.below
  if (dug === undefined) return []
  const penOf = (g: LandGrate): number | null => level.animals.find((a) => a.cells.some((c) => c === g.cell))?.pen ?? null, seen = new Set<number | null>()
  const stands = dug.grates.flatMap((g) => { const s = beside(laid, g), pen = penOf(g); if (s === null || seen.has(pen)) return []; seen.add(pen); return [{ g, s }] }).slice(0, number('stands', 1)), at = stands.map((x) => x.s), [lx, , lz] = LAND_LOOK.grate.to
  /** Under them, where their light falls: two metres down from the bars, as it leans. */
  const lit = stands.map(({ g, s }) => { const p = { x: g.at.x - lx * 2, z: g.at.z - lz * 2 }; return { ...s, at: p, feet: floorBelow(dug, p.x, p.z) ?? s.feet } })
  /** From the first by the nearest he has not been at, and round again. */
  const tour: Vec2[] = at.slice(0, 1).map((s) => s.at), left = dug.grates.flatMap((g) => { const s = beside(laid, g); return s === null || (at[0] !== undefined && distance(s.at, at[0].at) < 0.1) ? [] : [s.at] })
  while (tour.length > 0 && left.length > 0) { const from = tour.at(-1)!, far = left.map((p) => tunnelMetres(level, from, p)), k = far.indexOf(Math.min(...far)); if (far[k] === Infinity) break; tour.push(...left.splice(k, 1)) }
  return ASKED.map((way): Row => {
    const his: Record<string, number> = {}, any: Record<string, number> = {}
    let hurts = 0, growls = 0, gave = 0, broke = 0, onHim = 0
    for (const s of way === 'walks' ? at.slice(0, 1) : way === 'lit' ? lit : at) {
      let goal = 0, stops = 0
      let act: BreachAct = { ...laid, breach: { ...b, opening: null, map: b.map ?? pickUpMap(level, b.tick), phase: 'crossing', armed: true, tick: tickOf(Math.max(b.tick, 60 * TICK_HZ)), player: { ...b.player, at: s.at, feet: s.feet, yaw: s.yaw, pitch: 0, underground: null, inside: null, sprintLeft: 6 } } }
      const on = new Set<string>(), leg = Math.round((PACES * 2 * TICK_HZ) / 1.6)
      for (let t = 0; t < seconds * TICK_HZ; t++) {
        const you = act.breach.player
        if (way === 'walks' && stops === 0 && distance(you.at, tour[goal]!) < 1) { stops = 8 * TICK_HZ; goal = (goal + 1) % tour.length }
        const to = way === 'walks' && --stops <= 0 && tour.length > 1 ? onwardInTunnel(level, you.at, tour[goal]!, 1.5) : null
        stops = Math.max(0, stops)
        const next = advanceBreach(act, way === 'paces' ? { ...IDLE_INPUT, moveZ: 1, yawDelta: t % leg === 0 && t > 0 ? Math.PI : 0 } : to === null ? IDLE_INPUT : { ...IDLE_INPUT, moveZ: 1, yawDelta: turn(Math.atan2(you.at.x - to.x, you.at.z - to.z) - you.yaw) })
        if (!next.ok || next.state.act !== 'breach') break
        act = next.state
        growls += next.events.filter((e) => (e.kind as string) === 'growlsDown').length
        for (const e of next.events) if (e.kind === 'grateGives') gave++; else if (e.kind === 'breaksIn') { broke++; if (e.him) onHim++ }
        const h = act.breach.headline, bodies: { readonly key: string; readonly who: string; readonly at: Vec2; readonly feet: number }[] = [
          ...act.breach.actors.filter((a) => a.mode !== 'dead').map((a: Actor) => ({ key: `a${a.id}`, who: a.pack !== null ? 'pair' : 'pen', at: a.at, feet: a.feet ?? groundAt(level, a.at) })),
          ...(level.bigOne === undefined ? [] : [{ key: 'big', who: 'big', at: h.at, feet: h.feet ?? groundAt(level, h.at) }]),
        ]
        for (const x of bodies) for (const q of dug.grates) {
          const key = `${x.key}:${q.cell}`, now = over(x, q) && Math.abs(x.feet - q.top) < 0.6
          if (now && !on.has(key)) { any[x.who] = (any[x.who] ?? 0) + 1; if (distance(q.at, act.breach.player.at) <= NEAR) his[x.who] = (his[x.who] ?? 0) + 1 }
          if (now) on.add(key); else on.delete(key)
        }
      }
      hurts += act.breach.hits.filter((x) => x.takenBy === 'player' && (x.tick as number) >= 60 * TICK_HZ).length
    }
    return { seed, way, stands: way === 'walks' ? tour.length : at.length, his, any, growls, hurts, gave, broke, onHim }
  })
}

type Unit = readonly [seed: number, area: number | null]
if (process.send !== undefined) {
  // One of the workers: an island played and kept, or an area of it.
  process.on('message', ([seed, area]: Unit) => { let rows: Row[] = [], failed: string | undefined; try { if (area === null) isleOf(seed); else rows = areaOf(seed, area) } catch (e) { failed = String(e) } process.send!({ rows, failed }) })
} else {
  const seeds = seedsOf(flags.get('islands') ?? '1-15').filter((s): s is number => s !== undefined), rows: Row[] = [], hands = Array.from({ length: number('jobs', 4) }, () => fork(import.meta.filename, process.argv.slice(2)))
  const all = async (units: readonly Unit[]): Promise<void> => {
    const todo = [...units]
    await Promise.all(hands.map(async (h) => {
      for (let u = todo.shift(); u !== undefined; u = todo.shift()) {
        const got = await new Promise<{ rows: Row[]; failed?: string }>((done) => { h.once('message', (m) => done(m as { rows: Row[] })); h.send(u!) })
        if (got.failed !== undefined) console.log(`island ${u[0]}, area ${u[1]}: ${got.failed}`)
        rows.push(...got.rows)
      }
    }))
  }
  // Each played once first, where they are kept: its areas go to whoever is free.
  if (flags.has('keep')) await all(seeds.map((s) => [s, null]))
  await all(seeds.flatMap((s) => [0, 1, 2, 3, 4, 5].map((n): Unit => [s, n])))
  for (const h of hands) h.kill()
  const sum = (of: readonly Readonly<Record<string, number>>[]): Record<string, number> => of.reduce<Record<string, number>>((t, r) => { for (const [k, v] of Object.entries(r)) t[k] = (t[k] ?? 0) + v; return t }, {})
  const told = (of: Readonly<Record<string, number>>): string => ['pair', 'pen', 'big'].map((k) => String(of[k] ?? 0).padStart(5)).join('')
  for (const way of ASKED) {
    const isles = seeds.map((seed) => { const its = rows.filter((r) => r.seed === seed && r.way === way); return { seed, stands: its.reduce((t, r) => t + r.stands, 0), his: sum(its.map((r) => r.his)), any: sum(its.map((r) => r.any)), growls: its.reduce((t, r) => t + r.growls, 0), hurts: its.reduce((t, r) => t + r.hurts, 0), broke: its.reduce((t, r) => t + r.broke, 0), gave: its.reduce((t, r) => t + r.gave, 0), onHim: its.reduce((t, r) => t + r.onHim, 0) } })
    const on = (k?: string): number => isles.filter((r) => (k === undefined ? Object.keys(r.his).length > 0 : (r.his[k] ?? 0) > 0)).length
    console.log(`\nhe ${way}\nisland stands   his: pair  pen  big    any: pair  pen  big   growls  hurts  broken in`)
    for (const r of isles) console.log(`${String(r.seed).padStart(6)} ${String(r.stands).padStart(6)}        ${told(r.his)}         ${told(r.any)}   ${String(r.growls).padStart(6)}  ${String(r.hurts).padStart(5)}  ${String(r.broke).padStart(9)}  ${Object.keys(r.his).length > 0 ? 'yes' : 'no'}`)
    console.log(`he ${way}: something over a grate he was by on ${on()} of ${isles.length} islands; a pair on ${on('pair')}, a pen's large one on ${on('pen')}, the large one that goes about on ${on('big')}; one growled down at him on ${isles.filter((r) => r.growls > 0).length}, ${isles.reduce((t, r) => t + r.growls, 0)} times; something broke in by him on ${isles.filter((r) => r.broke > 0).length}, ${isles.reduce((t, r) => t + r.broke, 0)} times (${isles.reduce((t, r) => t + r.gave, 0)} gave), ${isles.reduce((t, r) => t + r.onHim, 0)} of them on him`)
  }
}
