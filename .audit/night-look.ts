// Pictures of a visit by night: node .audit/run.mjs .audit/night-look.ts  with SAVE, OUT, AREA, KIND=calm|hunted, AT="name:x,z:tox,toz[:seconds];..." (metres of the area), SIZE=1280x720
// `name:pen:N` stands him before pen N's nearest animal; `name:keeper` before the keeper; `name:lamp` by the nearest of his lamps.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { layVisit, visitFrom } from '../src/core/visit/lay.ts'
import { keeperNow } from '../src/core/visit/calm.ts'
import { groundAt } from '../src/core/ground/world.ts'
import { lineReach } from '../src/core/ground/sight.ts'
import { advanceGame } from '../src/core/game.ts'
import { IDLE_INPUT } from '../src/contract/breach.ts'
import { viewOf, IDLE_UI } from '../src/core/view/screen.ts'
import { driveBuild, root } from '../tools/drive.ts'
import { left } from './stageOf.ts'
import { lampsOfCalm } from '../src/core/visit/life.ts'
import { besideCar, gunwaleOf } from '../src/core/breach/seat.ts'
import { onPlan } from '../src/core/breach/coasters.ts'
import { K_OUT } from './night-ride-k.ts'

const { OUT = '.audit/night', AREA = 'landing', KIND = 'calm', AT = '', SIZE = '1280x720' } = process.env, [width, height] = SIZE.split('x').map(Number) as [number, number]
const t = performance.now(), night = layVisit(left.run.isle as never, AREA as never, KIND as never)
console.log('laid in', ((performance.now() - t) / 1000).toFixed(1), 's; animals', night.breach.actors.map((a) => `${a.kind.slice(0, 5)}:${a.penned}:${a.pen}:${a.at.x.toFixed(0)},${a.at.z.toFixed(0)}`).join(' '))
const tour = night.level.tour.cells.length, k0 = keeperNow(night.level, 0)
console.log('tour', tour, 'keeper', JSON.stringify(k0))
const view = viewOf(night, IDLE_UI, []) as any
console.log('lamps on', view.view.lamps.filter((l: any) => l.on).length, 'of', view.view.lamps.length, 'keys', [...new Set(view.view.entities.map((e: any) => e.key.replace(/[\d.,-]+/g, '#')))].slice(0, 90).join(' '))
const yawTo = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
/** A place so many metres from there from which one sees it, looking from this side first. */
const sees = (to: { x: number; z: number }, far: number, from = 0): { x: number; z: number } => {
  for (let k = 0; k < 24; k++) {
    const a = from + ((k % 2 ? -1 : 1) * Math.ceil(k / 2) * Math.PI) / 12, at = { x: to.x + Math.sin(a) * far, z: to.z + Math.cos(a) * far }, y = groundAt(night.level, at) + 1.65, ty = groundAt(night.level, to) + 1.2, dir = { x: -Math.sin(a), z: -Math.cos(a) }
    if (at.x > 2 && at.z > 2 && at.x < 718 && at.z < 478 && [0, 0.5, 1].every((up) => lineReach(night.level, { ...at, y }, dir, (ty + up - y) / far, far) > far - 2.6)) return at
  }
  console.log('nowhere sees', JSON.stringify(to)); return { x: to.x + Math.sin(from) * far, z: to.z + Math.cos(from) * far }
}
const spots = AT.split(';').filter(Boolean).map((s) => {
  const [name, a, b, secs] = s.split(':') as string[]
  if (a === 'pen') { const x = night.breach.actors.find((q) => q.pen === Number(b)) ?? night.breach.actors[0]!, at = sees(x.at, 12, Number(secs ?? 0)); return { name, at, to: x.at, seconds: 3 } }
  // Before one of his houses, so many metres off; and in the front seat of coaster N, so many seconds after its lever.
  if (a === 'house') {
    const all = lampsOfCalm(night, view.view.lamps).filter((l) => l.key.startsWith('lamp:visit:window:') && l.on), of = all.filter((l) => l.key.includes(`:${b}:`)), use = of.length ? of : all, far = Number(secs ?? 45)
    const mid = { x: use.reduce((n, l) => n + l.at.x, 0) / use.length, z: use.reduce((n, l) => n + l.at.z, 0) / use.length }
    let best = { at: mid, n: -1 }
    for (let q = 0; q < 24; q++) {
      const at = { x: mid.x + Math.sin((q * Math.PI) / 12) * far, z: mid.z + Math.cos((q * Math.PI) / 12) * far }
      if (at.x < 5 || at.z < 5 || at.x > 715 || at.z > 475) continue
      const g = visitFrom(night, { ...at, yaw: yawTo(at, mid) }), n = lampsOfCalm(g, view.view.lamps).filter((l) => l.key.startsWith('lamp:visit:window:') && l.far && Math.hypot(l.at.x - mid.x, l.at.z - mid.z) < 40).length
      if (n > best.n) best = { at, n }
    }
    console.log('house', b, use.length, 'windows lit, seen from there', best.n, JSON.stringify(best.at))
    return { name, at: best.at, to: mid, seconds: 2 }
  }
  if (a === 'ride') {
    const i = Number(b ?? 0), c = night.level.own!.coasters![i]!, s0 = c.station, by = onPlan(s0, K_OUT.along, K_OUT.out)
    const go = (g: any, input: object = {}): any => { const o = advanceGame(g, { act: 'breach', input: { ...IDLE_INPUT, ...input } } as never) as any; if (!o.ok) throw new Error('refused'); return o.state }
    let g: any = visitFrom(night, { ...by, yaw: yawTo(by, s0.brake.at), feet: s0.deck + 0.2 })
    for (let k = 0; k < 360 && g.breach.coasters[i].phase === 'stands'; k++) g = go(g, { use: true })
    const car = besideCar(c)
    g = { ...g, breach: { ...g.breach, player: { ...g.breach.player, at: { x: car.x, z: car.z }, feet: s0.deck, yaw: yawTo(car, gunwaleOf(c)), pitch: -0.1 } } }
    for (let k = 0; k < 5; k++) g = go(g)
    g = go(g, { use: true })
    for (let k = 0; k < Number(secs ?? 20) * 30; k++) g = go(g)
    console.log('rides', g.breach.player.up?.on, g.breach.coasters[i].phase, JSON.stringify(g.breach.player.at))
    return { name, at: g.breach.player.at, to: g.breach.player.at, seconds: 0, state: g }
  }
  // One that is awake, after it has turned to him; and the herd round one of a range.
  if (a === 'awake' || a === 'herd') {
    const of = night.breach.actors.filter((q) => (a === 'awake' ? q.penned === 'listens' : q.pen === null)), x = of[Number(b ?? 0) % Math.max(1, of.length)] ?? night.breach.actors[0]!
    return { name, at: sees(x.at, a === 'awake' ? 11 : 20, Number(secs ?? 0)), to: x.at, seconds: 6, turns: true }
  }
  // One that sleeps in pen N and has heard him.
  if (a === 'lies') { const x = night.breach.actors.find((q) => q.pen === Number(b) && q.penned === 'lies') ?? night.breach.actors.find((q) => q.penned === 'lies')!; return { name, at: sees(x.at, 9.5, Number(secs ?? 0)), to: x.at, seconds: 4, turns: true } }
  if (a === 'nth') { const x = night.breach.actors[Number(b)]!, ang = Number(secs ?? 0), at = { x: x.at.x + Math.sin(ang) * 15, z: x.at.z + Math.cos(ang) * 15 }; return { name, at, to: x.at, seconds: 1 } }
  if (a === 'keeper') { const s0 = Number(b ?? 20), k = keeperNow(night.level, s0)!, at = sees(k.at, 6.5, Math.atan2(-Math.sin(k.yaw), -Math.cos(k.yaw)) + 0.4); return { name, at, to: k.at, seconds: s0 } }
  const [x, z] = a!.split(',').map(Number) as [number, number], [u, v] = b!.split(',').map(Number) as [number, number]
  return { name, at: { x, z }, to: { x: u, z: v }, seconds: Number(secs ?? 1) }
})
const served = join(root, 'dist', 'look-states')
mkdirSync(OUT, { recursive: true }); mkdirSync(served, { recursive: true })
if (spots.length) await driveBuild(3600, async (page, url) => {
  mkdirSync(served, { recursive: true })
  await page.setViewportSize({ width, height })
  page.on('pageerror', (e: Error) => console.log(`PAGE ERROR ${e.message}`))
  // TUNE: a list of numbers to try in place of calm.ts's own; every place is taken with each.
  const tunes = JSON.parse(process.env.TUNE ?? '[{}]') as object[]
  await page.addInitScript(() => { try { (window as any).__calm = JSON.parse(localStorage.getItem('calm') ?? '{}') } catch {} })
  await page.route('**/blank', (r: any) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  for (const [q, tune] of tunes.entries()) for (const [n, s] of spots.entries()) {
    const i = q * spots.length + n
    await page.goto(url('blank'))
    await page.evaluate((t: string) => localStorage.setItem('calm', t), JSON.stringify(tune))
    let from = visitFrom(night, { ...s.at, yaw: yawTo(s.at, s.to) })
    if ('turns' in s) for (let k = 0; k < 150; k++) { const o = advanceGame(from, { act: 'breach', input: IDLE_INPUT } as never); if (o.ok) from = o.state as never }
    const at = 'state' in s ? (s as any).state : { ...from, breach: { ...from.breach, tick: Math.max(1, Math.round((s.seconds - 1) * 30)) as never } }
    writeFileSync(join(served, `visit-${i}.json`), JSON.stringify(at))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/visit-${i}.json`))
    await page.waitForFunction(() => (window as any).__dino?.ready === true, undefined, { timeout: 0 })
    const said = await page.evaluate(() => { const d = (window as any).__dino; d.act({ hold: {} }); for (let k = 0; k < 24; k++) d.step(1 / 30); d.step(0); const b = d.state().game.breach; return JSON.stringify([b?.player.at, b?.player.feet, b?.tick]) })
    await page.waitForTimeout(1500)
    await page.evaluate(() => { const d = (window as any).__dino; for (let k = 0; k < 6; k++) d.step(1 / 30); d.step(0) })
    await page.screenshot({ path: join(OUT, `${String(i).padStart(2, '0')}-${s.name}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
    console.log('shot', s.name, said, 'ground', groundAt(night.level, s.at).toFixed(2))
  }
})
let g: any = visitFrom(night, { x: 300, z: 200, yaw: 0 })
const t1 = performance.now()
for (let i = 0; i < 90; i++) { const o = advanceGame(g, { act: 'breach', input: { ...IDLE_INPUT, moveZ: 1 } } as never); if (!o.ok) { console.log('refused', JSON.stringify((o as any).refusal)); break } g = o.state }
console.log('90 ticks', (performance.now() - t1).toFixed(0), 'ms; he is at', JSON.stringify(g.breach?.player.at), g.act)
