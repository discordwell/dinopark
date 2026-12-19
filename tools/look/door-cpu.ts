// Usage: node tools/look/door-cpu.ts <dist dir> [--parks compact,sprawling,exposed] [--rounds 3] [--seconds 4] [--parts whole,no canvas]
// Look round twenty-five, step 7: what each part of the night's frame costs at each test park's door, counted so that a
// busy machine does not move the count. As tools/look/door-parts.ts (the page's own requestAnimationFrame, standing
// after the click, one part taken out at a time by the look tools' switches), but instead of frames a second it reads
// the processor time the browser's own processes spent (Linux /proc: user and system ticks of every process under this
// one, by Chromium's --type: the page's renderer, the GPU process that draws in software, the rest) and divides it by
// the frames drawn in that time. Look r27 step 7: two more parts ask whether the window's own pixels bound the frame,
// not the 320 x 180 print: 'half window' (the page at 640 x 400, the print unchanged) and 'no canvas' (the print
// still drawn, its canvas hidden so the window composites none of it). Measured on w4 at 67c2f8ff: once the canvas has
// been hidden and shown again, the software GL draws at 0.3 frames a second for minutes (7 to 28 cpu seconds a frame),
// so every part after it is spoiled: 'no canvas' is left out of the default parts; name it last, with --rounds 1.
// 'all lamps': every one of the slots' lamps sent, as before LAMP_CULL (src/core/data/look.ts). Time spent waiting for
// a processor does not count, so another job on the machine slows the frames but leaves the count. Parts in turn, --rounds times; prints each part's median ms a frame per process.
import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { chromium } from 'playwright'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const dist = resolve(args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')) ?? 'dist')
const parks = flag('--parks', 'compact,sprawling,exposed').split(',')
const rounds = Number(flag('--rounds', '3'))
const seconds = Number(flag('--seconds', '4'))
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
const HZ = 100 // the kernel's clock ticks a second for /proc's utime and stime (USER_HZ)

/** Processor seconds spent so far by every process under this one, by Chromium's --type (the browser itself 'browser'). */
function spent(): Map<string, number> {
  const parent = new Map<number, number>()
  const ticks = new Map<number, number>()
  const kind = new Map<number, string>()
  for (const d of readdirSync('/proc')) {
    if (!/^\d+$/.test(d)) continue
    try {
      const stat = readFileSync(`/proc/${d}/stat`, 'utf8')
      const f = stat.slice(stat.lastIndexOf(')') + 2).split(' ')
      parent.set(Number(d), Number(f[1]))
      ticks.set(Number(d), Number(f[11]) + Number(f[12]))
      const cmd = readFileSync(`/proc/${d}/cmdline`, 'utf8')
      kind.set(Number(d), /--type=([\w-]+)/.exec(cmd)?.[1] ?? (cmd.includes('chrom') ? 'browser' : 'other'))
    } catch {
      // Gone between the listing and the read.
    }
  }
  const under = (pid: number): boolean => {
    for (let p = parent.get(pid); p !== undefined && p > 1; p = parent.get(p)) if (p === process.pid) return true
    return false
  }
  const out = new Map<string, number>()
  for (const [pid, t] of ticks) if (under(pid)) out.set(kind.get(pid)!, (out.get(kind.get(pid)!) ?? 0) + t / HZ)
  return out
}

const ALL_PARTS = ['whole', 'no marks', 'no hands', 'no animals', 'no rain', 'no HUD', 'half window', 'all lamps', 'no canvas'] as const
// --parts whole,no canvas: only these, in this order (the first is the one the others are measured against).
const PARTS = flag('--parts', ALL_PARTS.filter((p) => p !== 'no canvas').join(',')).split(',').filter((p): p is (typeof ALL_PARTS)[number] => (ALL_PARTS as readonly string[]).includes(p))
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
for (const park of parks) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.setDefaultTimeout(600_000)
  await page.goto(`http://127.0.0.1:${port}/?park=${park}&attack=door`)
  await page.waitForFunction(() => (window as unknown as { __dino?: { ready?: boolean } }).__dino?.ready === true, undefined, { timeout: 0 })
  await page.waitForTimeout(3000)
  await page.mouse.click(640, 300)
  await page.waitForTimeout(3000)
  const got = new Map<string, Map<string, number[]>>(PARTS.map((p) => [p, new Map()]))
  for (let r = 0; r < rounds; r++) {
    for (const part of PARTS) {
      await page.setViewportSize(part === 'half window' ? { width: 640, height: 400 } : { width: 1280, height: 800 })
      await page.evaluate(async (part) => {
        const w = window as unknown as Record<string, unknown>
        w.__fpBare = part === 'no animals' ? 'animals' : undefined
        w.__fpNoMarks = part === 'no marks'
        w.__fpNoHeld = part === 'no hands'
        w.__fpNoRain = part === 'no rain'
        w.__fpAllLamps = part === 'all lamps'
        const hud = document.querySelector<HTMLElement>('.fp-hud')
        if (hud) hud.style.display = part === 'no HUD' ? 'none' : ''
        for (const c of document.querySelectorAll<HTMLCanvasElement>('canvas')) if (c.style.imageRendering === 'pixelated') c.style.visibility = part === 'no canvas' ? 'hidden' : ''
        // A second to settle the switch (a shader compiled for it).
        await new Promise((r) => setTimeout(r, 1000))
      }, part)
      const before = spent()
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
      const after = spent()
      const per = got.get(part)!
      let all = 0
      for (const [k, t] of after) {
        const ms = ((t - (before.get(k) ?? 0)) * 1000) / frames
        all += ms
        per.set(k, [...(per.get(k) ?? []), ms])
      }
      per.set('all', [...(per.get('all') ?? []), all])
      per.set('fps', [...(per.get('fps') ?? []), frames / seconds])
    }
  }
  const median = (xs: readonly number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!
  const whole = median(got.get(PARTS[0]!)!.get('all')!)
  for (const part of PARTS) {
    const per = got.get(part)!
    const all = median(per.get('all')!)
    const by = [...per].filter(([k]) => k !== 'all' && k !== 'fps').map(([k, xs]) => `${k} ${median(xs).toFixed(1)}`).join(', ')
    console.log(`${park}\t${part}\t${all.toFixed(1)} cpu ms a frame\t${part === PARTS[0] ? '' : `saves ${(whole - all).toFixed(1)}`}\t(${by}; rounds ${per.get('all')!.map((x) => x.toFixed(1)).join(' ')}; fps ${median(per.get('fps')!).toFixed(1)})`)
  }
  await page.close()
}
await browser.close()
server.close()
