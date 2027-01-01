// One page held open, its clock in the tool's hand, driven by small pieces of code sent over HTTP:
//   node tools/look/eye/eye.ts <out dir> '<query>' <port>      then: curl --data-binary @piece.js localhost:<port>
// A piece is the body of an async function that has `e` (below) and `page` (Playwright's). What it returns is printed.
// 1280 x 720, no graphics card. dist/ is served as it was built. The clock is tools/proof/stepClock.ts: 30 frames a second of the game's time, however slow the machine.
import { spawn, type ChildProcess } from 'node:child_process'
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'
import { chromium, type Page } from 'playwright'
import { installStepClock } from '../../proof/stepClock.ts'
import { keepPointerInPage } from '../../proof/pagePointer.ts'
import { heardWords } from '../../../src/core/data/heardWords.ts'
import { heardLine } from '../../../src/game/sound/ears.ts'

/** EYE_ALL=1: no frame is left undrawn. The island paints each zone into a surface of its own once and keeps it; painted in a frame that is left out, the zone stays empty. */
const ALL = process.env.EYE_ALL === '1'
const [out, query, portArg = '4801'] = process.argv.slice(2) as [string, string, string?]
mkdirSync(out, { recursive: true })
/** EYE_DIST: another build than the one that stands in dist/, to see two of them by the same eye. */
const dist = resolve(process.env.EYE_DIST ?? resolve(import.meta.dirname, '../../../dist'))
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' }
const site = createServer(async (q, r) => {
  const path = decodeURIComponent(new URL(q.url ?? '/', 'http://x').pathname), file = join(dist, path === '/' ? 'index.html' : path)
  if (!file.startsWith(dist + sep)) return void r.writeHead(404).end()
  try { const body = await readFile(file); r.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }); r.end(body) } catch { r.writeHead(404).end() }
})
await new Promise<void>((done) => site.listen(0, '127.0.0.1', done))
const base = `http://127.0.0.1:${(site.address() as { port: number }).port}/`

