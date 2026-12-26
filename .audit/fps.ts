// pictures a second on this Mac's own graphics card: node .audit/fps.ts 'QUERY' [builds with vite first unless DRIVE_NO_BUILD=1]
// the same zoo at noon, on its last day's walk with eight of them, and under all the rockets; and the page's own milliseconds a frame
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { build } from 'vite'
import type { RunHooks } from '../src/game/running/runGame.ts'

type W = { __run?: RunHooks }
const root = resolve(import.meta.dirname, '..'), dist = '/private/tmp/claude-501/s/099861410023/scratchpad/evening/dist', [, , query = 'seed=5&played=careful&days=12&coasters=good&lines=good&cash=200'] = process.argv
if (process.env.DRIVE_NO_BUILD !== '1') await build({ root, configFile: false, base: './', logLevel: 'error', build: { outDir: dist, emptyOutDir: true, rolldownOptions: { input: { game: join(root, 'index.html') } } }, worker: { rolldownOptions: { output: { entryFileNames: 'assets/w-[hash].js' } } } })
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' }
const server = createServer((q, s) => { const p = join(dist, decodeURIComponent(new URL(q.url!, 'http://x').pathname)); readFile(p).then((b) => { s.setHeader('content-type', TYPES[extname(p)] ?? 'application/octet-stream'); s.end(b) }, () => { s.statusCode = 404; s.end() }) })
await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
const { port } = server.address() as { port: number }
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
page.setDefaultTimeout(600_000)
await page.goto(`http://127.0.0.1:${port}/index.html?day=run&${query}&escape=none`)
await page.waitForFunction(() => (window as W).__run !== undefined)
console.log('card', await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2')!, e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?' }))
const measure = (what: string) => page.evaluate(async (what) => {
  const run = (window as W).__run!, frames: number[] = []
  let last = performance.now()
  await new Promise<void>((done) => { const f = (now: number): void => { frames.push(now - last); last = now; if (frames.length < 420) requestAnimationFrame(f); else done() }; requestAnimationFrame(f) })
  const s = frames.slice(20).sort((a, b) => a - b), sum = s.reduce((n, x) => n + x, 0)
  return `${what}: ${(1000 / (sum / s.length)).toFixed(1)} pictures a second; a frame ${s[s.length >> 1]!.toFixed(1)} ms in the middle, ${s[Math.floor(s.length * 0.95)]!.toFixed(1)} at the 95th, ${s.at(-1)!.toFixed(0)} the longest; tick ${run.run().tick % 1080}, ${run.walkers().length} walk`
}, what)
await page.evaluate(() => {
  const run = (window as W).__run!, r = run.run()
  let days = 0
  while ((r.stage !== 'closing' || (r.move?.month ?? 0) < 3) && days++ < 20) { run.skip(1080 - (run.run().tick % 1080) + 80); if (r.sealed) run.enter({ kind: 'open' } as never) }
  run.enter({ kind: 'lastDay', walk: r.park.pens.slice(0, 8).map((p, i) => ({ pen: p.id, float: i % 2 === 0 })), sky: r.park.pens.slice(0, 6).map((p) => p.id), ride: r.park.coasters?.find((c) => c.open !== undefined)?.id ?? r.park.lines?.[0]?.id ?? null, face: r.park.pens[0]!.id, ahead: 0 } as never)
  run.speed(0)
})
const to = (t: number) => page.evaluate((t) => { const run = (window as W).__run!; run.skip(t - (run.run().tick % 1080)) }, t)
await page.waitForTimeout(3000)
await to(380); await page.waitForTimeout(2500); console.log(await measure('noon'))
await to(740); await page.waitForTimeout(2500); console.log(await measure('the town stands, twenty to six'))
await to(850); await page.waitForTimeout(3500); console.log(await measure('the walk'))
await to(985); await page.waitForTimeout(3500); console.log(await measure('the sky'))
await to(1001); await page.waitForTimeout(2500); console.log(await measure('all the rockets')); await page.waitForTimeout(3000); console.log(await measure('all the rockets, on'))
await browser.close()
server.close()
