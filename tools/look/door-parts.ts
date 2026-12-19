// Usage: node tools/look/door-parts.ts <dist dir> [--parks compact,sprawling,exposed] [--rounds 3] [--seconds 4]
// Look round twenty-three, step 6: what each part of the night's frame costs at each test park's door, as frames a
// second over --seconds of the page's own requestAnimationFrame (the strangers' op=fps), standing after the click,
// with one part taken out at a time by the look tools' switches: the marks (__fpNoMarks), the hands and rifle
// (__fpNoHeld), the animals drawn flat (__fpBare 'animals'), the rain (__fpNoRain), the HUD. Parts are measured in turn,
// --rounds times, so a load that comes and goes falls on each alike; prints each part's median over the rounds.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { chromium } from 'playwright'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const dist = resolve(args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')) ?? 'dist')
const parks = flag('--parks', 'compact,sprawling,exposed').split(',')
const rounds = Number(flag('--rounds', '3'))
const seconds = Number(flag('--seconds', '4'))
const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' }
const server = createServer((req, res) => {
  let file = join(dist, decodeURIComponent((req.url ?? '/').split('?')[0]!))
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (!existsSync(file)) file = join(dist, 'index.html')
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(res)
})
await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
const port = (server.address() as { port: number }).port

const PARTS = ['whole', 'no marks', 'no hands', 'no animals', 'no rain', 'no HUD'] as const
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
for (const park of parks) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.setDefaultTimeout(600_000)
  await page.goto(`http://127.0.0.1:${port}/?park=${park}&attack=door`)
  await page.waitForFunction(() => (window as unknown as { __dino?: { ready?: boolean } }).__dino?.ready === true, undefined, { timeout: 0 })
  await page.waitForTimeout(3000)
  await page.mouse.click(640, 300)
  await page.waitForTimeout(3000)
  const got = new Map<string, number[]>(PARTS.map((p) => [p, []]))
  for (let r = 0; r < rounds; r++) {
    for (const part of PARTS) {
      const rate = await page.evaluate(async ({ part, seconds }) => {
        const w = window as unknown as Record<string, unknown>
        w.__fpBare = part === 'no animals' ? 'animals' : undefined
        w.__fpNoMarks = part === 'no marks'
        w.__fpNoHeld = part === 'no hands'
        w.__fpNoRain = part === 'no rain'
        const hud = document.querySelector<HTMLElement>('.fp-hud')
        if (hud) hud.style.display = part === 'no HUD' ? 'none' : ''
        // A second to settle the switch (a shader compiled for it), then the count.
        await new Promise((r) => setTimeout(r, 1000))
        return new Promise<number>((done) => {
          let frames = 0
          const start = performance.now()
          const tick = (): void => {
            frames++
            if (performance.now() - start < seconds * 1000) requestAnimationFrame(tick)
            else done(frames / ((performance.now() - start) / 1000))
          }
          requestAnimationFrame(tick)
        })
      }, { part, seconds })
      got.get(part)!.push(rate)
    }
  }
  const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!
  const whole = median(got.get('whole')!)
  for (const part of PARTS) {
    const m = median(got.get(part)!)
    // Each round's part against the whole measured just before it in the same round: a load that comes and goes moves
    // both, so the spread of these differences says whether a saving is more than noise.
    const paired = got.get(part)!.map((x, r) => 1000 / got.get('whole')![r]! - 1000 / x).sort((a, b) => a - b)
    console.log(`${park}\t${part}\t${m.toFixed(1)} fps\t${(1000 / m).toFixed(1)} ms\t${part === 'whole' ? '' : `saves ${(1000 / whole - 1000 / m).toFixed(1)} ms, paired ${median(paired).toFixed(1)} (${paired.map((x) => x.toFixed(1)).join(' ')})`}\t(rounds ${got.get(part)!.map((x) => x.toFixed(1)).join(' ')})`)
  }
  await page.close()
}
await browser.close()
server.close()
