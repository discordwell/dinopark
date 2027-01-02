// What the zoo says is so, on the real page and beside how it was: each case of 2027-01-01 (notes/design/words.md) laid on a scripted player's zoo, its words printed and its picture taken.
//   node tools/areas/promised.ts OUT --dist=NAME=DIR [--dist=NAME=DIR] [--only=visit,shield] [--jobs=3]      every case on every build: OUT/CASE-STEP.NAME.jpg, and what stood there in OUT/said.json
//   node tools/areas/promised.ts OUT --sheet                                                                 the pairs side by side on OUT/sheet-N.jpg (ImageMagick)
import { spawnSync } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'
import { chromium, type Page } from 'playwright'
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { MONTH_TICKS } from '../../src/core/running/clock.ts'
import { laterNow } from '../../src/core/running/escapes.ts'
import { disturbedAt } from '../../src/core/running/unrest.ts'
import { HURRIED, playRunning } from '../../src/core/running/play.ts'
import type { Run } from '../../src/core/running/state.ts'
import { keepZoo } from '../../src/core/keep/zooKeep.ts'
import { atItsRail } from '../../src/core/frontback/furnish.ts'
import { N, TURNS, W } from '../../src/core/frontback/park.ts'
import { enter } from '../../src/core/running/step.ts'
import { ratingOf } from '../../src/core/view/ratingView.ts'
import { handFrame, type Held } from '../../src/core/view/fbView.ts'
import type { RunHooks } from '../../src/game/running/runGame.ts'

type Hooked = Window & { __run: RunHooks }
const args = process.argv.slice(2), out = resolve(args[0] ?? 'shots'), flag = (n: string): string[] => args.filter((a) => a.startsWith(`--${n}=`)).map((a) => a.slice(n.length + 3))
const said = join(out, 'said.json')
mkdirSync(out, { recursive: true })

// ---------------------------------------------------------------- the zoos

/** A scripted zoo as it stood at the first tick `when` was so. */
function zooWhen(seed: number, who: 'follower' | 'optimiser', options: Parameters<typeof playRunning>[2], when: (r: Run) => boolean): string {
  let kept: string | null = null
  playRunning(seed, who, { ...options, onTick(r) { if (kept === null && when(r)) kept = JSON.stringify(keepZoo({ run: r, fight: undefined, entries: null })) } })
  if (kept === null) throw new Error(`no such moment in zoo ${seed}`)
  return kept
}
const goal = (n: number) => (r: Run): boolean => r.park.record.length === n && r.park.record.at(-1)!.met

interface Stood { readonly name: string; readonly words: string; readonly file: string }
interface Case { readonly zoo: () => string; /** The ground is to be seen in it; else no draw call reaches the graphics driver, and it takes seconds. */ readonly draws?: true; /** The page's own clock runs: the control screen and the title want it. `plain`: and the game is a new one of its own, kept as a player's. */ readonly runs?: 'kept' | 'plain'; readonly does: (p: At) => Promise<void> }
interface At { readonly page: Page; step(s?: number): Promise<void>; skip(ticks: number): Promise<void>; press(what: string): Promise<void>; /** The picture of this box of the page with what stands in it. */ shot(name: string, of: string | { x: number; y: number; width: number; height: number }, words?: string): Promise<void> }
const WIN = '.b-win', has = async (p: At, what: string): Promise<boolean> => (await p.page.locator(what).count()) > 0

const coaster = { days: 12, lines: 'good', coasters: 'good', answers: 'closed' } as const
const dilo: Held = { kind: 'part', part: { type: 'pen', species: 'dilophosaurus', fence: 'wire' }, hand: true }

