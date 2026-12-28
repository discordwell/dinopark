// Usage: node tools/look/lid-frames.ts OUT [--sights=nose,ball,crest,lamp] [--at=0.5,2.5,4,...] [--seed=8] [--days=22] [--area=landing] [--size=800x500]
// What is seen from under a hatch's lid where nothing that lives is about (R418, src/core/breach/underLid.ts), as he sees it: the first hatch and look of the area where it fits, and it so many seconds in.
// Pictures: OUT/SIGHT-SECONDS.jpg
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { stepUnderLid } from '../../src/core/breach/underLid.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
import { LID_SIGHTS, LIDS, type LidSight } from '../../src/core/data/lids.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { driveBuild, root } from '../drive.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k), a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'lid-frames')
const sights = (flags.get('sights') ?? LID_SIGHTS.join(',')).split(',') as LidSight[], ats = (flags.get('at') ?? '1,2.6,4.2,5.6,7.2,8.6').split(',').map(Number)
const seed = Number(flags.get('seed') ?? 8), area = (flags.get('area') ?? 'landing') as HeartId, [width, height] = (flags.get('size') ?? '800x500').split('x').map(Number) as [number, number]
const isle = playIsle(seed, landingZoo(seed), 'sensible', Number(flags.get('days') ?? 22), { desk: 'good' }).isle, j = startJourney(isle)
const act: BreachAct = JSON.parse(JSON.stringify(area === 'landing' ? layLeg(isle, j) : layLeg(isle, { ...j, areas: ['landing', 'stables', area], seen: ['landing', 'stables', area], done: ['landing', 'stables'], leg: { kind: 'area', area } }))) as BreachAct

/** He is under the lid with `what` begun `t` seconds ago; null: it fits nowhere in this area. */
function under(what: LidSight, t: number): BreachAct | null {
  // `open` is there once the last of the night's sensors is out.
  const over = what === 'open', rooms = act.level.rooms!.map((r, i) => (i === 0 && over ? { ...r, silence: 'nobody' as const } : r)), level = { ...act.level, rooms }
  const b = !over ? act.breach : { ...act.breach, rooms: { ...act.breach.rooms!, zones: act.breach.rooms!.zones.map((z, i) => (i === 0 ? { ...z, thrownAt: 2000 as Tick } : z)) } }, since = 5000 as Tick
  for (const [hatch, h] of act.level.rooms![0]!.hatches.entries()) for (let k = 0; k < 16; k++) {
    const at = { ...b, opening: null, armed: true, phase: 'crossing' as const, tick: (since + LIDS.begins * TICK_HZ) as Tick, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const, at: { x: -400, z: -400 } })), player: { ...b.player, at: h.at, yaw: (k * Math.PI) / 8, pitch: 0, underground: h.pen, inside: null }, rooms: { ...b.rooms!, peek: { zone: 0, hatch, since }, lids: { had: LID_SIGHTS.filter((s) => s !== what) } } }
    const now = stepUnderLid(level, at).rooms!.lids!
    if (now.now === undefined) continue
    // Turned to it, as whoever hears or sees it is.
    return { ...act, level, breach: { ...at, tick: (now.now.since + Math.round(t * TICK_HZ)) as Tick, player: { ...at.player, yaw: now.now.yaw }, rooms: { ...at.rooms, lids: now } } }
  }
  return null
}

const served = join(root, 'dist', 'look-states')
await mkdir(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  await mkdir(served, { recursive: true })
  await page.setViewportSize({ width, height })
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  for (const what of sights) for (const t of ats) {
    const state = under(what, t - 0.5), name = `${what}-${t}`
    if (state === null) { console.log(`${name}: fits nowhere in ${area}`); break }
    await writeFile(join(served, `lid-${name}.json`), JSON.stringify(state))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/lid-${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    // The game makes no more than so many new models a frame: half a second of them (seen 2026-12-27: a shadow with nobody over it).
    await page.evaluate(() => { for (let i = 0; i < 15; i++) window.__dino!.step(1 / 30) })
    // --ask=NAME,U,V: every moving thing of that name as it stands in the scene, and what is drawn at that point of the picture (0 to 1), nearest first.
    if (flags.has('ask')) console.log(name, await page.evaluate(([like, u, v]) => { const w = window as unknown as { __fpDrawn: (l: string) => string[]; __fpAt: (u: number, v: number) => string[] }; return JSON.stringify([w.__fpDrawn(like!), w.__fpAt(Number(u), Number(v))]) }, flags.get('ask')!.split(',')))
    await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 84, timeout: 300_000 })
    console.log(`${name}: off ${state.breach.rooms!.lids!.now!.off}`)
  }
})
