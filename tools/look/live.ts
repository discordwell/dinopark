// Usage: DRIVE_NO_BUILD=1 [HAND_CHANNEL=chromium] node tools/look/live.ts <out dir> <state.json>... [--fire] [--hold e]
//          [--at 0,40,90] [--settle 1500] [--keys m]
// Round sixteen: the built game opened at each saved state (a path, or a name under .audit/look-states) in a browser
// running at its own frame rate, as a person plays it (no ?headless: the page's clock and its frames run free), 1280 x
// 720 (16:9, so its 320 x 180 print is the whole frame). After --settle ms it counts the frames drawn over a second (requestAnimationFrame, as
// hand's op=fps), then with --fire pulls the trigger once, with --hold e holds that key, with --keys m holds those, and
// saves a frame --at each of those ms after (<out>/<name>-<ms>.png), printing the name, the frame rate and the files.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, isAbsolute, join } from 'node:path'
import { chromium } from 'playwright'
import { build } from 'vite'
import { createServer } from 'node:http'
import { extname, sep } from 'node:path'
import { root } from '../drive.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const boolFlags = new Set(['--fire'])
const [outArg, ...states] = args.filter((a, i) => !a.startsWith('--') && (!args[i - 1]?.startsWith('--') || boolFlags.has(args[i - 1]!)))
if (!outArg || states.length === 0) throw new Error('usage: node tools/look/live.ts <out dir> <state.json>... [--fire] [--hold e] [--at 0,40,90]')
const fire = args.includes('--fire')
const hold = flag('--hold', '')
const keys = flag('--keys', '')
const settle = Number(flag('--settle', '1500'))
const at = flag('--at', '0').split(',').map(Number)
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
await mkdir(out, { recursive: true })

const dist = join(root, 'dist')
if (process.env.DRIVE_NO_BUILD !== '1') await build({ root, logLevel: 'warn' })
const SUBPATH = '/dinopark/'
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.wasm': 'application/wasm' }
const server = createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname)
  const file = join(dist, path.slice(SUBPATH.length) || 'index.html')
  if (!path.startsWith(SUBPATH) || !file.startsWith(dist + sep)) return response.writeHead(404).end()
  try {
    const body = await readFile(file)
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
    response.end(body)
  } catch {
    response.writeHead(404).end()
  }
})
await new Promise<void>((done) => server.listen(0, '127.0.0.1', () => done()))
const address = server.address()
if (!address || typeof address === 'string') throw new Error('server has no port')
const base = `http://127.0.0.1:${address.port}${SUBPATH}`

const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(300_000)
  // Before anything that wraps these calls: a real lock would move the pointer of whoever is at this Mac.
  await page.addInitScript(keepPointerInPage)
  page.on('pageerror', (error) => console.error(`page error: ${error.message}`))
  const served = join(dist, 'look-states')
  await mkdir(served, { recursive: true })
  for (const state of states) {
    const from = state.includes('/') ? (isAbsolute(state) ? state : join(root, state)) : join(root, '.audit', 'look-states', state)
    await writeFile(join(served, 'live.json'), await readFile(from, 'utf8'))
    await page.goto(`${base}index.html?seed=1&state=look-states/live.json`)
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    // A click on the view goes on from the pause a page opens in (and holds the pointer where the browser lets it).
    await page.mouse.click(640, 400)
    for (const k of keys ? keys.split(',') : []) await page.keyboard.down(k)
    await page.waitForTimeout(settle)
    const fps = await page.evaluate(
      () =>
        new Promise<number>((done) => {
          let frames = 0
          const start = performance.now()
          const tick = (): void => {
            frames++
            if (performance.now() - start < 1000) requestAnimationFrame(tick)
            else done(frames / ((performance.now() - start) / 1000))
          }
          requestAnimationFrame(tick)
        }),
    )
    const t0 = Date.now()
    if (fire) await page.evaluate(() => window.__dino!.act({ hold: { fire: true } }))
    if (hold) await page.keyboard.down(hold)
    const files: string[] = []
    for (const ms of at) {
      const wait = t0 + ms - Date.now()
      if (wait > 0) await page.waitForTimeout(wait)
      if (fire && ms === at[0]) await page.evaluate(() => window.__dino!.act({ hold: {} }))
      const file = join(out, `${basename(state, '.json')}-${ms}.png`)
      await page.screenshot({ path: file })
      if (process.env.LIVE_DEBUG) console.log(await page.evaluate(() => { const v = window.__dino!.view() as unknown as { firstPerson?: { entities: { key: string; clip: string }[] }; entities?: unknown }; return JSON.stringify([Object.keys(v), window.__dino!.state().game.act === "breach" ? (window.__dino!.state().game as { breach: { holding: unknown } }).breach.holding : null]) }))
      files.push(file)
    }
    if (hold) await page.keyboard.up(hold)
    for (const k of keys ? keys.split(',') : []) await page.keyboard.up(k)
    console.log(`${basename(state, '.json')} fps ${fps.toFixed(1)} ${files.join(' ')}`)
  }
} finally {
  await browser.close()
  server.close()
}
