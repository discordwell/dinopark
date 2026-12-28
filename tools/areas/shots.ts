// Pictures of the island of areas, several from one opening, and what each frame costs. On a machine with a build:
//   node tools/areas/shots.ts <outDir> 'seed=1&days=13' 'whole' 'landing' 'stables:120' 'safari:290:x,z'
// A view is a zone's id or its kind (the first of his of it), with half its height in metres and a point of its site (metres) where given; `whole` is the island.
// `@0.5` after it: at that share of the month, run on to it and any escape brought home.
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { MONTH_TICKS, months } from '../../src/core/running/clock.ts'
import { areaSpec, kindOf } from '../../src/core/data/areas.ts'

const [out = 'shots', query = 'seed=1', ...views] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const port = 5200 + Math.floor(process.pid % 700)
const server = spawn('pnpm', ['exec', 'vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--bypass-lock'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 2500))
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.addInitScript(keepPointerInPage)
  page.setDefaultTimeout(600_000)
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  page.on('console', (m) => { if (m.type() === 'error') console.log(`console ${m.text()}`) })
  const t0 = Date.now()
  await page.goto(`http://127.0.0.1:${port}/?areas=1&headless=1&${query}`)
  await page.waitForFunction(() => '__areas' in window)
  console.log(`opened in ${Date.now() - t0} ms`)
  const ids = await page.evaluate(() => (window as unknown as { __areas: import('../../src/game/areas/areasGame.ts').AreasHooks }).__areas.isle().areas.map((q) => q.id))
  for (const v of views) {
    // A zone's id has its place after an `@` too: `stables2@0,7`.
    const [, where = v, share] = /^(.*)@([\d.]+)$/.exec(v) ?? [], [name = '', half, at] = where.split(':') as [string, string?, string?]
    const id = ids.find((i) => i === name || kindOf(i) === name), a = id && areaSpec(id)
    if (a === undefined && name !== 'whole') { console.log(`no ${name} on this island, only ${ids.join(', ')}`); continue }
    const [px, pz] = at ? at.split(',').map(Number) as [number, number] : [360, 240]
    const cost = await page.evaluate(async ({ a, half, px, pz, tick, day }) => {
      const g = (window as unknown as { __areas: import('../../src/game/areas/areasGame.ts').AreasHooks }).__areas
      for (let i = 0; tick !== null && i < 3 * day && g.run().tick % day !== tick; i++) { g.skip(1); g.answer() }
      if (a) { g.enter(a.id); g.look({ x: a.x + px, z: a.z + pz, half: half ?? 300 }) } else g.look({ x: 1450, z: 900, half: half ?? 1050 })
      for (let i = 0; i < 6; i++) g.step(0.2)
      const t = performance.now()
      for (let i = 0; i < 3; i++) g.step(0.033)
      return { ...g.cost(), ms: Math.round((performance.now() - t) / 3) }
    }, { a: a ? { id: a.id, x: a.x, z: a.z } : null, half: half ? Number(half) : null, px, pz, tick: share === undefined ? null : months(Number(share)), day: MONTH_TICKS })
    const file = `${out}/${v.replace(/[^a-z0-9]+/gi, '-')}.jpg`
    await page.screenshot({ path: file, type: 'jpeg', quality: 88 })
    console.log(`${file} ${JSON.stringify(cost)}`)
  }
} finally {
  await browser.close()
  server.kill()
}