const browser = await chromium.launch({ channel: 'chromium', args: [...(process.env.EYE_GL !== 'swiftshader' ? ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--mute-audio', '--autoplay-policy=no-user-gesture-required'], env: { ...process.env, ...(process.env.EYE_GL !== 'swiftshader' ? { LIBGL_ALWAYS_SOFTWARE: '1' } : {}) } as Record<string, string> })
const page: Page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
page.setDefaultTimeout(600_000)
await page.addInitScript(keepPointerInPage)
page.on('pageerror', (err) => { console.log('PAGE ERROR', err.message); appendFileSync(join(out, 'errors.txt'), (err.stack ?? err.message) + '\n') })
await page.addInitScript(installStepClock, 1000 / 30)
await page.addInitScript(() => {
  const w = window as any
  w.__heard = []; w.__tape = []
  let s = 20261231
  Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 2 ** 32)
  WebGL2RenderingContext.prototype.clientWaitSync = function () { return this.CONDITION_SATISFIED }
  // In a frame nobody will look at (stepClock.ts leaves its draws out) the page's own surface is not cleared or copied into either: it would be put on the screen again each time, in software.
  const gl = WebGL2RenderingContext.prototype as any, on = new WeakMap<object, unknown>(), bind = gl.bindFramebuffer
  gl.bindFramebuffer = function (target: number, surface: unknown) { if (target !== this.READ_FRAMEBUFFER) on.set(this, surface); bind.call(this, target, surface) }
  for (const name of ['clear', 'blitFramebuffer', 'invalidateFramebuffer', 'clearBufferfv']) { const was = gl[name]; gl[name] = function (...a: unknown[]) { if (w.__handClock?.unseen && !w.__drawAll && (on.get(this) ?? null) === null) return; return was.apply(this, a) } }
  addEventListener('DOMContentLoaded', () => {
    const el = document.createElement('div')
    el.id = '__cursor'
    el.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;display:none'
    el.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M3 2v17l4.6-4.2 3 6.7 3-1.3-3-6.6H17z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>'
    document.documentElement.append(el)
  })
  w.__cursorAt = (x: number, y: number) => { const el = document.getElementById('__cursor'); if (el) { el.style.display = document.pointerLockElement ? 'none' : 'block'; el.style.transform = `translate(${x - 3}px,${y - 2}px)` } }
})
const cdp = await page.context().newCDPSession(page)

let at: [number, number] = [640, 360], tick = 0, held: string[] = []
/** A film that is being taken: every `every`-th frame of what runs goes into it. */
let film: { name: string; every: number; ff: ChildProcess; from: number; n: number; heard: any[] } | null = null
const heardAll: any[] = []
/** The browser gives a picture only with a new frame of its own; where the page stands still it waits for ever, so it is nudged till the picture is there. */
const picture = async (): Promise<Buffer> => {
  // The arrow this tool draws is not there where the page shows none.
  await page.evaluate(([x, y]) => { const el = document.getElementById('__cursor'), on = document.elementFromPoint(x, y); if (el) el.style.visibility = on && getComputedStyle(on).cursor === 'none' ? 'hidden' : '' }, at)
  let there = false
  const got = cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 88, optimizeForSpeed: true }).then((r) => { there = true; return Buffer.from(r.data, 'base64') })
  for (let i = 0; !there; i++) { await Promise.race([got, page.evaluate((k) => { let c = document.getElementById('__nudge'); if (!c) { c = document.createElement('div'); c.id = '__nudge'; c.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;z-index:2147483647;pointer-events:none'; document.documentElement.append(c) } c.style.background = k % 2 ? '#101010' : '#121212' }, i)]); if (!there) await Promise.race([got, new Promise((r) => setTimeout(r, 60))]) }
  return got
}
const takeHeard = async (): Promise<any[]> => { const h = await page.evaluate(() => (window as any).__heard.splice(0)); heardAll.push(...h); film?.heard.push(...h); return h }
const said = (h: any): string => { const w = heardWords(h.key), line = heardLine(h, 0, ''); return w === null ? line : line.replace(` ${h.key} `, ` ${h.key} (${w}) `) }
/** The page `n` ticks on; only the last is drawn, unless a film is taken. */
async function run(n: number, all = ALL): Promise<void> {
  if (!film) {
    for (let left = n; left > 0;) { const k = Math.min(left, 300); left -= k; await page.evaluate(([c, u]) => window.__handClock!.run(c!, u), [k, all || left > 0 ? (all ? 0 : k) : Math.max(0, k - 1)] as const) }
    tick += n
    return
  }
  for (let i = 0; i < n; i++) {
    const keep = (tick + 1 - film.from) % film.every === 0
    await page.evaluate((u) => window.__handClock!.run(1, u), keep || ALL ? 0 : 1)
    tick++
    if (keep) { const b = await picture(); film.n++; if (!film.ff.stdin!.write(b)) await new Promise((r) => film!.ff.stdin!.once('drain', r)) }
  }
}
const ease = (u: number): number => u * u * (3 - 2 * u)
const e = {
  run, said, picture,
  get tick() { return tick },
  get filming() { return film !== null },
  async move(x: number, y: number, n = Math.max(3, Math.round(Math.hypot(x - at[0], y - at[1]) / 60))) {
    const [x0, y0] = at
    for (let i = 1; i <= n; i++) { const u = ease(i / n); await page.mouse.move(x0 + (x - x0) * u, y0 + (y - y0) * u); await page.evaluate(([a, b]) => (window as any).__cursorAt(a, b), [x0 + (x - x0) * u, y0 + (y - y0) * u] as const); if (film) await run(1) }
    if (!film) await run(1)
    at = [x, y]
  },
  async click(x: number, y: number) { await e.move(x, y); await run(2); await page.mouse.down(); await page.evaluate(() => window.__handClock!.settle()); await run(4); await page.mouse.up(); await page.evaluate(() => window.__handClock!.settle()); await run(3) },
  /** The first element seen that has these words (or matches a selector that begins with `=`). */
  async find(what: string) {
    return page.evaluate((w) => {
      const seen = (el: Element) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0' && r.left < innerWidth && r.top < innerHeight && r.right > 0 && r.bottom > 0 }
      const all = w.startsWith('=') ? [...document.querySelectorAll(w.slice(1))].filter(seen) : [...document.querySelectorAll('button,[role=button],a,[data-act],[tabindex]')].filter((el) => seen(el) && (el as HTMLElement).innerText?.replace(/\s+/g, ' ').toLowerCase().includes(w.toLowerCase()))
      all.sort((a, b) => ((a as HTMLElement).innerText?.length ?? 0) - ((b as HTMLElement).innerText?.length ?? 0))
      const r = all[0]?.getBoundingClientRect()
      return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2, text: (all[0] as HTMLElement).innerText } : null
    }, what)
  },
  async press(what: string) { const f = await e.find(what); if (!f) return `nothing: ${what}`; await e.click(f.x, f.y); return `pressed ${f.text?.replace(/\s+/g, ' ').slice(0, 80)}` },
  async drag(x0: number, y0: number, x1: number, y1: number, n = 14) { await e.move(x0, y0); await page.mouse.down(); await run(2); await e.move(x1, y1, n); await run(2); await page.mouse.up(); await run(2) },
  async wheel(dy: number, n = 1) { for (let i = 0; i < n; i++) { await page.mouse.wheel(0, dy); await run(2) } },
  async key(k: string) { await page.keyboard.down(k); await run(3); await page.keyboard.up(k); await run(1) },
  /** Keys held from now on. */
  async keys(...want: string[]) { for (const k of held) if (!want.includes(k)) await page.keyboard.up(k); for (const k of want) if (!held.includes(k)) await page.keyboard.down(k); held = want },
  /** Turns the head: degrees to the right and up, over `n` ticks; the keys stay held. */
  async look(yaw: number, pitch = 0, n = 12) {
    const px = 400 * Math.PI / 180
    for (let i = 0; i < n; i++) { const d = ease((i + 1) / n) - ease(i / n); await page.evaluate(([dx, dy]) => dispatchEvent(new MouseEvent('mousemove', { movementX: dx, movementY: dy, bubbles: true })), [yaw * px * d, -pitch * px * d] as const); await run(1) }
  },
  async shot(name: string) { if (!film) await page.evaluate(() => window.__handClock!.redraw()); const f = join(out, `${name}.jpg`); writeFileSync(f, await picture()); return f },
  async text() { return page.evaluate(() => document.body.innerText.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n')) },
  /** The buttons seen, with their middles. */
  async buttons() {
    return page.evaluate(() => [...document.querySelectorAll('button,[role=button],a')].flatMap((el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width && r.height && s.visibility !== 'hidden' && r.top < innerHeight && r.bottom > 0 ? [`${Math.round(r.left + r.width / 2)},${Math.round(r.top + r.height / 2)} ${(((el as HTMLElement).innerText || el.getAttribute('aria-label') || el.getAttribute('title')) ?? '').replace(/\s+/g, ' ').slice(0, 70)}${(el as HTMLButtonElement).disabled ? ' (grey)' : ''}`] : [] }).join('\n'))
  },
  async heard() { return (await takeHeard()).map(said) },
  async state(js: string) { return page.evaluate((c) => (0, eval)(c), js) },
  async film(name: string, every = 1) {
    await takeHeard()
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(30 / every), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p', join(out, `${name}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] })
    film = { name, every, ff, from: tick, n: 0, heard: [] }
  },
  /** Ends the film: its sounds in words beside it, and what the sound engine was given, for tools/film/sound.ts. */
  async cut() {
    if (!film) return 'no film'
    await takeHeard()
    const f = film, done = new Promise((r) => f.ff.on('close', r))
    film = null
    f.ff.stdin!.end(); await done
    const t0 = f.from * 1000 / 30
    writeFileSync(join(out, `${f.name}.heard.txt`), f.heard.map((h) => said({ ...h, t: h.t - t0 })).join('\n') + '\n')
    const tape = await page.evaluate(() => JSON.stringify((window as any).__tape))
    writeFileSync(join(out, `${f.name}.tape.json`), tape)
    writeFileSync(join(out, `${f.name}.ticks.txt`), `${f.from}-${tick}\n`)
    return `${f.n} frames, ticks ${f.from}-${tick}, ${f.heard.length} sounds`
  },
  /** The same browser on another address of the game; its clock begins again. */
  async open(q: string) { held = []; await page.goto(`${base}index.html${q ? `?${q}` : ''}`); await ready(); tick = 0; await run(2) },
}
async function ready(): Promise<void> { await page.waitForLoadState('networkidle'); await page.evaluate(() => new Promise<void>((done) => requestIdleCallback(() => done()))); await page.evaluate(() => document.fonts.ready.then(() => {})) }
await page.goto(base + (query.startsWith('test/') ? query : `index.html${query ? `?${query}` : ''}`))
await ready()
await run(2)
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor
createServer(async (q, r) => {
  let body = ''
  for await (const c of q) body += c
  const began = performance.now()
  try {
    const v = await new AsyncFunction('e', 'page', body)(e, page)
    r.end(`${typeof v === 'string' ? v : JSON.stringify(v)}\n[tick ${tick}, ${((performance.now() - began) / 1000).toFixed(1)} s]\n`)
  } catch (err) { r.writeHead(500); r.end(`${(err as Error).stack?.slice(0, 1500)}\n`) }
  if (body.trim() === '/*close*/') { await browser.close(); process.exit(0) }
}).listen(Number(portArg), '127.0.0.1', () => console.log(`ready on ${portArg}`))
