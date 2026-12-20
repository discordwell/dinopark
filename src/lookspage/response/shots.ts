import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { photos } from './photos.ts'
const [pass, ...only] = process.argv.slice(2)
if (!pass || !['first', 'final', 'test'].includes(pass)) throw Error('Choose first, final or test')
const path = pass === 'test' ? '/tmp/artres-test' : 'docs/art/looks/brochure/response/' + pass
await mkdir(path, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 5498, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors: string[] = []
  page.on('pageerror', (err) => {
    console.error(err)
    errors.push(err.message)
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.error(msg.text())
      errors.push(msg.text())
    }
  })
  await page.goto(server.resolvedUrls!.local[0] + 'look-response.html?shoot')
  await page.waitForFunction(() => typeof window.photo === 'function')
  const rows = ['frame,triangles,calls']
  for (const id of only.length ? only : photos) {
    const info = await page.evaluate((id) => window.photo(id), id)
    await page.screenshot({ path: path + '/' + id + '.jpg', quality: pass === 'first' ? 83 : 94 })
    if (errors.length) throw Error(errors.join('\n'))
    rows.push([id, info.triangles, info.calls].join(','))
    console.log(rows.at(-1))
  }
  if (!only.length) await writeFile(path + '/cost.csv', rows.join('\n') + '\n')
} finally {
  await browser.close()
  await server.close()
}
// Read the finished photographs in time order and make proof-page strips.
// Keep them separate from the 1280 by 800 camera output.
if (!only.length) {
  const { execFileSync } = await import('node:child_process')
  for (const key of ['out', 'back', 'zoo', 'safari', 'hunt', 'stable', 'aviary', 'breeding', 'end']) {
    const frames = photos.filter((id) => id.startsWith(key + '-')).slice(0, key === 'out' || key === 'back' ? 12 : 8)
    execFileSync('montage', [
      ...frames.map((id) => path + '/' + id + '.jpg'),
      '-tile',
      frames.length + 'x1',
      '-geometry',
      '320x200+1+0',
      '-background',
      '#082333',
      '-quality',
      '92',
      path + '/' + key + '-strip.jpg',
    ])
  }
}
