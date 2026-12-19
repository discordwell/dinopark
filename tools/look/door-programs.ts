// Usage: node tools/look/door-programs.ts <dist dir> [--park sprawling] [--seconds 4] [--stacks]
// Look round twenty-five, step 7: door-trace.ts found the software GL compiling shaders at the door after the first
// frames (ShaderTranslateTask and warmUpGraphicsPipelineCache every few frames), each one paid for inside a submit.
// This counts the page's linkProgram calls over --seconds standing at the door after the click, a count that does not
// move with the machine's load, and names where each came from (three's SHADER_NAME, the material's type, and with
// --stacks the calling functions; build with `vite build --minify false` for their names).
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
const park = flag('--park', 'sprawling')
const seconds = Number(flag('--seconds', '4'))
const stacks = args.includes('--stacks')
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
await page.addInitScript(() => {
  const log: { at: number; name: string; stack: string }[] = []
  ;(window as unknown as { __links: typeof log }).__links = log
  const shaders = new WeakMap<WebGLShader, string>()
  for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) {
    const source = C.prototype.shaderSource
    C.prototype.shaderSource = function (shader: WebGLShader, text: string) {
      shaders.set(shader, text)
      return source.call(this, shader, text)
    }
    const link = C.prototype.linkProgram
    C.prototype.linkProgram = function (program: WebGLProgram) {
      const text = (this.getAttachedShaders(program) ?? []).map((s) => shaders.get(s) ?? '').join('\n')
      const name = /#define SHADER_NAME (.*)/.exec(text)?.[1] ?? /#define SHADER_TYPE (.*)/.exec(text)?.[1] ?? `${text.length} chars`
      log.push({ at: performance.now(), name, stack: (new Error().stack ?? '').split('\n').slice(2, 12).map((l) => l.trim().replace(/\(?https?:\/\/[^/]+\/(assets\/)?/, '(')).join(' < ') })
      return link.call(this, program)
    }
  }
})
await page.goto(`http://127.0.0.1:${port}/?park=${park}&attack=door`)
await page.waitForFunction(() => (window as unknown as { __dino?: { ready?: boolean } }).__dino?.ready === true, undefined, { timeout: 0 })
await page.waitForTimeout(3000)
await page.mouse.click(640, 300)
await page.waitForTimeout(3000)
const from = await page.evaluate(() => performance.now())
const frames = await page.evaluate(async (seconds) => new Promise<number>((done) => {
  let n = 0
  const start = performance.now()
  const tick = (): void => {
    n++
    if (performance.now() - start < seconds * 1000) requestAnimationFrame(tick)
    else done(n)
  }
  requestAnimationFrame(tick)
}), seconds)
const links = await page.evaluate((from) => (window as unknown as { __links: { at: number; name: string; stack: string }[] }).__links.filter((l) => l.at >= from), from)
const before = await page.evaluate((from) => (window as unknown as { __links: { at: number }[] }).__links.filter((l) => l.at < from).length, from)
await browser.close()
server.close()
console.log(`${park}: ${frames} frames in ${seconds} s; ${before} programs linked before, ${links.length} while standing (${(links.length / frames).toFixed(2)} a frame)`)
const byName = new Map<string, number>()
for (const l of links) byName.set(stacks ? `${l.name}\t${l.stack}` : l.name, (byName.get(stacks ? `${l.name}\t${l.stack}` : l.name) ?? 0) + 1)
for (const [k, n] of [...byName].sort((a, b) => b[1] - a[1]).slice(0, 20)) console.log(`${n}\t${k}`)
