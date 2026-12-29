// Usage: node tools/look/cross-film.ts OUT 'SEED/DAYS/ZONE,CELL/POSTS' [--parts=arch,line] [--ride=6,1] [--ticks=1300] [--size=1280x720] [--fps=30] [--dry]
// He goes over his island by day as a player does, filmed: on foot through an arch into the next zone and a look back, then by E into a cabin of a gondola that goes on over land that is nobody's, and by E off
// it in a third zone. The place is a line of tools/look/cross-places.ts. The page is built and driven here a sixtieth of a second at a time, by his own keys and a hand that turns his head smoothly; true speeds.
// Into OUT: cross.mp4, sheet.jpg (sixteen pictures from it) and cross.txt, a line for each second: where he is, in which zone, which zones live round him, and the farthest his eyes went in one picture.
// `--dry`: that alone. It draws on this machine's graphics card; CROSS_GL=swiftshader without one. DRIVE_NO_BUILD=1 takes the dist/ that is there; `--dev` the sources as they are, for a checkout without the
// pictures of docs/art, which cannot be built.
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { areaUnder, type FarPost, type Isle } from '../../src/core/areas/state.ts'
import { areaSpec, type HeartId } from '../../src/core/data/areas.ts'
import { postAt } from '../../src/core/frontback/line.ts'
import { pavedWay } from '../../src/core/testing/archWays.ts'
import { SEAT_WORDS } from '../../src/core/view/seatWords.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'

