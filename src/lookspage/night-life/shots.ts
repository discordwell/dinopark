// One browser, one page, one WebGL context. Each request exposes a single still.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import { subjects, captions, type Subject } from './views.ts'
const dir = 'docs/art/looks/brochure/night-life'
const args = process.argv.slice(2)
if (args.includes('--before')) throw Error('Use the archived control driver at 0c882ea')
const tag = 'after'
const selected = args.filter((s) => !s.startsWith('--'))
const server = await createServer({ server: { host: '127.0.0.1', port: 5277, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  page.on('console', (e) => {
    if (e.type() === 'error') console.error(e.text())
  })
  page.on('pageerror', (e) => console.error(e))
  await page.goto(server.resolvedUrls!.local[0] + 'look-night-life.html?shoot')
  await page.waitForFunction(() => 'shoot' in window)
  const totals: Record<string, number[]> = {}
  for (const id of subjects) {
    if (selected.length && !selected.includes(id)) continue
    for (const i of captions(id).keys()) {
      const frame = await page.evaluate(([id, i]) => window.shoot(id, i), [id, i] as const)
      await writeFile(
        dir + '/' + id + '-' + tag + '-' + i + '.png',
        Buffer.from(frame.data.split(',')[1]!, 'base64'),
      )
      totals[id + '-' + i] = frame.cost
    }
    console.log(id)
  }
  if (!selected.length) await writeFile(dir + '/cost-' + tag + '.json', JSON.stringify(totals, null, 1) + '\n')
  console.log(
    Object.entries(totals)
      .sort((a, b) => b[1][0]! - a[1][0]!)
      .slice(0, 4),
  )
} finally {
  await browser.close()
  await server.close()
}
declare global {
  interface Window {
    shoot(id: Subject, i: number): Promise<{ data: string; cost: number[] }>
  }
}
