// Plays the built page tick by tick with a smooth hand, keeps every input in a take, and plays a take back frame by
// frame into a film. The clock is tools/proof/stepClock.ts: the page moves only in ticks, so thinking costs no game time.
//
//   node tools/film/film.ts play <url> <take dir> [port]        then POST a JSON list of commands to localhost:port
//   node tools/film/film.ts shoot <url> <take dir> <from-to,from-to,...> - <out.mp4> [tape.json]   ticks; the pieces follow each other in the file
//   node tools/film/film.ts tape <url> <take dir> <tape.json>      no pictures: only what the sound engine was given
//   node tools/film/film.ts time <url> <take dir>                  what each picture of the take costs, the slowest named: drawn on this machine's graphics card and waited for till the card has done it, one after the other,
//                                                                  so no less than a player's. `its own`: the page's thread's own time, which other work on the machine does not lengthen. With FILM_GL=swiftshader nothing is drawn, and it is the page's own work alone
// FILM_GL=swiftshader draws without a GPU; FILM_SCALE=1 draws a page's pixel as one of the film's (1.5); FILM_CODEC names ffmpeg's encoder (h264_videotoolbox).
//
// Commands (one a tick unless ticks is given; each is kept in take.jsonl as it was carried out):
//   {do:'wait',ticks}                       {do:'move',x,y,ticks}  the pointer glides there    {do:'click',x?,y?,ticks?} or on:'a selector'
//   {do:'wheel',dy,ticks}                   {do:'key',k}  pressed for 3 ticks                  {do:'keys',k:[...]} held from now on
//   {do:'look',yaw,pitch,ticks}  degrees, eased   {do:'fire'}      {do:'walk',to:[x,z],run,within,stop,max}  {do:'aim',at,ticks}
//   {do:'js',js}  a function called in the page and waited for (a zoo made ready, a jump in time): part of the take
//   {do:'shot',name} {do:'state',js}        not part of the take
import { spawn } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { chromium, type Page } from 'playwright'
import { TICK_SECONDS } from '../../src/core/data/scale.ts'
import { fieldTo, nextPoint } from '../../src/core/breach/way.ts'
import { installStepClock } from '../proof/stepClock.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'

const [mode, url, dir, ...rest] = process.argv.slice(2) as [string, string, string, ...string[]]
mkdirSync(dir, { recursive: true })
const TICK_MS = TICK_SECONDS * 1000
const SCALE = Number(process.env.FILM_SCALE ?? 1.5)
const browser = await chromium.launch({ channel: 'chromium', args: [...(process.env.FILM_GL === 'swiftshader' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']), '--mute-audio', ...(mode === 'shoot' ? [`--force-device-scale-factor=${SCALE}`] : [])] })
const page: Page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: SCALE })
page.setDefaultTimeout(600_000)
// Before anything that wraps these calls: a real lock would move the pointer of whoever is at this Mac.
await page.addInitScript(keepPointerInPage)
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message))
await page.addInitScript(installStepClock, TICK_MS)
await page.addInitScript(() => {
  const w = window as any
  w.__heard = []
  w.__tape = []
  w.__took = []
  w.__own = []
  // The page makes its sound's seed and small choices with Math.random: the same each time a take is played.
  let s = 20261221
  Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 2 ** 32)
  // The builder places what the GPU has finished drawing (running/runGame.ts gpuBehind): on a busy machine a take's click could
  // come before its ghost and build nothing, and the run went another way. Here the GPU has always finished.
  WebGL2RenderingContext.prototype.clientWaitSync = function () { return this.CONDITION_SATISFIED }
  addEventListener('DOMContentLoaded', () => {
    const el = document.createElement('div')
    el.id = '__cursor'
    el.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;display:none'
    el.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M3 2v17l4.6-4.2 3 6.7 3-1.3-3-6.6H17z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>'
    document.documentElement.append(el)
  })
  w.__film = {
    cursor(x: number, y: number) {
      const el = document.getElementById('__cursor')
      if (el) { el.style.display = document.pointerLockElement ? 'none' : 'block'; el.style.transform = `translate(${x - 3}px,${y - 2}px)` }
    },
    look(dx: number, dy: number) { if (dx || dy) dispatchEvent(new MouseEvent('mousemove', { movementX: dx, movementY: dy, bubbles: true })) },
    // The first `unseen` of them are not drawn.
    async run(looks: [number, number][], unseen = 0) {
      for (const [i, [dx, dy]] of looks.entries()) {
        // The page's clock is the tool's (stepClock.ts); the real one is under it.
        const from = Performance.prototype.now.call(performance)
        this.look(dx, dy); await w.__handClock.run(1, i < unseen ? 1 : 0)
        const own = Performance.prototype.now.call(performance) - from
        for (const gl of w.__cards ?? []) { gl.finish(); gl.getError() }
        w.__own.push(own)
        w.__took.push(Performance.prototype.now.call(performance) - from)
      }
      const el = document.getElementById('__cursor')
      if (el && (document.pointerLockElement || getComputedStyle(document.body).cursor === 'none')) el.style.display = 'none'
    },
    player() { const g = w.__dino?.state().game; return g?.act === 'breach' ? { x: g.breach.player.at.x, z: g.breach.player.at.z, yaw: g.breach.player.yaw, pitch: g.breach.player.pitch } : null },
  }
})
/** Where a run is: the same take must give the same answer at the same tick on any machine. */
const where = (): Promise<string> => page.evaluate(() => {
  const g = window.__dino?.state().game as any
  if (g?.act === 'breach') return `night ${g.breach.tick} at ${g.breach.player.at.x.toFixed(2)},${g.breach.player.at.z.toFixed(2)} facing ${g.breach.player.yaw.toFixed(3)} rounds ${g.breach.rounds}`
  if (g) return g.act
  const run = window.__run?.run(), park = run?.park
  return park ? `tick ${run!.tick} day ${park.day} pens ${park.pens.length} buildings ${park.buildings.length} plots ${park.plots.length}` : 'nothing'
})
const heard = (): Promise<any[]> => page.evaluate(() => (window as any).__heard.splice(0))
const PX = 1 / 0.0025 // pixels a radian (src/game/tech/input.ts)
const ease = (u: number): number => u * u * (3 - 2 * u)

