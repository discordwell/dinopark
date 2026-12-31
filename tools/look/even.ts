// Usage: node tools/look/even.ts DIST [--at=zoo,zone,corner,ride,evening,night,still] [--do=parts|tree|minute|number] [--frames=300] [--seconds=60] [--page=4] [--card=4] [--size=1512x860] [--dots=2] [--top=60] [--ask=QUERY] [--out=FILE.json]
// What a picture of the game takes, the page's thread and the graphics card apart, at the six places of tools/look/even-places.ts, on this machine's own card. DIST is a page built with
// tools/look/even-build.ts, so that two commits can be measured by turns. Only one of these at a time, and at a load under 12, which is written beside every row.
//   parts   unhurried: so many pictures one after another. The page's milliseconds whole and by function (what is called from each counted in it), the card's by its own clock (EXT_disjoint_timer_query_webgl2),
//           calls and triangles; then the same picture standing still with one part of the scene left out, turn about with the whole: what each part takes of the card and of the page's drawing.
//   tree    what hangs in the scene, by name, with calls and triangles.
//   corners  the triangles by kind of thing: how many, how many are out of the picture or smaller than a dot, how high such a thing stands there, and what it is of.
//   number  what hangs on one number of the shaders, --of=grateCount: the same picture with it and with 0, turn about. --tell=NAME  what another of them is there.
//   minute  on the clock, as one plays, with the governor (--even=0: without): pictures a second, how many are late, the 99th of a hundred, and where the governor stands (its own account, `__even`), second by second.
//   shots   a picture of each place, or `--many` of them `--apart` seconds, into `--to`.
//   rules  that the park is the same whatever is drawn: the place played for --seconds with everything at sixty pictures a second, and with everything given up at thirty, and the rules' own state compared at every tick.
//   forms  the same moment with everything whole and in the form its size asks for (src/gfx/form), into --to, and how far the two differ.
//   sheet, film  its steps to look at.  steps  what each saves.
//   --soft=1  on a machine with no card, all of it drawn by its processor; EVEN_NIGHT says where the night lies.  --blind=1  nothing is drawn: the page's work alone, for such a machine.
//   --press=KeyV  a key pressed before it begins.  --form=1  everything in the form its size asks for (src/gfx/form), which else the governor puts on where it helps.  --hold=PAGE.CARD  the governor stands at these steps.
//   --corners=N  a card that is slow at corners: after each picture it works through as many triangles again as that had, N heavy steps for each corner, and draws nothing of them. In --computers the third number.
//   --edges=0  with no edge smoothed.  --page=N  the page's thread N times slower (Chrome's own throttle); --card=N  N times the dots drawn for the card, whatever the page asks for; --ask  more of an address, as `even=1`: with the governor.
import { appendFileSync, createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { loadavg } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { chromium, type CDPSession, type Page } from 'playwright'
import { keepPointerInPage } from '../proof/pagePointer.ts'
import { corners } from './even-corners.ts'
import { CARD, NIGHT, PLACES, STILL, type EvenPlace, type Hooked } from './even-places.ts'

const args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
const dist = resolve(args.find((a) => !a.startsWith('--')) ?? '.audit/even'), at = flag('at', PLACES.map((p) => p.name).filter((n) => n !== 'still').join()).split(','), does = flag('do', 'parts'), frames = Number(flag('frames', '300')), seconds = Number(flag('seconds', '60')), slow = Number(flag('page', '1')), dots = Number(flag('card', '1')), top = Number(flag('top', '60')), ask = flag('ask', ''), out = flag('out', '')
const [width, height] = flag('size', '1512x860').split('x').map(Number) as [number, number]

interface Drawn { readonly calls: number; readonly triangles: number }
/** What the page is given before its own scripts: the renderer and its scenes by three's own word to its tools, and the card's clock. */
type Watched = Hooked & {
  /** Heavy steps for each corner, for a card made slow at them. */
  __corners: number
  __three: { /** How many times the dots the page asks for are drawn, and what it asked for last. */ dots: number; ratio: number; again(): void; times: number; renderer: Renderer | null; scenes: Thing[]; card: number[]; own: number; drawn: Drawn; leave: ((o: Thing) => boolean) | null }
  __timed: { begin(): void; end(): void; all(): Promise<number[]> }
  __evenly?: { told(): unknown; again(): void; hold(steps: { readonly page: number; readonly card: number; readonly form?: number } | null): void }
  __loop: { from: number; to: number; at: number }
  __forms?: { makes(): { readonly times: number; readonly ms: number; readonly by: Readonly<Record<string, number>> }; on: boolean; ready(): boolean; atOnce: boolean; only: string | null; names(): readonly string[]; told(): { readonly waits: number; readonly cuts: number; readonly before: number; readonly after: number; readonly ms: number; readonly made?: number } }
}
interface Thing { readonly name: string; readonly type: string; visible: boolean; readonly parent: Thing | null; readonly children: readonly Thing[]; readonly isMesh?: boolean; readonly count?: number; readonly layers: { mask: number }; readonly geometry?: { index: { count: number } | null; attributes: Record<string, { count: number }>; drawRange: { count: number } } }
interface Renderer { isWebGLRenderer?: true; render(scene: Thing, camera: unknown): void; setPixelRatio(r: number): void; getPixelRatio(): number; readonly info: { render: { calls: number; triangles: number } }; getContext(): WebGL2RenderingContext }

function watches({ dots, smooth, blind, corners }: { dots: number; smooth: boolean; blind: boolean; corners: number }): void {
  if (blind) for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear'] as const) (WebGL2RenderingContext.prototype as unknown as Record<string, unknown>)[k] = () => {}
  /** Corners worked out for nothing: each of them so many sines, and then outside the picture. */
  let mill: WebGLProgram | null = null, steps: WebGLUniformLocation | null = null
  const grinds = (gl: WebGL2RenderingContext, triangles: number, n: number): void => {
    if (!mill) {
      mill = gl.createProgram()!
      for (const [kind, text] of [[gl.VERTEX_SHADER, '#version 300 es\nuniform int n;void main(){float a=float(gl_VertexID);for(int i=0;i<n;i++)a=sin(a+1.3)*1.7;gl_Position=vec4(9.+a*.001,9.,9.,1.);}'], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;out vec4 c;void main(){c=vec4(1.);}']] as const) { const s = gl.createShader(kind)!; gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(mill, s) }
      gl.linkProgram(mill)
      steps = gl.getUniformLocation(mill, 'n')
    }
    gl.bindVertexArray(null)
    gl.useProgram(mill)
    gl.uniform1i(steps, n)
    gl.drawArrays(gl.TRIANGLES, 0, triangles * 3)
  }
  const w = window as unknown as Watched, tools = new EventTarget(), context = HTMLCanvasElement.prototype.getContext
  if (!smooth) HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, how?: object) { return context.call(this, kind as 'webgl2', kind === 'webgl2' ? { ...how, antialias: false } : how) } as typeof context
  ;(window as unknown as { __THREE_DEVTOOLS__: EventTarget }).__THREE_DEVTOOLS__ = tools
  w.__corners = corners
  const it: Watched['__three'] = (w.__three = { dots, ratio: 1, again() {}, times: 0, renderer: null, scenes: [], card: [], own: 0, drawn: { calls: 0, triangles: 0 }, leave: null })
  tools.addEventListener('observe', (e) => {
    const { detail } = e as CustomEvent<Renderer & Thing>
    if (!detail.isWebGLRenderer) { it.scenes.push(detail); return }
    if (it.renderer) return
    it.renderer = detail
    const render = detail.render.bind(detail), ratio = detail.setPixelRatio.bind(detail)
    detail.setPixelRatio = (r) => { it.ratio = r; ratio(r * Math.sqrt(it.dots)) }
    it.again = () => ratio(it.ratio * Math.sqrt(it.dots))
    detail.render = (scene, camera) => {
      const from = performance.now(), hidden: Thing[] = []
      if (it.leave) { const look = (o: Thing): void => { if (o.visible && it.leave!(o)) { o.visible = false; hidden.push(o) } else for (const c of o.children) look(c) }; look(scene) }
      render(scene, camera)
      for (const o of hidden) o.visible = true
      it.own += performance.now() - from
      if (w.__corners && detail.info.render.triangles > 1000) { grinds(detail.getContext(), detail.info.render.triangles, w.__corners); (detail as unknown as { resetState(): void }).resetState() }
      it.times++
      it.drawn = { calls: it.drawn.calls + detail.info.render.calls, triangles: it.drawn.triangles + detail.info.render.triangles }
    }
  })
  // How long the page's thread is at one of the browser's pictures, by whichever of its loops.
  const asks = window.requestAnimationFrame.bind(window), loop: Watched['__loop'] = (w.__loop = { from: 0, to: 0, at: -1 })
  window.requestAnimationFrame = (cb) => asks((now) => { if (loop.at !== now) { loop.at = now; loop.from = performance.now() } cb(now); loop.to = performance.now() })
  // The card's own clock, a question a picture; an answer comes some pictures later.
  let gl: WebGL2RenderingContext | null = null, ext: { TIME_ELAPSED_EXT: number } | null = null, now: WebGLQuery | null = null
  const asked: WebGLQuery[] = []
  w.__timed = {
    begin() { gl ??= it.renderer!.getContext(); ext ??= gl.getExtension('EXT_disjoint_timer_query_webgl2') as typeof ext; if (!ext) return; now = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, now!) },
    end() { if (!ext || !now) return; gl!.endQuery(ext.TIME_ELAPSED_EXT); asked.push(now); now = null },
    async all() {
      const ms: number[] = []
      if (!ext) return ms
      gl!.flush()
      for (const q of asked.splice(0)) { for (let i = 0; i < 400 && !gl!.getQueryParameter(q, gl!.QUERY_RESULT_AVAILABLE); i++) await new Promise((r) => setTimeout(r, 2)); ms.push((gl!.getQueryParameter(q, gl!.QUERY_RESULT) as number) / 1e6); gl!.deleteQuery(q) }
      return ms
    },
  }
}

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' }
const server = createServer((req, res) => {
  const path = decodeURIComponent((req.url ?? '/').split('?')[0]!), state = [NIGHT, STILL].find((s) => path === `/${s.at}`), file = state ? resolve(state.file) : join(dist, path === '/' ? 'index.html' : path)
  if ((!file.startsWith(dist) && !state) || !existsSync(file) || statSync(file).isDirectory()) return res.writeHead(404).end()
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(res)
})
await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
const base = `http://127.0.0.1:${(server.address() as { port: number }).port}/`
const soft = flag('soft', '0') === '1', browser = await chromium.launch({ channel: 'chromium', args: [...(soft ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']), '--mute-audio'] })
const mid = (xs: readonly number[], q = 0.5): number => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))]! : NaN }
const f = (n: number, d = 1): string => n.toFixed(d)
const say = (text: string): void => { console.log(text) }
const load = (): string => loadavg()[0]!.toFixed(1)

async function open(place: EvenPlace): Promise<{ page: Page; cdp: CDPSession; says: string }> {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(flag('dots', '2')) })
  page.setDefaultTimeout(240_000)
  page.on('pageerror', (e) => say(`PAGE ERROR ${e.message} ${e.stack?.split('\n').slice(1, 3).join(' | ')}`))
  page.on('console', (m) => { if (m.type() === 'error') say(`CONSOLE ${m.text().slice(0, 300)}`) })
  page.on('requestfailed', (r) => say(`NOT FETCHED ${r.url()}`))
  await page.addInitScript(keepPointerInPage)
  await page.addInitScript(watches, { dots, smooth: flag('edges', '1') === '1', blind: flag('blind', '0') === '1', corners: Number(flag('corners', '0')) })
  // A minute is played by the page's own loop.
  await page.goto(`${base}?${does.startsWith('minute') ? `${place.query.replace('&headless=1', '').replace('headless=1&', '')}${flag('even', '1') === '1' ? '&even=1' : ''}` : place.query}${ask ? `&${ask}` : ''}`)
  const says = await place.stand(page)
  return { page, cdp: await page.context().newCDPSession(page), says }
}

