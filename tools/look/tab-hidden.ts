// Usage: node tools/look/tab-hidden.ts <dist dir> [--query '?park=compact&attack=door'] [--away 10] [--after 90] [--headed [--minimize]]
// --headed opens a windowed Chromium (run it under xvfb-run): headless Chromium keeps every tab 'visible', so only a
// windowed one hides the page when another tab comes to the front.
// Look round twenty-eight, step 6 (look r27: once the canvas had been hidden and shown again, software GL drew at 0.3 frames a
// second for minutes): does a real tab switch do the same? Opens the built page as the strangers' hand does (one Chromium,
// software GL, 1280x800), at the park's door, and counts frames a second (requestAnimationFrame over 4 s) standing still;
// then opens a second tab in the same window and brings it to the front for --away seconds (the page's
// document.visibilityState goes 'hidden', as when a player switches tabs), brings the page back, and counts again every
// 10 s for --after seconds. Prints the visibility the page saw, and each count.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { loadavg } from 'node:os'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { chromium } from 'playwright'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const dist = resolve(args[0] ?? 'dist')
const query = flag('--query', '?park=compact&attack=door')
const away = Number(flag('--away', '10'))
const after = Number(flag('--after', '90'))
const headed = args.includes('--headed')
const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' }
const server = createServer((req, res) => {
  const path = decodeURIComponent((req.url ?? '/').split('?')[0]!)
  let file = join(dist, path)
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (!existsSync(file)) file = join(dist, 'index.html')
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(res)
})
await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
const port = (server.address() as { port: number }).port

const browser = await chromium.launch({ headless: !headed, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
const page = await context.newPage()
page.setDefaultTimeout(600_000)
const fps = (): Promise<number> =>
  page.evaluate(() => new Promise<number>((done) => {
    let frames = 0
    const start = performance.now()
    const tick = (): void => {
      frames++
      if (performance.now() - start < 4000) requestAnimationFrame(tick)
      else done(frames / ((performance.now() - start) / 1000))
    }
    requestAnimationFrame(tick)
  }))
const t0 = Date.now()
const clock = (): string => `${((Date.now() - t0) / 1000).toFixed(0)} s (load ${loadavg()[0]!.toFixed(1)})`

await page.goto(`http://127.0.0.1:${port}/${query}`)
await page.waitForFunction(() => (window as unknown as { __dino?: { ready?: boolean } }).__dino?.ready === true, undefined, { timeout: 0 })
await page.evaluate(() => {
  const w = window as unknown as { __seen: string[] }
  w.__seen = [document.visibilityState]
  document.addEventListener('visibilitychange', () => w.__seen.push(`${document.visibilityState}@${Math.round(performance.now())}`))
})
await page.waitForTimeout(3000)
for (let i = 0; i < 2; i++) console.log(`${clock()} before: ${(await fps()).toFixed(2)} fps`)
// Away: a second tab in front; with --minimize (windowed only) the page's window is minimized instead, which is how a
// windowed Chromium under Xvfb hides a page (Playwright opens each new page in its own window, so a tab never covers it).
const minimize = args.includes('--minimize')
const cdp = minimize ? await context.newCDPSession(page) : null
const windowId = cdp ? ((await cdp.send('Browser.getWindowForTarget')) as { windowId: number }).windowId : 0
const other = minimize ? null : await context.newPage()
if (cdp) await cdp.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'minimized' } })
else {
  await other!.goto('about:blank')
  await other!.bringToFront()
}
await page.waitForTimeout(away * 1000)
const hidden = await page.evaluate(() => document.visibilityState)
if (cdp) await cdp.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'normal' } })
await page.bringToFront()
await other?.close()
console.log(`${clock()} away ${away} s; the page saw ${hidden} while away; visibility changes ${JSON.stringify(await page.evaluate(() => (window as unknown as { __seen: string[] }).__seen))}`)
const end = Date.now() + after * 1000
while (Date.now() < end) {
  console.log(`${clock()} back: ${(await fps()).toFixed(2)} fps`)
  await page.waitForTimeout(6000)
}
await browser.close()
server.close()
