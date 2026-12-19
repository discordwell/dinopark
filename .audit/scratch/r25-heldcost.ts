import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { chromium } from 'playwright'
const dist = resolve(process.argv[2] ?? 'dist')
const park = process.argv[3] ?? 'sprawling'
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
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
page.setDefaultTimeout(600_000)
await page.goto(`http://127.0.0.1:${port}/?park=${park}&attack=door`)
await page.waitForFunction(() => (window as unknown as { __dino?: { ready?: boolean } }).__dino?.ready === true, undefined, { timeout: 0 })
await page.waitForTimeout(3000)
await page.mouse.click(640, 300)
await page.waitForTimeout(3000)
for (const held of [false]) {
  const r = await page.evaluate(async (held) => {
    const w = window as unknown as Record<string, unknown> & { __fpCost: () => { calls: number; triangles: number; meshes: Record<string, number> }; __fpPrograms: () => string[] }
    w.__fpNoHeld = held
    await new Promise((d) => setTimeout(d, 1500))
    const c = w.__fpCost()
    return { calls: c.calls, triangles: c.triangles, programs: w.__fpPrograms().length, objects: (c as unknown as { objects: number }).objects, recomposed: (c as unknown as { recomposed: number }).recomposed, unseen: (c as unknown as { unseen: number }).unseen, parts: (c as unknown as { parts: string[] }).parts }
  }, held)
  console.log(held ? 'no hands' : 'whole', JSON.stringify(r))
}
await browser.close()
server.close()
