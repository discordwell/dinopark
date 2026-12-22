// Usage: node tools/look/own-hands.ts <out dir> [--only hip,eye] [--columns 4] [--dark]
// lane/no-screen: the night's own hands, a frame a state (src/lookspage/own-hands/states.ts), in the night's print: sheet.png at
// one picture pixel each, and what each frame draws in all.
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const args = process.argv.slice(2)
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const out = resolve(args[0] ?? '.audit/own-hands')
await mkdir(out, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 5471, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', (e) => console.error('PAGE', e.message))
  page.on('console', (m) => m.type() === 'error' && console.error(m.text()))
  await page.goto(`${server.resolvedUrls!.local[0]}look-own-hands.html?shoot${args.includes('--dark') ? '&dark' : ''}${opt('--only') ? `&only=${opt('--only')}` : ''}`)
  await page.waitForFunction(() => 'ownHands' in window, null, { timeout: 90_000 })
  const { data, costs } = await page.evaluate((c) => (window as unknown as { ownHands: (n: undefined, c: number) => { data: string; costs: { calls: number; triangles: number }[] } }).ownHands(undefined, c), Number(opt('--columns') ?? 4))
  await writeFile(join(out, 'sheet.png'), Buffer.from(data.split(',')[1]!, 'base64'))
  console.log(costs.map((c) => `${c.calls}/${c.triangles}`).join(' '))
} finally {
  await browser.close()
  await server.close()
}
