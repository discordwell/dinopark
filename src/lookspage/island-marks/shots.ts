import { mkdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { views } from './views.ts'

// Reuse the actual previous cut for the left column without shipping a
// second copy of the kit. Only the reference exposure needs git history.
const [pass = 'test', ...only] = process.argv.slice(2)
if (!['test', 'before', 'first', 'final'].includes(pass)) throw Error(pass)
const before = pass === 'before'
const dir = pass === 'test' ? 'shots/island-marks' : 'docs/art/looks/brochure/island/marks'
await mkdir(dir, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5731, hmr: false }, logLevel: 'error',
  plugins: before ? [{
    name: 'previous-island-animals',
    enforce: 'pre',
    load(file) {
      const source = 'src/assets/looks/brochure/island/animals.ts'
      if (file.endsWith('/' + source)) return execFileSync('git', ['show', '9efc0250:' + source], { encoding: 'utf8' })
    },
  }] : [],
})
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })
  page.on('pageerror', (error) => { console.error(error); process.exitCode = 1 })
  page.on('console', (message) => { if (message.type() === 'error') console.error(message.text()) })
  const rows = ['view,calls,triangles']
  for (const view of before ? ['map'] : only.length ? only : Object.keys(views)) {
    if (!Object.hasOwn(views, view)) throw Error(view)
    await page.goto(server.resolvedUrls!.local[0] + 'look-island-marks.html?view=' + view + (before ? '&before' : process.env.HIDE_CAPTIONS ? '&blind' : ''))
    await page.waitForFunction(() => window.marksPrint, null, { timeout: 60000 })
    const { calls, triangles } = await page.evaluate(() => window.marksPrint)
    rows.push([view, calls, triangles].join(','))
    console.log(rows.at(-1))
    if (calls > 313 || triangles > 420000) throw Error('Over the day budget')
    await page.screenshot({ path: dir + '/' + view + '-' + pass + '.png' })
  }
  if (!only.length) await writeFile(dir + '/' + pass + '.csv', rows.join('\n') + '\n')
} finally {
  await browser.close()
  await server.close()
}
