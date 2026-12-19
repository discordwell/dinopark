import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { views } from './views.ts'

const [pass, ...choices] = process.argv.slice(2)
if (pass !== 'first' && pass !== 'final' && pass !== 'test') throw Error('Use first, final or test')
const dir = pass === 'test' ? '/tmp/artcp' : 'docs/art/looks/brochure/checkpoint'
const suffix = pass === 'first' ? '-first' : ''
await mkdir(dir, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 5482, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.on('pageerror', (err) => {
    console.error(err)
    process.exitCode = 1
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.error(msg.text())
      process.exitCode = 1
    }
  })
  await page.goto(server.resolvedUrls!.local[0] + 'look-checkpoint.html?shoot')
  await page.waitForFunction(() => 'checkpoint' in window, null, { timeout: 90000 })
  const csv = ['view,frame,triangles,calls']
  for (const name of choices.length ? choices : Object.keys(views)) {
    const { data, costs } = await page.evaluate((v) => window.checkpoint(v), name)
    if (process.exitCode) throw Error('Check shader log')
    await writeFile(`${dir}/${name}${suffix}.png`, Buffer.from(data.split(',')[1]!, 'base64'))
    for (const [i, { triangles, calls }] of costs.entries())
      csv.push([name, views[name]!.labels[i], triangles, calls].join(','))
    console.log(name, costs[0])
  }
  if (!choices.length) await writeFile(`${dir}/costs${suffix}.csv`, csv.join('\n') + '\n')
} finally {
  await browser.close()
  await server.close()
}
