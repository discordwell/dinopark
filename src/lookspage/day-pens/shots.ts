// Run once per revision. Each shot gets a fresh plan and one still.
import { control } from './control.ts'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { prints } from './views.ts'
const args = process.argv.slice(2)
const selected = args.filter((s) => !s.startsWith('--'))
const tag = args.includes('--before') ? 'before' : 'after'
const out = args.includes('--publish') ? 'docs/art/looks/brochure/day-pens' : 'shots/day-pens'
await mkdir(out, { recursive: true })
const server = await createServer({
  plugins: tag === 'before' ? [control] : [],
  server: { host: '127.0.0.1', port: 5469, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(120000)
  page.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  page.on('console', (e) => {
    if (e.type() === 'error') {
      console.error(e.text())
      process.exitCode = 1
    }
  })
  const csv = out + '/' + tag + '.csv'
  const previous = selected.length ? await readFile(csv, 'utf8').catch(() => '') : ''
  const rows = new Map(
    previous
      .trim()
      .split('\n')
      .slice(1)
      .map((row) => [row.split(',')[0]!, row]),
  )
  for (const name of selected) if (!prints.includes(name)) throw new Error('Unknown photograph ' + name)
  for (const name of prints) {
    if (selected.length && !selected.includes(name)) continue
    await page.goto(server.resolvedUrls!.local[0] + 'look-day-pens.html?shoot=' + name + '&' + tag)
    await page.waitForFunction(() => !!window.penPrint)
    const shot = await page.evaluate(() => window.penPrint)
    const path = out + '/' + name + '-' + tag + '.jpg'
    if (shot.data) await writeFile(path, Buffer.from(shot.data.split(',')[1]!, 'base64'))
    else {
      if (name.startsWith('night-'))
        await page.addStyleTag({ content: 'canvas{image-rendering:pixelated;width:100vw;height:100vh}' })
      await page.screenshot({ path, quality: 97 })
    }
    if (tag === 'after' && (shot.calls > 313 || shot.triangles > 420000))
      throw new Error(
        name + ' exceeds the day budget at ' + shot.calls + ' calls and ' + shot.triangles + ' triangles',
      )
    if (tag === 'after' && 'bare' in shot && shot.bare !== undefined && shot.bare >= 50)
      throw new Error(name + ' is still mostly bare')
    rows.set(
      name,
      [
        name,
        shot.triangles,
        shot.calls,
        'bare' in shot ? shot.bare : '',
        'pixels' in shot ? shot.pixels : '',
      ].join(','),
    )
    console.log(rows.get(name))
  }
  await writeFile(
    csv,
    ['view,triangles,calls,barePercent,pixels', ...prints.map((n) => rows.get(n)).filter(Boolean)].join(
      '\n',
    ) + '\n',
  )
  if (tag === 'after' && args.includes('--publish') && rows.size === prints.length) {
    await page.goto(server.resolvedUrls!.local[0] + 'look-day-pens.html')
    await page.getByRole('button', { name: 'Pair' }).click()
    await page.keyboard.press('ArrowRight')
    const pair = await page.locator('main img').evaluateAll(async (images) =>
      Promise.all(
        images.map(async (el) => {
          const img = el as HTMLImageElement
          await img.decode()
          return [img.alt, img.naturalWidth, img.naturalHeight, img.clientWidth]
        }),
      ),
    )
    if (
      pair.length !== 2 ||
      pair.some(
        ([alt, w, h, width], i) =>
          alt !== prints[1] + ' ' + (i ? 'after' : 'before') || w !== 1440 || h !== 900 || width !== 720,
      )
    )
      throw new Error('Invalid pair ' + JSON.stringify(pair))
    await page.keyboard.press('b')
    await page.waitForSelector('img[alt="survey-far before"]:only-child')
    console.log('Viewer pair and flip OK')
  }
} finally {
  await browser.close()
  await server.close()
}
