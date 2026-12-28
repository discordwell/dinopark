// Usage: node tools/look/walk-frames.ts OUT --at="SEED/AREA/PLAN/X,Z/X,Z/SECONDS,SECONDS,..[/KEYS];..." [--size=800x500] [--days=16]
// What one sees who walks at something (555, 551): he stands at the first place, in the frame of the area's first house of that PLAN (`world`: in the world's own metres), looks toward the second and walks at it;
// a picture at each of the SECONDS (0: before he sets out). KEYS: `crouch`, `sprint`, `left`, `right`, `stand` (he does not walk), `map` (he holds the map up; `face`: at his face, over where he is), `down20` (his look so many degrees down), joined by +. Every hunter is dead.
// AREA `road-landing`: the road that goes on from the landing. PLAN `gate0`: the places are metres aside of the area's great gate and in from it (less than nothing: outside); `gate1` on a road: that of its first arm, gate0 the one he comes out of.
// PLAN `torn0`, `whole0`: the same by the way out of the area's first pen that lies broken, or stands whole (in from it: into the pen).
// ISLES: a folder islands are kept in, as tools/play/lowThings.ts has them. A sheet of them all: OUT/sheet-N.jpg by whoever has a tool for it.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import type { FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { newArea } from '../../src/core/areas/site.ts'
import { areaOf, type Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
import { pickUpMap } from '../../src/core/breach/map.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { floorAt, groundAt, worldOf } from '../../src/core/ground/world.ts'
import { tickOf } from '../../src/core/ids.ts'
import type { Journey } from '../../src/contract/journey.ts'
import type { BreachLevel } from '../../src/contract/level.ts'
import { add, forward, right, scale, type Vec2 } from '../../src/core/geom/vec2.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { placed } from '../../src/level/built.ts'
import { driveBuild, root } from '../drive.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'walk-frames'), served = join(root, 'dist', 'look-states'), days = Number(flags.get('days') ?? '16')

function isleOf(seed: number): Isle {
  const dir = process.env.ISLES, file = `${dir}/${seed}-${days}.v8`
  if (dir && existsSync(file)) return deserialize(readFileSync(file)) as Isle
  const { isle } = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' })
  if (dir) { mkdirSync(dir, { recursive: true }); writeFileSync(`${file}.${process.pid}`, serialize(isle)); renameSync(`${file}.${process.pid}`, file) }
  return isle
}

/** The way out of the Nth pen that lies broken, up its first slope, or of the Nth that stands whole, by its keepers' gate: its middle, and the way in from there. */
function wayOut(level: BreachLevel, torn: boolean, nth: number): { readonly at: Vec2; readonly yaw: number } {
  const land = level.land!, hatches = level.rooms!.flatMap((r) => r.hatches).filter((h) => h.stall === undefined), pits = land.pits.filter((p) => p.pen !== undefined && p.y < 0 && land.outs?.some((o) => o.pen === p.pen) === true && (hatches.find((h) => h.pen === p.pen)?.fence !== 'whole') === torn)
  const pit = pits[nth]
  if (pit === undefined) throw new Error(`only ${pits.length} such pens there`)
  const r = land.ramps.find((q) => q.pit === pit.id), g = hatches.find((h) => h.pen === pit.pen)?.gate
  const [at, to] = torn ? [{ x: r!.head[0], z: r!.head[1] }, { x: r!.foot[0], z: r!.foot[1] }] : [g!.at, g!.inside]
  return { at, yaw: Math.atan2(-(to.x - at.x), -(to.z - at.z)) }
}

interface Walk { readonly face: readonly [number, number] | null; readonly act: BreachAct; readonly hold: Partial<FirstPersonInput>; readonly seconds: readonly number[] }
function walkOf(spec: string): Walk {
  const [seed, named, plan, from, to, when, keys = ''] = spec.split('/') as [string, string, string, string, string, string, string?], road = named.startsWith('road-'), area = named.replace('road-', '')
  const owned = isleOf(Number(seed)), own = startJourney(owned), there = own.areas.includes(area as never)
  const isle = there || areaOf(owned, area as HeartId) !== undefined ? owned : { ...owned, areas: [...owned.areas, newArea(Number(seed), area as HeartId, 0)] }
  const j = there ? own : { ...own, areas: [own.areas[0]!, area as HeartId] }, k = j.areas.indexOf(area as never)
  const on: Journey = { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area: j.areas[k]! } }
  const act = layLeg(isle, road ? legAfter(isle, { ...on, done: j.areas.slice(0, k + 1) }, 'road') : on), { level, breach: b } = act
  const gate = /^gate\d$/.test(plan) ? (level.road?.ends[Number(plan.slice(4))] ?? level.way!.town.gate) : /^(torn|whole)\d$/.test(plan) ? wayOut(level, plan.startsWith('torn'), Number(plan.slice(-1))) : null
  const house = plan === 'world' || gate !== null ? null : level.houses?.houses.find((h) => h.plan === plan)
  if (house === undefined) throw new Error(`${spec}: no ${plan} there, but ${level.houses?.houses.map((h) => h.plan).join(', ')}`)
  const at = (p: string): { x: number; z: number } => { const [x, z] = p.split(',').map(Number) as [number, number]; return gate !== null ? add(gate.at, add(scale(right(gate.yaw), x), scale(forward(gate.yaw), z))) : house === null ? { x, z } : placed(house, { x, z }) }
  const p = at(from), q = at(to), ks = keys.split('+'), down = Number(ks.find((x) => x.startsWith('down'))?.slice(4) ?? 0), feet = house === null ? groundAt(level, p) : floorAt(worldOf(level), p, Number(from.split(',')[2] ?? 1))
  const player = { ...b.player, at: p, feet, yaw: Math.atan2(-(q.x - p.x), -(q.z - p.z)), pitch: (-down * Math.PI) / 180, underground: null, inside: null, sprintLeft: 6 }
  return {
    face: ks.includes('face') ? [p.x / 24, p.z / 24] : null,
    act: { ...act, breach: { ...b, actors: b.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const, at: { x: -400, z: -400 } })), opening: null, map: b.map ?? pickUpMap(level, b.tick), phase: 'crossing', armed: true, tick: tickOf(TICK_HZ * 20), player } } as BreachAct,
    hold: { ...(ks.includes('stand') ? {} : { moveZ: 1 }), ...(ks.includes('crouch') ? { crouch: true } : {}), ...(ks.includes('sprint') ? { sprint: true } : {}), ...(ks.includes('map') ? { map: true } : {}), ...(ks.includes('left') ? { moveX: -1 } : ks.includes('right') ? { moveX: 1 } : {}) },
    seconds: when.split(',').map(Number),
  }
}

