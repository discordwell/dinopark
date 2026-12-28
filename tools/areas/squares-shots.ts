// The island as squares, by the hand: Land opened by its button, squares dragged over with the mouse, a kind picked, a name written, bought; as often as asked. On a machine with a build:
//   node tools/areas/squares-shots.ts <outDir> 'seed=3&cash=400' 'zoo:3,2;4,2:Raptor Hill' 'hatchery:4,5;5,6;...' ... [--look=whole,1,2:180] [--open]
// A purchase is kind:squares[:name]. --look: pictures after them: `whole`, or the nth zone he has (0 the landing), with half the view's height in metres. --open: a picture with the grid up and
// four squares drawn over first. What the page says of an error is printed.
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { crossingsOn } from '../../src/core/areas/crossings.ts'

type Hooks = import('../../src/game/areas/areasGame.ts').AreasHooks
const args = process.argv.slice(2), flags = args.filter((a) => a.startsWith('--')), [out = 'shots', query = 'seed=3&cash=400', ...buys] = args.filter((a) => !a.startsWith('--'))
const looks = (flags.find((f) => f.startsWith('--look='))?.slice(7) ?? 'whole').split('+'), hour = flags.find((f) => f.startsWith('--ticks='))?.slice(8)
mkdirSync(out, { recursive: true })
const port = 5200 + Math.floor(process.pid % 700)
const server = spawn('pnpm', ['exec', 'vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--bypass-lock'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 2500))
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.addInitScript(keepPointerInPage)
  page.setDefaultTimeout(120_000)
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}\n${e.stack?.split('\n').slice(0, 4).join('\n')}`))
  page.on('console', (m) => { if (m.type() === 'error') console.log(`console ${m.text().slice(0, 300)}`) })
  await page.goto(`http://127.0.0.1:${port}/?areas=1&headless=1&${query}`)
  await page.waitForFunction(() => '__areas' in window)
  const step = (n: number, s = 0.2): Promise<void> => page.evaluate(([n, s]) => { const g = (window as unknown as { __areas: Hooks }).__areas; for (let i = 0; i < n!; i++) g.step(s!) }, [n, s])
  const shoot = async (name: string): Promise<void> => { await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 86 }); console.log(`${name}.jpg`) }
  const on = (x: number, y: number): Promise<{ x: number; y: number }> => page.evaluate(([x, y]) => (window as unknown as { __areas: Hooks }).__areas.pageOf((x! + 0.5) * 240, (y! + 0.5) * 240), [x, y])
  const drag = async (squares: readonly (readonly [number, number])[]): Promise<void> => {
    for (const [i, [x, y]] of squares.entries()) { const p = await on(x, y); await page.mouse.move(p.x, p.y, { steps: 3 }); if (i === 0) await page.mouse.down(); await step(1, 0.05) }
    await page.mouse.up()
    await step(2, 0.05)
  }
  await step(12)
  for (const [n, buy] of buys.entries()) {
    const [use, list, name] = buy.split(':'), squares = list!.split(';').map((s) => s.split(',').map(Number) as [number, number])
    // By the button at the top left, or, on the page with one bar (`bar=1`), by its sign and what lies under it.
    if (await page.$('[data-b="sign:land"]')) { if (!(await page.isVisible('[data-b="tile:squares"]'))) { await page.click('[data-b="sign:land"]'); await step(10) } await page.click('[data-b="tile:squares"]') } else await page.click('[data-a="land"]')
    await step(12)
    if (use === 'grow') {
      // `grow:x,y;x,y;...`: the first square is the zone's own and is pressed, the rest are drawn over and bought for it, or sold where they are its own.
      const nests = (): Promise<string> => page.evaluate(() => (window as unknown as { __areas: Hooks }).__areas.isle().areas.filter((a) => a.id.startsWith('hatchery')).map((a) => `${a.id}: ${a.squares?.length} squares, ${a.heart?.pieces.filter((p) => p.what === 'nestHouse').length} nest houses`).join('; '))
      console.log(`before: ${await nests()}`)
      const count = (): Promise<number> => page.evaluate(() => (window as unknown as { __areas: Hooks }).__areas.isle().areas.reduce((n, a) => n + (a.squares?.length ?? 6), 0)), had = await count()
      const p = await on(...squares[0]!)
      await page.mouse.move(p.x, p.y)
      await page.mouse.down()
      await page.mouse.up()
      await step(2, 0.05)
      await shoot(`zone-${n}-pressed`)
      await drag(squares.slice(1))
      await shoot(`zone-${n}-drawn`)
      await page.click('.land-card [data-l="buy"]')
      await step(3)
      console.log(`grown by ${(await count()) - had} squares; now ${await nests()}`)
      await page.click('.land-card [data-l="x"]')
      await step(8)
      continue
    }
    if (n === 0 && flags.includes('--open')) await shoot('land-open')
    await drag(squares)
    if (n === 0 && flags.includes('--open')) await shoot('land-drawn')
    const lacks = await page.evaluate((use) => { const b = document.querySelector<HTMLButtonElement>(`.land-card [data-v="${use}"]`); return b === null ? 'no card' : b.disabled ? b.innerText.replace(/\s+/g, ' ') : null }, use!)
    if (lacks !== null) { console.log(`NOT BOUGHT: ${buy}: ${lacks}`); await page.click('.land-card [data-l="x"]'); await step(8); continue }
    await page.click(`.land-card [data-v="${use}"]`)
    await step(1, 0.05)
    if (name) await page.fill('.land-card input', name)
    if (n === 0 && flags.includes('--open')) await shoot('land-picked')
    const before = await page.evaluate(() => (window as unknown as { __areas: Hooks }).__areas.isle().areas.length)
    await page.click('.land-card [data-l="buy"]')
    await step(10)
    const now = await page.evaluate(() => { const i = (window as unknown as { __areas: Hooks }).__areas.isle(); return { n: i.areas.length, id: i.areas.at(-1)!.id, name: i.areas.at(-1)!.name ?? null, cash: Math.round(i.cashM * 10) / 10 } })
    console.log(now.n === before + 1 ? `bought ${now.id}${now.name ? ` "${now.name}"` : ''}, $${now.cash}M left` : `NOT BOUGHT: ${buy}`)
  }
  if (hour) await page.evaluate((n) => { const g = (window as unknown as { __areas: Hooks }).__areas; for (let i = 0; i < n; i += 10) { g.skip(10); g.answer() } }, Number(hour))
  for (const l of looks) {
    const [what, half] = l.split(':')
    // `walk3:x,z,yaw`: on his feet in the third zone after the landing at that place of its block, a picture; then straight on for 25 seconds, and another where he has come to.
    if (what!.startsWith('walk')) {
      const [x = 200, z = 200, yaw = 0] = (half ?? '').split(',').map(Number)
      const told = await page.evaluate(({ n, x, z, yaw }) => {
        const g = (window as unknown as { __areas: Hooks }).__areas, a = g.isle().areas[n]!, r = g.run()
        r.isle = { ...r.isle, big: { on: r.isle.day, came: r.isle.day } }
        g.enter(a.id)
        for (let i = 0; i < 14; i++) g.step(0.2)
        g.seat.stand(x, z, yaw)
        // Few and long: each is drawn, a second and more of it where there is no graphics card.
        for (let i = 0; i < 24; i++) g.step(0.2)
        return { id: a.id, his: a.site.squares, at: g.seat.where() }
      }, { n: Number(what!.slice(4)), x, z, yaw })
      console.log('on his feet', JSON.stringify(told))
      await shoot(`look-${l.replace(/[^a-z0-9]+/gi, '-')}`)
      const went = await page.evaluate(() => { const g = (window as unknown as { __areas: Hooks }).__areas; g.seat.press('KeyW', true); for (let i = 0; i < 80; i++) g.step(0.3); g.seat.press('KeyW', false); g.step(0.05); return g.seat.where() })
      console.log('and comes to', JSON.stringify(went))
      await shoot(`look-${l.replace(/[^a-z0-9]+/gi, '-')}-on`)
      continue
    }
    // `tray3`: over the third zone after the landing, the animals' tray with the pointer on the dearest of them.
    if (what!.startsWith('tray')) {
      await page.evaluate((n) => { const g = (window as unknown as { __areas: Hooks }).__areas; if (g.run().escape) g.answer(); g.enter(g.isle().areas[n]!.id); for (let i = 0; i < 14; i++) g.step(0.2) }, Number(what!.slice(4)))
      const grey = await page.evaluate(() => document.querySelector<HTMLButtonElement>('[data-b="sign:animals"]')?.outerHTML.slice(0, 200) ?? 'no such sign')
      if (/aria-disabled="true"|no such sign/.test(grey)) { console.log(`the sign is grey: ${grey}`, JSON.stringify(await page.evaluate(() => { const g = (window as unknown as { __areas: Hooks }).__areas; return { out: g.run().escape !== null, areas: g.isle().areas.map((a) => a.id) } }))); await shoot(`look-${l}-grey`); continue }
      await page.click('[data-b="sign:animals"]')
      await step(6)
      for (const s of ['tyrannosaurus', 'triceratops']) {
        const tile = page.locator(`.ar .tools .tile[data-v*='"pen"'][data-v*='${s}']`).first()
        await tile.scrollIntoViewIfNeeded()
        await tile.hover()
        await step(1)
        console.log(s, JSON.stringify(await tile.evaluate((b) => ({ row: (b as HTMLElement).textContent, grey: b.matches(':has(.bad)') || b.classList.contains('poor') }))), 'tip:', await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.b-tip')].filter((t) => !t.hidden).map((t) => t.textContent).join(' ')))
        await shoot(`look-${l}-${s}`)
      }
      continue
    }
    // `arch2`: the third place where a path of his crosses from one zone into the next, at the hour of --ticks.
    const isle = await page.evaluate(() => (window as unknown as { __areas: Hooks }).__areas.isle()), arches = what!.startsWith('arch') ? crossingsOn(isle) : [], arch = arches[Number(what!.slice(4))] ?? null
    if (what!.startsWith('arch')) console.log(`${arches.length} arches`, JSON.stringify(arch))
    const cost = await page.evaluate(({ what, half, arch }) => {
      const g = (window as unknown as { __areas: Hooks }).__areas, areas = g.isle().areas
      if (arch) { g.enter(arch.a.id); for (let i = 0; i < 14; i++) g.step(0.2); g.look({ ...arch.at, half: half ?? 60 }); for (let i = 0; i < 30; i++) g.step(0.3) }
      else if (what === 'whole') g.look({ x: 1440, z: 960, half: half ?? 1060 })
      else { const a = areas[Number(what)]!; g.enter(a.id); for (let i = 0; i < 14; i++) g.step(0.2); if (half) g.look({ ...g.view(), half }) }
      for (let i = 0; i < 8; i++) g.step(0.2)
      const t = performance.now()
      for (let i = 0; i < 3; i++) g.step(0.033)
      return { ...g.cost(), ms: Math.round((performance.now() - t) / 3) }
    }, { what: what!, half: half ? Number(half) : null, arch })
    console.log(JSON.stringify(cost))
    await shoot(`look-${l.replace(/[^a-z0-9]+/gi, '-')}`)
  }
} finally {
  await browser.close()
  server.kill()
}
