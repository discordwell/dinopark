// why does the clock stand in fps.ts? The same page in real time: tick, whether it is paused and what is open, each second: node .audit/stands.ts TICK SECONDS
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { chromium } from 'playwright'
import type { RunHooks } from '../src/game/running/runGame.ts'

type W = { __run?: RunHooks }
const dist = '/private/tmp/claude-501/s/099861410023/scratchpad/evening/dist', [, , at = '850', seconds = '12', query = 'seed=5&played=careful&days=12&coasters=good&lines=good&cash=200'] = process.argv
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' }
const server = createServer((q, s) => { const p = join(dist, decodeURIComponent(new URL(q.url!, 'http://x').pathname)); readFile(p).then((b) => { s.setHeader('content-type', TYPES[extname(p)] ?? 'application/octet-stream'); s.end(b) }, () => { s.statusCode = 404; s.end() }) })
await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
const { port } = server.address() as { port: number }
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.setDefaultTimeout(600_000)
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 400)) })
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message))
await page.goto(`http://127.0.0.1:${port}/index.html?day=run&${query}&escape=none`)
await page.waitForFunction(() => (window as W).__run !== undefined)
await page.evaluate(() => {
  const run = (window as W).__run!, r = run.run()
  let days = 0
  while ((r.stage !== 'closing' || (r.move?.month ?? 0) < 3) && days++ < 20) { run.skip(1080 - (run.run().tick % 1080) + 80); if (r.sealed) run.enter({ kind: 'open' } as never) }
  run.enter({ kind: 'lastDay', walk: r.park.pens.slice(0, 8).map((p, i) => ({ pen: p.id, float: i % 2 === 0 })), sky: r.park.pens.slice(0, 6).map((p) => p.id), ride: r.park.coasters?.find((c) => c.open !== undefined)?.id ?? null, face: r.park.pens[0]!.id, ahead: 0 } as never)
  run.speed(0)
})
await page.waitForTimeout(3000)
const look = () => page.evaluate(() => {
  const open = [...document.querySelectorAll<HTMLElement>('.overlay > *')].filter((e) => !e.hidden && e.getBoundingClientRect().width > 0 && getComputedStyle(e).opacity !== '0').map((e) => e.className.split(' ').slice(0, 2).join('.')), run = (window as W).__run!
  const r = run.run() as unknown as Record<string, unknown>; return JSON.stringify({ tick: run.run().tick % 1080, stage: r.stage, sealed: r.sealed, escape: !!r.escape, cut: !!r.cut, control: run.control() !== null, over: r.over, kept: run.keepsake() !== null, last: run.walkers().at(-1)?.is, first: run.walkers().map((w) => w.is + Math.round(w.x)).join(' '), day: r.lastDay && (r.lastDay as { on: number }).on, today: run.run().park.day, walks: document.querySelector('.overlay.walks') !== null, pause: document.querySelector('[data-do=pause]')?.className, hidden: document.hidden, focus: document.hasFocus(), })
})
console.log('before', await look())
await page.evaluate((t) => { const run = (window as W).__run!; run.skip(t - (run.run().tick % 1080)) }, Number(at))
for (let i = 0; i < Number(seconds); i++) { await page.waitForTimeout(1000); console.log(i + 1, await look()) }
await browser.close()
server.close()
