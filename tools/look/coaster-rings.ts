/**
 * The rings of a half-drawn coaster on the page, once it is known which of them lead nowhere: node tools/look/coaster-rings.ts OUT TRACK.json SEED DAYS [--dist=DIR]
 * TRACK: `{ station, before }`, a track laid so far on the zoo the page plays by itself (day=1&played=careful). It is put there in chalk, as the page keeps it, and gone on with from its tile. Two pictures: as the hand comes to it, and with every ring known.
 */
import { createReadStream, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { chromium } from 'playwright'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { stillPage } from '../drive.ts'

type Hooked = Window & { __run?: RunHooks; __still?: boolean; __hideLost?: boolean }
const [out = 'shots', file = '', seed = '5', days = '8'] = process.argv.slice(2).filter((a) => !a.startsWith('--')), dist = process.argv.find((a) => a.startsWith('--dist='))?.slice(7) ?? 'dist'
const { station, before } = JSON.parse(readFileSync(file, 'utf8')) as { station: { corner: number }; before: { cell: number }[] }
mkdirSync(out, { recursive: true })
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' }
const server = createServer((q, a) => { const f = join(dist, new URL(q.url!, 'http://x').pathname); if (!existsSync(f)) return void a.writeHead(404).end(); a.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }); createReadStream(f).pipe(a) }).listen(0)
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.setDefaultTimeout(120_000)
  page.on('pageerror', (e) => console.log(`page error: ${e.message}`))
  await page.addInitScript(keepPointerInPage)
  await page.addInitScript(stillPage, true)
  await page.goto(`http://127.0.0.1:${(server.address() as { port: number }).port}/index.html?day=1&played=careful&headless=1&escape=none&seed=${seed}&days=${days}`)
  await page.waitForFunction(() => (window as Hooked).__run !== undefined)
  const step = (s: number): Promise<void> => page.evaluate((n) => (window as Hooked).__run!.step(n), s)
  await step(0.5)
  const kept = await page.evaluate((c) => (window as Hooked).__run!.act({ type: 'coaster', do: 'chalk', chalk: { ...c, after: [] } } as never), { station, before })
  console.log(`in chalk: ${kept}`)
  await step(0.3)
  const press = async (sel: string): Promise<boolean> => { const b = await page.evaluate((s) => { const e = [...document.querySelectorAll<HTMLElement>(s)].find((x) => x.getBoundingClientRect().width > 0), r = e?.getBoundingClientRect(); return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null }, sel); if (b) { await page.mouse.move(b.x, b.y); await step(0.05); await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.3) } return b !== null }
  console.log(`tray: ${await press('.b-sign[data-sign="rides"]')}, tile: ${await press('[data-id="coaster:lay"]')}`)
  const head = before.at(-1)!.cell, middle = (c: number): { x: number; z: number } => ({ x: ((c % 30) + 0.5) * 24, z: (Math.floor(c / 30) + 0.5) * 24 })
  // The view over where the track ends, the pointer on that.
  const at = await page.evaluate((c) => (window as Hooked).__run!.screenAt(c), head)
  if (at) await page.mouse.move(at.x, at.y)
  await step(0.3)
  const shot = async (name: string): Promise<void> => { await page.evaluate(() => { (window as Hooked).__still = false }); await step(0.05); await page.screenshot({ path: join(out, name), type: 'jpeg', quality: 85 }); await page.evaluate(() => { (window as Hooked).__still = true }) }
  await shot(`rings-${seed}-first.jpg`)
  // As many pictures as a player has in some twenty seconds.
  for (let n = 0; n < 24; n++) await page.evaluate(() => { for (let k = 0; k < 50; k++) (window as Hooked).__run!.step(1 / 60) })
  await shot(`rings-${seed}-red.jpg`)
  await page.evaluate(() => { (window as Hooked).__hideLost = true })
  if (at) { await page.mouse.move(at.x + 30, at.y + 20); await step(0.2); await page.mouse.move(at.x, at.y) }
  for (let n = 0; n < 4; n++) await step(0.3)
  await shot(`rings-${seed}-hidden.jpg`)
  console.log(JSON.stringify(middle(head)), await page.evaluate(() => document.querySelector<HTMLElement>('.run-hand')?.innerText ?? ''))
} finally { await browser.close(); server.close() }