/** So many pictures as fast as they go: the page's part of each, the card's by its own clock, and both together, waited for. */
async function unhurried(page: Page, n: number, waits: boolean): Promise<{ own: number[]; draw: number[]; card: number[]; whole: number[]; calls: number; triangles: number }> {
  return page.evaluate(async ({ n, waits }) => {
    const w = window as unknown as Watched, it = w.__three, gl = it.renderer!.getContext(), px = new Uint8Array(4), own: number[] = [], draw: number[] = [], whole: number[] = [], calls: number[] = [], triangles: number[] = []
    for (let i = 0; i < n; i++) {
      it.own = 0; it.drawn = { calls: 0, triangles: 0 }
      w.__hand(1 / 60)
      const t = performance.now()
      w.__timed.begin(); w.__step(1 / 60); w.__timed.end()
      own.push(performance.now() - t); draw.push(it.own); calls.push(it.drawn.calls); triangles.push(it.drawn.triangles)
      if (waits) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); whole.push(performance.now() - t) }
      // The page's other work, and the card's, have room now and then.
      if (i % 30 === 29) await new Promise((r) => setTimeout(r, 0))
    }
    const m = (xs: number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1]!
    return { own, draw, card: await w.__timed.all(), whole, calls: m(calls), triangles: m(triangles) }
  }, { n, waits })
}

/** What the page's thread itself has worked, ms, whatever else the machine had to do meanwhile. */
const worked = async (cdp: CDPSession): Promise<number> => { await cdp.send('Performance.enable'); const { metrics } = await cdp.send('Performance.getMetrics'); return 1000 * (metrics.find((m) => m.name === 'ThreadTime')?.value ?? NaN) }

interface Node { readonly id: number; readonly callFrame: { readonly functionName: string; readonly url: string; readonly lineNumber: number }; readonly children?: readonly number[] }
/** Where the page's milliseconds go: each function with all that is called from it, a picture; and by itself. */
async function profiled(page: Page, cdp: CDPSession, n: number): Promise<{ whole: [string, number][]; self: [string, number][] }> {
  await cdp.send('Profiler.enable')
  await cdp.send('Profiler.setSamplingInterval', { interval: 250 })
  await cdp.send('Profiler.start')
  await page.evaluate((n) => { const w = window as unknown as Watched; for (let i = 0; i < n; i++) { w.__hand(1 / 60); w.__step(1 / 60) } }, n)
  const { profile } = await cdp.send('Profiler.stop') as unknown as { profile: { nodes: readonly Node[]; samples: readonly number[]; timeDeltas: readonly number[] } }
  const by = new Map(profile.nodes.map((q) => [q.id, q])), up = new Map<number, number>()
  for (const q of profile.nodes) for (const c of q.children ?? []) up.set(c, q.id)
  const name = (q: Node): string => `${q.callFrame.functionName || '(anon)'} ${q.callFrame.url.split('/').at(-1)!.split('?')[0]!.replace(/-[\w-]{8}\.js$/, '')}:${q.callFrame.lineNumber + 1}`
  const whole = new Map<string, number>(), self = new Map<string, number>()
  profile.samples.forEach((s, i) => {
    const ms = (profile.timeDeltas[i + 1] ?? 0) / 1000 / n, chain = new Set<string>()
    for (let k: number | undefined = s; k !== undefined; k = up.get(k)) chain.add(name(by.get(k)!))
    for (const c of chain) whole.set(c, (whole.get(c) ?? 0) + ms)
    const own = name(by.get(s)!)
    self.set(own, (self.get(own) ?? 0) + ms)
  })
  const order = (m: Map<string, number>): [string, number][] => [...m].sort((a, b) => b[1] - a[1]).slice(0, top)
  return { whole: order(whole), self: order(self) }
}

