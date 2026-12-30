// What a frame of the night costs on this machine's own graphics card, at places tools/look/see.ts left as states (dist/look-states/see-NAME.json), in one built page or several, turn about:
//   node tools/look/see-fps.ts NAME,NAME DIST [DIST...] [--rounds=3]
// For each place and page: frames a second of the page's own clock over four seconds as he turns, the worst frame; and the milliseconds of a frame drawn as fast as they go, each waited for (the card's work and the
// page's together), the middle one. Load decides both: `uptime` under 20, and compare only what one call prints.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { keepPointerInPage } from '../proof/pagePointer.ts'

const [names, ...dists] = process.argv.slice(2).filter((a) => !a.startsWith('--')) as [string, ...string[]], rounds = Number(process.argv.find((a) => a.startsWith('--rounds='))?.slice(9) ?? 3)
const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' }
const served = await Promise.all(dists.map((d) => new Promise<string>((done) => {
  const root = resolve(d), server = createServer((req, res) => {
    const file = join(root, decodeURIComponent((req.url ?? '/').split('?')[0]!))
    if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) return res.writeHead(404).end()
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' })
    createReadStream(file).pipe(res)
  })
  server.listen(0, '127.0.0.1', () => done(`http://127.0.0.1:${(server.address() as { port: number }).port}/`))
})))
const middle = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1]!
const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const told = new Map<string, { fps: number[]; worst: number[]; ms: number[]; cost: string }>()
for (let k = 0; k < rounds; k++) for (const name of names.split(',')) for (const [i, base] of served.entries()) {
  const page = await browser.newPage({ viewport: { width: 1512, height: 860 }, deviceScaleFactor: 2 })
  await page.addInitScript(keepPointerInPage)
  await page.goto(`${base}index.html?headless=1&seed=1&state=look-states/see-${name}.json`)
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 180_000 })
  const r = await page.evaluate(async () => {
    const canvas = document.querySelector('canvas')!, gl = canvas.getContext('webgl2')!, one = new Uint8Array(4), w = window as unknown as { __fpEye?: { yaw: number }; __fpCost?: () => { calls: number; triangles: number } }
    const game = window.__dino!.state().game as unknown as { breach: { player: { at: { x: number; z: number }; feet?: number; yaw: number; pitch: number } } }, p = game.breach.player
    const eye = (turn: number): object => ({ x: p.at.x, y: (p.feet ?? 0) + 1.62, z: p.at.z, yaw: p.yaw + turn, pitch: p.pitch })
    for (let n = 0; n < 60; n++) { w.__fpEye = eye(n * 0.105) as { yaw: number }; window.__dino!.step(1 / 60) }
    // On the page's own clock.
    const gaps: number[] = []
    await new Promise<void>((done) => {
      const began = performance.now()
      let last = began
      const tick = (now: number): void => {
        gaps.push(now - last); last = now
        w.__fpEye = eye(((now - began) / 4000) * 2 * Math.PI) as { yaw: number }
        window.__dino!.step(1 / 60)
        if (now - began < 4000) requestAnimationFrame(tick); else done()
      }
      requestAnimationFrame(tick)
    })
    const clean = gaps.slice(5)
    // As fast as they go: the read waits until the card is done.
    const ms: number[] = []
    let cost = { calls: 0, triangles: 0 }
    for (let n = 0; n < 120; n++) {
      w.__fpEye = eye((n / 120) * 2 * Math.PI) as { yaw: number }
      const a = performance.now()
      window.__dino!.step(1 / 60)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one)
      ms.push(performance.now() - a)
      const c = w.__fpCost?.()
      if (c !== undefined && c.triangles > cost.triangles) cost = { calls: c.calls, triangles: c.triangles }
    }
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    return { fps: (1000 * clean.length) / clean.reduce((a, b) => a + b, 0), worst: Math.max(...clean), ms: ms.sort((a, b) => a - b)[60]!, cost: `${cost.calls} calls, ${cost.triangles} triangles at the most`, card: info === null ? '' : String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) }
  })
  if (told.size === 0) console.log(r.card)
  const key = `${name} ${dists[i]}`, t = told.get(key) ?? { fps: [], worst: [], ms: [], cost: r.cost }
  t.fps.push(r.fps); t.worst.push(r.worst); t.ms.push(r.ms); told.set(key, t)
  await page.close()
}
for (const [key, t] of told) console.log(`${key}: ${middle(t.fps).toFixed(1)} a second, worst frame ${middle(t.worst).toFixed(0)} ms; ${middle(t.ms).toFixed(2)} ms a frame unhurried (${t.ms.map((x) => x.toFixed(2)).join(', ')}); ${t.cost}`)
await browser.close()
process.exit(0)
