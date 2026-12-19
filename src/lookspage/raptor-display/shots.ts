import { createServer } from 'vite'
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'

const dir = 'docs/art/looks/brochure/raptor-display'
const pass = process.argv[2]
if (pass !== 'old' && pass !== 'first' && pass !== 'final') throw Error('Use old, first or final')
const server = await createServer({ server: { host: '127.0.0.1', port: 5491, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  page.on('pageerror', e => { console.error(e); process.exitCode = 1 })
  page.on('console', m => { if (m.type() === 'error') console.error(m.text()) })
  await page.goto(server.resolvedUrls!.local[0] + 'look-raptor-display.html?shoot')
  await page.waitForFunction(() => 'expose' in window, null, { timeout: 90000 })
  for (const species of ['velociraptor', 'dilophosaurus'] as const) {
    const { png, rows } = await page.evaluate(s => window.expose(s), species)
    const file = dir + '/' + pass + '-' + species
    await writeFile(file + '.png', Buffer.from(png.split(',')[1]!, 'base64'))
    await writeFile(file + '.json', JSON.stringify(rows, null, 2) + '\n')
    console.log(file)
    console.table(rows)
  }
} finally {
  await browser.close()
  await server.close()
}
