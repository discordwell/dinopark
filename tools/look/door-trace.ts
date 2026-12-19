// Usage: node tools/look/door-trace.ts <dist dir> [--park sprawling] [--seconds 4] [--top 30] [--profile]
// Look round twenty-five, step 7: where a door frame's time goes, from Chromium's own trace (playwright's
// browser.startTracing) of --seconds standing at the test park's door after the click: each thread's events summed by
// name (their own time, children taken out), per frame, with the thread's share of the traced time. Shares do not move
// with the machine's load the way frames a second do. --profile also samples the page's script (CDP Profiler) over the
// same seconds and sums each function's own time a frame: build with `vite build --minify false` for names.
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
const top = Number(flag('--top', '30'))
const profile = args.includes('--profile')
// --size 640x400: the window's size (the print's frame is NIGHT_PRINT.rows high whatever it is; only the page's upscale changes).
const [width, height] = flag('--size', '1280x800').split('x').map(Number) as [number, number]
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

interface Ev { name: string; ph: string; ts: number; dur?: number; tdur?: number; pid: number; tid: number; args?: { name?: string } }
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width, height } })
page.setDefaultTimeout(600_000)
await page.goto(`http://127.0.0.1:${port}/?park=${park}&attack=door`)
await page.waitForFunction(() => (window as unknown as { __dino?: { ready?: boolean } }).__dino?.ready === true, undefined, { timeout: 0 })
await page.waitForTimeout(3000)
await page.mouse.click(width / 2, height * 0.375)
await page.waitForTimeout(3000)
const cdp = profile ? await page.context().newCDPSession(page) : null
if (cdp) {
  await cdp.send('Profiler.enable')
  await cdp.send('Profiler.setSamplingInterval', { interval: 200 })
  await cdp.send('Profiler.start')
}
await browser.startTracing(page, { categories: ['toplevel', 'gpu', 'viz', 'cc', 'blink', 'v8', 'devtools.timeline', 'disabled-by-default-devtools.timeline', ...flag('--more', '').split(',').filter(Boolean)] })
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
const trace = JSON.parse((await browser.stopTracing()).toString('utf8')) as { traceEvents: Ev[] }
interface Node { id: number; callFrame: { functionName: string; url: string; lineNumber: number }; children?: number[] }
const sampled = cdp ? ((await cdp.send('Profiler.stop')) as unknown as { profile: { nodes: Node[]; samples: number[]; timeDeltas: number[] } }).profile : null
await browser.close()
server.close()

const threads = new Map<string, string>()
for (const e of trace.traceEvents) if (e.ph === 'M' && e.name === 'thread_name') threads.set(`${e.pid}:${e.tid}`, e.args?.name ?? '?')
// Complete events per thread, nested by time: each one's own time is its duration less its children's.
const byThread = new Map<string, Ev[]>()
for (const e of trace.traceEvents) if (e.ph === 'X' && e.dur !== undefined) byThread.set(`${e.pid}:${e.tid}`, [...(byThread.get(`${e.pid}:${e.tid}`) ?? []), e])
const own = new Map<string, number>()
const count = new Map<string, number>()
const threadTotal = new Map<string, number>()
// Each thread's own processor time in its top-level events (the trace's tdur), which a busy machine stretches far less than the wall's.
const threadCpu = new Map<string, number>()
for (const [key, evs] of byThread) {
  evs.sort((a, b) => a.ts - b.ts || (b.dur ?? 0) - (a.dur ?? 0))
  const stack: { end: number; name: string; self: number }[] = []
  const close = (upTo: number) => {
    while (stack.length > 0 && stack[stack.length - 1]!.end <= upTo) {
      const done = stack.pop()!
      const k = `${threads.get(key) ?? key}\t${done.name}`
      own.set(k, (own.get(k) ?? 0) + done.self)
      count.set(k, (count.get(k) ?? 0) + 1)
    }
  }
  for (const e of evs) {
    close(e.ts)
    const parent = stack[stack.length - 1]
    if (parent) parent.self -= e.dur!
    else {
      threadTotal.set(threads.get(key) ?? key, (threadTotal.get(threads.get(key) ?? key) ?? 0) + e.dur!)
      threadCpu.set(threads.get(key) ?? key, (threadCpu.get(threads.get(key) ?? key) ?? 0) + (e.tdur ?? 0))
    }
    stack.push({ end: e.ts + e.dur!, name: e.name, self: e.dur! })
  }
  close(Infinity)
}
console.log(`${park}: ${frames} frames in ${seconds} s (${(frames / seconds).toFixed(1)} fps)`)
const cpu = new Map<string, number>()
for (const e of trace.traceEvents) if (e.ph === 'X' && e.tdur !== undefined) cpu.set(threads.get(`${e.pid}:${e.tid}`) ?? '?', (cpu.get(threads.get(`${e.pid}:${e.tid}`) ?? '?') ?? 0) + e.tdur)
for (const [t, us] of [...threadTotal].sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log(`thread\t${t}\t${(us / 1000 / frames).toFixed(1)} ms a frame (cpu ${((threadCpu.get(t) ?? 0) / 1000 / frames).toFixed(1)}, nested sum ${((cpu.get(t) ?? 0) / 1000 / frames).toFixed(1)})`)
for (const [k, us] of [...own].sort((a, b) => b[1] - a[1]).slice(0, top)) console.log(`own\t${k}\t${(us / 1000 / frames).toFixed(2)} ms a frame\t${((count.get(k) ?? 0) / frames).toFixed(1)} a frame`)
if (sampled) {
  const self = new Map<string, number>()
  const byId = new Map(sampled.nodes.map((n) => [n.id, n]))
  sampled.samples.forEach((id, i) => {
    const c = byId.get(id)!.callFrame
    const k = `${c.functionName || '(anon)'} ${c.url.split('/').pop()}:${c.lineNumber + 1}`
    self.set(k, (self.get(k) ?? 0) + (sampled.timeDeltas[i] ?? 0))
  })
  for (const [k, us] of [...self].sort((a, b) => b[1] - a[1]).slice(0, top)) console.log(`js\t${k}\t${(us / 1000 / frames).toFixed(2)} ms a frame`)
  // --callers <regex>: the time of the samples with three's own code on top, laid at the first function off three's
  // files below it whose name matches nothing three-like, so a cost three pays is put at the game's call that asked for it.
  const callers = flag('--callers', '')
  if (callers) {
    const parent = new Map<number, number>()
    for (const n of sampled.nodes) for (const c of n.children ?? []) parent.set(c, n.id)
    const at = new Map<string, number>()
    sampled.samples.forEach((id, i) => {
      if (!new RegExp(callers).test(byId.get(id)!.callFrame.functionName)) return
      let n: number | undefined = id
      while (n !== undefined && /three\.|^$/.test(byId.get(n)!.callFrame.url.split('/').pop() ?? '')) n = parent.get(n)
      const c = n === undefined ? null : byId.get(n)!.callFrame
      const k = `${c ? `${c.functionName || '(anon)'} ${c.url.split('/').pop()}:${c.lineNumber + 1}` : '(top)'} -> ${byId.get(id)!.callFrame.functionName} (${byId.get(parent.get(id) ?? -1)?.callFrame.functionName ?? ''})`
      at.set(k, (at.get(k) ?? 0) + (sampled.timeDeltas[i] ?? 0))
    })
    for (const [k, us] of [...at].sort((a, b) => b[1] - a[1]).slice(0, top)) console.log(`from\t${k}\t${(us / 1000 / frames).toFixed(2)} ms a frame`)
  }
}
