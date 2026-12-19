// Usage: node tools/look/door-fps.ts <dist dir> [--query '?park=compact&attack=door'] [--walk 26] [--profile out.json]
//          [--variants] (standing again without the HUD, then without the canvas) [--meshes] (shown meshes by asset)
// Look round twenty (the coordinator, 04:55Z: "the night's frame rate has halved"): opens a built page (any commit's
// dist, served here from <dist dir>) as the strangers' hand does (tools/proof/hand.ts: one Chromium, software GL,
// 1280x800), at the compact park's door, clicks the view, and prints, standing still and after --walk seconds of
// holding W: frames a second over 4 s of requestAnimationFrame, the frame's draw calls and triangles (window.__fpCost)
// and the CPU's self time by function over those 4 s (Chrome's profiler; build with --minify false for names).
import { createReadStream, existsSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { chromium } from 'playwright'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const dist = resolve(args[0] ?? 'dist')
const query = flag('--query', '?park=compact&attack=door')
const walk = Number(flag('--walk', '26'))
const profileOut = flag('--profile', '')
const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' }
const server = createServer((req, res) => {
  const path = decodeURIComponent((req.url ?? '/').split('?')[0]!)
  let file = join(dist, path)
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (!existsSync(file)) file = join(dist, 'index.html')
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(res)
})
await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
const port = (server.address() as { port: number }).port

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
page.setDefaultTimeout(600_000)
const cdp = await page.context().newCDPSession(page)
await cdp.send('Profiler.enable')
await cdp.send('Profiler.setSamplingInterval', { interval: 1000 })

const fps = (): Promise<number> =>
  page.evaluate(() => new Promise<number>((done) => {
    let frames = 0
    const start = performance.now()
    const tick = (): void => {
      frames++
      if (performance.now() - start < 4000) requestAnimationFrame(tick)
      else done(frames / ((performance.now() - start) / 1000))
    }
    requestAnimationFrame(tick)
  }))

interface Node { id: number; callFrame: { functionName: string; url: string; lineNumber: number }; hitCount?: number }
const profiles: Record<string, unknown> = {}
async function measure(label: string): Promise<void> {
  await cdp.send('Profiler.start')
  const rate = await fps()
  const { profile } = (await cdp.send('Profiler.stop')) as { profile: { nodes: Node[]; samples: number[]; timeDeltas: number[] } }
  profiles[label] = profile
  const cost = await page.evaluate(() => (window as unknown as { __fpCost?: () => { calls: number; triangles: number; meshes: Record<string, number> } }).__fpCost?.() ?? null)
  const byNode = new Map(profile.nodes.map((n) => [n.id, n]))
  const self = new Map<string, number>()
  let total = 0
  profile.samples.forEach((id, i) => {
    const n = byNode.get(id)!
    const dt = profile.timeDeltas[i] ?? 0
    total += dt
    const f = n.callFrame
    const key = f.functionName === '(idle)' || f.functionName === '(program)' || f.functionName === '(garbage collector)' ? f.functionName : `${f.functionName || '(anon)'} ${f.url.split('/').pop()}:${f.lineNumber + 1}`
    self.set(key, (self.get(key) ?? 0) + dt)
  })
  const top = [...self].sort((a, b) => b[1] - a[1]).slice(0, 14)
  console.log(`${label}: ${rate.toFixed(1)} fps, calls ${cost?.calls ?? '?'}, triangles ${cost?.triangles ?? '?'}`)
  if (args.includes('--meshes') && cost) console.log(`   meshes ${JSON.stringify(Object.fromEntries(Object.entries(cost.meshes).sort((a, b) => b[1] - a[1])))}`)
  for (const [k, us] of top) console.log(`   ${((100 * us) / total).toFixed(1).padStart(5)}%  ${k}`)
}

await page.goto(`http://127.0.0.1:${port}/${query}`)
await page.waitForFunction(() => (window as unknown as { __dino?: { ready?: boolean } }).__dino?.ready === true, undefined, { timeout: 0 })
await page.waitForTimeout(3000)
await page.mouse.click(640, 300)
await page.waitForTimeout(3000)
await measure('standing')
if (args.includes('--variants')) {
  // What the frame costs without the HUD (the DOM over the canvas), and without the canvas.
  await page.addStyleTag({ content: '.fp-hud{display:none!important}' })
  await measure('standing, no HUD')
  await page.addStyleTag({ content: 'canvas{visibility:hidden!important}' })
  await measure('standing, no HUD, no canvas')
  await page.reload()
  await page.waitForFunction(() => (window as unknown as { __dino?: { ready?: boolean } }).__dino?.ready === true, undefined, { timeout: 0 })
  await page.waitForTimeout(3000)
  await page.mouse.click(640, 300)
  await page.waitForTimeout(3000)
}
await page.keyboard.down('w')
await page.waitForTimeout(walk * 1000)
await measure(`walking ${walk} s`)
await page.keyboard.up('w')
await page.waitForTimeout(1000)
await measure('stopped')
if (profileOut) writeFileSync(profileOut, JSON.stringify(profiles))
await browser.close()
server.close()
