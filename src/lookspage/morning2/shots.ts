import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { views } from './views.ts'
const [pass = 'test', ...only] = process.argv.slice(2)
if (!['test', 'first', 'final'].includes(pass)) throw Error('Use test, first or final')
const dir = pass === 'test' ? 'shots/morning2' : 'docs/art/looks/brochure/morning2'
await mkdir(dir, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5562, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const compact = pass === 'test' && process.env.COMPACT
  const page = await browser.newPage({ viewport: compact ? { width: 960, height: 540 } : { width: 1280, height: 800 } })
  const url = server.resolvedUrls!.local[0] + 'look-morning2.html'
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
    await page.goto(url + '?shoot=' + view + (view === 'panels' && pass === 'first' ? '&unfitted' : ''))
    await page.waitForFunction(() => window.morningPrint, null, { timeout: 90000 })
    const { calls, triangles } = await page.evaluate(() => window.morningPrint)
    await page.screenshot({ path: dir + '/' + view + '-' + pass + '.jpg', quality: 98 })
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
  if (pass === 'final') {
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
    for (const suffix of ['', '-wide', '-gate', '-rail', '-crew']) {
      await page.selectOption('select', 'morning' + suffix)
      await page.getByText('Compare days').click()
      const pair = await page
        .locator('main img')
        .evaluateAll((imgs) => imgs.map((i) => (i as HTMLImageElement).src))
      if (
        pair.length !== 2 ||
        !['whole', 'morning'].every((v, i) => pair[i]!.endsWith(v + suffix + '-final.jpg'))
      )
        throw Error('Mismatched days ' + suffix)
    }
  }
} finally {
  await browser.close()
  await server.close()
}
