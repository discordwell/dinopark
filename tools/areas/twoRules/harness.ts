/** The page as tools/areas/twoRules.ts and threeRules.ts ask it: one seed on a page of its own, another age and another purse for each, and the table of what is wrong. */
import { spawn } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'
import { chromium, type Page } from 'playwright'
import type { Isle } from '../../../src/core/areas/state.ts'
import type { HeartId } from '../../../src/core/data/areas.ts'
import type { AreasHooks } from '../../../src/game/areas/areasGame.ts'
import type { RunHooks } from '../../../src/game/running/runGame.ts'
import { keepPointerInPage } from '../../proof/pagePointer.ts'
import { noCard } from '../noCard.ts'
import { keptGame, keptNames, type KeptGame } from '../keptGames.ts'

export type Hooked = Window & { __areas?: AreasHooks; __run?: RunHooks; __blind?: boolean; __kept?: unknown }
/** One place asked: which kind of place, which of them, and what is wrong there; '' for nothing. */
export interface Row { readonly kind: string; readonly what: string; /** One word for how it is wrong; '' for right. */ readonly fault: string; readonly says: string }
/** What a tool asks: of the islands and of the zoos, and into which parts a seed is cut, each on a page of its own, so that none takes much over a minute. */
export interface Rule { /** In the zoo one may break out by itself: its line is asked for. */ readonly escapes?: true; readonly isles: (asked: Asked) => Promise<void>; readonly zoos: (asked: Asked) => Promise<void>; readonly parts: Readonly<Record<'isles' | 'zoos', readonly string[]>> }
export interface Asked { readonly page: Page; readonly seed: number; readonly only: string; /** All there is to ask on each seed, and not a third of it, another for each. */ readonly every: boolean; row(kind: string, what: string, fault: Row['fault'], says?: string): void; step(seconds?: number): Promise<void> }

