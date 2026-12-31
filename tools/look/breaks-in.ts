// Usage: node tools/look/breaks-in.ts OUT [--seed=5] [--area=0] [--days=14] [--keep=DIR] [--only=worn,trickles,groans,falls,hole,beside,above,climbs,before] [--size=640x360] [--states] [--seconds=N]
// A heavy one breaks in through an iron grate over one of his keepers' tunnels (core/breach/breaksIn.ts), each moment found by letting the night go by from a beginning that is set up: a pen's large one stands on a grate of its ground that has borne nearly all it can, and he is by it in the tunnel.
// worn: a grate that has borne much, from beside it; trickles, groans: under way; falls: as it comes down; hole: after it; beside: from farther along the tunnel; above: from the ground by its rim; climbs: half way up over the earth; before: one broken before the night began.
// Pictures of them, on a page it builds itself; with --states only the nights, to open by `?state=`; `film`: its animal is on its way round to that grate, and he comes along the tunnel toward it. --seconds: so long after it came down for `hole`, `beside` and `above`.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import { IDLE_INPUT, type Actor, type BreachState, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { pickUpMap } from '../../src/core/breach/map.ts'
import { earthUnder, holesIn, rimOf } from '../../src/core/breach/holes.ts'
import { onRound, pensIn } from '../../src/core/breach/roomPlace.ts'
import { BREAKS_IN } from '../../src/core/data/breaksIn.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { add, distance, scale, type Vec2 } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { tickOf } from '../../src/core/ids.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { floorBelow } from '../../src/core/land/place/below.ts'
import { driveBuild, root } from '../drive.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k!, v ?? ''] as const })), out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? '.audit/breaks-in'
const seed = Number(flags.get('seed') ?? 5), days = Number(flags.get('days') ?? 14), n = Number(flags.get('area') ?? 0), only = (flags.get('only') ?? 'worn,trickles,groans,falls,hole,beside,above,climbs,before').split(','), [width, height] = (flags.get('size') ?? '640x360').split('x').map(Number) as [number, number], later = Number(flags.get('seconds') ?? 7)
const keep = flags.get('keep'), kept = keep === undefined ? null : join(keep, `grates-${seed}-${days}.v8`)
const isle: Isle = kept !== null && existsSync(kept) ? (deserialize(readFileSync(kept)) as Isle) : playIsle(seed, landingZoo(seed), 'sensible', days, { keepers: 'tunnel' }).isle
if (kept !== null && !existsSync(kept)) { mkdirSync(keep!, { recursive: true }); writeFileSync(kept, serialize(isle)) }
const j = startJourney(isle), laid = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area: j.areas[n]! } }), { level, breach: b } = laid, dug = level.land!.below!
mkdirSync(out, { recursive: true })
const yawTo = (p: Vec2, q: Vec2): number => Math.atan2(p.x - q.x, p.z - q.z), feet = (p: Vec2): number => floorBelow(dug, p.x, p.z)!
const heavy = pensIn(level).flatMap((x) => { const kind = level.animals.find((a) => a.pen === x.h.pen)?.species, k = x.h.keeps?.over?.[0], g = k === undefined ? undefined : dug.grates.find((q) => distance(q.at, x.h.keeps!.ring[k]!) < 0.1); return g === undefined || kind === undefined || x.h.keeps!.pack !== null || BREAKS_IN.tonnes[kind] < BREAKS_IN.from ? [] : [{ x, g, kind }] })[Number(flags.get('pen') ?? 0)]
if (heavy === undefined) throw new Error(`no pen of area ${n} of island ${seed} has a heavy one whose round goes over a grate`)
const { x: pen, g } = heavy, along: Vec2 = g.northSouth ? { x: 0, z: 1 } : { x: 1, z: 0 }, across: Vec2 = { x: along.z, z: along.x }, earth = earthUnder(dug, g)
/** So far along its tunnel from the grate, to the side that goes on, and on the side of the gap. */
const goes = [1, -1].find((s) => [4, 6].every((m) => { const p = add(g.at, scale(along, s * m)); return floorBelow(dug, p.x, p.z) !== undefined })) ?? 1, gap = earth.wall === null ? 0.4 : -0.5 * Math.sign(earth.wall.x * across.x + earth.wall.z * across.z)
const off = (m: number, aside = gap): Vec2 => add(g.at, add(scale(along, goes * m), scale(across, aside)))
const night = (at: Vec2, on: 'floor' | 'ground', to: Vec2, pitch: number, more: Partial<BreachState> = {}): BreachAct => ({ ...laid, breach: { ...b, opening: null, map: b.map ?? pickUpMap(level, b.tick), phase: 'crossing', armed: true, tick: tickOf(3000), headline: { ...b.headline, phase: 'away' }, ...more, player: { ...b.player, at, feet: on === 'floor' ? feet(at) : groundAt(level, at), yaw: yawTo(at, to), pitch, underground: null, inside: null, sprintLeft: 6 } } })
const borne = (much: number): NonNullable<BreachState['rooms']> => ({ ...b.rooms!, zones: b.rooms!.zones.map((z) => ({ ...z, risen: z.risen.map(() => tickOf(1)) })), grates: [{ cell: g.cell, is: 'bears', borne: much }] })
/** Its animal on the bars, and nothing else about. */
const on = b.actors.map((a): Actor => (a.pack === null && a.pen === pen.h.pen ? { ...a, at: add(g.at, { x: 0.35, z: 0.3 }), feet: g.top, facing: g.northSouth ? 0.35 : 1.9, mode: 'home', timer: 0, penned: 'listens' } : ({ ...a, mode: 'dead', gone: tickOf(1) } as Actor)))
const go = (act: BreachAct, seconds: number, till: (b: BreachState) => boolean = () => false, input: FirstPersonInput = IDLE_INPUT): BreachAct => { for (let t = 0; t < seconds * TICK_HZ && !till(act.breach); t++) { const next = advanceBreach(act, input); if (next.state.act !== 'breach') throw new Error('the night has ended'); act = next.state } return act }
const its = (s: BreachState): string | undefined => s.rooms?.grates?.find((q) => q.cell === g.cell)?.is, turned = (act: BreachAct, at: Vec2, y: number, to: Vec2, pitch: number): BreachAct => ({ ...act, breach: { ...act.breach, player: { ...act.breach.player, at, feet: y, yaw: yawTo(at, to), pitch } } })
const near = off(3.6), start = night(near, 'floor', g.at, 0.16, { rooms: borne(1), actors: on }), gives = go(start, 3, (s) => its(s) === 'gives'), down = go(gives, 6, (s) => its(s) === 'broken')
if (its(down.breach) !== 'broken') throw new Error(`it has not come down: ${its(down.breach)}`)
const after = go(down, later), rim = [...rimOf(level, g)].sort((p, q) => distance(p, add(g.at, scale(along, 9))) - distance(q, add(g.at, scale(along, 9))))[0]!, far = add(rim, scale({ x: rim.x - g.at.x, z: rim.z - g.at.z }, 0.35))
const made: Readonly<Record<string, () => BreachAct>> = {
  worn: () => night(near, 'floor', g.at, 0.1, { rooms: borne(0.6), actors: on.map((a) => ({ ...a, mode: 'dead' as const, gone: tickOf(1) }) as Actor) }),
  trickles: () => go(gives, 1.1), groans: () => go(gives, BREAKS_IN.earth - 0.2), falls: () => go(down, 0.24), hole: () => turned(after, near, feet(near), g.at, 0.12), beside: () => { const p = off(7.5, 0); return floorBelow(dug, p.x, p.z) === undefined ? after : turned(after, p, feet(p), g.at, 0.02) },
  above: () => turned(after, far, groundAt(level, far), g.at, -0.75),
  climbs: () => { const at = earth.foot, up = go(turned(after, at, at.y, earth.at, 0.5), 0.06, undefined, { ...IDLE_INPUT, use: true }); if (up.breach.rooms?.move?.kind !== 'climb') throw new Error('E at the earth does not take him up'); const half = go(up, 0.62), { to } = half.breach.rooms!.move!; return { ...half, breach: { ...half.breach, player: { ...half.breach.player, yaw: yawTo(g.at, to) + 0.5, pitch: 0.02 } } } },
  before: () => night(floorBelow(dug, off(7.5, 0).x, off(7.5, 0).z) === undefined ? near : off(7.5, 0), 'floor', g.at, 0.02, { rooms: { ...b.rooms!, grates: [{ cell: g.cell, is: 'broken', at: tickOf(0) }] } }),
  // Its animal comes round to the grate, which has borne nearly all it can, in a little over three seconds, and he comes along under it.
  film: () => {
    let t = 3000
    while (distance(onRound(pen.h, 0, t).at, g.at) > 0.4) t++
    const from = onRound(pen.h, 0, t - 100).at
    return night(off(-10, 0), 'floor', g.at, 0, { rooms: borne(0.95), tick: tickOf(t - 100), actors: on.map((a) => (a.pack === null && a.pen === pen.h.pen ? { ...a, at: from, feet: groundAt(level, from), facing: yawTo(from, g.at), penned: 'walks' as const } : a)) })
  },
}
const acts = [...only].map((name) => [name, made[name]!()] as const)
for (const [name, act] of acts) if (flags.has('states')) { writeFileSync(join(out, `${name}.json`), JSON.stringify(act)); console.log(`${name}: ${heavy.kind} over ${g.cell}, he ${distance(act.breach.player.at, g.at).toFixed(1)} m from it, ${its(act.breach)}; holes ${holesIn(level, act.breach.rooms).length}`) }
if (!flags.has('states')) await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  await page.setViewportSize({ width, height })
  page.on('pageerror', (err) => console.log(`PAGE ERROR ${err.message}`))
  for (const [name, act] of acts) {
    await writeFile(join(served, `breaks-in-${name}.json`), JSON.stringify(act))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/breaks-in-${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.evaluate(() => { window.__dino!.step(1 / 30); window.__dino!.step(0) })
    await page.waitForTimeout(600)
    await page.evaluate(() => { window.__dino!.step(0) })
    await page.screenshot({ path: join(out, `${name}.png`) })
    console.log(name)
  }
})