/** What hangs in the scene that is drawn, by the names from its root down, as far as names go. */
const tree = (page: Page): Promise<{ path: string; calls: number; triangles: number }[]> => page.evaluate(() => {
  const w = window as unknown as Watched, rows = new Map<string, { calls: number; triangles: number }>()
  const pathOf = (o: Thing): string => { const names: string[] = []; for (let p: Thing | null = o; p; p = p.parent) names.unshift(p.name || p.type); const k = o.parent?.children.indexOf(o as never) ?? 0; return names.slice(0, 5).join(' > ') + (o.name ? '' : ` #${k} beside ${(o.parent?.children ?? []).map((c) => c.name).filter(Boolean).slice(0, 3).join(', ')}`) }
  w.__hand(1 / 60); w.__step(1 / 60)
  for (const s of w.__three.scenes) if (s.type === 'Scene') {
    const go = (o: Thing): void => {
      if (!o.visible) return
      if (o.geometry && o.isMesh) { const g = o.geometry, k = pathOf(o), was = rows.get(k) ?? { calls: 0, triangles: 0 }; rows.set(k, { calls: was.calls + 1, triangles: was.triangles + (Math.min(g.index?.count ?? g.attributes.position?.count ?? 0, g.drawRange.count) / 3) * (o.count ?? 1) }) }
      for (const c of o.children) go(c)
    }
    go(s)
  }
  return [...rows].map(([path, r]) => ({ path, ...r })).sort((a, b) => b.triangles - a.triangles)
})

/** The same picture, he standing still, with and without what a word finds in its names from the root down, turn about. */
async function without(page: Page, words: readonly string[]): Promise<{ what: string; card: number; draw: number; calls: number; triangles: number }[]> {
  return page.evaluate(async ({ words }) => {
    const w = window as unknown as Watched, it = w.__three, m = (xs: number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1]!, rows: { what: string; card: number; draw: number; calls: number; triangles: number }[] = []
    const pathOf = (o: Thing): string => { const names: string[] = []; for (let p: Thing | null = o; p; p = p.parent) names.unshift(p.name || p.type); return names.join(' > ') }
    for (const what of words) {
      const ask = new RegExp(what), found = new Map<Thing, boolean>(), leaves = (o: Thing): boolean => { let is = found.get(o); if (is === undefined) found.set(o, (is = ask.test(pathOf(o)))); return is }
      const sides = [{ draw: [] as number[], drawn: it.drawn, card: [] as number[] }, { draw: [] as number[], drawn: it.drawn, card: [] as number[] }]
      for (let i = 0; i < 60; i++) for (const [k, side] of sides.entries()) {
        it.leave = k ? leaves : null
        it.own = 0; it.drawn = { calls: 0, triangles: 0 }
        w.__timed.begin(); w.__step(0); w.__timed.end()
        side.draw.push(it.own); side.drawn = it.drawn
      }
      it.leave = null
      const all = await w.__timed.all()
      all.forEach((ms, i) => sides[i % 2]!.card.push(ms))
      const [a, b] = sides as [typeof sides[0], typeof sides[0]]
      rows.push({ what, card: a.card.length ? m(a.card) - m(b.card) : NaN, draw: m(a.draw) - m(b.draw), calls: a.drawn.calls - b.drawn.calls, triangles: a.drawn.triangles - b.drawn.triangles })
    }
    return rows
  }, { words })
}

/** What the page asks of the card's own library in one picture: how often another program, how many values for it, how much written into its memory. */
const switches = (page: Page): Promise<Record<string, number>> => page.evaluate(() => {
  const w = window as unknown as Watched, gl = w.__three.renderer!.getContext() as unknown as Record<string, (...a: unknown[]) => unknown>, n: Record<string, number> = {}, back: (() => void)[] = []
  const count = (as: string, names: readonly string[], much: (a: unknown[]) => number = () => 1): void => { n[as] = 0; for (const k of names) { const was = gl[k]!; gl[k] = function (...a: unknown[]) { n[as]! += much(a); return was.apply(gl, a) }; back.push(() => { delete gl[k] }) } }
  count('programs', ['useProgram']); count('single values', ['uniform1f', 'uniform1i', 'uniform2f', 'uniform3f', 'uniform4f', 'uniform2fv', 'uniform3fv', 'uniform1fv']); count('lists of values', ['uniform4fv']); count('matrices', ['uniformMatrix4fv', 'uniformMatrix3fv'])
  count('kB written', ['bufferSubData', 'bufferData'], (a) => (typeof a[4] === 'number' ? a[4] * 4 : ((a[2] ?? a[1]) as { byteLength?: number }).byteLength ?? 0))
  count('kB of pictures written', ['texSubImage2D'], (a) => (a.at(-1) as { byteLength?: number } | null)?.byteLength ?? 0)
  w.__hand(1 / 60); w.__step(1 / 60)
  for (const b of back) b()
  for (const k of ['kB written', 'kB of pictures written']) n[k] = Math.round(n[k]! / 1024)
  return n
})

/** The same picture at fewer dots, turn about: the card's milliseconds at each. */
const byDots = (page: Page, ratios: readonly number[]): Promise<number[]> => page.evaluate(async (ratios) => {
  const w = window as unknown as Watched, it = w.__three, r = it.renderer!, was = r.getPixelRatio(), all: number[] = [], m = (xs: number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1]!
  for (const k of ratios) {
    r.setPixelRatio(k)
    for (let i = 0; i < 70; i++) { if (i >= 10) w.__timed.begin(); w.__step(0); if (i >= 10) w.__timed.end() }
    const ms = await w.__timed.all()
    all.push(ms.length ? m(ms) : NaN)
  }
  r.setPixelRatio(was)
  return all
}, ratios)
const DOTS = [2, 1.5, 1.25, 1, 0.75]

/**
 * What a part of a picture costs that hangs on one number its shaders are given (`grateCount`: the light through a tunnel's grate): the same picture with the number as it is and with 0, two and two, turn about, so that whatever
 * else happens on the machine and to the card's own clock meets both alike. The card's ms and the picture's, waited for; and the middle of the differences between neighbours, with what nine tenths of all such middles lie between.
 */
