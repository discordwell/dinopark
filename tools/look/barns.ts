// Usage: node tools/look/barns.ts OUT [--seeds=5,1002,1003] [--days=20] [--size=800x500] [--eyes="barnA/40,21/3,21;.."] [--pictures (each measured one too)]
// 590 (playtest day-6, 2026-12-27: the stables' barns "dark as a sack"): how much brighter than the wall two metres from it the edge of each of a barn's doors is, in the finished picture, from five, nine and fourteen metres inside,
// wherever both are in sight; on each of those islands, at a second at which the lamps that come and go are out. A line a door and a last one of all; and pictures of the --eyes, PLAN/FROM/TO in the plan's own metres.
// Before and after: run it on two commits. ISLES: a folder islands are kept in (walk-frames.ts).
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import type { BreachAct } from '../../src/contract/game.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { newArea } from '../../src/core/areas/site.ts'
import { areaOf, type Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { NIGHT_PRINT } from '../../src/core/data/look.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { clear } from '../../src/core/ground/sight.ts'
import { fitsAt, worldOf } from '../../src/core/ground/world.ts'
import { tickOf } from '../../src/core/ids.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { placed } from '../../src/level/built.ts'
import { driveBuild, root } from '../drive.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'barns'), served = join(root, 'dist', 'look-states'), days = Number(flags.get('days') ?? '20')
const [width, height] = (flags.get('size') ?? '800x500').split('x').map(Number) as [number, number]

/** Each barn's doors in its own frame: the middle, how wide, and the way in. */
const DOORS: Readonly<Record<string, readonly { readonly name: string; readonly at: readonly [number, number]; readonly width: number; readonly into: readonly [number, number] }[]>> = {
  barnA: [{ name: 'west', at: [3, 21], width: 4, into: [1, 0] }, { name: 'east', at: [69, 21], width: 4, into: [-1, 0] }, { name: 'north', at: [38, 6], width: 1.6, into: [0, 1] }, { name: 'yard', at: [36, 36], width: 5, into: [0, -1] }],
  barnB: [{ name: 'west', at: [3, 21], width: 4, into: [1, 0] }, { name: 'east', at: [69, 31], width: 3, into: [-1, 0] }, { name: 'yard', at: [36, 36], width: 5, into: [0, -1] }, { name: 'north', at: [33, 6], width: 1.6, into: [0, 1] }],
}

function isleOf(seed: number): Isle {
  const dir = process.env.ISLES, file = `${dir}/${seed}-${days}.v8`
  if (dir && existsSync(file)) return deserialize(readFileSync(file)) as Isle
  const { isle } = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' })
  if (dir) { mkdirSync(dir, { recursive: true }); writeFileSync(`${file}.${process.pid}`, serialize(isle)); renameSync(`${file}.${process.pid}`, file) }
  return isle
}
/** The stables of that island, everybody dead, twenty seconds into them. */
function stablesOf(seed: number): BreachAct {
  const owned = isleOf(seed), own = startJourney(owned), there = own.areas.includes('stables')
  const isle = there || areaOf(owned, 'stables') !== undefined ? owned : { ...owned, areas: [...owned.areas, newArea(seed, 'stables', 0)] }
  const j = there ? own : { ...own, areas: [own.areas[0]!, 'stables' as const] }, k = j.areas.indexOf('stables')
  const act = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area: 'stables' } }), b = act.breach
  return { ...act, breach: { ...b, actors: b.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const, at: { x: -400, z: -400 } })), opening: null, phase: 'crossing', armed: true, tick: tickOf(TICK_HZ * 20), player: { ...b.player, underground: null, inside: null } } } as BreachAct
}

