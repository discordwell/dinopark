// Compare live R102 photographs on both sides of the kit change. Old
// published sets predate each other and can contain unrelated differences.
import { control } from './control.ts'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { writeFile, mkdir, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { exposures } from '../night-read/views.ts'
import { subjects, captions } from '../night-life/views.ts'
import { names } from '../night-light/views.ts'
const before = process.argv.includes('--before')
const dir = 'shots/day-pens/night'
await mkdir(dir, { recursive: true })
const server = await createServer({
  plugins: before ? [control] : [],
  server: { host: '127.0.0.1', port: 5469, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const all: Record<string, string> = {}
const record = async (key: string, url: string) => {
  const bytes = Buffer.from(url.split(',')[1]!, 'base64')
  all[key] = createHash('sha256').update(bytes).digest('hex')
  if (key.startsWith('light/'))
    await writeFile(dir + '/' + key.slice(6) + (before ? '-before' : '-after') + '.png', bytes)
}
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(120000)
  page.on('pageerror', (e) => {
    console.error(e)
    process.exitCode = 1
  })
  const open = (pageName: string) =>
    page.goto(server.resolvedUrls!.local[0] + 'look-night-' + pageName + '.html?shoot')
  await open('light')
  await page.waitForFunction(() => !!window.nightLight)
  for (const v of names)
    await record('light/' + v, await page.evaluate((s) => window.nightLight(s, false).png, v))
  console.log('Light', names.length)
  await open('read')
  await page.waitForFunction(() => !!window.nightRead)
  for (const e of exposures)
    await record('read/' + e.key, await page.evaluate((s) => window.nightRead(s).data, e))
  console.log('Read', exposures.length)
  await open('life')
  await page.waitForFunction(() => !!window.shoot)
  for (const s of subjects)
    for (const i of captions(s).keys())
      await record(
        'life/' + s + '-' + i,
        await page.evaluate(async ([s, i]) => (await window.shoot(s, i)).data, [s, i] as const),
      )
  const keys = Object.keys(all)
  console.log('Total', keys.length)
  const file = dir + '/control.json'
  if (before) await writeFile(file, JSON.stringify(all))
  else {
    const controls = JSON.parse(await readFile(file, 'utf8'))
    console.log(
      'Changes',
      keys.filter((k) => controls[k] !== all[k]),
    )
  }
} finally {
  await browser.close()
  await server.close()
}
