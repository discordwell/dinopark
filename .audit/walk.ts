// Stands on his feet at places of a kept island and keeps pictures: node .audit/walk.ts OUT SAVE.json PLAN.json [WxH]
// PLAN: [{ name, area, hour, at: [cell x, cell y] (halves allowed, 24 m a cell) | 'guests' (where most of them are before him), looks: [{ to: [cell x, cell y] | 'animal' | 'rider' | 'guests', pen?, pitch?, within?: metres it is waited for to come, name }], waits?: seconds }]
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { driveBuild } from '../tools/drive.ts'

interface Look { readonly to: readonly [number, number] | 'animal' | 'rider' | 'guests'; readonly pen?: number; readonly pitch?: number; readonly within?: number; readonly name: string }
interface Place { readonly name: string; readonly area: string; readonly hour: number; readonly at: readonly [number, number] | 'guests' | 'rail'; readonly pens?: readonly number[]; readonly waits?: number; readonly looks: readonly Look[] }
const [, , out = 'shots/walk', save = '', planFile = '', size = '1280x720'] = process.argv
const [width, height] = size.split('x').map(Number)
const items = JSON.parse(readFileSync(save, 'utf8')) as Record<string, string>, plan = JSON.parse(readFileSync(planFile, 'utf8')) as Place[]
mkdirSync(out, { recursive: true })
await driveBuild(3000, async (page, url) => {
  await page.setViewportSize({ width: width!, height: height! })
  // The page's own frames can be held, so that it moves only by its hooks.
  await page.addInitScript(() => {
    const w = window as any, raf = window.requestAnimationFrame.bind(window), parked: FrameRequestCallback[] = []
    w.__held = false
    window.requestAnimationFrame = (f) => (w.__held ? (parked.push(f), 0) : raf(f))
  })
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(url('blank'))
  await page.evaluate((all) => { localStorage.clear(); for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v) }, items)
  await page.goto(url('index.html'))
  await page.locator('.plate button.go').evaluate((b) => (b as HTMLButtonElement).click())
  await page.waitForFunction(() => (window as any).__areas !== undefined, undefined, { timeout: 600_000 })
  await page.waitForTimeout(3000)
  await page.evaluate(() => { (window as any).__held = true })
  await page.waitForTimeout(500)
  const step = (seconds: number, by = 1 / 15): Promise<void> => page.evaluate(({ n, by }) => { const g = (window as any).__areas; for (let i = 0; i < n; i++) { if (g.run().escape) g.answer(); g.step(by) } }, { n: Math.max(1, Math.round(seconds / by)), by })
  /** Where most guests are before one who stands on a walk, and the way he looks there. */
  const among = (area: string): Promise<{ x: number; z: number; yaw: number; n: number; all: number }> => page.evaluate((area) => {
    const g = (window as any).__areas, all = g.seat.guests().filter((p: any) => (p.y ?? 0) < 1), { kind } = g.isle().areas.find((a: any) => a.id === area).site
    let best = { x: 0, z: 0, yaw: 0, n: -1, all: all.length }
    for (const c of all) for (let i = 0; i < 16; i++) for (const off of [5, 9]) {
      const yaw = (i * Math.PI) / 8, x = c.x - Math.sin(yaw) * off, z = c.z - Math.cos(yaw) * off, cell = Math.floor(x / 24) + Math.floor(z / 24) * 30
      if (kind[cell] !== 1 || all.some((p: any) => Math.hypot(p.x - x, p.z - z) < 1.6)) continue
      const n = all.reduce((m: number, p: any) => { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz) - yaw; return m + (d < 34 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.7 ? (d < 14 ? 2 : 1) : 0) }, 0)
      if (n > best.n) best = { x, z, yaw, n, all: all.length }
    }
    return best
  }, area)
  /** Two metres before the rail guests look in over, by the one of these animals that is nearest to its own (none named: of all in the area); it is waited for up to a minute of the first speed. */
  const rail = async (area: string, pens: readonly number[]): Promise<{ x: number; z: number; yaw: number; n: number; all: number; pen?: number }> => {
    let best = { x: 0, z: 0, yaw: 0, n: 999, all: 0, pen: -1 }
    for (let i = 0; i < 1; i++) {
      await step(0.2, 0.2)
      best = await page.evaluate(({ area, pens, was }) => {
        const g = (window as any).__areas, side = 4 * 24
        let best = { ...was, n: 999 }
        for (const q of g.isle().areas.find((a: any) => a.id === area).site.pens) {
          const a = g.seat.animal(q.id), x0 = (q.corner % 30) * 24, z0 = Math.floor(q.corner / 30) * 24, span = q.species === 'triceratops' || q.species === 'stegosaurus' ? side : q.species === 'tyrannosaurus' || q.species === 'diplodocus' ? 5 * 24 : 3 * 24
          if (!a || a.clip === 'sleep' || (pens.length && !pens.includes(q.id))) continue
          const at = ({ north: { x: a.x + 5, z: z0 - 2 }, south: { x: a.x + 5, z: z0 + span + 2 }, west: { x: x0 - 2, z: a.z + 5 }, east: { x: x0 + span + 2, z: a.z + 5 } } as any)[q.turn], n = Math.hypot(at.x - a.x, at.z - a.z)
          if (n < best.n) best = { ...at, yaw: 0, n: Math.round(n), all: 0, pen: q.id }
        }
        return best
      }, { area, pens, was: best })
    }
    return best
  }
  let k = 0
  for (const p of plan) {
    const stands = await page.evaluate(({ hour, area }) => {
      const g = (window as any).__areas, day = 1080, t = g.run().tick % day, to = Math.round((hour - 7) * 70)
      g.skip(((to - t) % day + day) % day)
      if (g.run().escape) g.answer()
      g.enter(area)
      return [g.isle().day, g.run().tick % day, g.isle().guests]
    }, p)
    // The ground with height comes from a worker a second or so after.
    for (let i = 0; i < 10; i++) { await step(0.3); await page.waitForTimeout(1000) }
    await step(4, 0.2)
    const spot = p.at === 'guests' ? await among(p.area) : p.at === 'rail' ? await rail(p.area, p.pens ?? []) : { x: p.at[0] * 24, z: p.at[1] * 24, yaw: 0, n: 0, all: 0 }, at = { x: spot.x, z: spot.z }
    const from = Date.now()
    await page.evaluate((q) => (window as any).__areas.seat.stand(q.x, q.z, 0), at)
    for (let i = 0; i < 60; i++) { await step(0.1); if (await page.evaluate(() => (window as any).__areas.seat.rides())) break }
    await step(p.waits ?? 2, (p.waits ?? 2) > 4 ? 0.2 : 1 / 15)
    for (const l of p.looks) {
      const look = (): Promise<{ far: number | null }> => page.evaluate(({ l, at, yaw, pen }) => {
        const g = (window as any).__areas, off = (q: any): number => Math.hypot(q.x - at.x, q.z - at.z)
        const a = l.to === 'animal' ? g.seat.animal(l.pen ?? pen) : l.to === 'rider' ? [...g.seat.riders()].sort((q: any, r: any) => off(q) - off(r))[0] : null
        const to = a ?? (typeof l.to === 'string' ? { x: at.x + Math.sin(yaw), z: at.z + Math.cos(yaw) } : { x: l.to[0] * 24, z: l.to[1] * 24 })
        g.seat.faces(Math.atan2(to.x - at.x, to.z - at.z), l.pitch ?? 0)
        g.step(1 / 60)
        return { far: a ? +off(a).toFixed(1) : null }
      }, { l, at, yaw: spot.yaw, pen: 'pen' in spot ? spot.pen : -1 })
      let seen = await look(), waited = 0
      while (l.within !== undefined && (seen.far === null || seen.far > l.within) && waited < 90) { await step(1, 0.2); waited++; seen = await look() }
      const f = `${String(++k).padStart(2, '0')}-${p.name}-${l.name}.jpg`
      await page.screenshot({ path: join(out, f), type: 'jpeg', quality: 86 })
      console.log('shot', f, JSON.stringify({ ...seen, waited }), JSON.stringify(await page.evaluate(() => (window as any).__areas.cost())))
    }
    console.log('==', p.name, 'stands', JSON.stringify(stands), 'at', (at.x / 24).toFixed(2), (at.z / 24).toFixed(2), 'before him', spot.n, 'of', spot.all, 'ground', (await page.evaluate((q) => (window as any).__areas.seat.up(q.x, q.z), at)).toFixed(1), Math.round((Date.now() - from) / 1000), 's')
    await page.evaluate(() => (window as any).__areas.seat.end())
    await step(1.2)
  }
})
