// Plays the walk on the page by its own sign, clicks and keys, and keeps pictures: node .audit/play.ts OUT SAVE.json PLAN.json [WxH]
// PLAN: a list of steps, each one of: { enter: area, hour? } { sign: true } { click: [cell x, cell y] } { step: seconds, by? } { shot: name } { keys: [codes], s: seconds } { face: [cell x, cell y] | 'animal', pen?, pitch? }
//   { esc: true } { say: text } { until: [cell x, cell y], keys } (walks till he is within 1.2 m of it, turning to it) { eval: code }
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { areaSpec } from '../src/core/data/areas.ts'
import { driveBuild } from '../tools/drive.ts'

const [, , out = 'shots/play', save = '', planFile = '', size = '960x540'] = process.argv
const [width, height] = size.split('x').map(Number)
const items = JSON.parse(readFileSync(save, 'utf8')) as Record<string, string>, plan = JSON.parse(readFileSync(planFile, 'utf8')) as any[]
mkdirSync(out, { recursive: true })
await driveBuild(3400, async (page, url) => {
  await page.setViewportSize({ width: width!, height: height! })
  await page.addInitScript(() => {
    const w = window as any, raf = window.requestAnimationFrame.bind(window), parked: FrameRequestCallback[] = []
    w.__held = false
    window.requestAnimationFrame = (f) => (w.__held ? (parked.push(f), 0) : raf(f))
  })
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(url('blank'))
  await page.evaluate((all) => { localStorage.clear(); for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v) }, items)
  await page.goto(url(process.env.BAR ? 'index.html?bar=1' : 'index.html'))
  await page.locator('.plate button.go').evaluate((b) => (b as HTMLButtonElement).click())
  await page.waitForFunction(() => (window as any).__areas !== undefined, undefined, { timeout: 600_000 })
  await page.waitForTimeout(3000)
  await page.evaluate(() => { (window as any).__held = true })
  await page.waitForTimeout(500)
  const step = (seconds: number, by = 1 / 15): Promise<number> => page.evaluate(({ n, by }) => { const g = (window as any).__areas, t = performance.now(); for (let i = 0; i < n; i++) { if (g.run().escape) g.answer(); g.step(by) } return (performance.now() - t) / n }, { n: Math.max(1, Math.round(seconds / by)), by })
  let k = 0, area = 'landing'
  const where = (): Promise<any> => page.evaluate(() => (window as any).__areas.seat.where())
  const faceTo = (x: number, z: number, pitch = 0): Promise<void> => page.evaluate(({ x, z, pitch }) => { const g = (window as any).__areas, s = g.seat.where(); g.seat.faces(Math.atan2(x - s.x, z - s.z), pitch) }, { x, z, pitch })
  for (const p of plan) {
    if (p.say) console.log('--', p.say)
    if (p.enter) {
      area = p.enter
      console.log('enter', area, JSON.stringify(await page.evaluate(({ enter, hour }) => {
        const g = (window as any).__areas
        if (hour !== undefined) { const t = g.run().tick % 1080, to = Math.round((hour - 7) * 70); g.skip(((to - t) % 1080 + 1080) % 1080) }
        if (g.run().escape) g.answer()
        g.enter(enter)
        return [g.isle().day, g.run().tick % 1080, g.isle().guests]
      }, p)))
      for (let i = 0; i < 10; i++) { await step(0.3); await page.waitForTimeout(700) }
    }
    if (p.sign) { const n = await page.evaluate(() => { const b = document.querySelector<HTMLElement>('[data-a="walk"]'); b?.click(); return b?.innerText ?? 'NO SIGN' }); await step(0.2); console.log('sign', n, '->', await page.evaluate(() => document.querySelector<HTMLElement>('.ar .home')?.innerText.replace(/\s+/g, ' '))) }
    if (p.click) {
      const s = areaSpec(area as never), at = await page.evaluate((o) => (window as any).__areas.pageOf(o.x, o.z), { x: s.x + p.click[0] * 24, z: s.z + p.click[1] * 24 })
      await page.mouse.move(at.x, at.y); await step(0.07); await page.mouse.down(); await page.mouse.up(); await step(0.001, 0.001)
      console.log('click', JSON.stringify(at), await page.evaluate((q) => { const e = document.elementFromPoint(q.x, q.y); return e ? `${e.tagName}.${e.className} in ${e.closest('div[class]')?.className}` : 'nothing' }, at), 'on', await page.evaluate(() => (window as any).__areas.seat.on()))
    }
    if (p.look) await page.evaluate(({ v, s }) => (window as any).__areas.look({ x: s.x + v[0] * 24, z: s.z + v[1] * 24, half: v[2] }), { v: p.look, s: (({ x, z }) => ({ x, z }))(areaSpec(area as never)) })
    if (p.step) console.log('step', p.step, (await step(p.step, p.by)).toFixed(0), 'ms a picture', JSON.stringify(await where()))
    if (p.keys && !p.until) { for (const c of p.keys) await page.evaluate((c) => (window as any).__areas.seat.press(c, true), c); await step(p.s, 1 / 30); for (const c of p.keys) await page.evaluate((c) => (window as any).__areas.seat.press(c, false), c); console.log('walked', p.keys.join('+'), p.s, JSON.stringify(await where())) }
    if (p.press) { await page.evaluate((c) => { const g = (window as any).__areas; g.seat.press(c, true); g.seat.press(c, false) }, p.press); console.log('press', p.press) }
    // Goes on till something is so, `max` seconds at the most.
    if (p.till) { let t = 0; while (t < (p.max ?? 60) && !(await page.evaluate(`Boolean(${p.till})`))) { await step(p.by ?? 0.25, p.by ?? 0.25); t += p.by ?? 0.25 } console.log('till', p.till.slice(0, 60), t < (p.max ?? 60) ? `after ${t.toFixed(1)} s` : 'NEVER', JSON.stringify(await where()), await page.evaluate(() => { const b = document.querySelector('.run-seat b'); return `${b?.className}: ${b?.textContent}` })) }
    if (p.until) {
      const [x, z] = [p.until[0] * 24, p.until[1] * 24]
      for (const c of p.keys ?? ['KeyW']) await page.evaluate((c) => (window as any).__areas.seat.press(c, true), c)
      let n = 0, s = await where()
      // A picture at eye height takes half a second without a graphics card: few of them.
      while (n++ < 90 && Math.hypot(s.x - x, s.z - z) > (p.near ?? 1.2)) { await faceTo(x, z); await step(0.15, 0.15); s = await where() }
      for (const c of p.keys ?? ['KeyW']) await page.evaluate((c) => (window as any).__areas.seat.press(c, false), c)
      console.log('to', p.until.join(), n < 90 ? `came in ${(n * 0.15).toFixed(1)} s` : 'DID NOT COME', JSON.stringify(s))
    }
    if (p.face) {
      if (p.face === 'animal') { const a = await page.evaluate((pen) => (window as any).__areas.seat.animal(pen), p.pen); if (a) await faceTo(a.x, a.z, p.pitch ?? 0) } else await faceTo(p.face[0] * 24, p.face[1] * 24, p.pitch ?? 0)
      await step(1 / 60, 1 / 60)
    }
    if (p.profile) {
      // Where the page's own thread is meanwhile, by function, its own time only.
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Profiler.enable'); await cdp.send('Profiler.start')
      const ms = await step(p.profile, 1 / 30), { profile } = await cdp.send('Profiler.stop'), dt = profile.timeDeltas!, self = new Map<number, number>(), by = new Map<string, number>()
      profile.samples!.forEach((s, i) => self.set(s, (self.get(s) ?? 0) + dt[i]!))
      for (const n of profile.nodes) by.set(`${n.callFrame.functionName || '(no name)'}:${n.callFrame.lineNumber}`, (by.get(`${n.callFrame.functionName || '(no name)'}:${n.callFrame.lineNumber}`) ?? 0) + (self.get(n.id) ?? 0))
      const all = [...by.values()].reduce((a, b) => a + b, 0)
      console.log('profile', ms.toFixed(1), 'ms a picture:', [...by].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, v]) => `${k} ${((100 * v) / all).toFixed(0)}%`).join(', '))
    }
    if (p.esc) { await page.keyboard.press('Escape'); await step(0.001, 0.001); console.log('esc') }
    if (p.eval) console.log('eval', JSON.stringify(await page.evaluate(p.eval)))
    if (p.shot) {
      const f = `${String(++k).padStart(2, '0')}-${p.shot}.jpg`
      await page.screenshot({ path: join(out, f), type: 'jpeg', quality: 86 })
      console.log('shot', f, JSON.stringify(await page.evaluate(() => (window as any).__areas.cost())))
    }
  }
})
