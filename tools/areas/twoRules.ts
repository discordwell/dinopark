// The two rules of the page by day, asked of every place they cover (2026-12-30): the price said first is the price paid; and Escape is one step back, and costs nothing.
//   node tools/areas/twoRules.ts prices isles 1-12      every tile of every tray, every button with a price on every card, and what is drawn over the ground
//   node tools/areas/twoRules.ts prices zoos 1-12       the same of the zoo by the gate
//   node tools/areas/twoRules.ts back isles 1-12 | zoos 1-12     what can be taken up is taken up, Escape (or the right button) is pressed, and the park, the money, the view and the card are held against before
//   --dist=DIR   a build that lies there already (default dist/, which has to be built first); --jobs=N pages at once (3); --list each fault; --json=FILE every row; --only=WORD the kinds with that word in them
// Each seed is another age and another purse (`AGE`, `PURSE`). A price is `short` where more was paid than was said first, `dear` where less, `mute` where he cannot pay it and what he has is not said there,
// `unsaid` where money went and no sum had stood there, and `kept` where what was just bought cannot be had back by one press that is offered.
// The page is the built one, driven by its own buttons, pointer and keys; only what is painted is left out (no draw call reaches the graphics driver), which nothing asked here looks at.
import { spawn } from 'node:child_process'
import { createReadStream, existsSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'
import { chromium, type Page } from 'playwright'
import type { Isle } from '../../src/core/areas/state.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { islePrices, zooPrices } from './twoRules/prices.ts'
import { isleBack, zooBack } from './twoRules/back.ts'

export type Hooked = Window & { __areas?: AreasHooks; __run?: RunHooks; __blind?: boolean; __kept?: unknown }
/** One place asked: which kind of place, which of them, and what is wrong there; '' for nothing. */
export interface Row { readonly kind: string; readonly what: string; readonly fault: '' | 'short' | 'dear' | 'mute' | 'unsaid' | 'kept' | 'dearer first' | 'ground' | 'money' | 'view' | 'card' | 'hand'; readonly says: string }
export interface Asked { readonly page: Page; readonly seed: number; readonly only: string; row(kind: string, what: string, fault: Row['fault'], says?: string): void; step(seconds?: number): Promise<void> }

export const AGE = [4, 8, 12, 18] as const, ZOO_AGE = [3, 6, 9, 12] as const, PURSE = [null, 14, 60, 600] as const
const args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
const [rule = 'prices', where = 'isles', range = '1-12'] = args.filter((a) => !a.startsWith('--'))
const dist = resolve(flag('dist', join(import.meta.dirname, '../../dist'))), only = flag('only', '')
const [from, to = from] = range.split('-').map(Number) as [number, number?]

const TYPES: Readonly<Record<string, string>> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' }

/** One seed on a page of its own. */
async function ask(seed: number): Promise<Row[]> {
  const server = createServer((q, a) => {
    const path = decodeURIComponent(new URL(q.url ?? '/', 'http://localhost').pathname), file = join(dist, path === '/' ? 'index.html' : path)
    if (!file.startsWith(dist + sep) || !existsSync(file)) return void a.writeHead(404).end()
    a.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
    createReadStream(file).pipe(a)
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  const address = server.address(), port = typeof address === 'object' && address ? address.port : 0
  const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), rows: Row[] = []
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    page.setDefaultTimeout(120_000)
    await page.addInitScript(keepPointerInPage)
    await page.addInitScript(() => {
      for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer'] as const) {
        const does = WebGL2RenderingContext.prototype[name] as (...a: unknown[]) => void
        ;(WebGL2RenderingContext.prototype as unknown as Record<string, unknown>)[name] = function (this: WebGL2RenderingContext, ...a: unknown[]) { if (!(window as Hooked).__blind) does.apply(this, a) }
      }
      ;(window as Hooked).__blind = true
    })
    page.on('pageerror', (e) => rows.push({ kind: 'page', what: 'threw', fault: 'ground', says: e.message }))
    const age = (where === 'isles' ? AGE : ZOO_AGE)[(seed - 1) % 4]!, purse = PURSE[Math.floor((seed - 1) / 4 + seed) % 4]!
    await page.goto(`http://127.0.0.1:${port}/?headless=1&seed=${seed}&days=${age}${where === 'isles' ? '&areas=1' : '&day=run&played=careful&escape=none'}`)
    await page.waitForFunction(() => (window as Hooked).__areas !== undefined || (window as Hooked).__run !== undefined)
    const step = (s = 0.2): Promise<void> => page.evaluate((n) => { const w = window as Hooked, g = (w.__areas ?? w.__run)!; for (let left = n; left > 0.001; left -= 0.15) g.step(Math.min(0.15, left)) }, s)
    await step(0.8)
    await page.keyboard.press('Space')
    await page.evaluate(() => { const w = window as Hooked, g = w.__areas; if (g && g.run().escape) g.answer() })
    await step(0.4)
    if (purse !== null) await page.evaluate((m) => { const w = window as Hooked; if (w.__areas) { const r = w.__areas.run() as { isle: Isle }; r.isle = { ...r.isle, cashM: m } } else { const r = w.__run!.run() as { park: { cashM: number } }; r.park = { ...r.park, cashM: m } } }, purse)
    await step(0.2)
    const asked: Asked = { page, seed, only, step, row: (kind, what, fault, says = '') => { rows.push({ kind, what, fault, says }) } }
    await (rule === 'prices' ? (where === 'isles' ? islePrices : zooPrices) : where === 'isles' ? isleBack : zooBack)(asked)
  } finally {
    await browser.close()
    server.close()
  }
  return rows
}