const byNumber = (page: Page, name: string, n: number, tell: string): Promise<{ found: number; is: number; told: string; rows: { what: string; whole: number; less: number; costs: number; from: number; to: number }[] }> => page.evaluate(async ({ name, n, tell }) => {
  const w = window as unknown as Watched, it = w.__three, gl = it.renderer!.getContext(), px = new Uint8Array(4), found = new Set<{ value: number }>()
  let told = ''
  const look = (o: Thing): void => { for (const m of [(o as unknown as { material?: unknown }).material].flat()) { const u = (m as { uniforms?: Record<string, { value: number }> } | undefined)?.uniforms, one = u?.[name]; if (one) found.add(one); if (tell && u?.[tell]) told = [u[tell]!.value].flat().map((v: unknown) => (typeof v === 'object' ? [...(v as Iterable<number>)] : [v as number]).map((x) => x.toFixed(2)).join(' ')).join(' ') } for (const c of o.children) look(c) }
  w.__step(0)
  for (const s of it.scenes) look(s)
  let off = false, is = 0
  for (const u of found) { let v = u.value; is = Math.max(is, v); Object.defineProperty(u, 'value', { configurable: true, get: () => (off ? 0 : v), set: (x: number) => { v = x } }) }
  const one = (without: boolean): number => { off = without; const t = performance.now(); w.__timed.begin(); w.__step(0); w.__timed.end(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t }
  for (let i = 0; i < 20; i++) one(i % 2 === 1)
  await w.__timed.all()
  const waited: number[] = [], card: number[] = []
  for (let i = 0; i < n; i++) {
    // With, without; without, with.
    for (const k of i % 2 ? [1, 0] : [0, 1]) waited[2 * i + k] = one(k === 1)
    if (i % 30 === 29 || i === n - 1) { card.push(...await w.__timed.all()); await new Promise((r) => setTimeout(r, 0)) }
  }
  off = false
  const mid = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1]!
  const row = (what: string, all: readonly number[]): { what: string; whole: number; less: number; costs: number; from: number; to: number } => {
    const pairs = Array.from({ length: all.length >> 1 }, (_, i) => all[2 * i]! - all[2 * i + 1]!), some = Array.from({ length: 400 }, () => mid(pairs.map(() => pairs[Math.floor(Math.random() * pairs.length)]!))).sort((a, b) => a - b)
    return { what, whole: mid(all.filter((_, i) => i % 2 === 0)), less: mid(all.filter((_, i) => i % 2 === 1)), costs: mid(pairs), from: some[20]!, to: some[379]! }
  }
  // The card's own clock tells them in the order they were drawn: with first in every other pair.
  const inPairs = card.map((_, i) => card[(i >> 1) % 2 ? i ^ 1 : i]!)
  return { found: found.size, is, told, rows: [...(card.length === 2 * n ? [row('the card', inPairs)] : []), row('waited for', waited)] }
}, { name, n, tell })

/** What is left out by turns, by the names things hang under (tree). */
const PARTS = flag('without', 'what stands|ground.exhibit|platform|patch:|building|growth.clump|ground\\.|suburb;shadows|^Scene > Mesh$;person|shirt|> arm$|> leg$;animal\\.;patch:;what moves;flowers and stones|plant.meadow;the banks|the rope|the drops;^Scene > Group > Group > Mesh$|ground.suburb;look.land;own hands;horror').split(';').filter(Boolean)

