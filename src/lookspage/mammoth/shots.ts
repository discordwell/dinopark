import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { views, days } from './views.ts'
const [pass = 'test', ...only] = process.argv.slice(2)
if (!['test', 'first', 'final'].includes(pass)) throw Error('Use test, first or final')
const dir = pass === 'test' ? 'shots/mammoth' : 'docs/art/looks/brochure/mammoth'
await mkdir(dir, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5587, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const compact = pass === 'test' && process.env.COMPACT
  const page = await browser.newPage({ viewport: compact ? { width: 960, height: 540 } : { width: 1280, height: 800 } })
  const url = server.resolvedUrls!.local[0] + 'look-mammoth.html'
  const csv = dir + '/' + pass + '.csv'
  const rows = new Map(
    (await readFile(csv, 'utf8').catch(() => ''))
      .trim()
      .split('\n')
      .slice(1)
      .map((s) => [s.split(',')[0], s]),
  )
  page.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text())
      process.exitCode = 1
    }
  })
  for (const view of only.length ? only : Object.keys(views)) {
    if (!(view in views)) throw Error(view)
    await page.goto(url + '?shoot=' + view)
    await page.waitForFunction(() => window.mammothPrint, null, { timeout: 30000 })
    const { calls, triangles } = await page.evaluate(() => window.mammothPrint)
    await page.screenshot({ path: dir + '/' + view + '-' + pass + '.png' })
    rows.set(view, [view, calls, triangles].join(','))
    console.log(rows.get(view))
    if (pass === 'final' && (calls > 313 || triangles > 420000))
      throw Error('Exceeded day budget')
  }
  await writeFile(
    csv,
    [
      'view,calls,triangles',
      ...Object.keys(views)
        .map((v) => rows.get(v))
        .filter(Boolean),
    ].join('\n') + '\n',
  )
  if (pass === 'final' && Object.keys(views).every(v => rows.has(v))) {
    // A fresh set of photographs can add paths to the gallery glob.
    server.moduleGraph.invalidateAll()
    await page.goto(url)
    await page.getByText('Pair').click()
    for (const v of Object.keys(views)) {
      await page.selectOption('select', v)
      if (
        !(await page.locator('main img').evaluateAll(async (imgs) => {
          await Promise.all(imgs.map((i) => (i as HTMLImageElement).decode()))
          return (
            imgs.length === 2 &&
            imgs.every(
              (el) =>
                (el as HTMLImageElement).naturalWidth === 1280 &&
                (el as HTMLImageElement).naturalHeight === 800,
            )
          )
        }))
      )
        throw Error('Invalid pair ' + v)
    }
    await page.getByRole('button', { name: 'Next' }).click()
    await page.keyboard.press('b')
    await page.waitForSelector('img[alt$="first"]:only-child')
    await page.keyboard.press('a')
    await page.waitForSelector('img[alt$="final"]:only-child')
    await page.locator('main img').click()
    const box = await page.locator('img.full').boundingBox()
    if (box?.width !== 1280 || box.height !== 800) throw Error('Full print cropped')
    await page.keyboard.press('Escape')
    await page.waitForSelector('img.full', { state: 'detached' })
    if ((await page.locator('select').inputValue()) !== Object.keys(views)[0]) throw Error('Navigation failed')
    await page.getByText('Five & seven').click()
    await page.waitForSelector('main img[alt^="Five parts"] + img[alt^="The steppe"]')
    for (const pair of days) {
      await page.selectOption('select', pair[1]!)
      await page.getByText('Compare days').click()
      const urls = await page.locator('main img').evaluateAll(imgs => imgs.map(img => (img as HTMLImageElement).src))
      if (urls.length !== 2 || !pair.every((id, i) => urls[i]!.endsWith(id + '-final.png')))
        throw Error('Mismatched days ' + pair)
    }
  }
} finally {
  await browser.close()
  await server.close()
}
