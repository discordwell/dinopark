// Does anything on the island's page stop it? node tools/areas/monkey.ts OUT [seconds] 'QUERY' ['QUERY' ...]
// A hand that knows nothing clicks what can be clicked: a button or a tile, an animal or a square of ground, now and then a key,
// with the clock going on between. Each page error is printed once with the last things done before it, and pictured. On a
// machine with a build. (Letting a coloured animal loose with a herd stopped the page, and no scripted player had ever done it.)
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { createRng } from '../../src/core/rng.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'

const [out = 'shots', seconds = '60', ...queries] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const port = 5200 + Math.floor(process.pid % 700)
const server = spawn('pnpm', ['exec', 'vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--bypass-lock'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 2500))
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
type Hooks = import('../../src/game/areas/areasGame.ts').AreasHooks
let faults = 0
try {
  for (const [q, query] of queries.entries()) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), rng = createRng(q * 977 + 11), last: string[] = [], known = new Map<string, number>()
    await page.addInitScript(keepPointerInPage)
    page.setDefaultTimeout(600_000)
    let fresh = ''
    page.on('pageerror', (e) => { known.set(e.message, (known.get(e.message) ?? 0) + 1); if (known.get(e.message) === 1) fresh = `${e.message}\n${(e.stack ?? '').split('\n').slice(1, 5).join('\n')}` })
    await page.goto(`http://127.0.0.1:${port}/?headless=1&${query}`)
    await page.waitForFunction(() => '__areas' in window)
    const until = Date.now() + Number(seconds) * 1000
    let n = 0
    const tally = { button: 0, ground: 0, key: 0 }
    while (Date.now() < until) {
      const roll = rng.next(), done = n++
      if (roll < 0.62) {
        const at = await page.evaluate(([r, s]) => {
          const all = [...document.querySelectorAll<HTMLElement>('button, [data-b], [data-tool], [data-act]')].flatMap((el) => {
            const b = el.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2
            const top = b.width > 4 && x > 0 && y > 0 && x < innerWidth && y < innerHeight ? document.elementFromPoint(x, y) : null
            return top && (el === top || el.contains(top)) ? [{ x, y, says: (el.textContent ?? '').trim().slice(0, 40) || el.className }] : []
          })
          // Tiles that open something as often as the many small ones: by its place among those of its own words.
          const names = [...new Set(all.map((a) => a.says.replace(/[^A-Za-z ]/g, '')))], name = names[Math.floor(r! * names.length)], those = all.filter((a) => a.says.replace(/[^A-Za-z ]/g, '') === name)
          return those[Math.floor(s! * those.length)] ?? null
        }, [rng.next(), rng.next()])
        if (at) { await page.mouse.click(at.x, at.y); last.push(`button "${at.says}"`); tally.button++ }
      } else if (roll < 0.94) {
        const x = 260 + rng.int(800), y = 160 + rng.int(560)
        await page.mouse.move(x, y)
        await page.evaluate(() => (window as unknown as { __areas: Hooks }).__areas.step(0.05))
        if (roll < 0.86) { await page.mouse.click(x, y); last.push(`ground ${x},${y}`) } else { await page.mouse.down(); await page.mouse.move(x + rng.int(160) - 80, y + rng.int(160) - 80, { steps: 3 }); await page.mouse.up(); last.push(`drag from ${x},${y}`) }
        tally.ground++
      } else { const k = ['Escape', 'r', 'Escape', 'm'][rng.int(4)]!; await page.keyboard.press(k); last.push(`key ${k}`); tally.key++ }
      // The clock goes on; now and then by a quarter of a day.
      await page.evaluate((far) => { const g = (window as unknown as { __areas: Hooks }).__areas; if (far) { g.skip(far); g.answer() } g.step(0.1) }, done % 12 === 11 ? 300 : 0).catch((e: Error) => { if (!known.has(e.message)) { known.set(e.message, 1); fresh = e.message } })
      if (fresh) {
        faults++
        console.log(`FAULT in ${query} after ${n} things: ${fresh}\n  before it: ${last.slice(-8).join(' | ')}`)
        await page.screenshot({ path: `${out}/fault-${faults}.png` })
        fresh = ''
      }
      if (last.length > 40) last.splice(0, 20)
    }
    const day = await page.evaluate(() => (window as unknown as { __areas: Hooks }).__areas.isle().day + 1)
    await page.screenshot({ path: `${out}/end-${q + 1}.png` })
    console.log(`${query}: ${n} things (${tally.button} buttons, ${tally.ground} on the ground, ${tally.key} keys), day ${day} at the end, ${known.size ? [...known].map(([m, c]) => `${c} times "${m}"`).join('; ') : 'no error'}`)
    await page.close()
  }
} finally {
  await browser.close()
  server.kill()
}
process.exit(0)
