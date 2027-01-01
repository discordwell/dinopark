// An animal's card at its first picture and two seconds on, the clock standing, of two builds one under the other: what came in over its buttons (2026-12-31; counted by `threeRules.ts still`).
//   node tools/areas/still-shots.ts OUT NAME=DIST [NAME=DIST] --seeds=1,2     pictures OUT/<seed>-<animal>-<name>-<first|then>.png, cut to the card, and what moved by how much
// The animal is the first of each island whose card says something more in those two seconds.
import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'
import { chromium, type Page } from 'playwright'
import { AGE, type Hooked } from './twoRules/harness.ts'

const args = process.argv.slice(2), [out = 'shots', ...builds] = args.filter((a) => !a.startsWith('--')), seeds = (args.find((a) => a.startsWith('--seeds='))?.slice(8) ?? '1,2').split(',').map(Number)
const TYPES: Readonly<Record<string, string>> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' }
const card = (page: Page): Promise<{ readonly text: string; readonly sell: number; readonly box: { readonly x: number; readonly y: number; readonly width: number; readonly height: number } } | null> => page.evaluate(() => {
  const c = document.querySelector<HTMLElement>('.run-animal'), r = c?.getBoundingClientRect(), b = c?.querySelector('[data-action="sell"]')?.getBoundingClientRect()
  return c && r?.width && b ? { text: c.querySelector<HTMLElement>('.paper')!.innerText.replace(/\s+/g, ' '), sell: b.top, box: { x: r.left, y: r.top, width: r.width, height: r.height } } : null
})

mkdirSync(out, { recursive: true })
const meant = new Map<number, string>()
for (const build of builds) {
  const [name, dir] = build.split('=') as [string, string], dist = resolve(dir)
  const server = createServer((q, a) => {
    const path = decodeURIComponent(new URL(q.url ?? '/', 'http://localhost').pathname), file = join(dist, path === '/' ? 'index.html' : path)
    if (!file.startsWith(dist + sep) || !existsSync(file)) return void a.writeHead(404).end()
    a.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
    createReadStream(file).pipe(a)
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  const at = server.address(), browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    for (const seed of seeds) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), step = (n: number, s: number): Promise<void> => page.evaluate(([k, by]) => { for (let i = 0; i < k!; i++) (window as Hooked).__areas!.step(by!) }, [n, s])
      await page.goto(`http://127.0.0.1:${typeof at === 'object' && at ? at.port : 0}/?headless=1&areas=1&seed=${seed}&days=${AGE[(seed - 1) % 4]}`)
      await page.waitForFunction(() => (window as Hooked).__areas !== undefined, undefined, { timeout: 180_000 })
      await step(6, 0.15); await page.keyboard.press('Space'); await step(3, 0.15)
      const pens = await page.evaluate(() => (window as Hooked).__areas!.isle().areas.flatMap((a) => a.site.pens.map((p) => ({ key: `to:pen|${p.id}|${a.id}`, name: p.name }))))
      for (const p of meant.has(seed) ? pens.filter((x) => x.name === meant.get(seed)) : pens) {
        for (let i = 0; i < 3; i++) await page.keyboard.press('Escape')
        await page.evaluate(() => document.querySelector<HTMLElement>('.b-bar [data-b="book:guests"]:not(.on)')?.click()); await step(2, 0.15)
        await page.evaluate((k) => document.querySelector<HTMLElement>(`.b-win [data-b="${k}"]`)?.click(), p.key)
        await step(1, 1 / 60)
        const first = await card(page), shot = first && (await page.screenshot({ clip: first.box }))
        await step(120, 1 / 60)
        const then = await card(page)
        if (!first || !then || !shot || (!meant.has(seed) && then.text.length < first.text.length + 12)) continue
        meant.set(seed, p.name)
        writeFileSync(join(out, `${seed}-${p.name}-${name}-first.png`), shot)
        await page.screenshot({ clip: then.box, path: join(out, `${seed}-${p.name}-${name}-then.png`) })
        console.log(`${name}, island ${seed}, ${p.name}: "Sell" went ${(then.sell - first.sell).toFixed(0)} px. First: ${first.text.slice(0, 170)} ... Then: ${then.text.slice(0, 170)}`)
        break
      }
      await page.close()
    }
  } finally { await browser.close(); server.close() }
}
