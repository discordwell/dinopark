// An animal's card at its first picture and two seconds on, the clock standing, of two builds one under the other: what came in over its buttons (2026-12-31; counted by `threeRules.ts still`).
//   node tools/areas/still-shots.ts OUT NAME=DIST [NAME=DIST] --seeds=1,2 [--kept=DIR: games as threeRules.ts keeps them]     pictures OUT/<seed>-<animal>-<name>-<first|then>.png, cut to the card, and what moved by how much
// The animal is the first of each island whose buttons go elsewhere in those two seconds, in the first of the builds.
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'
import { chromium, type Page } from 'playwright'
import { cellOf, sideOf, xOf, yOf } from '../../src/core/frontback/park.ts'
import { AGE, type Asked, type Hooked } from './twoRules/harness.ts'
import { clear, isleOf } from './twoRules/page.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { over, spot } from './twoRules/prices.ts'

const args = process.argv.slice(2), [out = 'shots', ...builds] = args.filter((a) => !a.startsWith('--')), seeds = (args.find((a) => a.startsWith('--seeds='))?.slice(8) ?? '1,2').split(',').map(Number), kept = args.find((a) => a.startsWith('--kept='))?.slice(7)
const TYPES: Readonly<Record<string, string>> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' }
const card = (page: Page): Promise<{ readonly text: string; readonly sell: number; readonly box: { readonly x: number; readonly y: number; readonly width: number; readonly height: number } } | null> => page.evaluate(() => {
  const c = document.querySelector<HTMLElement>('.run-animal'), r = c?.getBoundingClientRect(), b = c?.querySelector('.do [data-action="sell"]')?.getBoundingClientRect()
  return c && r?.width && b ? { text: c.querySelector<HTMLElement>('.paper')!.innerText.replace(/\s+/g, ' '), sell: b.top, box: { x: r.left, y: r.top, width: r.width, height: r.height } } : null
})

mkdirSync(out, { recursive: true })
const meant = new Map<number, string>()
// The first build is opened once more than the rest, to find them: what is found out on a page is known there the next time.
for (const build of [builds[0]!, ...builds]) {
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
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), age = AGE[(seed - 1) % 4]!, file = kept ? join(kept, `isles-${seed}-${age}.json`) : '', lies = file !== '' && existsSync(file), step = (n: number, s: number): Promise<void> => page.evaluate(([k, by]) => { for (let i = 0; i < k!; i++) (window as Hooked).__areas!.step(by!) }, [n, s])
      page.setDefaultTimeout(180_000)
      await page.addInitScript(keepPointerInPage)
      // Only what is photographed is drawn: each picture in software takes as long as a hundred that are not.
      await page.addInitScript(() => {
        for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer'] as const) {
          const does = WebGL2RenderingContext.prototype[name] as (...a: unknown[]) => void
          ;(WebGL2RenderingContext.prototype as unknown as Record<string, unknown>)[name] = function (this: WebGL2RenderingContext, ...a: unknown[]) { if (!(window as Hooked).__blind) does.apply(this, a) }
        }
        ;(window as Hooked).__blind = true
      })
      const blind = (is: boolean): Promise<void> => page.evaluate((b) => { (window as Hooked).__blind = b }, is)
      if (lies) await page.addInitScript((text) => window.localStorage.setItem('dinopark.areas', text), readFileSync(file, 'utf8'))
      await page.goto(`http://127.0.0.1:${typeof at === 'object' && at ? at.port : 0}/?headless=1&areas=1&seed=${seed}&days=${age}${lies ? '&kept=1' : ''}`)
      await page.waitForFunction(() => (window as Hooked).__areas !== undefined, undefined, { timeout: 180_000 })
      await step(6, 0.15); await page.keyboard.press('Space'); await step(3, 0.15)
      // How a card slides in is no line that jumps.
      await page.addStyleTag({ content: '*,*::before,*::after{animation-duration:0s!important;transition-duration:0s!important}' })
      const asked = { page, step: (by = 0.2) => step(Math.max(1, Math.round(by / 0.05)), 0.05) } as unknown as Asked, pens = (await isleOf(page)).areas.flatMap((a) => a.site.pens.map((p) => ({ area: a.id, name: p.name, at: cellOf(xOf(p.corner) + (sideOf(p) >> 1), yOf(p.corner) + (sideOf(p) >> 1)) })))
      for (const p of meant.has(seed) ? pens.filter((x) => x.name === meant.get(seed)) : pens) {
        await clear(asked); await over(asked, p.area, p.at, 150)
        const to = await spot(asked, p.area, p.at)
        await page.mouse.move(to.x - 4, to.y - 2); await page.mouse.move(to.x, to.y); await step(4, 0.05); await page.mouse.down(); await step(1, 0.05); await page.mouse.up()
        const draws = meant.has(seed)
        let first = await card(page)
        for (let k = 0; k < 12 && !first; k++) { await step(1, 1 / 60); first = await card(page) }
        if (draws && first) { await blind(false); await step(1, 1 / 600) }
        const shot = draws && first ? await page.screenshot({ clip: first.box }) : null
        await blind(true); await step(150, 1 / 60)
        const then = await card(page)
        if (!first || !then) continue
        if (!draws) { if (Math.abs(then.sell - first.sell) > 8) meant.set(seed, p.name); else continue; break }
        await blind(false); await step(1, 1 / 60)
        writeFileSync(join(out, `${seed}-${p.name}-${name}-first.png`), shot!)
        await page.screenshot({ clip: then.box, path: join(out, `${seed}-${p.name}-${name}-then.png`) })
        console.log(`${name}, island ${seed}, ${p.name}: "Sell" went ${(then.sell - first.sell).toFixed(0)} px. First: ${first.text.slice(0, 170)} ... Then: ${then.text.slice(0, 170)}`)
        break
      }
      await page.close()
    }
  } finally { await browser.close(); server.close() }
}