if (args.includes('--one')) {
  const rows = await ask(from)
  process.stdout.write(`\n@@${JSON.stringify(rows)}\n`, () => process.exit(0))
} else {
  const seeds = Array.from({ length: to! - from + 1 }, (_, i) => from + i), all: (Row & { readonly seed: number })[] = [], broke: string[] = []
  // Each part of a seed is a page of its own, so that none takes much over a minute.
  const parts = only ? [only] : rule === 'back' ? ['tray', 'card'] : where === 'isles' ? ['tile', 'hand', 'card', 'drawn', 'others'] : ['tile', 'hand', 'card']
  const one = ([seed, part]: readonly [number, string]): Promise<void> => new Promise((done) => {
    const child = spawn(process.execPath, [import.meta.filename, rule, where, String(seed), '--one', `--dist=${dist}`, `--only=${part}`], { stdio: ['ignore', 'pipe', 'pipe'] })
    let out = '', err = ''
    child.stdout.on('data', (d: Buffer) => (out += String(d)))
    child.stderr.on('data', (d: Buffer) => (err += String(d)))
    child.on('close', () => {
      const line = out.split('\n').find((l) => l.startsWith('@@'))
      if (line) all.push(...(JSON.parse(line.slice(2)) as Row[]).filter((r, i, rows) => r.kind !== 'page' || rows.findIndex((x) => x.says === r.says) === i).map((r) => ({ ...r, seed })))
      else broke.push(`${seed} ${part}: ${err.split('\n').slice(0, 6).join(' / ').slice(0, 600)}`)
      done()
    })
  })
  const waiting = seeds.flatMap((s) => parts.map((p) => [s, p] as const))
  await Promise.all(Array.from({ length: Number(flag('jobs', '3')) }, async () => { for (let s = waiting.shift(); s !== undefined; s = waiting.shift()) await one(s) }))
  const kinds = [...new Set(all.map((r) => r.kind))].sort()
  console.log(`${rule} on ${where} ${range}\n${'what'.padEnd(30)}${'asked'.padStart(7)}${'wrong'.padStart(7)}   how`)
  for (const k of kinds) {
    const of = all.filter((r) => r.kind === k), bad = of.filter((r) => r.fault), by = [...new Set(bad.map((r) => r.fault))].map((f) => `${f} ${bad.filter((r) => r.fault === f).length}`)
    console.log(`${k.padEnd(30)}${String(of.length).padStart(7)}${String(bad.length).padStart(7)}   ${by.join(', ')}`)
  }
  console.log(`${'all'.padEnd(30)}${String(all.length).padStart(7)}${String(all.filter((r) => r.fault).length).padStart(7)}`)
  if (args.includes('--list')) for (const r of all.filter((x) => x.fault)) console.log(`  ${r.seed} ${r.kind}: ${r.what}: ${r.fault}. ${r.says}`)
  for (const b of broke) console.log(`BROKE OFF ${b}`)
  if (flag('json', '')) writeFileSync(flag('json', ''), JSON.stringify(all))
  if (broke.length) process.exitCode = 1
}
export type { HeartId }
