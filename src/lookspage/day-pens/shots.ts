// Run once per revision. Each shot gets a fresh plan and one still.
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { prints } from './views.ts'
const args = process.argv.slice(2)
const selected = args.filter((s) => !s.startsWith('--'))
const tag = args.includes('--before') ? 'before' : 'after'
const out = args.includes('--publish') ? 'docs/art/looks/brochure/day-pens' : 'shots/day-pens'
await mkdir(out, { recursive: true })
const server = await createServer({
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
  const rows = ['view,triangles,calls,barePercent,pixels']
  for (const name of prints) {
    if (selected.length && !selected.includes(name)) continue
    await page.goto(server.resolvedUrls!.local[0] + 'look-day-pens.html?shoot=' + name)
    await page.waitForFunction(() => !!window.penPrint)
    const shot = await page.evaluate(() => window.penPrint)
    const path = out + '/' + name + '-' + tag + '.jpg'
    if (shot.data) await writeFile(path, Buffer.from(shot.data.split(',')[1]!, 'base64'))
    else {
      if (name.startsWith('night-'))
        await page.addStyleTag({ content: 'canvas{image-rendering:pixelated;width:100vw;height:100vh}' })
      await page.screenshot({ path, quality: 97 })
    }
    rows.push(
      [
        name,
        shot.triangles,
        shot.calls,
        'bare' in shot ? shot.bare : '',
        'pixels' in shot ? shot.pixels : '',
      ].join(','),
    )
    console.log(rows.at(-1))
  }
  if (!selected.length) await writeFile(out + '/' + tag + '.csv', rows.join('\n') + '\n')
} finally {
  await browser.close()
  await server.close()
}
