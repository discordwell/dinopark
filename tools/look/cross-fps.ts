// Usage: node tools/look/cross-fps.ts 'SEED/DAYS/ZONE,CELL/POSTS' [--checkout=DIR] [--what=inside,arch,ride] [--seconds=60] [--free=20] [--laps=10]
// What walking over his island costs on this machine's own graphics card: so many seconds of going to and fro over the paving through the arch of a place of tools/look/cross-places.ts, of going to and fro
// over it on the near side of the arch, and of riding over by the line to its other end. For each, on the browser's own clock: pictures a second, the middle gap between two, the 99th of a hundred and the longest, how
// many over 17.5 and over 33.5 ms with the seconds at which they came, and the page's own milliseconds a picture. The screen's 60 a second hide what room there is above that, so then for `--free` seconds of
// the same walk pictures drawn as fast as they go, each waited for till the card has done it. How far he went stands beside it: one who is held at something measures nothing.
// `--checkout`: another checkout's page (its dev server), to compare with; what it cannot do is left out. `--laps`: the page's memory before and after so many crossings there and back and after he has gone up,
// garbage collected, with what the graphics card is still lent. Compare only what was measured on a quiet machine (`uptime` under 20).
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { loadavg } from 'node:os'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import type { FarPost, Isle } from '../../src/core/areas/state.ts'
import { areaSpec, type HeartId } from '../../src/core/data/areas.ts'
import { postAt } from '../../src/core/frontback/line.ts'
import { archWays } from '../../src/core/testing/archWays.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'