/** A minute as one plays it, on the browser's clock. */
const minute = (page: Page): Promise<{ gaps: number[]; asks: number[]; busy: number[]; levels: { at: number; is: unknown }[]; halts: { at: number; what: string }[] }> => page.evaluate((s) => new Promise((done) => {
  const w = window as unknown as Watched, gaps: number[] = [], asks: number[] = [], busy: number[] = [], levels: { at: number; is: unknown }[] = [], halts: { at: number; what: string }[] = [], gl = w.__three.renderer!.getContext()
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
  let last = 0, began = 0, was = '', beat = 0, drawn = w.__three.times, halted = false
  // What is on the page while the island is not drawn: what lies in the middle of it, which pages are open, and whether something is out.
  const lies = (): string => { const el = document.elementFromPoint(innerWidth / 2, innerHeight / 2), names: string[] = []; for (let p = el; p && p !== document.body; p = p.parentElement) names.unshift(`${p.tagName.toLowerCase()}${p.id ? `#${p.id}` : ''}${typeof p.className === 'string' && p.className ? `.${p.className.split(' ')[0]}` : ''}`); return `${names.slice(0, 5).join(' > ')}; canvases ${document.querySelectorAll('canvas').length}; escape ${Boolean((w.__areas?.run() as { escape?: unknown } | undefined)?.escape)}; "${(el?.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 80)}"` }
  // The page goes by itself, by its own loop, as in play; here only the hand is moved, and what it drew since the last time is told.
  const tick = (now: number): void => {
    if (!began) { began = last = beat = now; drawn = w.__three.times; requestAnimationFrame(tick); return }
    if (w.__three.times === drawn && now - last > 500 && !halted) { halted = true; halts.push({ at: (last - began) / 1000, what: lies() }) }
    if (w.__three.times !== drawn) { halted = false; drawn = w.__three.times; gaps.push(now - last); last = now; busy.push(w.__loop.to - w.__loop.from) }
    asks.push(now - beat)
    w.__hand(Math.min(0.1, (now - beat) / 1000))
    beat = now
    const is = w.__evenly?.told(), said = JSON.stringify(is)
    if (said !== was) { was = said; levels.push({ at: (now - began) / 1000, is }) }
    if (now - began < s * 1000) requestAnimationFrame(tick); else done({ gaps, asks, busy, levels, halts })
  }
  requestAnimationFrame(tick)
}), seconds)

/** How many came later than they were due, each by the pace that was aimed at just then: an even thirty is not late. */
const lateOf = ({ gaps, levels }: { readonly gaps: readonly number[]; readonly levels: readonly { readonly at: number; readonly is: unknown }[] }): number => {
  let t = 0, late = 0
  gaps.forEach((g, i) => { t += g / 1000; const pace = (levels.filter((l) => l.at <= t).at(-1)?.is as { pace?: number } | undefined)?.pace ?? 0; if (i > 1 && g > 16.7 * (pace + 1) * 1.4) late++ })
  return late
}

/** What the governor did, step by step: when, the page's step, the forms, the card's step, and every how manieth picture is drawn. */
const did = (levels: readonly { readonly at: number; readonly is: unknown }[]): string => levels.map(({ at, is }) => { const s = is as { page: number; form?: number; card: number; every: number } | undefined; return s ? `${f(at, 0)}s page${s.page} form${s.form ?? '-'} card${s.card} /${s.every}` : 'no governor' }).join(', ')
/** What a picture draws now, and whether forms were ever made for it. */
const draws = (page: Page): Promise<string> => page.evaluate(() => new Promise<string>((done) => {
  const w = window as unknown as Watched, it = w.__three, from = it.times, end = performance.now() + 5000
  it.drawn = { calls: 0, triangles: 0 }
  const look = (): void => { if (it.times === from && performance.now() < end) { requestAnimationFrame(look); return } const m = w.__forms?.makes(); done(`${Math.round(it.drawn.triangles / 1000)}k triangles, ${it.drawn.calls} calls${m ? `, forms ${w.__forms!.on ? 'on' : 'off'}, ${w.__forms!.told().made ?? 0} made` : ''}`) }
  look()
}))

try {
  if (does === 'rules') for (const place of PLACES.filter((p) => at.includes(p.name))) {
    const told: Map<number, string>[] = []
    for (const [steps, dt] of [[{ page: 0, card: 0 }, 1 / 60], [{ page: 9, card: 9 }, 1 / 30]] as const) {
      const { page } = await open(place)
      told.push(new Map(await page.evaluate(({ steps, dt, seconds }) => {
        const w = window as unknown as Watched, out: [number, string][] = []
        const now = (): { tick: number; of: unknown } => { if (w.__areas) { const r = w.__areas.run(); return { tick: r.tick, of: r.isle } } if (w.__run) { const r = w.__run.run(); return { tick: r.tick, of: r } } const g = window.__dino!.state().game as { breach?: { tick: number } }; return { tick: g.breach?.tick ?? -1, of: g } }
        w.__evenly!.hold(steps)
        for (let t = 0; t < seconds; t += dt) {
          const was = now().tick
          w.__hand(dt); w.__step(dt)
          const { tick, of } = now()
          if (tick === was) continue
          let h = 0
          const text = JSON.stringify(of, (_, v) => (ArrayBuffer.isView(v) ? [...(v as Uint8Array)] : v instanceof Map ? [...v] : v instanceof Set ? [...v] : v))
          for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) | 0
          out.push([tick, `${h} ${text.length}`])
        }
        return out
      }, { steps, dt, seconds })))
      await page.close()
    }
    const both = [...told[0]!].filter(([t]) => told[1]!.has(t)), other = both.filter(([t, h]) => told[1]!.get(t) !== h)
    say(`${place.name}: ${both.length} ticks compared, ${other.length} differ${other.length ? `, the first ${other[0]![0]}` : ''}`)
  }
  else for (const place of [...PLACES, CARD].filter((p) => at.includes(p.name))) {
    const { page, cdp, says } = await open(place)
    say(`\n## ${place.name}: ${place.says}; ${says}; ${width} x ${height} at ${flag('dots', '2')}${dots > 1 ? `, ${dots} times the dots` : ''}${slow > 1 ? `, the page ${slow} times slower` : ''}${ask ? `, ${ask}` : ''}; load ${load()}`)
    // A key first, as V for the tunnels; and whether that changed what is drawn.
    if (flag('press', '')) {
      const calls = (): Promise<number> => page.evaluate(() => { const w = window as unknown as Watched; for (let i = 0; i < 40; i++) w.__step(1 / 30); w.__three.drawn = { calls: 0, triangles: 0 }; w.__step(1 / 60); return w.__three.drawn.calls }), before = await calls()
      await page.keyboard.press(flag('press', ''))
      say(`  ${flag('press', '')} pressed: ${before} calls before, ${await calls()} after`)
    }
    // The governor stands at these steps (page.card, and the forms) and does nothing of its own.
    if (flag('hold', '') || flag('form', '0') === '1') await page.evaluate(({ at, form }) => { (window as unknown as Watched).__evenly!.hold({ page: at[0]!, card: at[1]!, form }) }, { at: flag('hold', '0.0').split('.').map(Number), form: Number(flag('form', '0')) })
    // As in play, whole and by size turn about: what a picture takes the page, by the thread's own time and by the clock.
    if (does === 'minute-turns') {
      const rows: { cpu: number[]; ms: number[] }[] = [{ cpu: [], ms: [] }, { cpu: [], ms: [] }]
      // --one=1: without the forms alone, as a page that has none knows it too: to set two builds against one another.
      const alone = flag('one', '0') === '1'
      const acts: string[] = []
      for (let i = 0; i < 2 * Number(flag('turns', '6')); i += alone ? 2 : 1) {
        // Alone the governor is free, as in play.
        if (!alone) await page.evaluate((form) => { (window as unknown as Watched).__evenly!.hold({ page: 0, card: 0, form }) }, i % 2)
        await page.waitForFunction(() => { const w = window as unknown as Watched; return !w.__forms?.on || w.__forms.ready() })
        await page.waitForTimeout(1500)
        const from = await worked(cdp), r = await minute(page), cpu = (await worked(cdp)) - from
        rows[i % 2]!.cpu.push(cpu / Math.max(1, r.gaps.length)); rows[i % 2]!.ms.push(mid(r.busy))
        acts.push(did(r.levels))
      }
      const [w, s] = rows as [typeof rows[0], typeof rows[0]]
      say(`  the page a picture, as in play: whole ${f(mid(w.cpu), 2)} ms of its thread (${w.cpu.map((v) => f(v, 1)).join(' ')}), ${f(mid(w.ms), 2)} by the clock${alone ? '' : `; by size ${f(mid(s.cpu), 2)} (${s.cpu.map((v) => f(v, 1)).join(' ')}), ${f(mid(s.ms), 2)}`}`)
      if (alone) say(`  the governor: ${[...new Set(acts)].join(' | ')}; ${await draws(page)}`)
    }
    const kept: Record<string, unknown> = { place: place.name, says, width, height, dots, slow, ask, load: loadavg()[0] }
    if (slow > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow })
    // A picture every so many seconds of the place, to see that it is the place: what is measured where nothing is to be seen tells nothing.
    if (does === 'shots') for (let k = 0; k < Number(flag('many', '1')); k++) {
      await page.evaluate((n) => { const w = window as unknown as Watched; for (let i = 0; i < n; i++) { w.__hand(1 / 60); w.__step(1 / 60) } }, k ? Number(flag('apart', '10')) * 60 : 30)
      await page.screenshot({ path: `${flag('to', '.audit/shots')}/${place.name}${k ? `-${k}` : ''}.jpg`, type: 'jpeg', quality: 80 })
      say(`${k}: ${JSON.stringify(await page.evaluate(() => { const w = window as unknown as Watched; w.__three.drawn = { calls: 0, triangles: 0 }; w.__step(1 / 60); return w.__three.drawn }))}`)
    }
    // One moment at each of these steps of the governor (page.card,page.card,...), as the window shows it: the canvas drawn over the page's dots by the browser itself, with the page's own boxes.
    if (does === 'sheet') {
      mkdirSync(flag('to', '.audit/sheet'), { recursive: true })
      await page.evaluate(() => { const w = window as unknown as Watched; for (let i = 0; i < 60; i++) { w.__hand(1 / 60); w.__step(1 / 60) } })
      for (const s of flag('steps', '0.0,1.2,3.4').split(',')) {
        const [p, c] = s.split('.').map(Number) as [number, number]
        await page.evaluate(({ page, card }) => { const w = window as unknown as Watched; w.__evenly!.hold({ page, card }); for (let i = 0; i < 12; i++) w.__step(0) }, { page: p, card: c })
        await page.screenshot({ path: `${flag('to', '.audit/sheet')}/${place.name}-${s}.png` })
      }
    }
    // So many seconds as they would be filmed, thirty pictures each: --steps=SECONDS:page.card,... says from when on it stands at which steps.
    if (does === 'film') {
      const to = flag('to', '.audit/film'), when = flag('steps', '0:0.0').split(',').map((t) => { const [at, s] = t.split(':') as [string, string], [p, c] = s.split('.').map(Number) as [number, number]; return { at: Number(at), page: p, card: c } })
      mkdirSync(to, { recursive: true })
      for (let i = 0; i < seconds * 30; i++) {
        const step = when.filter((s) => s.at <= i / 30).at(-1)!, url = await page.evaluate(({ width, height, step }) => {
          const w = window as unknown as Watched & { __plate?: HTMLCanvasElement; __at?: string }, key = `${step.page}.${step.card}`
          if (w.__at !== key) { w.__at = key; w.__evenly!.hold({ page: step.page, card: step.card }) }
          for (let k = 0; k < 2; k++) { w.__hand(1 / 60); w.__step(1 / 60) }
          const plate = (w.__plate ??= Object.assign(document.createElement('canvas'), { width, height })), g = plate.getContext('2d')!
          g.imageSmoothingQuality = 'high'
          g.drawImage(w.__three.renderer!.getContext().canvas as HTMLCanvasElement, 0, 0, width, height)
          return plate.toDataURL('image/jpeg', 0.92)
        }, { width, height, step })
        writeFileSync(`${to}/${String(i).padStart(5, '0')}.jpg`, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'))
      }
    }
    // The canvas alone, to the dot, at the same moments: for tools/diff-look.ts, before a change and after it.
    if (does === 'stills') for (let k = 0; k < Number(flag('many', '6')); k++) {
      const url = await page.evaluate((n) => { const w = window as unknown as Watched; for (let i = 0; i < n; i++) { w.__hand(1 / 60); w.__step(1 / 60) } return w.__three.renderer!.getContext().canvas instanceof HTMLCanvasElement ? (w.__three.renderer!.getContext().canvas as HTMLCanvasElement).toDataURL('image/png') : '' }, Math.round(Number(flag('apart', '3')) * 60))
      mkdirSync(flag('to', '.audit/stills'), { recursive: true })
      writeFileSync(`${flag('to', '.audit/stills')}/${place.name}-${k}.png`, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'))
    }
    // The same picture at fewer dots, each waited for: what they save where the card's own clock is not to be had, as where the processor draws.
    if (does === 'dots') {
      const shares = [1, 0.86, 0.74, 0.62, 0.5], ms = await page.evaluate(({ shares, own }) => {
        const w = window as unknown as Watched, r = w.__three.renderer!, gl = r.getContext(), px = new Uint8Array(4)
        return shares.map((k) => { r.setPixelRatio(own * k); const all: number[] = []; for (let i = 0; i < 7; i++) { const t = performance.now(); w.__step(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i > 1) all.push(performance.now() - t) } return all.sort((a, b) => a - b)[2]! })
      }, { shares, own: Number(flag('dots', '2')) })
      say(`  ${flag('edges', '1') === '1' ? 'edges smoothed' : 'edges not smoothed'}: ${shares.map((k, i) => `${k}: ${f(ms[i]!, 0)} ms (${f(ms[i]! / ms[0]!, 2)})`).join(', ')}`)
    }
    // What writing into the card's memory costs beyond the page: pictures waited for, turn about, as they are, with no corner written, and with no picture written.
    if (does === 'writes') {
      const r = await page.evaluate(() => {
        const w = window as unknown as Watched, gl = w.__three.renderer!.getContext(), px = new Uint8Array(4), own = [[], [], []] as number[][], whole = [[], [], []] as number[][], sub = gl.bufferSubData.bind(gl), tex = gl.texSubImage2D.bind(gl) as (...a: unknown[]) => void
        for (let i = 0; i < 100; i++) for (const k of [0, 1, 2]) {
          Object.assign(gl, { bufferSubData: k === 1 ? () => {} : sub, texSubImage2D: k === 2 ? () => {} : tex })
          w.__hand(1 / 60)
          const t = performance.now()
          w.__step(1 / 60)
          own[k]!.push(performance.now() - t)
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
          whole[k]!.push(performance.now() - t)
        }
        Object.assign(gl, { bufferSubData: sub, texSubImage2D: tex })
        return { own, whole }
      })
      ;['as it is', 'no corners written', 'no pictures written'].forEach((what, k) => say(`  ${what.padEnd(20)} the page ${f(mid(r.own[k]!))}, waited for ${f(mid(r.whole[k]!))}, so beyond the page ${f(mid(r.whole[k]!.map((v, i) => v - r.own[k]![i]!)))}`))
    }
    // What is asked of the card in one picture, by the name of what it is for.
    if (does === 'calls') {
      const rows = await page.evaluate(() => {
        const w = window as unknown as Watched, r = w.__three.renderer as unknown as { renderBufferDirect(...a: unknown[]): void }, was = r.renderBufferDirect, n = new Map<string, { calls: number; triangles: number }>()
        r.renderBufferDirect = (...a) => {
          const o = a[4] as Thing, g = o.geometry!, names: string[] = []
          for (let p: Thing | null = o; p && names.length < 2; p = p.parent) if (p.name) names.unshift(p.name.replace(/@.*/, '').replace(/patch:.*/, 'patch'))
          const k = names.join(' > ') || o.type, had = n.get(k) ?? { calls: 0, triangles: 0 }
          n.set(k, { calls: had.calls + 1, triangles: had.triangles + (Math.min(g.index?.count ?? g.attributes.position?.count ?? 0, g.drawRange.count) / 3) * (o.count ?? 1) })
          was.apply(r, a)
        }
        w.__hand(1 / 60); w.__step(1 / 60)
        r.renderBufferDirect = was
        let nodes = 0, visible = 0
        for (const s of w.__three.scenes) if (s.type === 'Scene') { const go = (o: Thing, on: boolean): void => { nodes++; const is = on && o.visible; if (is) visible++; for (const c of o.children) go(c, is) }; go(s, true) }
        return { rows: [...n].sort((a, b) => b[1].calls - a[1].calls), nodes, visible }
      })
      say(`${rows.nodes} things hang in the scenes, ${rows.visible} of them to be seen`)
      for (const [k, v] of rows.rows.slice(0, top)) say(`  ${String(v.calls).padStart(5)} calls ${(v.triangles / 1000).toFixed(1).padStart(7)}k  ${k}`)
    }
    if (does === 'corners') {
      const rows = await corners(page), k = (n: number): string => (n / 1000).toFixed(1).padStart(7), sum = (of: (r: (typeof rows)[number]) => number): number => rows.reduce((n, r) => n + of(r), 0)
      say('     all, k  outside    <0.5      <1      <2      <8  | copies, dots high (10th to 90th), metres | what')
      say(`${[sum((r) => r.triangles), sum((r) => r.out), ...[0, 1, 2, 3].map((i) => sum((r) => r.under[i]!))].map(k).join(' ')}  | all of it, ${sum((r) => r.calls)} calls`)
      for (const r of rows.slice(0, top)) say(`${[r.triangles, r.out, ...r.under].map(k).join(' ')}  | ${r.copies}, ${f(r.high[0], 0)} (${f(r.high[1], 0)} to ${f(r.high[2], 0)}), ${f(r.away, 0)} m | ${r.name}: ${r.of.map(([what, n, small]) => `${what} ${f(n / 1000)} (${f(small / 1000)})`).join(', ')}`)
      Object.assign(kept, { rows })
    }
    if (does === 'forms') for (let k = 0; k < Number(flag('many', '1')); k++) {
      const r = await page.evaluate(({ n, kinds, few }) => {
        const w = window as unknown as Watched, r = w.__three.renderer!, canvas = r.getContext().canvas as HTMLCanvasElement
        for (let i = 0; i < n; i++) { w.__hand(1 / 60); w.__step(1 / 60) }
        const drawn = (whole: boolean): { url: string; dots: Uint8ClampedArray; triangles: number; calls: number } => {
          w.__evenly!.hold({ page: 0, card: 0, form: whole ? 0 : 1 })
          w.__step(0)
          w.__three.drawn = { calls: 0, triangles: 0 }
          w.__step(0)
          const { triangles, calls } = w.__three.drawn, plate = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height }), g = plate.getContext('2d', { willReadFrequently: true })!
          g.drawImage(canvas, 0, 0)
          return { url: plate.toDataURL('image/png'), dots: g.getImageData(0, 0, plate.width, plate.height).data, triangles, calls }
        }
        const a = drawn(true), b = drawn(false), told = w.__forms!.told(), W = canvas.width, H = canvas.height, C = 8, blocks = new Float64Array(Math.ceil(W / C) * Math.ceil(H / C) * 3)
        // A dot that is another says little: an edge a hair further is that. What one sees is whether a small patch as a whole is lighter, darker or of another ink.
        let sum = 0, other = 0
        for (let i = 0; i < a.dots.length; i += 4) {
          const x = (i / 4) % W, y = Math.floor(i / 4 / W), at = (Math.floor(y / C) * Math.ceil(W / C) + Math.floor(x / C)) * 3
          let most = 0
          for (let c = 0; c < 3; c++) { const d = b.dots[i + c]! - a.dots[i + c]!; sum += Math.abs(d); most = Math.max(most, Math.abs(d)); blocks[at + c]! += d / (C * C) }
          if (most > 24) other++
        }
        const by = Array.from({ length: blocks.length / 3 }, (_, i) => Math.max(...[0, 1, 2].map((c) => Math.abs(blocks[i * 3 + c]!)))), order = by.map((v, i) => [v, i] as const).sort((p, q) => q[0] - p[0])
        // How long the same picture takes both ways, waited for, turn about.
        const gl = r.getContext(), px = new Uint8Array(4), ms: number[][] = [[], []]
        for (let i = 0; i < (few ? 9 : 14); i++) { w.__evenly!.hold({ page: 0, card: 0, form: i % 2 }); w.__step(0); const t = performance.now(); w.__step(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i > (few ? 1 : 3)) ms[i % 2]!.push(performance.now() - t) }
        const hook: number[] = []
        for (let i = 0; i < (few ? 3 : 60); i++) { w.__step(0); hook.push(w.__forms!.told().ms) }
        const chosen = hook.sort((p, q) => p - q)[hook.length >> 1]!, [slow, quick] = ms.map((all) => all.sort((p, q) => p - q)[all.length >> 1]!) as [number, number]
        // Whose other form it is that shows, kind by kind: how much of what differs in patches is each one's alone.
        const whose = (kinds ? w.__forms!.names() : []).map((name) => {
          w.__forms!.only = name
          const c = drawn(false).dots, sums = new Float64Array(blocks.length), cut = w.__forms!.told()
          for (let i = 0; i < c.length; i += 4) { const at = (Math.floor(Math.floor(i / 4 / W) / C) * Math.ceil(W / C) + Math.floor(((i / 4) % W) / C)) * 3; for (let k = 0; k < 3; k++) sums[at + k]! += (c[i + k]! - a.dots[i + k]!) / (C * C) }
          const by = Array.from({ length: sums.length / 3 }, (_, i) => Math.max(...[0, 1, 2].map((k) => Math.abs(sums[i * 3 + k]!)))), worst = by.reduce((m, v, i) => (v > by[m]! ? i : m), 0)
          return { name, cuts: cut.cuts, before: cut.before, after: cut.after, over: by.filter((v) => v > 6).length / by.length, worst: by[worst]!, x: (worst % Math.ceil(W / C)) * C, y: Math.floor(worst / Math.ceil(W / C)) * C }
        }).sort((p, q) => q.over - p.over)
        w.__forms!.only = null
        return { slow, quick, chosen, whose, a: a.url, b: b.url, from: a.triangles, to: b.triangles, calls: [a.calls, b.calls], told, mean: sum / (a.dots.length / 4) / 3, other: other / (a.dots.length / 4), worst: order.slice(0, 5).map(([v, i]) => ({ v, x: (i % Math.ceil(W / C)) * C, y: Math.floor(i / Math.ceil(W / C)) * C })), over: [6, 12, 24].map((t) => by.filter((v) => v > t).length / by.length) }
      }, { n: k ? Number(flag('apart', '3')) * 60 : 30, kinds: top > 0, few: soft })
      // What the page's thread works for a picture, both ways turn about: by its own time, whatever else the machine does.
      if ((!soft || flag('blind', '0') === '1') && k === 0) {
        const work: number[][] = [[], []], steps = (whole: boolean): Promise<void> => page.evaluate((whole) => { const w = window as unknown as Watched; w.__evenly!.hold({ page: 0, card: 0, form: whole ? 0 : 1 }); for (let i = 0; i < 40; i++) { w.__hand(1 / 60); w.__step(1 / 60) } }, whole)
        await steps(true); await steps(false)
        const made = (): Promise<{ readonly times: number; readonly ms: number; readonly by: Readonly<Record<string, number>> }> => page.evaluate(() => (window as unknown as Watched).__forms!.makes()), before = await made()
        // In play the forms are made off the page's thread; here on it, so that is taken off.
        for (let i = 0; i < 12; i++) { const from = await worked(cdp), m = (await made()).ms; await steps(i % 2 === 0); work[i % 2]!.push(((await worked(cdp)) - from - ((await made()).ms - m)) / 40) }
        const after = await made(), by = Object.entries(after.by).map(([name, n]) => [name, n - (before.by[name] ?? 0)] as const).filter(([, n]) => n).sort((a, b) => b[1] - a[1])
        say(`  the page's thread at work: ${f(mid(work[0]!), 2)} ms a picture whole, ${f(mid(work[1]!), 2)} by size; meanwhile ${after.times - before.times} forms made in 240 pictures, ${f((after.ms - before.ms) / Math.max(1, after.times - before.times), 1)} ms each: ${by.slice(0, 8).map(([name, n]) => `${name} ${n}`).join(', ')}`)
      }
      mkdirSync(flag('to', '.audit/forms'), { recursive: true })
      for (const [name, url] of [['whole', r.a], ['by-size', r.b]] as const) writeFileSync(`${flag('to', '.audit/forms')}/${place.name}-${k}-${name}.png`, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'))
      say(`  one picture, waited for: ${f(r.slow, 1)} ms whole, ${f(r.quick, 1)} by size (${f(r.quick / r.slow, 2)}); the page's own part in it, to choose: ${f(r.chosen, 2)} ms`)
      say(`  ${(r.from / 1000).toFixed(0)}k to ${(r.to / 1000).toFixed(0)}k triangles, ${r.calls.join(' to ')} calls; ${r.told.cuts} cuts in another form, ${(r.told.before / 1000).toFixed(0)}k to ${(r.told.after / 1000).toFixed(0)}k; the pictures differ by ${f(r.mean, 2)} of 255 at the mean, ${f(r.other * 100, 2)} % of the dots by more than 24; patches of 8 dots that differ as a whole by more than 6: ${f(r.over[0]! * 100, 2)} %, 12: ${f(r.over[1]! * 100, 2)} %, 24: ${f(r.over[2]! * 100, 2)} %; the worst ${r.worst.map((q) => `${f(q.v, 0)} at ${q.x},${q.y}`).join(', ')}`)
      for (const o of r.whose.slice(0, top)) say(`    ${o.name.padEnd(24)} ${String(o.cuts).padStart(4)} cuts, ${(o.before / 1000).toFixed(1).padStart(6)}k to ${(o.after / 1000).toFixed(1).padStart(6)}k; patches over 6: ${f(o.over * 100, 3)} %, the worst ${f(o.worst, 0)} at ${o.x},${o.y}`)
    }
    if (does === 'number') {
      const name = flag('of', 'grateCount'), tell = flag('tell', ''), r = await byNumber(page, name, frames, tell)
      if (tell) say(`  ${tell}: ${r.told}`)
      if (!r.is) say(`  ${name}: ${r.found ? 'nothing of it here' : 'nobody has such a number'}`)
      else for (const o of r.rows) say(`  ${name} ${r.is} against 0, ${o.what}: ${f(o.whole, 2)} and ${f(o.less, 2)} ms; it costs ${f(o.costs, 2)} ms (${f(o.from, 2)} to ${f(o.to, 2)}), ${f((o.costs / o.less) * 100)} % more`)
    }
    if (does === 'tree') for (const r of (await tree(page)).slice(0, top)) say(`  ${String(r.calls).padStart(5)} calls ${(r.triangles / 1000).toFixed(1).padStart(7)}k  ${r.path}`)
    if (does === 'parts') {
      await unhurried(page, 60, false)
      const from = await worked(cdp), a = await unhurried(page, frames, false), cpu = (await worked(cdp) - from) / frames, b = await unhurried(page, Math.min(frames, 180), true)
      say(`the page's thread at work ${f(cpu, 2)} ms a picture; by the clock ${f(mid(a.own))} ms (99th ${f(mid(a.own, 0.99))}), of it drawing ${f(mid(a.draw))}; the card ${f(mid(a.card), 2)} (99th ${f(mid(a.card, 0.99), 2)}); both, waited for ${f(mid(b.whole))} (99th ${f(mid(b.whole, 0.99))}); ${a.calls} calls, ${(a.triangles / 1000).toFixed(0)}k triangles; load ${load()}`)
      const p = await profiled(page, cdp, frames)
      say('the page by function, with what it calls:')
      for (const [k, v] of p.whole) say(`  ${v.toFixed(2).padStart(6)}  ${k}`)
      say('and by itself:')
      for (const [k, v] of p.self.slice(0, 30)) say(`  ${v.toFixed(2).padStart(6)}  ${k}`)
      const w = await without(page, PARTS)
      say('left out: the card, the page\'s drawing, calls, triangles')
      for (const r of w) say(`  ${r.what.padEnd(34)} ${f(r.card, 2).padStart(6)} ${f(r.draw, 2).padStart(6)} ${String(r.calls).padStart(6)} ${(r.triangles / 1000).toFixed(0).padStart(6)}k`)
      const d = place.name === 'night' || place.name === 'still' ? [] : await byDots(page, DOTS)
      if (d.length) say(`the card by dots: ${DOTS.map((r, i) => `${r}: ${f(d[i]!, 2)}`).join(', ')}`)
      const g = await switches(page)
      say(`in a picture: ${Object.entries(g).map(([k, n]) => `${n} ${k}`).join(', ')}`)
      Object.assign(kept, { dotted: d, switches: g, cpu, own: mid(a.own), own99: mid(a.own, 0.99), draw: mid(a.draw), card: mid(a.card), card99: mid(a.card, 0.99), whole: mid(b.whole), whole99: mid(b.whole, 0.99), calls: a.calls, triangles: a.triangles, by: p, without: w })
    }
    // What each step of the governor leaves of the work, turn about: the page's thread at work, the card, calls and triangles.
    if (does === 'steps') {
      const steps = [...Array.from({ length: Number(flag('page-steps', '5')) }, (_, k) => ({ page: k, card: 0 })), ...Array.from({ length: Number(flag('card-steps', '4')) }, (_, k) => ({ page: 0, card: k + 1 }))], rows = steps.map(() => ({ cpu: [] as number[], own: [] as number[], card: [] as number[], calls: 0, triangles: 0 }))
      for (let round = 0; round < Number(flag('rounds', '3')); round++) for (const [i, s] of steps.entries()) {
        await page.evaluate((s) => (window as unknown as Watched).__evenly!.hold(s), s)
        await unhurried(page, 40, false)
        const from = await worked(cdp), n = Math.round(frames / 3), a = await unhurried(page, n, false)
        rows[i]!.cpu.push((await worked(cdp) - from) / n); rows[i]!.own.push(mid(a.own)); rows[i]!.card.push(mid(a.card)); rows[i]!.calls = a.calls; rows[i]!.triangles = a.triangles
      }
      await page.evaluate(() => (window as unknown as Watched).__evenly!.hold(null))
      for (const [i, s] of steps.entries()) { const r = rows[i]!; say(`  page ${s.page} card ${s.card}: the thread ${f(mid(r.cpu), 2)} (${f(mid(r.cpu) / mid(rows[0]!.cpu), 2)}), by the clock ${f(mid(r.own))}, the card ${f(mid(r.card), 2)} (${f(mid(r.card) / mid(rows[0]!.card), 2)}), ${r.calls} calls, ${(r.triangles / 1000).toFixed(0)}k`) }
      Object.assign(kept, { steps: steps.map((s, i) => ({ ...s, ...rows[i] })) })
    }
    // The same on several computers one after the other, in one page: --computers=PAGE.CARD,... , how many times slower each. Each begins when the machine is quiet (--quiet=12), or after ten minutes all the same.
    if (does === 'minutes') for (const c of flag('computers', '1.1,4.1,6.1,1.4,1.9,4.4').split(',')) {
      const [p, k, corners = 0] = c.split('.').map(Number) as [number, number, number?]
      for (let i = 0; i < Number(flag('patience', '60')) && loadavg()[0]! > Number(flag('quiet', '12')); i++) await page.waitForTimeout(10_000)
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: p })
      await page.evaluate(({ k, corners }) => { const w = window as unknown as Watched; w.__corners = corners; w.__three.dots = k; w.__three.again(); w.__evenly?.again() }, { k, corners })
      const from = load(), cpu = await worked(cdp), r = await minute(page), thread = ((await worked(cdp)) - cpu) / Math.max(1, r.gaps.length), gaps = r.gaps.slice(2), last = r.levels.at(-1), late = lateOf(r), due = 16.7 * (((last?.is as { pace?: number } | undefined)?.pace ?? 0) + 1), first = r.levels.slice(1), rests = last?.at ?? 0
      // Pictures of the last twenty seconds, when it has come to rest: how many came when they were due.
      let t = 0
      const end = gaps.filter((g) => { t += g; return t > (seconds - 20) * 1000 }), even = end.filter((g) => g <= due * 1.4).length / Math.max(1, end.length)
      say(`${place.name}, page ${p}x card ${k}x${corners ? `, ${corners} steps a corner` : ''}: ${f((1000 * gaps.length) / gaps.reduce((n, g) => n + g, 0))} a second, late ${late} of ${gaps.length}, 99th ${f(mid(gaps, 0.99))}; the last 20 s ${f(even * 100, 0)} % in time; the page ${f(mid(r.busy))}${last ? `; at rest after ${f(rests)} s, ${first.length} changes, ${first.filter((l) => l.at > 30).length} of them after 30 s` : ''}: ${did(r.levels)}; ${await draws(page)}; ${f(thread, 1)} ms of the page's thread a picture; load ${from} to ${load()}`)
      if (out) appendFileSync(out, `${JSON.stringify({ place: place.name, page: p, card: k, corners, dist, load: from, gaps: gaps.length, late, even, levels: r.levels })}\n`)
    }
    if (does === 'minute') {
      const r = await minute(page), gaps = r.gaps.slice(2), last = r.levels.at(-1), late = lateOf(r)
      say(`${f((1000 * gaps.length) / gaps.reduce((n, g) => n + g, 0))} a second; late ${late} of ${gaps.length}; the middle ${f(mid(gaps))}, 99th ${f(mid(gaps, 0.99))}, longest ${f(Math.max(...gaps))}; the page ${f(mid(r.busy))}, 99th ${f(mid(r.busy, 0.99))}${last ? `; at rest since ${f(last.at)} s, ${r.levels.length - 1} changes: ${JSON.stringify(last.is)}` : ''}; load ${load()}`)
      const forms = await page.evaluate(() => { const f = (window as unknown as Watched).__forms; return f ? { atOnce: f.atOnce, ...f.told(), made: f.makes().times } : null })
      if (forms) say(`   forms ${forms.atOnce ? 'made on the spot' : 'made beside the page'}: ${forms.waits} still being made; ${forms.cuts} cuts drawn otherwise, ${(forms.before / 1000).toFixed(0)}k to ${(forms.after / 1000).toFixed(0)}k triangles`)
      const bins = new Map<number, number>()
      for (const v of r.asks) bins.set(Math.round(v), (bins.get(Math.round(v)) ?? 0) + 1)
      say(`   the browser asked every so many ms: ${[...bins].sort((a, b) => b[1] - a[1]).slice(0, 14).sort((a, b) => a[0] - b[0]).map(([k, n]) => `${k}: ${n}`).join(', ')}`)
      // The gaps that are no late picture and no even pace, and what stood on the page after them: a page that lies over the canvas is none of the governor's.
      let when = 0
      const halts = gaps.flatMap((g) => { when += g; return g > 500 ? [`${f((when - g) / 1000, 0)} to ${f(when / 1000, 0)} s`] : [] })
      if (halts.length) say(`   nothing drawn from ${halts.join(', ')}; without those ${f((1000 * (gaps.length - halts.length)) / gaps.reduce((n, g) => n + (g > 500 ? 0 : g), 0))} a second`)
      for (const h of r.halts.slice(0, 12)) say(`   ${f(h.at)} s  not drawn, on the page: ${h.what}`)
      for (const l of r.levels.slice(0, 40)) say(`   ${f(l.at)} s  ${JSON.stringify(l.is)}`)
      Object.assign(kept, { fps: (1000 * gaps.length) / gaps.reduce((n, g) => n + g, 0), late, of: gaps.length, gap99: mid(gaps, 0.99), longest: Math.max(...gaps), busy: mid(r.busy), busy99: mid(r.busy, 0.99), levels: r.levels })
    }
    if (out) appendFileSync(out, `${JSON.stringify(kept)}\n`)
    await page.close()
  }
} finally {
  await browser.close()
  server.close()
}
process.exit(0)
