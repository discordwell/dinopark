// Pictures of a gondola over an area with people on it: node tools/areas/line-shots.ts OUT [seed] [days] [area]
// The line is the one a good scripted builder would lay (running/lineBuilders.ts), laid and opened by the page's own acts. On a machine with a build.
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { playIsle } from '../../src/core/areas/play.ts'
import { lent } from '../../src/core/areas/site.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { areaSpec, type HeartId } from '../../src/core/data/areas.ts'
import { postAt } from '../../src/core/frontback/line.ts'
import { createRng } from '../../src/core/rng.ts'
import { goodLine } from '../../src/core/running/lineBuilders.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'

const [out = 'shots', seed = '5', days = '1', area = 'landing'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const isle = playIsle(Number(seed), landingZoo(Number(seed)), 'sensible', Number(days)).isle, site = isle.areas.find((a) => a.id === area)!
const line = goodLine(lent(site), createRng(3), 30)
if (!line || line.type !== 'line' || line.do !== 'lay') throw Error('no line worth laying there')
const s = areaSpec(area as HeartId), at = line.posts.map(postAt), mid = { x: s.x + (at.reduce((n, p) => n + p.x, 0) / at.length) * 24, z: s.z + (at.reduce((n, p) => n + p.y, 0) / at.length) * 24 }
const first = { x: s.x + at[0]!.x * 24, z: s.z + at[0]!.y * 24 }
const port = 5200 + Math.floor(process.pid % 700)
const server = spawn('pnpm', ['exec', 'vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--bypass-lock'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 2500))
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.addInitScript(keepPointerInPage)
  page.setDefaultTimeout(600_000)
  page.on('pageerror', (e) => console.log('PAGE ERROR ' + e.message))
  await page.goto('http://127.0.0.1:' + port + '/?areas=1&headless=1&seed=' + seed + '&days=' + days)
  await page.waitForFunction(() => '__areas' in window)
  type Hooks = import('../../src/game/areas/areasGame.ts').AreasHooks
  console.log(await page.evaluate(({ line, area }) => {
    const g = (window as unknown as { __areas: Hooks }).__areas
    const { set: _set, ...laid } = line as Extract<typeof line, { do: 'lay' }>
    const ok = g.act({ do: 'site', area: area as never, action: laid as never }), id = g.isle().areas.find((a) => a.id === area)!.site.lines?.[0]?.id
    return [ok, id, g.act({ do: 'site', area: area as never, action: { type: 'line', do: 'set', id: id!, set: { open: true } } as never }), JSON.stringify(g.isle().areas.find((a) => a.id === area)!.site.lines?.[0])]
  }, { line, area }))
  let n = 0
  for (const v of [{ ...mid, half: 200, skip: 500 }, { ...mid, half: 90, skip: 120 }, { ...first, half: 45, skip: 60 }, { ...first, half: 45, skip: 90 }, { x: 1450, z: 900, half: 1050, skip: 10 }]) {
    await page.evaluate(({ v, area }) => {
      const g = (window as unknown as { __areas: Hooks }).__areas
      g.skip(v.skip)
      g.answer()
      g.enter(area as never)
      g.look(v)
      for (let i = 0; i < 8; i++) g.step(0.15)
    }, { v, area })
    await page.screenshot({ path: out + '/line-' + ++n + '.png' })
  }
} finally {
  await browser.close()
  server.kill()
}
process.exit(0)