/** What the page is given in one stretch: keys that change, the pointer's place or the look each tick, a press at its start or end. */
type Beat =
  | { b: 'run'; looks: [number, number][] }
  | { b: 'at'; path: [number, number][] }
  | { b: 'down' } | { b: 'up' } | { b: 'wheel'; dy: number }
  | { b: 'kd'; k: string } | { b: 'ku'; k: string } | { b: 'js'; js: string }
let onFrame: ((page: Page) => Promise<void>) | null = null
let tick = 0
/** How many of the next `n` frames nobody will look at, the first ones: all but the last few before a piece that is filmed. */
let unseenOf: (n: number) => number = () => 0
async function carry(beat: Beat): Promise<void> {
  switch (beat.b) {
    case 'run':
      if (!onFrame) await page.evaluate(([l, n]) => (window as any).__film.run(l, n), [beat.looks, unseenOf(beat.looks.length)] as const)
      else for (const l of beat.looks) { await page.evaluate(([x, n]) => (window as any).__film.run([x], n), [l, unseenOf(1)] as const); tick++; await onFrame(page) }
      if (!onFrame) tick += beat.looks.length
      break
    case 'at':
      for (const [x, y] of beat.path) {
        await page.mouse.move(x, y)
        await page.evaluate(([cx, cy, n]) => { (window as any).__film.cursor(cx, cy); return (window as any).__film.run([[0, 0]], n) }, [x, y, unseenOf(1)] as const)
        tick++
        if (onFrame) await onFrame(page)
      }
      break
    case 'down': await page.mouse.down(); await page.evaluate(() => window.__handClock!.settle()); break
    case 'up': await page.mouse.up(); await page.evaluate(() => window.__handClock!.settle()); break
    // With the browser's own scale forced (shoot), the same wheel counts SCALE times what it did in play (80 of 120, measured 2026-12-22).
    case 'wheel': await page.mouse.wheel(0, mode === 'shoot' ? beat.dy / SCALE : beat.dy); break
    case 'kd': await page.keyboard.down(beat.k); break
    case 'ku': await page.keyboard.up(beat.k); break
    case 'js': { const said = await page.evaluate((js) => (0, eval)(`(${js})()`), beat.js); if (said !== undefined) console.log(`tick ${tick}: ${JSON.stringify(said).slice(0, 600)}`); break }
  }
}
async function load(): Promise<void> {
  await page.goto(url)
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => new Promise<void>((done) => requestIdleCallback(() => done())))
  await page.evaluate(() => document.fonts.ready.then(() => {}))
}
const takeFile = join(dir, 'take.jsonl')
const takes = (): Beat[] => (existsSync(takeFile) ? readFileSync(takeFile, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [])

if (mode === 'tape' || mode === 'time') {
  if (mode === 'time' && process.env.FILM_GL !== 'swiftshader') await page.addInitScript(() => {
    const was = HTMLCanvasElement.prototype.getContext as (...a: unknown[]) => unknown, w = window as any
    w.__cards = []
    ;(HTMLCanvasElement.prototype as any).getContext = function (this: HTMLCanvasElement, ...a: unknown[]) { const c = was.apply(this, a); if (c instanceof WebGL2RenderingContext && !w.__cards.includes(c)) w.__cards.push(c); return c }
  })
  // Nobody sees a tape: nothing is drawn, so a machine without a GPU runs it fast.
  else await page.addInitScript(() => {
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements'] as const) (WebGL2RenderingContext.prototype as any)[name] = () => {}
  })
  await load()
  const began = performance.now(), thread: number[] = []
  if (mode === 'time') {
    const cdp = await page.context().newCDPSession(page), busy = async (): Promise<number> => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration')!.value * 1000
    await cdp.send('Performance.enable', { timeDomain: 'threadTicks' })
    let was = await busy()
    onFrame = async () => { const now = await busy(); thread[tick - 1] = now - was; was = now }
  }
  let told = 0
  for (const beat of takes()) { await carry(beat); if (tick >= told + 1000) { told = tick - (tick % 1000); console.log(`tick ${tick}: ${await where()}`) } }
  if (mode === 'time') {
    const [took, own] = await page.evaluate(() => [(window as any).__took, (window as any).__own] as [number[], number[]]), all = took.map((ms, i) => ({ ms, own: own[i]!, thread: thread[i] ?? 0, tick: i + 1 })), sorted = [...took].sort((a, b) => a - b), most = (by: 'ms' | 'thread', n: number): string => [...all].sort((a, b) => b[by] - a[by]).slice(0, n).map((x) => `${x.tick}: ${x.ms.toFixed(0)} (${x.own.toFixed(0)} the page's, ${x.thread.toFixed(0)} its own)`).join(', ')
    console.log(`${took.length} pictures: median ${sorted[took.length >> 1]!.toFixed(1)} ms, 99 in 100 under ${sorted[Math.floor(took.length * 0.99)]!.toFixed(1)}; the slowest: ${most('ms', 24)}\nby its own time: ${most('thread', 24)}`)
    await browser.close()
    process.exit(0)
  }
  writeFileSync(rest[0]!, await page.evaluate(() => JSON.stringify((window as any).__tape)))
  console.log(`the tape of ${tick} ticks, in ${((performance.now() - began) / 1000).toFixed(0)} s; it ends: ${await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 80))}`)
  await browser.close()
  process.exit(0)
}
if (mode === 'shoot') {
  const [out, tapeFile] = [rest[2]!, rest[3]]
  /** Ticks from (not itself) to: the frames wanted, in order. */
  const want = rest[1] === '-' ? rest[0]!.split(',').map((r) => r.split('-').map(Number) as [number, number]) : [[Number(rest[0]), Number(rest[1])] as [number, number]]
  const to = want.at(-1)![1]
  const wanted = (a: number, b: number): boolean => want.some(([f, t]) => a < t && b > f)
  unseenOf = (n) => { let k = 0; while (k < n && (!wanted(tick + k, tick + k + 13) || (tick + k + 1) % every)) k++; return k }
  await load()
  const cdp = await page.context().newCDPSession(page)
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(30 / Number(process.env.FILM_EVERY ?? 1)), '-c:v', 'mjpeg', '-i', '-', ...(process.env.FILM_CODEC ? ['-c:v', process.env.FILM_CODEC, '-preset', 'veryfast', '-crf', '14'] : ['-c:v', 'h264_videotoolbox', '-b:v', '24M']), '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] })
  // Without its encoder there is no film: until 2026-12-27 it went on filming into nothing.
  ff.on('exit', (code) => { if (code) { console.error('ffmpeg ended with ' + code); process.exit(1) } })
  const began = performance.now()
  // Every so many frames one: a look at the whole of it costs a third.
  const every = Number(process.env.FILM_EVERY ?? 1)
  let n = 0, told = 0
  const shoot = async (): Promise<void> => {
    if (!wanted(tick - 1, tick) || tick % every) return
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 90, optimizeForSpeed: true, clip: { x: 0, y: 0, width: 1280, height: 720, scale: 1 }, captureBeyondViewport: false })
    if (!ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r))
    if (++n % 300 === 0) console.log(`${n} frames, ${(n / ((performance.now() - began) / 1000)).toFixed(1)} a second`)
  }
  for (const beat of takes()) {
    if (tick >= to) break
    if (tick >= told + 1000) { told = tick - (tick % 1000); console.log(`tick ${tick}: ${await where()}`) }
    // Fast to the first frame wanted, then frame by frame.
    if (beat.b === 'run' && !wanted(tick, tick + beat.looks.length)) onFrame = null
    else onFrame = shoot
    await carry(beat)
  }
  if (tapeFile) writeFileSync(tapeFile, await page.evaluate(() => JSON.stringify((window as any).__tape)))
  ff.stdin.end()
  await new Promise((r) => ff.on('close', r))
  console.log(`done: ${n} frames to ${out}; the page ends at tick ${tick}`)
  await browser.close()
  process.exit(0)
}

