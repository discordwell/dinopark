// What a picture of the day's page costs the page itself (its script, styles and layout; no draw call reaches the graphics driver), in two builds by turns, so that neither has the quieter machine:
//   node tools/areas/frameMs.ts DIST_A DIST_B      the island over a zone, with a pen in the hand, and the zoo with a coaster's card open: the middle and the slow end of 240 pictures each, in milliseconds
import { createReadStream, existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { keepPointerInPage } from '../proof/pagePointer.ts'
import type { Hooked } from './twoRules/harness.ts'

const TYPES: Readonly<Record<string, string>> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
const serve = (dist: string): Promise<number> => new Promise((done) => { const s = createServer((q, a) => { const p = decodeURIComponent(new URL(q.url ?? '/', 'http://x').pathname), f = join(dist, p === '/' ? 'index.html' : p); if (!existsSync(f)) return void a.writeHead(404).end(); a.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }); createReadStream(f).pipe(a) }); s.listen(0, '127.0.0.1', () => { const at = s.address(); done(typeof at === 'object' && at ? at.port : 0) }) })
const builds = process.argv.slice(2, 4).map((d) => resolve(d)), browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const SCENES = [['island', 'areas=1&headless=1&seed=5&days=14', ''], ['island, a pen in the hand', 'areas=1&headless=1&seed=5&days=14', '.ar .tools .tile'], ['zoo, a coaster open', 'headless=1&day=run&seed=5&played=careful&days=9&coasters=good&escape=none', '.fb-pal [data-id^="coaster:"]']] as const
for (const [name, query, tile] of SCENES) {
  const pages = await Promise.all(builds.map(async (dist) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    await page.addInitScript(keepPointerInPage)
    await page.addInitScript(() => { for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer']) (WebGL2RenderingContext.prototype as unknown as Record<string, unknown>)[n] = () => {} })
    await page.goto(`http://127.0.0.1:${await serve(dist)}/?${query}`); await page.waitForFunction(() => (window as Hooked).__areas ?? (window as Hooked).__run)
    await page.evaluate((sel) => {
      const w = window as Hooked, g = (w.__areas ?? w.__run)!, steps = (n: number): void => { for (let i = 0; i < n; i++) g.step(0.033) }
      steps(8)
      if (w.__areas) { const a = w.__areas.isle().areas[0]!.id, r = w.__areas.run() as unknown as { isle: object }; w.__areas.enter(a); r.isle = { ...r.isle, cashM: 600 }; steps(40) }
      if (sel) { document.querySelector<HTMLElement>(`.b-sign[data-sign="${w.__areas ? 'animals' : 'rides'}"]`)?.click(); steps(6); document.querySelector<HTMLElement>(sel)?.click(); steps(20) }
    }, tile)
    await page.mouse.move(620, 330)
    return page
  }))
  const took = builds.map((): number[] => [])
  for (let round = 0; round < 8; round++) for (const [i, page] of pages.entries()) took[i]!.push(...(await page.evaluate(() => { const w = window as Hooked, g = (w.__areas ?? w.__run)!; return Array.from({ length: 30 }, () => { const t = performance.now(); g.step(0.033); void document.body.offsetHeight; return performance.now() - t }) })))
  for (const [i, all] of took.entries()) { const s = all.sort((a, b) => a - b); console.log(`${name.padEnd(28)} ${i ? 'B' : 'A'}  middle ${s[s.length >> 1]!.toFixed(2)} ms, one in ten over ${s[Math.floor(s.length * 0.9)]!.toFixed(2)} ms`) }
  for (const page of pages) await page.close()
}
await browser.close()
process.exit(0)