const CASES: Readonly<Record<string, Case>> = {
  // 2 and 3: the visit, from the stamp to a month after its money.
  visit: {
    zoo: () => { let last: string | null = null; playRunning(2, 'optimiser', { days: 3, pace: HURRIED, onTick(r) { if (r.park.record.length === 0 && r.tick % 20 === 0) last = JSON.stringify(keepZoo({ run: r, fight: undefined, entries: null })) } }); return last! },
    async does(p) {
      for (let i = 0; i < 200 && !(await p.page.evaluate(() => { const r = (window as unknown as Hooked).__run.run(); if (r.further) r.further = { ...r.further, want: { kind: 'each' } }; return !!r.further })); i++) await p.skip(5)
      await p.step(0.6)
      await p.press('.b-key.post')
      await p.press('[data-b="letter:further:0"]')
      await p.press('[data-b="answer:come:further:0"]')
      await p.press('[data-b^="letter:stamp:0"]')
      await p.shot('1 asked to come', WIN)
      await p.page.evaluate(() => { const g = (window as unknown as Hooked).__run; for (let i = 0; i < 3000 && g.run().letterAt !== null; i++) g.skip(1); g.enter({ tick: g.run().tick, kind: 'open' }) })
      await p.step(0.6)
      await p.shot('2 after the next letter', WIN)
      await p.press('.b-goals')
      await p.shot('3 Goals', WIN)
      if (await has(p, '[data-b="goal:further:0"]')) { await p.press('[data-b="goal:further:0"]'); await p.step(1.5); await p.shot('4 pressed', '.run-animal') }
      await p.page.evaluate(() => { const g = (window as unknown as Hooked).__run; g.run().further = { ...g.run().further!, want: { kind: 'kinds', n: 1 } }; for (let i = 0; i < 6000 && g.run().further?.shown === undefined; i++) g.skip(1) })
      await p.step(0.3)
      await p.page.keyboard.press('Escape')
      await p.press('.b-key.post')
      await p.shot('5 they have been', WIN)
      await p.skip(1300)
      await p.step(0.6)
      await p.shot('6 a month later', WIN)
    },
  },
  // 5: the third star, and the evenings.
  star: { zoo: () => zooWhen(3, 'follower', { days: 8, post: 'waits' }, goal(2)), async does(p) { await p.skip(3); await p.step(0.6); await p.press('.b-guests'); await p.page.evaluate(() => { const i = document.querySelector('.b-win .in'); if (i) i.scrollTop = i.scrollHeight }); await p.shot('as the second goal is met', WIN) } },
  evenings: { zoo: () => zooWhen(3, 'follower', { days: 12, post: 'waits', answers: 'closed' }, goal(3)), async does(p) { await p.skip(3); await p.step(0.6); const s = p.page.locator('[data-b="sign:evenings"]'); await s.click({ force: true }); await s.hover(); await p.step(0.6); await p.shot('as the last goal is met', { x: 0, y: 520, width: 640, height: 200 }, `${await s.getAttribute('data-tip')} | ${await p.page.locator('.b-tray, .b-tile').allInnerTexts()}`)
    if (!(await has(p, '[data-b="tile:evening"]'))) return
    await p.press('[data-b="tile:evening"]')
    await p.shot('its card', '.run-eve')
    await p.press('.run-eve button.go')
    await p.page.keyboard.press('Escape')
    await p.skip(20)
    await p.step(0.6)
    await s.hover()
    await p.step(0.6)
    await p.shot('planned', { x: 0, y: 520, width: 640, height: 200 }, `${(await p.page.locator('.b-tray').allInnerTexts()).join()} | ${JSON.stringify(await p.page.evaluate(() => (window as unknown as Hooked).__run.run().evenings?.map((e) => ({ on: e.on, name: e.name, stage: (window as unknown as Hooked).__run.run().stage }))))}`)
    // Its evening, with the lamps lit, in a zoo that nobody has told to close.
    await p.page.evaluate((month) => { const g = (window as unknown as Hooked).__run, { on } = g.run().evenings![0]!; for (let i = 0; i < 4 * month && g.run().tick < on * month + 0.9 * month; i++) g.skip(1) }, MONTH_TICKS)
    await p.step(1)
    await p.shot('its night', { x: 260, y: 640, width: 700, height: 80 }, `${await p.page.locator('.b-news').innerText()} | ${JSON.stringify(await p.page.evaluate(() => { const r = (window as unknown as Hooked).__run.run(); return { stage: r.stage, month: r.park.day, on: r.evenings?.[0]?.on, inside: r.parties.length } }))}`)
  } },
  // 4 and 10: the Threat window and its shield.
  station: { zoo: () => zooWhen(1, 'follower', { days: 8, answers: 'closed' }, (r) => r.park.round === 2 && r.met.length === 0 && r.first !== undefined), async does(p) { await p.step(0.6); await p.press('.b-shield'); await p.shot('before the first escape', '.run-threatens') } },
  shield: { zoo: () => zooWhen(101, 'follower', { days: 22, leaves: true }, (r) => r.met.length > 0 && !r.escape && laterNow(r).length > 0 && r.unrest.size > 0 && r.tick - r.lastOver > 2.5 * MONTH_TICKS && laterNow(r)[0]!.months > 2.5), async does(p) { await p.step(0.6); const s = p.page.locator('.b-shield'), tip = await s.getAttribute('data-tip'); await p.press('.b-shield'); await p.shot('nobody within two months', '.run-threatens', `${tip} | ${await p.page.locator('.run-threatens').innerText()}`) } },
  coaster: {
    zoo: () => zooWhen(3, 'follower', coaster, (r) => r.park.day === 6 && r.park.coasters?.[0]?.open !== undefined),
    async does(p) {
      await p.page.evaluate(() => { const r = (window as unknown as Hooked).__run.run() as { park: { cashM: number } }; r.park = { ...r.park, cashM: 60 } })
      await p.press('[data-b="sign:animals"]')
      await p.page.locator('.fb-pal .dp-tile', { hasText: 'Dilophosaurus' }).first().click()
      const cells = JSON.parse(process.env.NEAR ?? '[]') as number[]
      for (const c of cells) {
        const at = await p.page.evaluate((cell) => (window as unknown as Hooked).__run.screenAt(cell), c)
        if (!at || at.x < 60 || at.x > 1180 || at.y < 60 || at.y > 520) continue
        await p.page.mouse.move(at.x, at.y)
        await p.step(0.4)
        const text = await p.page.locator('.run-hand').allInnerTexts()
        if (text.join('').length > 10) { await p.shot('a pen beside a coaster', '.run-hand', text.join(' | ')); return }
      }
    },
  },
  // 12.
  ministry: { zoo: () => zooWhen(3, 'follower', { days: 16, post: 'waits', answers: 'closed' }, (r) => r.sealed?.round === 3), async does(p) { await p.step(0.6); await p.press('.b-key.post'); await p.shot('unopened', WIN) } },
  // 18: the purse of the hint and of the bar.
  purse: {
    zoo: () => zooWhen(3, 'follower', { days: 2, answers: 'closed' }, (r) => r.park.pens.length > 1 && r.park.round === 1),
    async does(p) {
      await p.page.evaluate(() => { const r = (window as unknown as Hooked).__run.run() as { park: { cashM: number }; flowM: number }; r.park = { ...r.park, cashM: 7.05 }; r.flowM = 0 })
      await p.press('[data-b="sign:animals"]')
      await p.page.locator('.fb-pal .dp-tile', { hasText: 'Triceratops' }).first().click()
      let at = false
      for (let c = 0; c < N && !at; c += 7) { const s = await p.page.evaluate((cell) => (window as unknown as Hooked).__run.screenAt(cell), c); if (!s || s.x < 300 || s.x > 1000 || s.y < 120 || s.y > 480) continue; await p.page.mouse.move(s.x, s.y); await p.step(0.3); if (/Costs/.test((await p.page.locator('.run-hand').allInnerTexts()).join())) at = true }
      await p.page.evaluate(() => { ((window as unknown as Hooked).__run.run() as { flowM: number }).flowM = 0.7 })
      await p.step(0.3)
      const text = `${(await p.page.locator('.run-hand').allInnerTexts()).join(' | ')} || the bar: ${await p.page.locator('.b-purse').innerText()}`
      await p.shot('half a million later', '.run-hand', text)
      await p.shot('the bar', { x: 300, y: 660, width: 620, height: 60 }, text)
    },
  },
  rating: { zoo: () => zooWhen(1, 'follower', { days: 12, lines: 'good', coasters: 'good', answers: 'closed' }, (r) => r.park.day > 4 && (ratingOf([r]) ?? 100) <= 94), async does(p) { await p.step(0.6); await p.press('.b-rating'); await p.page.evaluate(() => { const i = document.querySelector('.b-win .in'), r = [...document.querySelectorAll('.b-win .row')].find((e) => e.textContent?.includes('rating')); if (i && r) i.scrollTop = (r as HTMLElement).offsetTop - 160 }); await p.shot('pressed', WIN) } },
  // 14: the title over the bar's month.
  title: {
    zoo: () => '', runs: 'plain',
    async does(p) {
      const corner = await p.page.evaluate(() => { const g = (window as unknown as Hooked).__run; for (let c = 0; c < 500; c++) if (g.act({ type: 'pen', species: 'gallimimus', fence: 'wire', corner: c, turn: 'south' })) return c; return -1 })
      await p.step(0.3)
      const bar = (await p.page.locator('.b-date').first().innerText()).replace(/\s+/g, ' ')
      await p.page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
      await p.page.reload()
      const plate = p.page.locator('text=/Zoo, \\w+, year/').first()
      await plate.waitFor()
      await p.shot('the plate of a game begun in March', { x: 640, y: 60, width: 560, height: 560 }, `the bar: ${bar} | the title: ${await plate.innerText()} (${corner >= 0})`)
    },
  },
  // 17: the first escape of a zoo that is closed: nobody is there to send away.
  lesson: {
    zoo: () => zooWhen(1, 'follower', { days: 8, answers: 'closed' }, (r) => r.park.round === 2 && r.met.length === 0), runs: 'kept',
    async does(p) {
      await p.page.evaluate(() => { const g = (window as unknown as Hooked).__run, r = g.run(), quiet = r.park.pens.find((x) => ['stegosaurus', 'triceratops', 'diplodocus'].includes(x.species))!; r.parties.length = 0; g.enter({ tick: r.tick, kind: 'out', case: { kind: 'first', pens: [quiet.id], rain: false, seed: 5, whys: ['first'], empty: true } }) })
      await p.page.waitForFunction(() => (window as unknown as { __control?: { beat(): string } }).__control?.beat() === 'fight', undefined, { timeout: 60_000 })
      // The hand goes its way in 2.4 s, and lies on the button at the end of it.
      await p.page.waitForTimeout(1600 + 1900)
      await p.shot('CLEAR with nobody there', { x: 640, y: 360, width: 640, height: 360 }, await p.page.locator('.ctl .ctl-clear, .ctl [class*=clear]').first().innerText())
    },
  },
  // 19: a pen with a pool set in it, beside pens with none.
  pond: {
    draws: true,
    // The pools a party asks for stand in every other pen.
    zoo: () => zooWhen(1, 'optimiser', { days: 8, answers: 'closed' }, (r) => { if (!goal(2)(r)) return false; for (const [i, p] of r.park.pens.entries()) { const all = i % 2 ? null : atItsRail({ ...r.park, cashM: 50 }, p.id, ['pool']); if (all) enter(r, { tick: r.tick, kind: 'act', action: all }) } return true }),
    async does(p) {
      const pens = await p.page.evaluate(() => (window as unknown as Hooked).__run.run().park.pens.map((x) => x.name))
      for (const [i, name] of pens.slice(0, 3).entries()) {
        await p.press('.b-guests')
        await p.press(`.b-pen:has-text("${name}")`)
        await p.step(1.5)
        await p.page.keyboard.press('Escape')
        await p.step(0.4)
        await p.shot(`${i % 2 ? 'no pool' : 'a pool'} ${i + 1}`, { x: 290, y: 60, width: 700, height: 520 }, name)
      }
    },
  },
}