interface Spot { readonly x: number; readonly z: number }
/** He, driven in the page: to and fro along places of the island by W, or only looking about. */
interface Pacer { frame(dt: number): void; over: number; gone: number; zones: string[] }
type Hooked = Window & { __areas: AreasHooks; __lent?: { buffers: number; textures: number }; __pace?: (way: readonly Spot[] | null, runs: boolean) => Pacer }
const args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or, [spec = ''] = args.filter((a) => !a.startsWith('--'))
const [seed, days, home, posts_] = /^(\d+)\/(\d+)\/([^/]+)\/(\[.*\])\s*$/.exec(spec)?.slice(1) ?? [], what = flag('what', 'inside,arch,ride').split(','), seconds = Number(flag('seconds', '60')), free = Number(flag('free', '20')), laps = Number(flag('laps', '0')), dir = resolve(flag('checkout', '.'))
if (!posts_) throw new Error('the place as tools/look/cross-places.ts writes it, please')
const posts = JSON.parse(posts_) as FarPost[], from = { id: home!.slice(0, home!.lastIndexOf(',')) as HeartId, cell: Number(home!.slice(home!.lastIndexOf(',') + 1)) }, first = posts[0]!
const port = await new Promise<number>((done) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const { port: p } = s.address() as { port: number }; s.close(() => done(p)) }) })
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: dir, stdio: 'ignore' }), base = `http://127.0.0.1:${port}/`
for (let i = 0; i < 100 && !(await fetch(base, { signal: AbortSignal.timeout(2000) }).then((r) => r.ok, () => false)); i++) await new Promise((r) => setTimeout(r, 300))
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--js-flags=--expose-gc', '--enable-precise-memory-info'] })
const middle = (xs: readonly number[], k = 0.5): number => { const s = [...xs].sort((p, q) => p - q); return s[Math.min(s.length - 1, Math.floor(s.length * k))]! }
try {
  const page = await browser.newPage({ viewport: { width: 1512, height: 860 }, deviceScaleFactor: 2 })
  await page.addInitScript(keepPointerInPage)
  await page.addInitScript((landing) => {
    // What the graphics card is lent and has not been given back.
    const w = window as unknown as Hooked, gl = WebGL2RenderingContext.prototype as unknown as Record<string, (...a: unknown[]) => unknown>
    w.__lent = { buffers: 0, textures: 0 }
    for (const [make, drop, k] of [['createBuffer', 'deleteBuffer', 'buffers'], ['createTexture', 'deleteTexture', 'textures']] as const) {
      const [a, b] = [gl[make]!, gl[drop]!]
      gl[make] = function (this: unknown, ...x) { w.__lent![k]++; return a.apply(this, x) }
      gl[drop] = function (this: unknown, ...x) { if (x[0]) w.__lent![k]--; return b.apply(this, x) }
    }
    w.__pace = (way, runs) => {
      const g = w.__areas, corner = (id: string): { x: number; z: number } => { const m = /@(-?\d+),(-?\d+)$/.exec(id); return m ? { x: Number(m[1]) * 240, z: Number(m[2]) * 240 } : landing }
      let yaw = NaN, i = 1, on = 1, zone = g.zones().tray as string, was: { x: number; z: number } | null = null, clock = 0
      if (way) { if (runs) g.seat.press('ShiftLeft', true); g.seat.press('KeyW', true) }
      const it: Pacer = {
        over: 0, gone: 0, zones: [zone],
        frame(dt) {
          const now = g.zones().tray as string, s = g.seat.where()!, o = corner(now), at = { x: s.x + o.x, z: s.z + o.z }
          clock += dt
          if (now !== zone) { it.over++; zone = now; if (!it.zones.includes(now)) it.zones.push(now) }
          if (was) it.gone += Math.hypot(at.x - was.x, at.z - was.z)
          was = at
          if (way) {
            if (Math.hypot(way[i]!.x - at.x, way[i]!.z - at.z) < 2) { if (i + on < 0 || i + on >= way.length) on = -on; i += on }
            const want = Math.atan2(way[i]!.x - at.x, way[i]!.z - at.z)
            if (Number.isNaN(yaw)) yaw = want
            yaw += Math.max(-2.4 * dt, Math.min(2.4 * dt, Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw))))
            g.seat.faces(yaw, 0)
          } else g.seat.faces(Math.sin(clock / 4) * 1.6, -0.15)
          g.step(dt)
        },
      }
      return it
    }
  }, { x: areaSpec('landing').x, z: areaSpec('landing').z })
  page.setDefaultTimeout(900_000)
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  await page.goto(`${base}?areas=1&headless=1&seed=${seed}&days=${days}`)
  await page.waitForFunction(() => '__areas' in window)
  console.log(await page.evaluate((posts) => {
    const g = (window as unknown as Hooked).__areas, r = g.run() as unknown as { isle: Isle }, calm = (): void => { while (g.run().escape) { g.answer(); for (let i = 0; i < 60; i++) g.step(1 / 30) } }
    // Till guests are about: the page opens on a morning with none.
    for (let left = 700; left > 0; left -= 100) { g.skip(100); calm() }
    const cash = r.isle.cashM
    r.isle = { ...r.isle, cashM: 900 }
    g.act({ do: 'far', what: 'lay', id: null, posts, ring: false, set: { open: true } } as never)
    // He may walk once his great night has been (core/areas/frontSeat.ts hasSeat); played out here it would cost the island half its guests.
    r.isle = { ...r.isle, cashM: cash, big: { on: r.isle.day, came: r.isle.day } }
    for (let i = 0; i < 30 * 16; i++) { g.step(1 / 30); calm() }
    const about = g.isle().areas.map((a) => ({ id: a.id, n: g.parties(a.id).reduce((n, p) => n + p.size, 0) }))
    return `month ${g.isle().day}, ${about.length} zones, ${g.isle().guests.toFixed(0)} guests a month, ${about.reduce((n, a) => n + a.n, 0)} about now: ${about.map((a) => `${a.id} ${a.n}`).join(', ')}`
  }, posts))
  // Till every zone's hills have been worked out beside the page.
  await page.waitForTimeout(25_000)
  const isle = JSON.parse(await page.evaluate(() => JSON.stringify((window as unknown as Hooked).__areas.isle(), (_, v) => (ArrayBuffer.isView(v) ? { $: v.constructor.name, cells: [...(v as Uint8Array)] } : v))), (_, v) => (v?.cells && v.$ ? (v.$ === 'Uint8Array' ? Uint8Array : Int16Array).from(v.cells as number[]) : v)) as Isle
  const calms = (): Promise<void> => page.evaluate(() => { const g = (window as unknown as Hooked).__areas; if (g.seat.on()) { g.seat.end(); for (let i = 0; i < 90; i++) g.step(1 / 60) } while (g.run().escape) { g.answer(); for (let i = 0; i < 120; i++) g.step(1 / 60) } })
  const down = async (at: Spot, zone: HeartId, yaw: number): Promise<void> => {
    const s = areaSpec(zone)
    await calms()
    await page.evaluate(async ({ at, x, z, yaw }) => {
      const g = (window as unknown as Hooked).__areas
      g.look({ x: at.x, z: at.z, half: 70 })
      for (let i = 0; i < 90; i++) { g.step(1 / 60); if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0)) }
      g.seat.stand(x, z, yaw)
      for (let i = 0; i < 400; i++) { g.step(1 / 60); if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0)) }
    }, { at, x: at.x - s.x, z: at.z - s.z, yaw })
  }
  const heads = (a: Spot, b: Spot): number => Math.atan2(b.x - a.x, b.z - a.z)
  // The arch of the place, or the first other one of that zone whose paving he can walk to and fro without going round a viewing platform: where a page lets nobody through, by the metres he gets.
  const paved = archWays(isle, 3).filter((w) => w.arch.a.id === from.id || w.arch.b.id === from.id).sort((p, q) => Number([q.arch.a, q.arch.b].some((e) => e.cell === from.cell)) - Number([p.arch.a, p.arch.b].some((e) => e.cell === from.cell)))
    .map((w) => ({ at: w.arch.at, way: w.arch.a.id === from.id ? w.way : [...w.way].reverse() }))
  let way: readonly Spot[] | null = null, line = 0
  for (const p of paved) {
    await down(p.way[0]!, from.id, heads(p.way[0]!, p.way[1]!))
    const near = p.way.slice(0, p.way.indexOf(p.at)), long = near.slice(1).reduce((n, q, i) => n + Math.hypot(q.x - near[i]!.x, q.z - near[i]!.z), 0)
    const [gone, over, at] = await page.evaluate((w) => { const he = (window as unknown as Hooked).__pace!(w, false), g = (window as unknown as Hooked).__areas; for (let i = 0; i < 60 * 60; i++) he.frame(1 / 60); g.seat.press('KeyW', false); const s = g.seat.where()!; return [he.gone, he.over, `${g.zones().tray} ${s.x.toFixed(1)},${s.z.toFixed(1)}`] as const }, dir === resolve('.') ? p.way : near)
    if (args.includes('--tell')) console.log(`   ${p.at.x},${p.at.z}: ${gone.toFixed(0)} m in a minute, ${over} times over, at last in ${at}; the way ${p.way.map((q) => `${q.x},${q.z}`).join(' ')}`)
    if (gone! > 60 * 3 * 0.85 && (over! > 0 || dir !== resolve('.')) && long > 20) { way = p.way; line = p.way.indexOf(p.at); console.log(`the arch at ${p.at.x},${p.at.z}, ${long.toFixed(0)} m of paving before it`); break }
  }
  if (!way) throw new Error(`no arch of ${from.id} whose paving he can walk along`)
  const measured = async (name: string, over: readonly Spot[] | null, s = seconds): Promise<void> => {
    const load = loadavg()[0]!, r = await page.evaluate(({ over, s }) => new Promise<{ gaps: number[]; own: number[]; over: number; gone: number; zones: string }>((done) => {
      const he = (window as unknown as Hooked).__pace!(over, false), gaps: number[] = [], own: number[] = [], gl = document.querySelector('canvas')!.getContext('webgl2')!
      // What was drawn in one go to bring him here is done by the card before the clock begins.
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      let last = performance.now()
      const began = last
      const tick = (now: number): void => {
        gaps.push(now - last)
        const dt = Math.min(0.1, (now - last) / 1000), t = performance.now()
        last = now
        he.frame(dt)
        own.push(performance.now() - t)
        if (now - began < s * 1000) requestAnimationFrame(tick); else done({ gaps: gaps.slice(3), own: own.slice(3), over: he.over, gone: he.gone, zones: he.zones.join(', ') })
      }
      requestAnimationFrame(tick)
    }), { over, s })
    let t = 0
    const slow = r.gaps.flatMap((v) => { t += v; return v > 17.5 ? [`${v.toFixed(0)} at ${(t / 1000).toFixed(1)} s`] : [] })
    console.log(`${name}, ${r.gone.toFixed(0)} m, ${r.over} times over a line, in ${r.zones}; load ${load.toFixed(1)} to ${loadavg()[0]!.toFixed(1)}`)
    console.log(`   on the clock: ${((1000 * r.gaps.length) / r.gaps.reduce((p, q) => p + q, 0)).toFixed(1)} a second; the middle ${middle(r.gaps).toFixed(1)} ms, the 99th ${middle(r.gaps, 0.99).toFixed(1)}, the longest ${Math.max(...r.gaps).toFixed(1)}; over 17.5 ms ${slow.length} of ${r.gaps.length}${slow.length ? ` (${slow.slice(0, 8).join(', ')})` : ''}; the page's own work ${middle(r.own).toFixed(1)}, ${middle(r.own, 0.99).toFixed(1)}, ${Math.max(...r.own).toFixed(1)}`)
    if (free <= 0) return
    const f = await page.evaluate(({ over, n }) => {
      const he = (window as unknown as Hooked).__pace!(over, false), gl = document.querySelector('canvas')!.getContext('webgl2')!, px = new Uint8Array(4), ms: number[] = [], own: number[] = []
      for (let i = 0; i < n; i++) { const t = performance.now(); he.frame(1 / 60); own.push(performance.now() - t); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - t) }
      return { ms: ms.slice(3), own: own.slice(3) }
    }, { over, n: free * 60 })
    console.log(`   unhurried: the middle ${middle(f.ms).toFixed(1)} ms, the 99th ${middle(f.ms, 0.99).toFixed(1)}, the longest ${Math.max(...f.ms).toFixed(1)}; the page's part ${middle(f.own).toFixed(1)}, ${middle(f.own, 0.99).toFixed(1)}, ${Math.max(...f.own).toFixed(1)}`)
  }
  if (what.includes('inside')) { const near = way.slice(0, line); await down(near[0]!, from.id, heads(near[0]!, near[1]!)); await measured(`inside ${from.id}`, near) }
  if (what.includes('arch')) { await down(way[0]!, from.id, heads(way[0]!, way[1]!)); await measured('through the arch', way) }
  if (what.includes('ride')) {
    const s = areaSpec(first.zone), q = postAt(first.post), t = first.post.what === 'station' ? { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }[first.post.turn] : 0, by = (m: number): Spot => ({ x: s.x + q.x * 24 + Math.sin(t) * m, z: s.z + q.y * 24 + Math.cos(t) * m })
    await down(by(23.6), first.zone, t + Math.PI)
    const got = await page.evaluate((yaw) => {
      const g = (window as unknown as Hooked).__areas, says = (w: string): boolean => [...document.querySelectorAll<HTMLElement>('.seat-says b.on')].some((e) => (e.textContent ?? '').includes(w)), steps = (n: number): void => { for (let i = 0; i < n; i++) g.step(1 / 60) }
      g.seat.faces(yaw, 0); g.seat.press('KeyW', true); steps(300); g.seat.press('KeyW', false)
      for (let i = 0; i < 800 && says('get on'); i++) steps(30)
      for (let i = 0; i < 800 && !says('get on'); i++) steps(30)
      g.seat.press('KeyE', true); steps(150)
      return says('get off')
    }, t + Math.PI)
    if (got) await measured('riding over', null, seconds * 1.5); else console.log('riding over: nothing takes him')
  }
  if (laps > 0 && dir === resolve('.')) {
    const held = (): Promise<string> => page.evaluate(async () => { const w = window as unknown as Hooked & { gc?: () => void }; for (let i = 0; i < 4; i++) { w.gc?.(); await new Promise((r) => setTimeout(r, 300)) } const m = (performance as unknown as { memory: { usedJSHeapSize: number } }).memory; return `${(m.usedJSHeapSize / 1048576).toFixed(1)} MB held, ${w.__lent!.buffers} buffers and ${w.__lent!.textures} textures lent` })
    const goes = (n: number): Promise<number> => page.evaluate(({ over, n }) => { const he = (window as unknown as Hooked).__pace!(over, true); for (let i = 0; i < 60 * 900 && he.over < n; i++) he.frame(1 / 60); const g = (window as unknown as Hooked).__areas; g.seat.press('KeyW', false); g.seat.press('ShiftLeft', false); return he.over }, { over: way, n })
    const walk = async (): Promise<void> => { await down(way[0]!, from.id, heads(way[0]!, way[1]!)); await goes(2) }
    // Down, over and back, and up once: what is made the first time and kept for the next is no leak.
    await walk(); await calms(); await page.evaluate(() => { for (let i = 0; i < 120; i++) (window as unknown as Hooked).__areas.step(1 / 60) })
    console.log(`memory, up again after a first walk: ${await held()}`)
    await walk()
    console.log(`   down, two times over the line: ${await held()}`)
    console.log(`   ${await goes(laps * 2)} times more: ${await held()}`)
    await calms(); await page.evaluate(() => { for (let i = 0; i < 120; i++) (window as unknown as Hooked).__areas.step(1 / 60) })
    console.log(`   up again: ${await held()}`)
  }
} finally {
  await browser.close()
  server.kill()
}
process.exit(0)
