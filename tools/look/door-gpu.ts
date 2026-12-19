// Usage: node tools/look/door-gpu.ts <dist dir>... [--query '?park=compact&attack=door'] [--frames 24] [--rounds 3] [--budget]
// Look round twenty (the coordinator, 04:55Z: the night's frame rate halved between stranger M's build and O's): on a
// busy machine a frame rate cannot be trusted, so this times the frame itself. Each built page (any commit's dist,
// served here) opens at the compact park's door with the clock stepped by hand (?headless=1), as the strangers' hand
// opens it (Chromium, software GL, 1280x800), and each frame is timed from the step to the GPU's finish
// (gl.finish), the median of --frames, with parts of the frame taken out one at a time by the look tools' own
// switches: the animals (__fpBare 'animals'), the marks (__fpNoMarks), the hands (__fpNoHeld), the HUD. The pages
// are measured in turn, --rounds times, so a load that comes and goes falls on each alike. Prints ms a frame and the
// renderer's draw calls and triangles. With --budget it exits 1 when a page's whole frame draws more than DOOR_FRAME.over
// times DOOR_FRAME's calls or triangles (src/core/data/look.ts), the row that fails when the door costs half again as much.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { basename, extname, join, resolve } from 'node:path'
import { chromium, type Page } from 'playwright'
import { DOOR_FRAME } from '../../src/core/data/look.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const dists = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')).map((d) => resolve(d))
const query = flag('--query', '?park=compact&attack=door')
const frames = Number(flag('--frames', '24'))
const rounds = Number(flag('--rounds', '3'))
const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' }

function serve(dist: string): Promise<{ server: Server; port: number }> {
  const server = createServer((req, res) => {
    let file = join(dist, decodeURIComponent((req.url ?? '/').split('?')[0]!))
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (!existsSync(file)) file = join(dist, 'index.html')
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' })
    createReadStream(file).pipe(res)
  })
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done({ server, port: (server.address() as { port: number }).port })))
}

const PARTS = ['whole', 'no animals', 'no marks', 'no hands', 'no HUD'] as const
type Part = (typeof PARTS)[number]

async function timeFrames(page: Page, part: Part): Promise<{ ms: number; calls: number; triangles: number }> {
  return page.evaluate(async ({ part, frames }) => {
    const w = window as unknown as Record<string, unknown> & { __dino: { step(s: number): void }; __fpCost?: () => { calls: number; triangles: number } }
    w.__fpBare = part === 'no animals' ? 'animals' : undefined
    w.__fpNoMarks = part === 'no marks'
    w.__fpNoHeld = part === 'no hands'
    const hud = document.querySelector<HTMLElement>('.fp-hud')
    if (hud) hud.style.display = part === 'no HUD' ? 'none' : ''
    const canvas = document.querySelector('canvas')!
    const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl'))!
    // Two frames to settle the switch (a shader compiled for a changed light count, say), then the timed ones.
    for (let i = 0; i < 2; i++) w.__dino.step(1 / 30)
    gl.finish()
    const times: number[] = []
    for (let i = 0; i < frames; i++) {
      const t = performance.now()
      w.__dino.step(1 / 30)
      gl.finish()
      times.push(performance.now() - t)
      await new Promise((r) => setTimeout(r, 0))
    }
    times.sort((a, b) => a - b)
    const cost = w.__fpCost?.() ?? { calls: -1, triangles: -1 }
    return { ms: times[Math.floor(times.length / 2)]!, calls: cost.calls, triangles: cost.triangles }
  }, { part, frames })
}

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const pages: { name: string; page: Page; server: Server }[] = []
for (const dist of dists) {
  const { server, port } = await serve(dist)
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.setDefaultTimeout(600_000)
  await page.goto(`http://127.0.0.1:${port}/${query}&headless=1`)
  await page.waitForFunction(() => (window as unknown as { __dino?: { ready?: boolean } }).__dino?.ready === true, undefined, { timeout: 0 })
  // The door as the strangers meet it: three seconds of the night after the page opens.
  await page.evaluate(() => { for (let i = 0; i < 90; i++) (window as unknown as { __dino: { step(s: number): void } }).__dino.step(1 / 30) })
  pages.push({ name: basename(dist), page, server })
}
const results = new Map<string, number[]>()
const counts = new Map<string, string>()
const whole = new Map<string, { calls: number; triangles: number }>()
for (let r = 0; r < rounds; r++) {
  for (const part of PARTS) {
    for (const { name, page } of pages) {
      const { ms, calls, triangles } = await timeFrames(page, part)
      const key = `${name}\t${part}`
      results.set(key, [...(results.get(key) ?? []), ms])
      counts.set(key, `calls ${calls}, triangles ${triangles}`)
      if (part === 'whole') whole.set(name, { calls, triangles })
    }
  }
}
const budget = args.includes('--budget')
for (const [key, ms] of results) {
  const best = Math.min(...ms)
  console.log(`${key}\t${best.toFixed(1)} ms (rounds ${ms.map((m) => m.toFixed(0)).join(' ')})\t${counts.get(key)}`)
}
if (budget) {
  for (const [key, cost] of whole) {
    const over = cost.calls > DOOR_FRAME.calls * DOOR_FRAME.over || cost.triangles > DOOR_FRAME.triangles * DOOR_FRAME.over
    console.log(`${over ? 'OVER' : 'ok'}\t${key}: calls ${cost.calls} of ${DOOR_FRAME.calls * DOOR_FRAME.over}, triangles ${cost.triangles} of ${DOOR_FRAME.triangles * DOOR_FRAME.over}`)
    if (over) process.exitCode = 1
  }
}
await browser.close()
for (const { server } of pages) server.close()
