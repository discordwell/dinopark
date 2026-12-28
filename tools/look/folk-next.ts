/**
 * One of the ten in the zone beside the one in view (R443, R449): he is about there and alive, a click on him opens his window, and its button takes the view over to him with the thing in the hand. On the built page:
 *   node tools/look/folk-next.ts OUT [--seeds=3,4,5,6,7,8] [--days=14] [--most=2]
 * Through these islands until `--most` of them had somebody near enough to another zone; of each a picture of him, of him three seconds on, his window, and after its button. `DRIVE_NO_BUILD=1` where dist/ is built. On a rented machine.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { SQUARE_M, areaSpec, type HeartId } from '../../src/core/data/areas.ts'
import { colOf, rowOf } from '../../src/core/data/squares.ts'
import { zonesOn, type Isle } from '../../src/core/areas/state.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import { driveBuild } from '../drive.ts'

declare global { interface Window { __areas?: AreasHooks } }
const args = process.argv.slice(2), out = args.find((a) => !a.startsWith('--')) ?? 'shots/folk-next', flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
/** Half the view's height, metres: from here he is still pressed. */
const HALF = 75, WIDE = 1280, HIGH = 800
mkdirSync(out, { recursive: true })

await driveBuild(3000, async (page, url) => {
  page.setDefaultTimeout(600_000)
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message))
  await page.setViewportSize({ width: WIDE, height: HIGH })
  const step = (s: number, by = 0.05): Promise<void> => page.evaluate(([n, d]) => { for (let left = n!; left > 0.001; left -= d!) window.__areas!.step(Math.min(d!, left)) }, [s, by])
  const click = async (x: number, y: number): Promise<void> => { await page.mouse.move(x - 6, y - 3); await page.mouse.move(x, y); await step(0.2); await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.3) }
  const folk = () => page.evaluate(() => [...window.__areas!.folk()])
  let had = 0
  for (const seed of flag('seeds', '3,4,5,6,7,8').split(',').map(Number)) {
    if (had >= Number(flag('most', '2'))) break
    const shot = async (what: string): Promise<void> => { await page.waitForTimeout(400); await page.screenshot({ path: join(out, `${seed}-${what}.jpg`), type: 'jpeg', quality: 84 }) }
    await page.goto('about:blank')
    await page.goto(url(`index.html?areas=1&seed=${seed}&days=${flag('days', '14')}&headless=1`))
    await page.waitForFunction(() => window.__areas !== undefined)
    // A quiet island: from whatever is out they all run.
    await page.evaluate(() => { const r = window.__areas!.run() as unknown as { tick: number; isle: { outs: number } }; r.isle = { ...r.isle, outs: Math.max(1, r.isle.outs), lastOver: r.tick + 200_000 } as never })
    await step(0.6)
    await page.evaluate(() => window.__areas!.skip(200))
    await step(0.3)
    const areas = JSON.parse(await page.evaluate(() => JSON.stringify(window.__areas!.isle().areas.map((a) => ({ ...a, site: undefined }))))) as Isle['areas'], zones = zonesOn({ areas })
    const all: { who: string; zone: HeartId; x: number; z: number }[] = []
    for (const { id } of areas) { await page.evaluate((a) => window.__areas!.enter(a), id); await step(0.4); for (const f of await folk()) if (f.zone === id && !f.at) all.push({ who: f.who, zone: id, x: areaSpec(id).x + f.x, z: areaSpec(id).z + f.z }) }
    console.log(seed, 'zones', zones.map((z) => z.id).join(','), 'about', all.map((a) => `${a.who} in ${a.zone}`).join(', ') || 'nobody')
    // The nearest place on another zone's ground from which he is still in the window, well off its edge.
    const from = all.flatMap((m) => zones.flatMap((z) => (z.id === m.zone ? [] : z.squares.flatMap((q) => [0.06, 0.2, 0.5, 0.8, 0.94].flatMap((i) => [0.06, 0.2, 0.5, 0.8, 0.94].map((j) => {
      const x = (colOf(q) + i) * SQUARE_M, y = (rowOf(q) + j) * SQUARE_M, dx = m.x - x, dz = m.z - y
      return { m, zone: z.id as HeartId, x, z: y, off: Math.max((Math.abs(dx - dz) * Math.SQRT1_2) / ((HALF * WIDE) / HIGH), (Math.abs(dx + dz) * Math.SQRT1_2) / 2 / HALF) }
    })))))).sort((a, b) => a.off - b.off)[0]
    if (!from || from.off > 0.8) { console.log(seed, 'nobody near enough to another zone', from?.off.toFixed(2) ?? ''); continue }
    const { m } = from, him = async () => (await folk()).find((f) => f.who === m.who && f.zone === m.zone)
    await page.evaluate((a) => window.__areas!.enter(a), from.zone)
    await page.evaluate(([x, z, half]) => window.__areas!.look({ x: x!, z: z!, half: half! } as never), [from.x, from.z, HALF])
    await step(2, 0.1)
    const f = await him()
    console.log(seed, `${m.who} in ${m.zone}, seen from ${from.zone}:`, f?.on ? `on the page at ${f.on.x.toFixed(0)},${f.on.y.toFixed(0)}` : 'NOT ON THE PAGE')
    if (!f?.on) continue
    had++
    await shot('1-there')
    await step(3)
    await shot('2-later')
    const p = (await him())?.on
    if (!p) { console.log('GONE'); continue }
    await click(p.x, p.y)
    await step(1)
    console.log(seed, 'his window:', await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-win]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.innerText.replace(/\s*\n\s*/g, ' / ')).join(' || ')) || 'NONE')
    await shot('3-window')
    const b = await page.evaluate(() => { const r = document.querySelector<HTMLElement>('[data-a="folk"]')?.getBoundingClientRect(); return r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null })
    if (!b) { console.log('NO BUTTON'); continue }
    await click(b.x, b.y)
    await step(1.5)
    await page.mouse.move(WIDE * 0.45, HIGH * 0.5)
    await step(0.4)
    const v = await page.evaluate(() => window.__areas!.view()), s = await him()
    console.log(seed, 'after its button the view is', Math.hypot(v.x - m.x, v.z - m.z).toFixed(0), 'm from him; he is', s?.on ? 'on the page' : 'NOT ON THE PAGE')
    await shot('4-in-hand')
  }
  if (!had) { console.log('NOBODY to look at'); process.exitCode = 1 }
})
