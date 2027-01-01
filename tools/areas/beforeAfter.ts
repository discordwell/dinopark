/**
 * The same moments of a scripted zoo on two builds of the page, one under the other, for a report:
 *   node tools/areas/beforeAfter.ts DIST_BEFORE DIST_AFTER OUT [--only=card,storm,far,own]      a browser for each moment and build, at once; OUT/<moment>-<before|after>.png and OUT/sheet.png (ImageMagick's montage)
 * card    the control screen, the guards' card clicked once and the pointer still on it
 * storm   the Threat window with a storm told
 * own     the animal's card in that storm, before there are security stations
 * far     "Too far to walk" in the Guests window, pressed
 * No graphics card is worked out (noCard.ts): the windows, the cards and the control screen's map are there, the park behind them is not.
 */
import { spawnSync } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { chromium, type Page } from 'playwright'
import { breakOf } from '../../src/core/running/unrest.ts'
import type { ControlHooks } from '../../src/game/control/controlScreen.ts'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { installStepClock } from '../proof/stepClock.ts'
import { noCard } from './noCard.ts'

type Hooked = Window & { __run?: RunHooks; __control?: ControlHooks; __handClock?: { run(frames: number, unseen: number): void } }
type Park = Parameters<typeof breakOf>[0]
const FRAME = 50, [before = 'dist', after = 'dist', out = 'boat-out/shots'] = process.argv.slice(2).filter((a) => !a.startsWith('--')), only = process.argv.find((a) => a.startsWith('--only='))?.slice(7).split(',')
const TYPES: Readonly<Record<string, string>> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' }

interface On { readonly page: Page; step(seconds: number): Promise<void>; /** Presses the first of these that is to be seen; false where none is. */ press(sel: string): Promise<boolean> }
const MOMENTS: Readonly<Record<string, { readonly seed: number; readonly days: number; /** What of the page is shown: left, top, width, height. */ readonly cut: readonly [number, number, number, number]; readonly does: (on: On) => Promise<void> }>> = {
  card: { seed: 4, days: 12, cut: [0, 60, 800, 740], async does({ page, step, press }) {
    const park = JSON.parse(await page.evaluate(() => JSON.stringify((window as Hooked).__run!.run().park, (_k, v) => (ArrayBuffer.isView(v) ? { $: v.constructor.name, cells: [...(v as Uint8Array)] } : v))), (_k, v: { $?: string; cells?: number[] } | null) => (v?.$ ? (v.$ === 'Uint8Array' ? Uint8Array : Int16Array).from(v.cells!) : v)) as Park
    for (const p of park.pens) { await page.evaluate((c) => (window as Hooked).__run!.enter({ kind: 'out', case: c } as never), breakOf(park, [p.id], 77, false, [])); await step(0.3); if (await page.evaluate(() => !!(window as Hooked).__run!.run().escape)) break }
    for (let i = 0; i < 80 && !(await page.evaluate(() => (window as Hooked).__control?.beat() === 'fight')); i++) { if (i === 3) await press('.b-news button'); await step(0.25) }
    await step(1.5)
    const at = await page.evaluate(() => { const r = document.querySelector('.ctl-card')!.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
    await page.mouse.move(at.x, at.y); await page.mouse.down(); await page.mouse.up(); await step(0.45)
  } },
  storm: { seed: 4, days: 12, cut: [840, 440, 400, 320], async does(on) { await storm(on); await on.press('.b-shield'); await on.step(1.6) } },
  own: { seed: 1, days: 3, cut: [500, 70, 400, 450], async does(on) { await storm(on); await on.press('.b-shield'); await on.step(1.6); await on.press('.run-threatens button.name'); await on.step(1.2) } },
  far: { seed: 4, days: 12, cut: [0, 620, 400, 180], async does(on) { await on.press('.b-bar [data-b="book:guests"]'); await on.step(0.6); await on.press('.b-win button[data-b="short:far"]'); await on.step(1.6) } },
}
/** Strong fences all round, and a storm told for the first of them. */
const storm = async ({ page, step }: On): Promise<void> => {
  await page.evaluate(() => { const r = (window as Hooked).__run!.run() as unknown as { park: { pens: { id: number; fence: string }[] }; tick: number; storms: unknown }; r.park = { ...r.park, pens: r.park.pens.map((p) => ({ ...p, fence: 'electric' })) }; r.storms = { n: 1, since: 0, now: { pen: r.park.pens[0]!.id, on: r.tick + 400, told: r.tick } } })
  await step(0.5)
}

async function shot(dist: string, name: string, file: string): Promise<void> {
  const { seed, days, does, cut: [x, y, width, height] } = MOMENTS[name]!, server = createServer((q, a) => {
    const path = decodeURIComponent(new URL(q.url ?? '/', 'http://localhost').pathname), f = join(dist, path === '/' ? 'index.html' : path)
    if (!existsSync(f)) return void a.writeHead(404).end()
    a.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' })
    createReadStream(f).pipe(a)
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  const address = server.address(), browser = await chromium.launch({ channel: 'chromium' })
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    await page.addInitScript(keepPointerInPage)
    await page.addInitScript(noCard)
    await page.addInitScript(installStepClock, FRAME)
    await page.goto(`http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}/?day=run&played=careful${name === 'card' ? '' : '&escape=none'}&seed=${seed}&days=${days}`)
    const run = (n: number): Promise<void> => page.evaluate((k) => (window as Hooked).__handClock!.run(k, k - 1), n), step = (s: number): Promise<void> => run(Math.max(1, Math.round((s * 1000) / FRAME)))
    for (let i = 0; i < 400 && !(await page.evaluate(() => (window as Hooked).__run !== undefined)); i++) { await run(2); await page.waitForTimeout(20) }
    await step(0.8)
    await page.keyboard.press('Space')
    await step(0.3)
    const press = async (sel: string): Promise<boolean> => {
      const at = await page.evaluate((s) => { const e = [...document.querySelectorAll<HTMLElement>(s)].find((x) => x.getBoundingClientRect().width > 0); e?.scrollIntoView({ block: 'nearest' }); const r = e?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null }, sel)
      if (at) { await page.mouse.move(at.x - 4, at.y - 3); await page.mouse.move(at.x, at.y); await step(0.1); await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.1) }
      return at !== null
    }
    await does({ page, step, press })
    await page.evaluate(() => (window as Hooked).__handClock!.run(1, 0))
    await page.screenshot({ path: file, clip: { x, y, width, height } })
  } finally { await browser.close(); server.close() }
}
mkdirSync(out, { recursive: true })
const names = Object.keys(MOMENTS).filter((n) => !only || only.includes(n)), files = names.flatMap((n) => [[before, n, join(out, `${n}-before.png`)], [after, n, join(out, `${n}-after.png`)]] as const)
await Promise.all(files.map(([dist, n, file]) => shot(resolve(dist), n, file)))
spawnSync('montage', ['-pointsize', '18', ...files.flatMap(([dist, n, f]) => ['-label', `${n}, ${dist === before ? 'before' : 'after'}`, f]), '-tile', '2x', '-geometry', '480x+8+8', join(out, 'sheet.png')], { stdio: 'inherit' })
