import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { prints } from './views.ts'
const dir = 'docs/art/looks/brochure/signs'
await mkdir(dir, { recursive: true })
const names = process.argv.slice(2).filter((s) => !s.startsWith('--'))
const tag = process.argv.includes('--first') ? 'first' : 'final'
const server = await createServer({
  server: { host: '127.0.0.1', port: 5507, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(60000)
  const url = server.resolvedUrls!.local[0] + 'look-signs.html'
  page.on('pageerror', (e) => {
    throw e
  })
  page.on('console', (e) => {
    if (e.type() === 'error') throw Error(e.text())
  })
  const file = dir + '/' + tag + '.csv'
  const rows = new Map(
    (await readFile(file, 'utf8').catch(() => ''))
      .trim()
      .split('\n')
      .slice(1)
      .map((s) => [s.split(',')[0]!, s]),
  )
  for (const name of names.length ? names : prints) {
    if (!prints.includes(name)) throw Error(name)
    await page.goto(url + '?shoot=' + name)
    await page.waitForFunction(() => !!window.cost)
    const { calls, triangles } = await page.evaluate(() => window.cost!)
    if (calls > 330 || triangles > 440000) throw Error(name + ' exceeds budget ' + calls + ' ' + triangles)
    rows.set(name, [name, calls, triangles].join(','))
    console.log(rows.get(name))
    await page.screenshot({ path: dir + '/' + name + '-' + tag + '.jpg', quality: 97 })
    await writeFile(
      file,
      ['view,calls,triangles', ...prints.map((s) => rows.get(s)).filter(Boolean)].join('\n') + '\n',
    )
  }
  if (tag === 'final') {
    server.moduleGraph.invalidateAll()
    await page.goto(url)
    await page.getByRole('button', { name: 'Pair' }).click()
    await page.keyboard.press('ArrowRight')
    const dims = await page.locator('img').evaluateAll(async (images) =>
      Promise.all(
        images.map(async (el) => {
          const img = el as HTMLImageElement
          await img.decode()
          return [img.naturalWidth, img.naturalHeight, img.clientWidth]
        }),
      ),
    )
    if (dims.length !== 2 || dims.some(([w, h, p]) => w !== 1440 || h !== 900 || p !== 720))
      throw Error(JSON.stringify(dims))
    console.log('Viewer OK')
  }
} finally {
  await browser.close()
  await server.close()
}
