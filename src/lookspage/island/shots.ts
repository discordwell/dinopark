import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { views } from './views.ts'

const [pass = 'test', ...only] = process.argv.slice(2)
if (!['test', 'first', 'final'].includes(pass)) throw Error('Use test, first or final')
const dir = pass === 'test' ? 'shots/island' : 'docs/art/looks/brochure/island'
await mkdir(dir, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 5697, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const url = server.resolvedUrls!.local[0] + 'look-island.html'
  page.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text())
  })
  const csv = dir + '/' + pass + '.csv'
  const rows = new Map(
    (await readFile(csv, 'utf8').catch(() => ''))
      .trim()
      .split('\n')
      .slice(1)
      .map((s) => [s.split(',')[0], s]),
  )
  for (const view of only.length ? only : Object.keys(views)) {
    if (!Object.hasOwn(views, view)) throw Error(view)
    await page.goto(url + '?shoot=' + view)
    await page.waitForFunction(() => window.islandPrint, null, { timeout: 60000 })
    const { calls, triangles } = await page.evaluate(() => window.islandPrint)
    await page.screenshot({ path: dir + '/' + view + '-' + pass + '.png' })
    rows.set(view, [view, calls, triangles].join(','))
    console.log(rows.get(view))
    if (pass === 'final' && (calls > 313 || triangles > 420000)) throw Error('Exceeded day budget')
    await writeFile(
      csv,
      [
        'view,calls,triangles',
        ...Object.keys(views)
          .map((v) => rows.get(v))
          .filter(Boolean),
      ].join('\n') + '\n',
    )
  }
  if (pass === 'final' && Object.keys(views).every((v) => rows.has(v))) {
    server.moduleGraph.invalidateAll()
    await page.goto(url)
    await page.getByText('Pair').click()
    for (const view of Object.keys(views)) {
      await page.selectOption('select', view)
      const ok = await page.locator('main img').evaluateAll(async (list) => {
        const photos = list as HTMLImageElement[]
        await Promise.all(photos.map((p) => p.decode()))
        return photos.length === 2 && photos.every((p) => p.naturalWidth === 1280 && p.naturalHeight === 800)
      })
      if (!ok) throw Error('Bad proof pair ' + view)
    }
  }
} finally {
  await browser.close()
  await server.close()
}