export const AGE = [4, 8, 12, 18] as const, ZOO_AGE = [3, 6, 9, 12] as const, PURSE = [null, 14, 60, 600] as const
const TYPES: Readonly<Record<string, string>> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' }
/** A built page that lies in a folder, on a port of its own. */
export async function serveDist(dist: string): Promise<{ readonly url: string; close(): void }> {
  const server = createServer((q, a) => {
    const path = decodeURIComponent(new URL(q.url ?? '/', 'http://localhost').pathname), file = join(dist, path === '/' ? 'index.html' : path)
    if (!file.startsWith(dist + sep) || !existsSync(file)) return void a.writeHead(404).end()
    a.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
    createReadStream(file).pipe(a)
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  const address = server.address()
  return { url: `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`, close: () => void server.close() }
}
/** What of a list this seed asks. */
export const itsShare = <T>({ every, seed }: Pick<Asked, 'every' | 'seed'>, all: readonly T[]): readonly T[] => (every ? all : all.filter((_, i) => (i + seed) % 3 === 0))
/** `file`: the tool, which is started anew for each part of a seed; `rules`: what it can be asked. */
export async function runRules(file: string, rules: Readonly<Record<string, Rule>>): Promise<void> {
  const args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
  const [rule = Object.keys(rules)[0]!, where = 'isles', range = '1-12'] = args.filter((a) => !a.startsWith('--')) as [string?, ('isles' | 'zoos')?, string?], asks = rules[rule]!
  const dist = resolve(flag('dist', join(import.meta.dirname, '../../../dist'))), only = flag('only', ''), kept = flag('kept', '') && resolve(flag('kept', ''))
  const [from, to = from] = range.split('-').map(Number) as [number, number?]
  // `games C236,B247` (or `games all`): games that players have kept, each asked as the zoo or the island it is (keptGames.ts); --games=DIR says where they lie.
  const gamesAt = resolve(flag('games', 'boat-in/games')), games = where === ('games' as string)
  // What a scripted player leaves out of himself, and people do not: a coaster and gondolas in his zoo, and animals bred toward one he has drawn.
  const more = args.includes('--rides') ? (where === 'zoos' ? '&lines=good&coasters=good' : '&coasters=good&breeds=goal') : ''

  /** One seed, or one kept game, on a page of its own. */
  async function ask(seed: number, game: KeptGame | null): Promise<Row[]> {
    const where = game ? game.where : (args.filter((a) => !a.startsWith('--'))[1] ?? 'isles') as 'isles' | 'zoos'
    const { url, close } = await serveDist(dist)
    const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), rows: Row[] = []
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
      page.setDefaultTimeout(120_000)
      await page.addInitScript(keepPointerInPage)
      if (args.includes('--no-card')) await page.addInitScript(noCard)
      await page.addInitScript(() => {
        for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer'] as const) {
          const does = WebGL2RenderingContext.prototype[name] as (...a: unknown[]) => void
          ;(WebGL2RenderingContext.prototype as unknown as Record<string, unknown>)[name] = function (this: WebGL2RenderingContext, ...a: unknown[]) { if (!(window as Hooked).__blind) does.apply(this, a) }
        }
        ;(window as Hooked).__blind = true
      })
      page.on('pageerror', (e) => rows.push({ kind: 'page', what: 'threw', fault: 'ground', says: e.message }))
      const age = Number(flag('days', '')) || (where === 'isles' ? AGE : ZOO_AGE)[(seed - 1) % 4]!, purse = game ? null : PURSE[Math.floor((seed - 1) / 4 + seed) % 4]!
      // `--kept=DIR`: a game that lies there is opened as it is, and one that does not is played, and put there: its months took two thirds of all the time (2026-12-31).
      const store = where === 'isles' ? 'dinopark.areas' : 'dinopark.testZoo', file = !game && kept ? join(kept, `${where}-${seed}-${age}${more ? '-rides' : ''}.json`) : '', lies = file !== '' && existsSync(file)
      if (game) await page.addInitScript(([k, text]) => window.localStorage.setItem(k!, text!), [game.store, game.text] as const)
      if (lies) await page.addInitScript(([k, text]) => window.localStorage.setItem(k!, text!), [store, readFileSync(file, 'utf8')] as const)
      await page.goto(`${url}/?headless=1&seed=${seed}&days=${age}${where === 'isles' ? '&areas=1' : `&day=run&played=careful${rules[rule]!.escapes ? '' : '&escape=none'}`}${more}${kept || game ? '&kept=1' : ''}`)
      await page.waitForFunction(() => (window as Hooked).__areas !== undefined || (window as Hooked).__run !== undefined)
      if (file && !lies) { mkdirSync(kept, { recursive: true }); const text = await page.waitForFunction((k) => window.localStorage.getItem(k), store); writeFileSync(file, (await text.jsonValue())!) }
      const step = (s = 0.2): Promise<void> => page.evaluate((n) => { const w = window as Hooked, g = (w.__areas ?? w.__run)!; for (let left = n; left > 0.001; left -= 0.15) g.step(Math.min(0.15, left)) }, s)
      await step(0.8)
      await page.keyboard.press('Space')
      await page.evaluate(() => { const w = window as Hooked, g = w.__areas; if (g && g.run().escape) g.answer() })
      await step(0.4)
      if (purse !== null) await page.evaluate((m) => { const w = window as Hooked; if (w.__areas) { const r = w.__areas.run() as { isle: Isle }; r.isle = { ...r.isle, cashM: m } } else { const r = w.__run!.run() as { park: { cashM: number } }; r.park = { ...r.park, cashM: m } } }, purse)
      await step(0.2)
      const asked: Asked = { page, seed, only, every: args.includes('--every'), step, row: (kind, what, fault, says = '') => { rows.push({ kind, what, fault, says }) } }
      if (process.env.PROF) console.error(`PROF open after ${Math.round(performance.now())} ms`)
      await asks[where](asked)
      if (process.env.PROF) console.error(`PROF asked after ${Math.round(performance.now())} ms`)
    } finally {
      await browser.close()
      close()
    }
    return rows
  }

  if (args.includes('--one')) {
    const game = games ? keptGame(gamesAt, range) : null, rows = await ask(game ? Number(game.name.replace(/\D/g, '')) : from, game)
    process.stdout.write(`\n@@${JSON.stringify(rows)}\n`, () => process.exit(0))
  } else {
    const seeds: readonly (number | string)[] = games ? (range === 'all' ? keptNames(gamesAt) : range.split(',')) : Array.from({ length: to! - from + 1 }, (_, i) => from + i), all: (Row & { readonly seed: number | string })[] = [], broke: string[] = []
    const parts = only ? [only] : games ? [''] : asks.parts[where]
    const one = ([seed, part]: readonly [number | string, string]): Promise<void> => new Promise((done) => {
      const child = spawn(process.execPath, [file, rule, where, String(seed), '--one', `--dist=${dist}`, `--only=${part}`, ...(kept ? [`--kept=${kept}`] : []), ...args.filter((a) => a === '--no-card' || a === '--every' || a === '--rides' || a.startsWith('--days=') || a.startsWith('--games='))], { stdio: ['ignore', 'pipe', 'pipe'] })
      let out = '', err = ''
      child.stdout.on('data', (d: Buffer) => (out += String(d)))
      child.stderr.on('data', (d: Buffer) => (err += String(d)))
      child.on('close', () => {
        const line = out.split('\n').find((l) => l.startsWith('@@'))
        if (line) all.push(...(JSON.parse(line.slice(2)) as Row[]).filter((r, i, rows) => r.kind !== 'page' || rows.findIndex((x) => x.says === r.says) === i).map((r) => ({ ...r, seed })))
        else broke.push(`${seed} ${part}: ${err.split('\n').slice(0, 6).join(' / ').slice(0, 600)}`)
        // What is known so far, for whoever looks while it runs.
        if (flag('json', '')) writeFileSync(flag('json', ''), JSON.stringify(all))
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
}
export type { HeartId }