interface Eye { readonly x: number; readonly y: number; readonly z: number; readonly yaw: number; readonly pitch: number }
interface Asked { readonly name: string; readonly door: string; readonly eye: Eye; readonly edge: readonly { readonly x: number; readonly y: number; readonly z: number }[]; readonly wall: readonly { readonly x: number; readonly y: number; readonly z: number }[] }
/** Where in the picture a place of the world is, pixels. */
function onScreen(eye: Eye, p: { readonly x: number; readonly y: number; readonly z: number }): readonly [number, number] {
  const [dx, dy, dz] = [p.x - eye.x, p.y - eye.y, p.z - eye.z], ahead = -Math.sin(eye.yaw) * dx - Math.cos(eye.yaw) * dz, right = Math.cos(eye.yaw) * dx - Math.sin(eye.yaw) * dz
  const [c, s] = [Math.cos(eye.pitch), Math.sin(eye.pitch)], far = ahead * c + dy * s, up = dy * c - ahead * s, f = height / 2 / Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360)
  return [width / 2 + (right / far) * f, height / 2 - (up / far) * f]
}
function askedOf({ level }: BreachAct): Asked[] {
  const w = worldOf(level), asked: Asked[] = []
  for (const [plan, doors] of Object.entries(DOORS)) {
    const h = level.houses?.houses.find((q) => q.plan === plan)
    if (h === undefined) continue
    for (const d of doors) for (const far of [5, 9, 14]) for (const aside of [0, 2.2, -2.2]) for (const s of [1, -1]) {
      const along: readonly [number, number] = [d.into[1], -d.into[0]], on = (metres: number, side: number) => placed(h, { x: d.at[0] + d.into[0] * metres + along[0] * side, z: d.at[1] + d.into[1] * metres + along[1] * side })
      const from = on(far, aside), edge = on(0.16, s * (d.width / 2 + 0.07)), wall = on(0.16, s * (d.width / 2 + 2)), y = 1.65
      if (!fitsAt(w, from, 0, 0.35, 1.72)) continue
      const heights = [1.3, 1.5, 1.7, 1.9, 2.1], see = (p: { x: number; z: number }): boolean => heights.every((q) => clear(level, { ...from, y }, { ...p, y: q }))
      if (!see(on(0.3, s * (d.width / 2 + 0.07))) || !see(on(0.3, s * (d.width / 2 + 2)))) continue
      const to = on(0, s * (d.width / 2 + 0.8))
      asked.push({ name: `${plan}-${d.name}-${far}-${aside}-${s}`, door: `${plan} ${d.name}`, eye: { ...from, y, yaw: Math.atan2(-(to.x - from.x), -(to.z - from.z)), pitch: 0 }, edge: heights.map((q) => ({ ...edge, y: q })), wall: heights.map((q) => ({ ...wall, y: q })) })
    }
  }
  return asked
}

const seeds = (flags.get('seeds') ?? '5,1002,1003').split(',').map(Number), all = new Map<string, { edge: number; wall: number }[]>()
await mkdir(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width, height })
  await page.addInitScript(() => { Object.assign(window, { __fpNoHeld: true }) })
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  await mkdir(served, { recursive: true })
  for (const seed of seeds) {
    const act = stablesOf(seed), asked = askedOf(act)
    await writeFile(join(served, `barns-${seed}.json`), JSON.stringify(act))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/barns-${seed}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    const looks = async (eye: Eye): Promise<Buffer> => {
      await page.evaluate((e) => { (window as unknown as { __fpEye?: unknown }).__fpEye = e; window.__dino!.step(0); window.__dino!.step(0) }, eye)
      return page.screenshot({ type: 'png', timeout: 300_000 })
    }
    await looks(asked[0]!.eye)
    await page.waitForTimeout(1500)
    for (const a of asked) {
      const png = await looks(a.eye), at = [a.edge, a.wall].map((ps) => ps.map((p) => onScreen(a.eye, p)))
      const [edge, wall] = await page.evaluate(async ([b64, places]) => {
        const img = await createImageBitmap(new Blob([Uint8Array.from(atob(b64 as string), (c) => c.charCodeAt(0))], { type: 'image/png' })), c = new OffscreenCanvas(img.width, img.height).getContext('2d')!
        c.drawImage(img, 0, 0)
        return (places as (readonly [number, number])[][]).map((ps) => {
          let [sum, n] = [0, 0]
          for (const [x, y] of ps) { const d = c.getImageData(Math.round(x) - 2, Math.round(y) - 2, 5, 5).data; for (let i = 0; i < d.length; i += 4) { sum += 0.2126 * d[i]! + 0.7152 * d[i + 1]! + 0.0722 * d[i + 2]!; n++ } }
          return sum / n
        })
      }, [png.toString('base64'), at] as const) as [number, number]
      all.set(a.door, [...(all.get(a.door) ?? []), { edge, wall }])
      if (flags.has('pictures')) await writeFile(join(out, `${seed}-${a.name}.png`), png)
    }
    for (const [i, spec] of (flags.get('eyes') ?? '').split(';').filter(Boolean).entries()) {
      const [plan, from, to] = spec.split('/') as [string, string, string], h = act.level.houses?.houses.find((q) => q.plan === plan)
      if (h === undefined) continue
      const [p, q] = [from, to].map((t) => { const [x, z] = t.split(',').map(Number) as [number, number]; return placed(h, { x, z }) }) as [{ x: number; z: number }, { x: number; z: number }]
      await writeFile(join(out, `${seed}-eye${i}.png`), await looks({ ...p, y: 1.65, yaw: Math.atan2(-(q.x - p.x), -(q.z - p.z)), pitch: -0.03 }))
    }
  }
})
const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!
for (const [door, rows] of [...all, ['ALL', [...all.values()].flat()] as const]) console.log(`${door}: ${rows.length} looks; the edge ${median(rows.map((r) => r.edge)).toFixed(1)} of 255, the wall ${median(rows.map((r) => r.wall)).toFixed(1)}; times as bright, median ${median(rows.map((r) => (r.edge + 1) / (r.wall + 1))).toFixed(2)}, least ${Math.min(...rows.map((r) => (r.edge + 1) / (r.wall + 1))).toFixed(2)}; looks in which the edge is not a third brighter: ${rows.filter((r) => (r.edge + 1) / (r.wall + 1) < 1.33).length}`)
