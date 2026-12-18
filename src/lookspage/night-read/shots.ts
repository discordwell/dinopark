import { createServer } from 'vite'
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import { exposures } from './views.ts'

const dir = 'docs/art/looks/brochure/night-read'
const args = process.argv.slice(2)
if (args.includes('--before')) throw Error('Use the control camera at 32212b6 for the R102 baseline')
const tag = 'after'
const selected = args.filter(s => !s.startsWith('--'))
const server = await createServer({ server: { host: '127.0.0.1', port: 5312, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  page.on('pageerror', e => { console.error(e); process.exitCode = 1 })
  page.on('console', e => { if (e.type() === 'error') { console.error(e.text()); process.exitCode = 1 } })
  await page.goto(server.resolvedUrls!.local[0] + 'look-night-read.html?shoot')
  await page.waitForFunction(() => 'nightRead' in window)
  const rows = ['view,triangles,calls']
  for (const shot of exposures) {
    if (selected.length && !selected.includes(shot.id)) continue
    const {data, triangles, calls} = await page.evaluate(s => window.nightRead(s), shot)
    await writeFile(dir + '/' + shot.key + '-' + tag + '.png', Buffer.from(data.split(',')[1]!, 'base64'))
    rows.push([shot.key, triangles, calls].join(','))
    console.log(rows.at(-1))
  }
  if (!selected.length) await writeFile(dir + '/' + tag + '.csv', rows.join('\n') + '\n')
} finally {
  await browser.close()
  await server.close()
}
