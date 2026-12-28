// Takes his gondola on the page in a visit by night, by the keys: node .audit/night-gondola.ts OUT SAVE.json AREA HOURS [WxH]
// He is put before the lever by the visit's own door (where he clicks by day is the deck's foot), and everything after it is the keyboard and the mouse.
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { driveBuild } from '../tools/drive.ts'

const [, , out = 'shots/gondola', save = '', area = 'landing', hours = 'calm', size = '960x540'] = process.argv
const [width, height] = size.split('x').map(Number)
const items = JSON.parse(readFileSync(save, 'utf8')) as Record<string, string>
const t0 = Date.now(), says = (...a: unknown[]): void => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...a)
await driveBuild(3500, async (page, url) => {
  mkdirSync(out, { recursive: true })
  let k = 0
  const shot = async (name: string): Promise<void> => { await page.screenshot({ path: join(out, `${String(k++).padStart(2, '0')}-${name}.jpg`), type: 'jpeg', quality: 88, timeout: 120_000 }); says('shot', name) }
  page.on('pageerror', (e) => says('PAGE ERROR', e.message.slice(0, 300)))
  await page.setViewportSize({ width: width!, height: height! })
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(url('blank'))
  await page.evaluate((all) => { localStorage.clear(); for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v) }, items)
  await page.goto(url('index.html'))
  await page.locator('.plate button.go').evaluate((b) => (b as HTMLButtonElement).click())
  await page.waitForFunction(() => (window as any).__areas !== undefined, undefined, { timeout: 600_000 })
  await page.waitForTimeout(4000)
  await page.evaluate(({ area }) => { const g = (window as any).__areas; if (g.run().escape) g.answer(); g.enter(area) }, { area })
  await page.waitForTimeout(5000)
  await page.evaluate((h) => (window as any).__areas.seat.stand(300, 240, undefined, h), hours)
  await page.waitForFunction(() => (window as any).__areas.seat.night() !== null, undefined, { timeout: 400_000, polling: 250 })
  const is = (): Promise<any> => page.evaluate(() => { const g = (window as any).__areas, s = (window as any).__dino?.state?.()?.game?.breach; return s ? { t: Math.round(s.tick / 30), at: [s.player.at.x.toFixed(1), s.player.at.z.toFixed(1)], feet: s.player.feet?.toFixed(1), up: s.player.up?.on ?? null, cable: s.cables?.map((n: any) => n.phase).join(), says: [...document.querySelectorAll('.seat-says .on')].map((e) => e.textContent).join(' | ') } : { by: 'day', on: g.seat.on() } })
  says('down', JSON.stringify(await is()))
  // Before the lever of the first station: the act is changed by the test door alone.
  const put = await page.evaluate(() => {
    const d = (window as any).__dino, g = d.state().game, s = g.level.own.lines[0].stations[0], f = s.lever.facing, at = { x: s.lever.at.x + Math.sin(f) * 1.3, z: s.lever.at.z + Math.cos(f) * 1.3 }
    Object.assign(g.breach.player, { at, feet: s.deck, yaw: Math.atan2(-(s.lever.at.x - at.x), -(s.lever.at.z - at.z)), pitch: 0 })
    return { at, stations: g.level.own.lines[0].stations.length }
  }).catch((e: Error) => e.message)
  says('put', JSON.stringify(put))
  await page.waitForTimeout(1500)
  says(JSON.stringify(await is())); await shot('lever')
  await page.keyboard.down('KeyE')
  for (let i = 0; i < 40 && !/horn|comes/.test((await is()).cable ?? ''); i++) await page.waitForTimeout(500)
  await page.keyboard.up('KeyE')
  says('pulled', JSON.stringify(await is()))
  for (let i = 0; i < 240 && !/waits/.test((await is()).cable ?? ''); i++) await page.waitForTimeout(500)
  // He turns to it and walks in.
  for (let i = 0; i < 40 && (await is()).up !== 'cabin'; i++) {
    const off = await page.evaluate(() => { const d = (window as any).__dino, g = d.state().game, p = g.breach.player, e = d.view().view.entities.filter((q: any) => /cabin/i.test(q.asset) || /cabin/i.test(q.key)).sort((a: any, b: any) => Math.hypot(a.at.x - p.at.x, a.at.z - p.at.z) - Math.hypot(b.at.x - p.at.x, b.at.z - p.at.z))[0]; if (!e) return null; const to = Math.atan2(-(e.at.x - p.at.x), -(e.at.z - p.at.z)); d.act({ hold: { yawDelta: Math.atan2(Math.sin(to - p.yaw), Math.cos(to - p.yaw)) } }); return [e.key, Math.hypot(e.at.x - p.at.x, e.at.z - p.at.z).toFixed(1)] })
    if (i === 0) { says('cabin', JSON.stringify(off), JSON.stringify(await is())); await shot('waits') }
    await page.keyboard.down('KeyW'); await page.waitForTimeout(500); await page.keyboard.up('KeyW')
  }
  says('in', JSON.stringify(await is()))
  for (let i = 0; i < 60 && !/carries/.test((await is()).cable ?? ''); i++) await page.waitForTimeout(500)
  await page.waitForTimeout(15000)
  says('carried', JSON.stringify(await is())); await shot('carried')
  await page.waitForTimeout(12000); await shot('carried')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(6000)
  says('up from there', JSON.stringify(await is())); await shot('plan')
})