type Hooked = Window & { __areas: AreasHooks; __he: Drive }
interface Spot { readonly x: number; readonly z: number }
interface Drive { frame(dt: number): void; walk: readonly Spot[]; look: { readonly yaw: number; readonly pitch: number } | null; at(): { x: number; z: number; feet: number; zone: string; yaw: number }; most: number; set(yaw: number): void }
const args = process.argv.slice(2), flag = (n: string, or: string): string => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or, [out = '.audit/cross-film', spec = ''] = args.filter((a) => !a.startsWith('--'))
const [seed, days, home, posts_] = /^(\d+)\/(\d+)\/([^/]+)\/(\[.*\])$/.exec(spec)?.slice(1) ?? [], dry = args.includes('--dry'), parts = flag('parts', 'arch,line').split(','), [width, height] = flag('size', '1280x720').split('x').map(Number) as [number, number], fps = Number(flag('fps', '30')), ticks = Number(flag('ticks', '1300'))
/** Seconds of the ride after it has left the station, and whether what follows is left out till he comes over nobody's land (1) or all of it is there (0). */
const rides = flag('ride', '6,1').split(',').map(Number) as [number, number]
if (!posts_) throw new Error('the place as tools/look/cross-places.ts writes it, please')
const posts = JSON.parse(posts_) as FarPost[], from = { id: home!.slice(0, home!.lastIndexOf(',')) as HeartId, cell: Number(home!.slice(home!.lastIndexOf(',') + 1)) }, first = posts[0]!, last = posts.at(-1)!
mkdirSync(out, { recursive: true })
const dev = args.includes('--dev')
if (!dev && process.env.DRIVE_NO_BUILD !== '1') spawnSync('pnpm', ['-s', 'exec', 'vite', 'build', '--bypass-lock'], { stdio: ['ignore', 'ignore', 'inherit'] })
const { createServer } = await import('node:net'), port = await new Promise<number>((done) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const { port: p } = s.address() as { port: number }; s.close(() => done(p)) }) })
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', ...(dev ? [] : ['preview']), '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--bypass-lock'], { stdio: 'ignore' }), base = `http://127.0.0.1:${port}/`
for (let i = 0; i < 60 && !(await fetch(base, { signal: AbortSignal.timeout(2000) }).then((r) => r.ok, () => false)); i++) await new Promise((r) => setTimeout(r, 300))
const browser = await chromium.launch({ channel: 'chromium', args: [...(process.env.CROSS_GL === 'swiftshader' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']), '--mute-audio'] })
const log: string[] = []
const says = (s: string): void => { log.push(s); console.log(s) }
try {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  await page.addInitScript(keepPointerInPage)
  page.setDefaultTimeout(600_000)
  page.on('pageerror', (e) => says(`PAGE ERROR ${e.message}`))
  await page.goto(`${base}?areas=1&headless=1&seed=${seed}&days=${days}&morning=nobody`)
  await page.waitForFunction(() => '__areas' in window)
  says(await page.evaluate(({ posts, ticks, landing }) => {
    const g = (window as unknown as Hooked).__areas, r = g.run() as unknown as { isle: Isle }
    // Till guests are about again: the page opens on a morning with none.
    for (let left = ticks; left > 0; left -= 100) { g.skip(100); while (g.run().escape) { g.answer(); for (let i = 0; i < 60; i++) g.step(1 / 30) } }
    const cash = r.isle.cashM
    r.isle = { ...r.isle, cashM: 900 }
    const ok = g.act({ do: 'far', what: 'lay', id: null, posts, ring: false, set: { open: true } } as never)
    r.isle = { ...r.isle, cashM: cash }
    // And a while of it as it is played: whoever comes along behind a party goes where that has been (running/beside.ts), and no time that is jumped over leaves a trail.
    for (let i = 0; i < 30 * 16; i++) { g.step(1 / 30); while (g.run().escape) g.answer() }
    // He, driven: along places of the island by W, his head turned as a hand turns it, no faster than an easy look and never at once.
    let yaw = 0, pitch = 0, vy = 0, vp = 0, was: { x: number; z: number } | null = null, w = false
    const corner = (id: string): { x: number; z: number } => { const m = /@(-?\d+),(-?\d+)$/.exec(id); return m ? { x: Number(m[1]) * 240, z: Number(m[2]) * 240 } : landing }, wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
    const he: Drive = {
      walk: [], look: null, most: 0,
      set(y) { yaw = y; pitch = 0; vy = vp = 0; was = null },
      at() { const s = g.seat.where()!, zone = g.zones().tray, o = corner(zone); return { x: s.x + o.x, z: s.z + o.z, feet: s.feet, zone, yaw } },
      frame(dt) {
        const at = he.at()
        while (he.walk[0] && Math.hypot(he.walk[0].x - at.x, he.walk[0].z - at.z) < (he.walk.length > 1 ? 3 : 0.7)) he.walk = he.walk.slice(1)
        const to = he.walk[0], goes = to !== undefined && he.look === null
        if (goes !== w) { w = goes; g.seat.press('KeyW', w) }
        const want = he.look ?? (to ? { yaw: Math.atan2(to.x - at.x, to.z - at.z), pitch: -0.03 } : { yaw, pitch }), k = 3.4, cap = 1.9
        vy = Math.max(-cap, Math.min(cap, vy + (k * k * wrap(want.yaw - yaw) - 2 * k * vy) * dt)); vp = Math.max(-cap, Math.min(cap, vp + (k * k * (want.pitch - pitch) - 2 * k * vp) * dt))
        yaw += vy * dt; pitch += vp * dt
        g.seat.faces(yaw, pitch)
        g.step(dt)
        const now = he.at()
        if (was) he.most = Math.max(he.most, Math.hypot(now.x - was.x, now.z - was.z))
        was = { x: now.x, z: now.z }
      },
    }
    ;(window as unknown as Hooked).__he = he
    return `the line laid: ${ok}; ${g.isle().areas.map((a) => `${a.id} ${g.parties(a.id).reduce((n, p) => n + p.size, 0)}`).join(', ')} guests about`
  }, { posts, ticks, landing: { x: areaSpec('landing').x, z: areaSpec('landing').z } }))
  const isle = JSON.parse(await page.evaluate(() => JSON.stringify((window as unknown as Hooked).__areas.isle(), (_, v) => (ArrayBuffer.isView(v) ? { $: v.constructor.name, cells: [...(v as Uint8Array)] } : v))), (_, v) => (v?.cells && v.$ ? (v.$ === 'Uint8Array' ? Uint8Array : Int16Array).from(v.cells as number[]) : v)) as Isle
  const film = dry ? null : spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(out, 'cross.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] })
  let pictures = 0, living = ''
  /** So many seconds of it, or till something is so. */
  const goes = async (seconds: number, till?: () => Promise<boolean>): Promise<boolean> => {
    for (let i = 0; i < seconds * fps; i++) {
      const now = await page.evaluate(({ n, dt }) => { const w = window as unknown as Hooked; for (let k = 0; k < n; k++) w.__he.frame(dt); const at = w.__he.at(), most = w.__he.most; w.__he.most = 0; return { ...at, most, round: w.__areas.seat.round().map((z) => `${z.id} ${z.metres.toFixed(0)}`).join(', '), carried: at.feet > 1.5 } }, { n: 60 / fps, dt: 1 / 60 })
      if (film) { const shot = await page.screenshot({ type: 'jpeg', quality: 93 }); if (!film.stdin.write(shot)) await new Promise((r) => film.stdin.once('drain', r)) }
      const zones = now.round.replace(/ \d+/g, '')
      if (pictures % fps === 0 || now.most > 0.35 || zones !== living) says(`${(pictures / fps).toFixed(2).padStart(6)} s: ${now.x.toFixed(1)},${now.z.toFixed(1)} up ${now.feet.toFixed(1)} in ${now.zone}; ${now.most.toFixed(2)} m in one picture${now.most > 0.35 ? '  A JUMP' : ''}; round him ${now.round}`)
      living = zones
      pictures++
      if (till && (await till())) return true
    }
    return till === undefined
  }
  const set = (what: { walk?: readonly Spot[]; look?: Drive['look'] }): Promise<void> => page.evaluate((x) => void Object.assign((window as unknown as Hooked).__he, x), what)
  const key = (code: string): Promise<void> => page.evaluate((c) => { const { seat } = (window as unknown as Hooked).__areas; seat.press(c, true); seat.press(c, false) }, code)
  const stood = async (zone: HeartId, at: Spot, yaw: number): Promise<void> => {
    const s = areaSpec(zone)
    await page.evaluate(({ at, x, z, yaw }) => { const w = window as unknown as Hooked, g = w.__areas; if (g.seat.on()) { g.seat.end(); for (let i = 0; i < 90; i++) g.step(1 / 60) } /* While something is out nobody goes down, and the island stands; and what is over takes the view back to where it was. */ do { while (g.run().escape) { g.answer(); for (let i = 0; i < 120; i++) g.step(1 / 60) } g.look({ x: at.x, z: at.z, half: 70 }); for (let i = 0; i < 60; i++) g.step(1 / 60) } while (g.run().escape); g.seat.stand(x, z, yaw); for (let i = 0; i < 100; i++) g.step(1 / 60); w.__he.set(yaw); for (let i = 0; i < 330; i++) w.__he.frame(1 / 60); w.__he.most = 0 }, { at, x: at.x - s.x, z: at.z - s.z, yaw })
  }
  const heads = (a: Spot, b: Spot): number => Math.atan2(b.x - a.x, b.z - a.z)

  if (parts.includes('arch')) {
    const way = pavedWay(isle, from, { id: first.zone, cell: first.post.what === 'station' ? first.post.door : -1 })!, arch = way.findIndex((p, i) => i > 0 && Math.hypot(p.x - way[i - 1]!.x, p.z - way[i - 1]!.z) < 13), a = way[arch]!, before = way[arch - 1]!, after = way[arch + 1]!, on = heads(before, after)
    says(`through the arch at ${a.x},${a.z}`)
    const back = (m: number): Spot => ({ x: a.x - Math.sin(on) * m, z: a.z - Math.cos(on) * m })
    await stood(from.id, back(17), on)
    await set({ walk: [back(0), back(-13)] })
    await goes(9.6)
    // He looks back at what he came through, and round to where he goes.
    await set({ look: { yaw: on + Math.PI, pitch: 0.06 } })
    await goes(3.6)
    await set({ look: { yaw: on, pitch: 0 } })
    await goes(1.6)
  }
  if (parts.includes('line')) {
    const at = (p: FarPost): Spot => { const s = areaSpec(p.zone), q = postAt(p.post); return { x: s.x + q.x * 24, z: s.z + q.y * 24 } }, a = at(first), b = at(last), turn = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }
    const out_ = (p: FarPost, m: number): Spot => { const c = at(p), t = p.post.what === 'station' ? turn[p.post.turn] : 0; return { x: c.x + Math.sin(t) * m, z: c.z + Math.cos(t) * m } }
    says(`from the station in ${first.zone} to that in ${last.zone}`)
    await stood(first.zone, out_(first, 23.6), heads(out_(first, 23.6), a))
    // Up its stairs before the film goes on, till a cabin comes in.
    await page.evaluate((walk) => { const { __he: he } = window as unknown as Hooked; Object.assign(he, { walk, look: null }); for (let i = 0; i < 60 * 7; i++) he.frame(1 / 60) }, [out_(first, 9.5)])
    // What he is told he can do, while it stands on the page.
    const offers = (says: string): Promise<boolean> => page.evaluate((w) => [...document.querySelectorAll<HTMLElement>('.seat-says b.on')].some((e) => e.textContent === w), says)
    let waits = 0
    // One that has just come in, and not one that is about to go.
    while (await offers(SEAT_WORDS.on)) await page.evaluate(() => { for (let k = 0; k < 30; k++) (window as unknown as Hooked).__he.frame(1 / 60) })
    while (!(await offers(SEAT_WORDS.on))) { if (++waits > 400) throw new Error(`no cabin comes in: ${await page.evaluate(() => { const g = (window as unknown as Hooked).__areas, r = g.run() as unknown as { tick: number; isle: Isle }, said = document.querySelector('.seat-says')?.innerHTML, t = r.tick; for (let k = 0; k < 600; k++) g.step(1 / 60); return JSON.stringify({ said, on: g.seat.on(), at: g.seat.where(), zone: g.zones().tray, escape: g.run().escape !== null, control: g.control() !== null, ticks: r.tick - t, lines: r.isle.far?.map((l) => [l.id, l.open, l.cabins]) }) })}`); await page.evaluate(() => { for (let k = 0; k < 30; k++) (window as unknown as Hooked).__he.frame(1 / 60) }) }
    await goes(0.9)
    await key('KeyE')
    await set({ walk: [], look: { yaw: 0, pitch: -0.12 } })
    if (!(await goes(3, () => offers(SEAT_WORDS.off)))) throw new Error('E does not take him along')
    await goes(12, async () => !(await offers(SEAT_WORDS.off)))
    // Down to one side at the zone he leaves; and, with what is left out between, at the land that is nobody's, and ahead again as he comes in.
    await set({ look: { yaw: -0.5, pitch: -0.26 } })
    await goes(rides[0])
    await set({ look: { yaw: 0.45, pitch: -0.28 } })
    if (rides[1] > 0) {
      const wild = async (): Promise<boolean> => { const at = await page.evaluate(() => (window as unknown as Hooked).__he.at()); return [0, 1].some((k) => areaUnder(isle, { x: at.x + (b.x - a.x) * 0.02 * k, z: at.z + (b.z - a.z) * 0.02 * k }) === undefined) }
      let left = 0
      while (!(await wild()) && left < 200) { await page.evaluate(() => { for (let k = 0; k < 30; k++) (window as unknown as Hooked).__he.frame(1 / 60) }); left += 0.5 }
      says(`${left.toFixed(0)} seconds of the ride are left out here`)
      await page.evaluate(() => { (window as unknown as Hooked).__he.most = 0 })
    }
    await goes(5, () => offers(SEAT_WORDS.off))
    await set({ look: { yaw: -0.35, pitch: -0.2 } })
    await goes(5, () => offers(SEAT_WORDS.off))
    await set({ look: { yaw: 0, pitch: -0.1 } })
    if (!(await goes(60, () => offers(SEAT_WORDS.off)))) throw new Error('the cabin never comes in')
    await goes(0.5)
    await key('KeyE')
    says(`off by E in ${last.zone}`)
    await goes(0.8)
    // Down its stairs, and on.
    await set({ walk: [out_(last, 9.5), out_(last, 24), out_(last, 30)], look: null })
    await goes(4)
  }
  if (film) { film.stdin.end(); await new Promise((r) => film.on('close', r)) }
  says(`${(pictures / fps).toFixed(1)} seconds`)
  if (film) spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(out, 'cross.mp4'), '-vf', `fps=16/${(pictures / fps).toFixed(2)},scale=480:-1,tile=4x4:padding=3`, '-frames:v', '1', '-q:v', '3', join(out, 'sheet.jpg')], { stdio: 'inherit' })
} finally {
  writeFileSync(join(out, 'cross.txt'), log.join('\n') + '\n')
  await browser.close()
  server.kill()
}
console.log(resolve(out))
process.exit(0)
