/**
 * One place of an island by day and by night, in a park that was made elsewhere: node tools/look/one-place.ts OUT.jpg day ISLE.json AREA X,Z,HALF | night NIGHT.json [--dist=DIR]
 * ISLE: an island as JSON, its squares as `{ $: 'Uint8Array', cells }`; X, Z and HALF in the area's metres. NIGHT: a night's act as `?state=` takes it, with the player where he is to look from.
 */
import { copyFileSync, createReadStream, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, extname, join } from 'node:path'
import { chromium } from 'playwright'
import { areaSpec, type HeartId } from '../../src/core/data/areas.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { stillPage } from '../drive.ts'

type Hooked = Window & { __areas?: AreasHooks; __still?: boolean }
const [out = 'shot.jpg', when = 'day', file = '', area = 'landing', place = '0,0,120'] = process.argv.slice(2).filter((a) => !a.startsWith('--')), dist = process.argv.find((a) => a.startsWith('--dist='))?.slice(7) ?? 'dist'
mkdirSync(dirname(out), { recursive: true })
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' }
const server = createServer((q, a) => { const f = join(dist, decodeURIComponent(new URL(q.url!, 'http://x').pathname)); if (!existsSync(f)) return void a.writeHead(404).end(); a.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }); createReadStream(f).pipe(a) }).listen(0)
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), state = `way-${process.pid}.json`
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } }), at = `http://127.0.0.1:${(server.address() as { port: number }).port}/index.html`
  page.setDefaultTimeout(400_000)
  page.on('pageerror', (e) => console.log(`page error: ${e.message}`))
  await page.addInitScript(keepPointerInPage)
  if (when === 'night') {
    copyFileSync(file, join(dist, state))
    await page.goto(`${at}?headless=1&seed=1&state=${state}`)
    await page.waitForFunction(() => window.__dino?.ready === true)
    await page.evaluate(() => { for (let i = 0; i < 6; i++) window.__dino!.step(1 / 20) })
  } else {
    const [x, z, half] = place.split(',').map(Number) as [number, number, number], spec = areaSpec(area as HeartId)
    await page.addInitScript(stillPage, true)
    await page.goto(`${at}?areas=1&headless=1&seed=2&days=1`)
    await page.waitForFunction(() => (window as Hooked).__areas !== undefined)
    await page.evaluate(([text, id, view]) => {
      const g = (window as Hooked).__areas!, typed = (_: string, v: { $?: string; cells?: number[] } | null): unknown => (v?.cells && v.$ ? (v.$ === 'Uint8Array' ? Uint8Array : Int16Array).from(v.cells) : v)
      ;(g.run() as { isle: unknown }).isle = JSON.parse(text, typed)
      g.enter(id as HeartId); g.look(view as never); g.step(0.2); g.look(view as never); g.step(0.2)
      ;(window as Hooked).__still = false
      g.step(0.05)
    }, [readFileSync(file, 'utf8'), area, { x: spec.x + x, z: spec.z + z, half }] as const)
  }
  await page.screenshot({ path: out, type: 'jpeg', quality: 85 })
  console.log(out)
} finally { await browser.close(); server.close(); rmSync(join(dist, state), { force: true }) }
