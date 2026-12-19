import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { views } from './views.ts'

const [pass = 'test', ...only] = process.argv.slice(2)
if (!['first', 'test', 'final'].includes(pass)) throw Error('Use test, first or final')
const dir = pass === 'test' ? 'shots/kit2' : 'docs/art/looks/brochure/kit2'
await mkdir(dir, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 5582, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const url = server.resolvedUrls!.local[0] + 'look-kit2.html'
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.on('pageerror', e => { console.error(e); process.exitCode = 1 })
  const rows = ['view,halfHeight,calls,triangles']
  for (const view of only.length ? only : Object.keys(views)) {
    if (!(view in views)) throw Error(view)
    await page.goto(url + '?shoot=' + view)
    await page.waitForFunction(() => window.kitPrint, null, { timeout: 60000 })
    const { calls, triangles, half } = await page.evaluate(() => window.kitPrint!)
    await page.screenshot({ path: dir + '/' + view + '-' + pass + '.jpg', quality: 98 })
    rows.push([view, half, calls, triangles].join(','))
    console.log(rows.at(-1))
    if (Math.abs(half - (view === 'opening' ? 273 : view === 'hand' ? 60 : 12)) > 0.01)
      throw Error('Unexpected zoom')
    if (pass === 'final' && (calls > 313 || triangles > 420000)) throw Error('Over budget')
  }
  if (!only.length) await writeFile(dir + '/' + pass + '.csv', rows.join('\n') + '\n')
} finally {
  await browser.close()
  await server.close()
}