// ---------------------------------------------------------------- play
await load()
let at: [number, number] = [640, 360]
let shots = readdirSync(dir).filter((f) => f.endsWith(".jpg")).length
const keep = async (beat: Beat): Promise<void> => { await carry(beat); appendFileSync(takeFile, JSON.stringify(beat) + '\n') }
// Without a GPU nothing is drawn but the pictures that are asked for (shot).
if (process.env.FILM_GL === 'swiftshader') unseenOf = (n) => n
for (const beat of takes()) await carry(beat) // a take gone on with
for (const beat of takes()) if (beat.b === 'at') at = beat.path.at(-1)!
let held: string[] = []
const still = (n: number): [number, number][] => Array.from({ length: n }, () => [0, 0])
async function keys(want: string[]): Promise<void> {
  for (const k of held) if (!want.includes(k)) await keep({ b: 'ku', k })
  for (const k of want) if (!held.includes(k)) await keep({ b: 'kd', k })
  held = want
}
const glide = (x: number, y: number, n: number): [number, number][] => {
  const [x0, y0] = at
  const bend = Math.min(40, Math.hypot(x - x0, y - y0) * 0.08)
  return Array.from({ length: n }, (_, i) => { const u = ease((i + 1) / n); const c = Math.sin(Math.PI * u) * bend; const len = Math.hypot(x - x0, y - y0) || 1
    return [x0 + (x - x0) * u - ((y - y0) / len) * c, y0 + (y - y0) * u + ((x - x0) / len) * c] })
}
/** Degrees of turn spread over n ticks, eased: yaw to the right and pitch up are positive. */
const turned = (yaw: number, pitch: number, n: number): [number, number][] => Array.from({ length: n }, (_, i) => { const d = ease((i + 1) / n) - ease(i / n); return [(yaw * Math.PI / 180) * PX * d, -(pitch * Math.PI / 180) * PX * d] })
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
type Cmd = Record<string, any>
/** The middle of the first element of a selector that is seen. */
const middleOf = async (on: string): Promise<{ x: number; y: number }> => {
  const at = await page.evaluate((s) => { for (const e of document.querySelectorAll(s)) { const r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0) return { x: r.left + r.width / 2, y: r.top + r.height / 2 } } return null }, on)
  if (!at) throw new Error(`nothing seen of ${on}`)
  return at
}
async function doOne(c: Cmd): Promise<string> {
  switch (c.do) {
    case 'wait': await keep({ b: 'run', looks: still(c.ticks) }); return ''
    case 'move': { const n = c.ticks ?? Math.max(8, Math.round(Math.hypot(c.x - at[0], c.y - at[1]) / 32)); await keep({ b: 'at', path: glide(c.x, c.y, n) }); at = [c.x, c.y]; return '' }
    case 'click': if (c.on) Object.assign(c, await middleOf(c.on)); if (c.x !== undefined) await doOne({ do: 'move', x: c.x, y: c.y, ticks: c.ticks }); await keep({ b: 'run', looks: still(3) }); await keep({ b: 'down' }); await keep({ b: 'run', looks: still(2) }); await keep({ b: 'up' }); await keep({ b: 'run', looks: still(3) }); return ''
    case 'wheel': for (let i = 0; i < (c.ticks ?? 1); i++) { await keep({ b: 'wheel', dy: c.dy }); await keep({ b: 'run', looks: still(1) }) } return ''
    case 'key': await keep({ b: 'kd', k: c.k }); await keep({ b: 'run', looks: still(c.ticks ?? 3) }); await keep({ b: 'ku', k: c.k }); await keep({ b: 'run', looks: still(1) }); return ''
    case 'keys': await keys(c.k); return ''
    case 'look': await keep({ b: 'run', looks: turned(c.yaw ?? 0, c.pitch ?? 0, c.ticks ?? 12) }); return ''
    case 'js': await keep({ b: 'js', js: c.js }); return ''
    case 'fire': await keep({ b: 'down' }); await keep({ b: 'run', looks: still(2) }); await keep({ b: 'up' }); await keep({ b: 'run', looks: still(c.ticks ?? 6) }); return ''
    case 'walk': return walk(c)
    case 'go': return go(c)
    case 'fight': return fight(c)
    case 'linger': return linger(c)
    case 'aim': return aim(c)
    case 'shot': { if (process.env.FILM_GL === 'swiftshader') await page.evaluate(() => window.__handClock!.redraw()); const f = join(dir, `${String(++shots).padStart(4, '0')}${c.name ? `-${c.name}` : ''}.jpg`); await page.screenshot({ path: f, type: 'jpeg', quality: 80, scale: 'css' }); return f }
    case 'state': return JSON.stringify(await page.evaluate((js) => (0, eval)(`(${js})`), c.js))
  }
  throw new Error(`no command ${c.do}`)
}
/** Turns by at most `rate` degrees a tick, slowing as it comes on, toward yaw (radians, the game's sign) and pitch; one tick. */
let spin = 0, tilt = 0
function toward(p: { yaw: number; pitch: number }, yaw: number, pitch: number, rate: number): [number, number] {
  const dy = wrap(yaw - p.yaw), dp = pitch - p.pitch
  const cap = rate * Math.PI / 180
  const want = Math.max(-cap, Math.min(cap, dy * 0.22)), wantP = Math.max(-cap, Math.min(cap, dp * 0.2))
  spin += (want - spin) * 0.45; tilt += (wantP - tilt) * 0.45
  return [-spin * PX, -tilt * PX]
}
/** Walks to a point, steering as a hand does, until there, or a sound matching `stop`, or a hurt, or held in place. */
async function walk(c: Cmd): Promise<string> {
  const stop = c.stop === '' ? null : new RegExp(c.stop ?? 'tell|growl|hurt|coming')
  const within = c.within ?? 1.5, max = c.max ?? 600
  let p = await page.evaluate(() => (window as any).__film.player())
  if (!p) return 'no player'
  let stuck = 0, sway = 0
  const said: string[] = []
  for (let i = 0; i < max; i++) {
    const [tx, tz] = c.to as [number, number]
    const far = Math.hypot(tx - p.x, tz - p.z)
    if (far < within) { return `there after ${i} ticks ${said.join(' ')}` }
    const yaw = Math.atan2(-(tx - p.x), -(tz - p.z)) + (c.off ?? 0) * Math.PI / 180
    sway += 0.05
    const off = Math.abs(wrap(yaw - p.yaw))
    await keys([...(off < 1.1 ? ['w'] : []), ...(c.run && off < 0.5 ? ['Shift'] : []), ...(c.crouch ? ['c'] : []), ...(c.with ?? [])])
    await keep({ b: 'run', looks: [toward(p, yaw + Math.sin(sway) * 0.025, (c.pitch ?? -1) * Math.PI / 180 + Math.sin(sway * 0.7) * 0.008, c.rate ?? 7)] })
    const q = await page.evaluate(() => (window as any).__film.player())
    if (!q) return `the night left the walk after ${i} ticks`
    stuck = off < 0.5 && Math.hypot(q.x - p.x, q.z - p.z) < 0.02 ? stuck + 1 : 0
    p = q
    const h = await heard()
    for (const x of h) { if (!/step|prowl|bed|gust|rain/.test(x.key)) said.push(`${i}:${x.key}${x.metres ? `@${x.metres.toFixed(0)}` : ''}`) }
    if (stop && h.some((x) => stop.test(x.key))) return `stopped after ${i} ticks, ${far.toFixed(0)} m to go: ${said.slice(-6).join(' ')}`
    if (stuck > 20) return `held in place after ${i} ticks, ${far.toFixed(1)} m to go; ${said.slice(-6).join(' ')}`
  }
  return `still walking after ${max} ticks ${said.slice(-6).join(' ')}`
}
/** The night's level, read once: what the rules' own way finder reads. */
let level: any = null
const levelNow = async (): Promise<any> => (level ??= await page.evaluate(() => (window.__dino!.state().game as any).level))
/** Walks the way there as the park lets a person walk it, steering toward a point a few metres ahead. */
async function go(c: Cmd): Promise<string> {
  const l = await levelNow()
  const goal = { x: c.to[0], z: c.to[1] }
  const field = fieldTo(l, goal, c.off ?? 1.6)
  const stop = c.stop === '' ? null : new RegExp(c.stop ?? 'tell|growl|hurt|coming')
  const max = c.max ?? 900, within = c.within ?? 2
  let p = await page.evaluate(() => (window as any).__film.player())
  if (!p) return 'no player'
  let stuck = 0, sway = tick * 0.05
  const said: string[] = []
  for (let i = 0; i < max; i++) {
    const far = Math.hypot(goal.x - p.x, goal.z - p.z)
    if (far < within) return `there after ${i} ticks, at ${p.x.toFixed(1)},${p.z.toFixed(1)} ${said.slice(-8).join(' ')}`
    const n = far < 3 ? goal : nextPoint(l, field, { x: p.x, z: p.z }, goal)
    const yaw = Math.atan2(-(n.x - p.x), -(n.z - p.z))
    sway += 0.045
    // A glance to one side now and then, as a person walking in the dark gives.
    const glance = c.glance === false ? 0 : 0.16 * Math.sin(sway * 0.37) * Math.max(0, Math.sin(sway * 0.11))
    const off = Math.abs(wrap(yaw - p.yaw))
    await keys([...(off < 1.0 ? ['w'] : []), ...(c.run && off < 0.6 ? ['Shift'] : [])])
    await keep({ b: 'run', looks: [toward(p, yaw + glance + Math.sin(sway) * 0.02, -0.02 + Math.sin(sway * 0.7) * 0.01, c.rate ?? 6)] })
    const q = await page.evaluate(() => (window as any).__film.player())
    if (!q) return `the night ended on the way, after ${i} ticks`
    stuck = off < 0.5 && Math.hypot(q.x - p.x, q.z - p.z) < 0.02 ? stuck + 1 : 0
    p = q
    const h = await heard()
    for (const x of h) if (!/step|prowl|bed|gust|rain|feed|call/.test(x.key)) said.push(`${i}:${x.key}${x.metres ? `@${x.metres.toFixed(0)}` : ''}`)
    if (stop && h.some((x) => stop.test(x.key))) return `stopped after ${i} ticks, ${far.toFixed(0)} m to go: ${said.slice(-8).join(' ')}`
    if (stuck > 24) return `held in place after ${i} ticks at ${p.x.toFixed(1)},${p.z.toFixed(1)}, ${far.toFixed(1)} m to go; ${said.slice(-8).join(' ')}`
  }
  return `still going after ${max} ticks at ${p.x.toFixed(1)},${p.z.toFixed(1)} ${said.slice(-8).join(' ')}`
}
/** Stands and looks about a little for `ticks`, turned by yaw degrees over them. */
async function linger(c: Cmd): Promise<string> {
  const n = c.ticks ?? 60
  const t = turned(c.yaw ?? 0, c.pitch ?? 0, n)
  await keys(c.keys ?? [])
  await keep({ b: 'run', looks: t.map(([x, y], i) => [x + 0.5 * Math.sin((tick + i) * 0.05), y + 0.25 * Math.sin((tick + i) * 0.083)]) })
  return ''
}
/** Turns to the nearest animal that is after you, fires when the sight is on it, for at most `ticks` or `shots`; gives ground backwards when asked. */
async function fight(c: Cmd): Promise<string> {
  const said: string[] = []
  let fired = 0, wait = c.react ?? 7
  for (let i = 0; i < (c.ticks ?? 150); i++) {
    const r = await page.evaluate((reach) => {
      const b = (window.__dino!.state().game as any).breach
      if (!b) return null
      const p = (window as any).__film.player()
      let best: any = null
      b.actors.forEach((a: any, id: number) => {
        if (a.mode === 'dead' || a.kind !== 'velociraptor' && a.kind !== 'dilophosaurus') return
        const d = Math.hypot(a.at.x - p.x, a.at.z - p.z)
        const awake = (b.attention[id]?.state ?? 'ignoring') !== 'ignoring' || ['stalk', 'crouch', 'leap', 'charge', 'swing', 'alert', 'search'].includes(a.mode)
        if (awake && d < reach && (!best || d < best.d)) best = { id, d, x: a.at.x, z: a.at.z, mode: a.mode }
      })
      return { p, best, rounds: b.rounds }
    }, c.reach ?? 26)
    if (!r) return 'the night is over'
    if (!r.best) { said.push(`${i}: none near`); break }
    const { p, best } = r
    const yaw = Math.atan2(-(best.x - p.x), -(best.z - p.z)), pitch = Math.atan2(1.0 - 1.62, Math.max(1.5, best.d))
    const off = Math.abs(wrap(yaw - p.yaw)) * 180 / Math.PI
    await keys(c.back && best.d < 9 ? ['s'] : [])
    await keep({ b: 'run', looks: [toward(p, yaw, pitch, c.rate ?? 11)] })
    if (wait > 0) wait--
    else if (off < Math.max(1.6, 34 / best.d) * 0.55 && best.d < (c.range ?? 13)) {
      await keep({ b: 'down' }); await keep({ b: 'run', looks: [[0, -3], [0, -5]] }); await keep({ b: 'up' })
      fired++
      said.push(`${i}: fired at ${best.id} ${best.d.toFixed(1)} m ${best.mode}`)
      wait = c.pause ?? 14
    }
    for (const x of await heard()) if (/hurt|die|hit|dry|flinch|member/.test(x.key)) said.push(`${i}:${x.key}`)
    if (fired >= (c.shots ?? 9)) break
  }
  await keys([])
  return `${fired} shots; ${said.join(' ')}`
}
/** Brings the sight to a point [x,y,z] or an expression that gives one each tick, over about `ticks`. */
async function aim(c: Cmd): Promise<string> {
  let off = 9
  const n = c.ticks ?? 18
  for (let i = 0; i < n; i++) {
    const r = await page.evaluate((js) => { const g = window.__dino!.state().game as any; const p = (window as any).__film.player(); const t = Array.isArray(js) ? js : (0, eval)(`(${js})`)(g, p); return { p, t } }, c.at)
    if (!r.t || !r.p) return 'nothing to aim at'
    const [x, y, z] = r.t, eye = c.eye ?? 1.62
    const yaw = Math.atan2(-(x - r.p.x), -(z - r.p.z)), pitch = Math.atan2(y - eye, Math.hypot(x - r.p.x, z - r.p.z))
    off = Math.hypot(wrap(yaw - r.p.yaw), pitch - r.p.pitch) * 180 / Math.PI
    await keep({ b: 'run', looks: [toward(r.p, yaw, pitch, c.rate ?? 14)] })
    if (c.until !== undefined && off < c.until) break
  }
  return `${off.toFixed(1)} degrees off`
}
const port = Number(rest[0] ?? 47990)
createServer((request, response) => {
  let body = ''
  request.on('data', (d) => (body += d))
  request.on('end', () => void (async () => {
    const out: string[] = []
    const start = tick
    try {
      for (const c of JSON.parse(body) as Cmd[]) {
        if (c.do === 'close') { response.end('closing'); await browser.close(); process.exit(0) }
        const r = await doOne(c)
        if (r) out.push(`${c.do}: ${r}`)
      }
    } catch (error) { out.push(`ERROR ${String(error).slice(0, 600)}`) }
    const h = await heard().catch(() => [])
    out.push(`tick ${start} -> ${tick}${h.length ? `; heard ${h.filter((x: any) => !/step|bed/.test(x.key)).slice(-14).map((x: any) => x.key + (x.metres ? `@${x.metres.toFixed(0)}` : '')).join(' ')}` : ''}`)
    response.end(out.join('\n') + '\n')
  })())
}).listen(port, '127.0.0.1', () => console.log(`film on ${port}, the take at tick ${tick}`))
