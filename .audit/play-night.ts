// Plays a visit by night on the page as it runs, in its own time, by its own sign, buttons, clicks and keys: node .audit/play-night.ts OUT SAVE.json AREA CELLX,CELLY HOURS [WxH]
// Says what stands on the page at each step; pictures 00..: the sign with its hours, the fall, the evening, the night, after a walk, back over the plan.
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { areaSpec } from '../src/core/data/areas.ts'
import { driveBuild } from '../tools/drive.ts'

const [, , out = 'shots/night', save = '', area = 'landing', cell = '5,5', hours = 'calm', size = '960x540'] = process.argv
const [width, height] = size.split('x').map(Number), [cx, cy] = cell.split(',').map(Number) as [number, number]
const items = JSON.parse(readFileSync(save, 'utf8')) as Record<string, string>
const t0 = Date.now(), says = (...a: unknown[]): void => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...a)
await driveBuild(3400, async (page, url) => {
  mkdirSync(out, { recursive: true })
  let k = 0
  const shot = async (name: string): Promise<void> => { await page.screenshot({ path: join(out, `${String(k++).padStart(2, '0')}-${name}.jpg`), type: 'jpeg', quality: 88, timeout: 120_000 }); says('shot', name) }
  page.on('pageerror', (e) => says('PAGE ERROR', e.message.slice(0, 300)))
  page.on('console', (m) => { if (m.type() === 'error') says('console', m.text().slice(0, 300)) })
  await page.setViewportSize({ width: width!, height: height! })
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(url('blank'))
  await page.evaluate((all) => { localStorage.clear(); for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v) }, items)
  await page.goto(url(process.env.BAR ? 'index.html?bar=1' : 'index.html'))
  await page.locator('.plate button.go').evaluate((b) => (b as HTMLButtonElement).click())
  await page.waitForFunction(() => (window as any).__areas !== undefined, undefined, { timeout: 600_000 })
  await page.waitForTimeout(4000)
  const is = (): Promise<any> => page.evaluate(() => { const g = (window as any).__areas, d = (window as any).__dino, s = d?.state?.(), b = s?.game?.breach; return { on: g.seat.on(), where: g.seat.where(), night: g.seat.night(), tick: g.run().tick, day: g.isle().day, cash: Math.round(g.isle().cashM * 10) / 10, dino: b ? { tick: b.tick, at: b.player.at, hits: b.hits?.length, hurt: b.hurt !== undefined } : null, lock: document.pointerLockElement?.tagName ?? null, says: [...document.querySelectorAll('.seat-says .on')].map((e) => e.textContent), paused: [...document.querySelectorAll<HTMLElement>('.lock')].map((e) => !e.hidden) } })
  await page.evaluate(({ area }) => { const g = (window as any).__areas; if (g.run().escape) g.answer(); g.enter(area) }, { area })
  await page.waitForTimeout(6000)
  says('before', JSON.stringify(await is()))
  await page.locator('.b-sign[data-sign="walk"]').click({ timeout: 60_000 })
  await page.waitForTimeout(1500)
  says('hours', JSON.stringify(await page.locator('[data-b^="hours:"]').allInnerTexts()))
  await page.locator(`[data-b="hours:${hours}"]`).click({ timeout: 60_000 })
  await page.waitForTimeout(1500)
  await shot('sign')
  const s = areaSpec(area as never), at = await page.evaluate((o) => (window as any).__areas.pageOf(o.x, o.z), { x: s.x + cx * 24, z: s.z + cy * 24 })
  says('click at', JSON.stringify(at))
  await page.mouse.move(at.x, at.y); await page.waitForTimeout(500); await page.mouse.down(); await page.mouse.up()
  for (let i = 0; i < 3; i++) { await page.waitForTimeout(700); await shot(`falls${i}`) }
  const from = Date.now()
  await page.waitForFunction(() => (window as any).__areas.seat.night() !== null, undefined, { timeout: 400_000, polling: 250 })
  says('the night is up after', ((Date.now() - from) / 1000).toFixed(1), JSON.stringify(await is()))
  await page.waitForTimeout(1500)
  await shot('night')
  await page.keyboard.down('KeyW'); await page.waitForTimeout(6000); await page.keyboard.up('KeyW')
  says('walked', JSON.stringify(await is()))
  await shot('walked')
  if (hours === 'hunted') {
    // He stands there till one of them has him.
    const till = Date.now()
    // With RUNS he runs about and shoots, so that they come.
    let n = 0
    if (process.env.RUNS) { await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyW') }
    while (Date.now() - till < Number(process.env.STAND ?? 240) * 1000 && (await is()).night !== null) {
      await page.waitForTimeout(2000)
      if (!process.env.RUNS) continue
      n++
      await page.evaluate((by) => (window as any).__dino?.act({ hold: { yawDelta: by } }), n % 5 === 0 ? 2.4 : n % 2 ? 0.35 : -0.3)
      if (n % 4 === 0) { await page.mouse.down(); await page.mouse.up() }
      if (n % 15 === 0) says(JSON.stringify((await is()).dino), JSON.stringify((await is()).says))
    }
    if (process.env.RUNS) { await page.keyboard.up('ShiftLeft'); await page.keyboard.up('KeyW') }
    await shot('caught')
    says('said', JSON.stringify(await page.evaluate(() => document.body.innerText.match(/It caught you[^\n]*/)?.[0] ?? null)))
    says('stood for', ((Date.now() - till) / 1000).toFixed(0), JSON.stringify(await is()))
  } else await page.keyboard.press('Escape')
  await page.waitForTimeout(1200)
  await shot('rises')
  await page.waitForTimeout(6000)
  says('back', JSON.stringify(await is()), 'dino', await page.evaluate(() => (window as any).__dino !== undefined))
  await shot('plan')
  // And once more, by day, and by night again.
  if (process.env.AGAIN) {
    await page.evaluate(({ x, z }) => (window as any).__areas.seat.stand(x, z, undefined, 'calm'), { x: cx * 24, z: cy * 24 })
    await page.waitForFunction(() => (window as any).__areas.seat.night() !== null, undefined, { timeout: 400_000, polling: 250 })
    says('again', JSON.stringify(await is()))
    await shot('again')
    await page.keyboard.press('Escape')
    await page.waitForTimeout(6000)
    says('back again', JSON.stringify(await is()))
    await shot('plan')
  }
})
