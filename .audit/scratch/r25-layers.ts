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
const rows = await page.evaluate(() => {
  const out: string[] = []
  for (const el of document.querySelectorAll('*')) {
    const r = el.getBoundingClientRect()
    const s = getComputedStyle(el)
    if (s.display === 'none' || s.visibility === 'hidden') continue
    const area = (Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0))
    if (area < 0.02 * innerWidth * innerHeight) continue
    const tag = `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').join('.') : ''}`
    out.push(`${(area / innerWidth / innerHeight * 100).toFixed(0)}%\t${tag}\topacity ${s.opacity} bg ${s.backgroundColor} ${s.backgroundImage.slice(0, 60)} filter ${s.filter} backdrop ${s.backdropFilter} transform ${s.transform.slice(0, 30)} will ${s.willChange} shadow ${s.boxShadow.slice(0, 30)} mix ${s.mixBlendMode}`)
  }
  return out
})
console.log(rows.join('\n'))
// The compositor's layers, from CDP LayerTree.
const cdp = await page.context().newCDPSession(page)
await cdp.send('LayerTree.enable')
const layers = await new Promise<{ layers: { layerId: string; width: number; height: number; drawsContent: boolean; paintCount: number; backendNodeId?: number }[] }>((done) => cdp.on('LayerTree.layerTreeDidChange', (e) => { if (e.layers) done(e as never) }))
await page.waitForTimeout(1000)
const again = await new Promise<typeof layers>((done) => cdp.on('LayerTree.layerTreeDidChange', (e) => { if (e.layers) done(e as never) }))
for (const l of again.layers) if (l.drawsContent) console.log(`layer ${l.layerId} ${l.width}x${l.height} paints ${l.paintCount} (first look ${layers.layers.find((x) => x.layerId === l.layerId)?.paintCount ?? '-'}) node ${l.backendNodeId ?? ''}`)
await browser.close()
server.close()