// ---------------------------------------------------------------- the page

const TYPES: Readonly<Record<string, string>> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
async function ask(name: string, of: Case, zoo: string, build: string, dist: string): Promise<Stood[]> {
  const server = createServer((q, a) => {
    const path = decodeURIComponent(new URL(q.url ?? '/', 'http://localhost').pathname), file = join(dist, path === '/' ? 'index.html' : path)
    if (!file.startsWith(dist + sep) || !existsSync(file)) return void a.writeHead(404).end()
    a.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
    createReadStream(file).pipe(a)
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  const address = server.address(), port = typeof address === 'object' && address ? address.port : 0
  const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), all: Stood[] = []
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    await page.addInitScript(keepPointerInPage)
    page.setDefaultTimeout(30_000)
    page.on('pageerror', (e) => console.log(`${name} ${build}: PAGE ERROR ${e.message}`))
    await page.addInitScript((text) => window.localStorage.setItem('dinopark.testZoo', text), zoo)
    if (!of.draws) await page.addInitScript(() => { for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer'] as const) (WebGL2RenderingContext.prototype as unknown as Record<string, unknown>)[n] = () => {} })
    await page.goto(`http://127.0.0.1:${port}/?${of.runs === 'plain' ? 'seed=3' : `${of.runs ? '' : 'headless=1&'}day=run&played=follower&kept=1&escape=none&seed=1`}`)
    await page.waitForFunction(() => '__run' in window)
    const step = (s = 0.3): Promise<void> => page.evaluate((n) => { const g = (window as unknown as Hooked).__run; for (let left = n; left > 0.001; left -= 0.1) g.step(Math.min(0.1, left)) }, s)
    await step(0.6)
    const at: At = {
      page, step,
      skip: (ticks) => page.evaluate((n) => (window as unknown as Hooked).__run.skip(n), ticks),
      async press(what) { const b = page.locator(what).first(); if (!(await b.count())) { console.log(`${name} ${build}: no ${what}`); return } await b.click({ force: true }); await step(0.5) },
      async shot(step_, box, words) {
        const clip = typeof box === 'string' ? await page.locator(box).first().boundingBox() : box, file = `${name}-${step_.replace(/[^a-z0-9]+/gi, '-')}.${build}.jpg`
        if (!clip) { all.push({ name: step_, words: '(nothing)', file: '' }); return }
        await page.screenshot({ timeout: 90_000, path: join(out, file), type: 'jpeg', quality: 90, clip: { x: Math.max(0, clip.x - 6), y: Math.max(0, clip.y - 6), width: Math.min(1280 - Math.max(0, clip.x - 6), clip.width + 12), height: Math.min(720 - Math.max(0, clip.y - 6), clip.height + 12) } })
        all.push({ name: step_, words: (words ?? (typeof box === 'string' ? await page.locator(box).first().innerText() : '')).replace(/\s*\n\s*/g, ' / '), file })
      },
    }
    await of.does(at)
  } finally { await browser.close(); server.close() }
  return all
}

/** Where a dilophosaurus in the hand stands beside that zoo's coaster. */
function nearCoaster(): number[] {
  let run: Run | null = null
  playRunning(3, 'follower', { ...coaster, onTick(r) { if (!run && r.park.day === 6 && r.park.coasters?.[0]?.open !== undefined) run = { ...r } } })
  const park = { ...run!.park, cashM: 60 }, found: number[] = []
  for (let c = 0; c < N && found.length < 12; c++) if (c % W < 28) for (const turn of TURNS) { const h = handFrame(park, { held: dilo, turn, hover: c }); const p = h?.preview.ok ? h.preview.after.pens.find((x) => x.id === park.nextId) : undefined; if (h?.preview.ok && p && disturbedAt(h.preview.after, p, false)) { found.push(c); break } }
  return found
}

if (args.includes('--sheet')) {
  const all = JSON.parse(readFileSync(said, 'utf8')) as Record<string, Record<string, Stood[]>>, cells: string[] = []
  for (const [name, by] of Object.entries(all)) {
    const builds = Object.keys(by), steps = [...new Set(builds.flatMap((b) => by[b]!.map((s) => s.name)))]
    for (const s of steps) for (const b of builds) { const f = by[b]!.find((x) => x.name === s)?.file; cells.push('-label', `${b}: ${name}, ${s}`, f ? join(out, f) : 'xc:#333[300x120]') }
  }
  for (let i = 0, n = 1; i < cells.length; i += 48, n++) spawnSync('montage', ['-background', '#111', '-fill', '#ddd', '-pointsize', '15', ...cells.slice(i, i + 48), '-tile', '4x', '-geometry', '400x330>+8+8', '-quality', '86', join(out, `sheet-${n}.jpg`)])
  console.log(`${cells.length / 3} pictures on ${Math.ceil(cells.length / 48)} sheets`)
} else {
  const only = flag('only')[0]?.split(','), names = Object.keys(CASES).filter((n) => !only || only.includes(n)), builds = flag('dist').map((d) => d.split('=') as [string, string])
  if (names.includes('coaster')) process.env.NEAR = JSON.stringify(nearCoaster())
  const all: Record<string, Record<string, Stood[]>> = existsSync(said) ? JSON.parse(readFileSync(said, 'utf8')) as Record<string, Record<string, Stood[]>> : {}, waiting = names.flatMap((n) => { const zoo = CASES[n]!.zoo(); return builds.map(([b, d]) => [n, zoo, b, d] as const) })
  await Promise.all(Array.from({ length: Number(flag('jobs')[0] ?? 3) }, async () => {
    for (let w = waiting.shift(); w; w = waiting.shift()) {
      const [n, zoo, b, d] = w
      try { const s = await ask(n, CASES[n]!, zoo, b, resolve(d)); (all[n] ??= {})[b] = s; for (const x of s) console.log(`${n} ${b} ${x.name}: ${x.words.slice(0, 420)}`) } catch (e) { console.log(`${n} ${b}: BROKE ${(e as Error).message.split('\n')[0]}`) }
    }
  }))
  writeFileSync(said, JSON.stringify(Object.fromEntries(Object.keys(CASES).flatMap((n) => (all[n] ? [[n, all[n]]] : []))), null, 1))
}