const specs = flags.get('at')!.split(';').filter(Boolean), [width, height] = (flags.get('size') ?? '800x500').split('x').map(Number) as [number, number]
const walks = specs.map((s) => { try { return walkOf(s) } catch (e) { console.log(String(e)); return null } })
await mkdir(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width, height })
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  await mkdir(served, { recursive: true })
  for (const [i, w] of walks.entries()) {
    if (w === null) continue
    await writeFile(join(served, `walk-${i}.json`), JSON.stringify(w.act))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/walk-${i}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.evaluate(() => { window.__dino!.step(1 / 30); window.__dino!.step(0) })
    await page.waitForTimeout(1500)
    // The sheet is printed between frames.
    if (w.hold.map === true) for (let k = 0; k < 600 && !(await page.evaluate(() => '__paperLook' in window)); k++) { await page.evaluate(() => window.__dino!.step(0)); await page.waitForTimeout(500) }
    // His eyes and the page's have settled before he sets out.
    await page.evaluate((h) => { window.__dino!.act({ hold: h }); for (let k = 0; k < 20; k++) window.__dino!.step(1 / 30) }, { ...w.hold, moveZ: 0, moveX: 0, sprint: false })
    let gone = 0
    for (const s of w.seconds) {
      const ticks = Math.round((s - gone) * TICK_HZ)
      gone = s
      const said = await page.evaluate(([h, n, f]) => {
        window.__dino!.act({ hold: h as object })
        for (let k = 0; k < (n as number); k++) window.__dino!.step(1 / 30)
        if (f !== null) { (window as unknown as { __paperLook(c: unknown): void }).__paperLook({ x: (f as readonly number[])[0], y: (f as readonly number[])[1], lean: 1 }); for (let k = 0; k < 8; k++) window.__dino!.step(1 / 30) }
        window.__dino!.step(0)
        const g = window.__dino!.state().game
        return g.act === 'breach' ? `at ${g.breach.player.at.x.toFixed(2)}, ${g.breach.player.at.z.toFixed(2)}, feet ${(g.breach.player.feet ?? 0).toFixed(2)}, ${g.breach.player.stance}, stopped ${(g.breach.player.stoppedMetres ?? 0).toFixed(2)}` : g.act
      }, [w.hold, ticks, w.face] as const)
      console.log(`${i} ${specs[i]} ${s}: ${said}`)
      await page.screenshot({ path: join(out, `${String(i).padStart(2, '0')}-${s.toFixed(2)}.jpg`), type: 'jpeg', quality: 85, timeout: 300_000 })
    }
  }
})
