// Usage: node tools/cut-freeze.ts [parks, default compact,sprawling] [runs, default 3] [--profile] [--frame]
// Round sixteen, step 3: the page stands still between the click that is the cut and the night's first frame
// (sound's round five measured 23.9 s on a loaded worker). Opens each reference park's day in the builder (the
// test door's ?park=<name>, its night not yet come), takes the Ice Age's stake from the palette and clicks the
// square that is the cut, as a player does, then reads main.ts's marks: the builder taken off, the night's level
// made (nightOf), the night's app made (createApp), its first step (the screen and its scene), and its first frame
// drawn (two animation frames after). The machine's load is printed beside each run. --profile adds a CPU profile
// of the whole stop (built unminified, so the functions keep their names) and prints the heaviest functions.
// --frame also times one builder frame before the click: drawn and read back (one pixel, so the GPU finishes it),
// and the same with the whole picture taken as a JPEG, as the builder's dispose takes it for the cards (snapshot.ts).
// DRIVE_NO_BUILD=1 serves the dist/ already built.
import { loadavg } from 'node:os'
import { build } from 'vite'
import { act } from '../src/core/frontback/actions.ts'
import { nightAhead } from '../src/core/frontback/iceAge.ts'
import { H, W, cellOf, xOf, yOf } from '../src/core/frontback/park.ts'
import { nextPart } from '../src/core/frontback/iceAge.ts'
import { referencePark, type ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { driveBuild, root } from './drive.ts'

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const profile = process.argv.includes('--profile')
const timeFrame = process.argv.includes('--frame')
const parks = (args[0] ?? 'compact,sprawling').split(',') as ReferenceParkName[]
const runs = Number(args[1] ?? 3)

/** The square whose stake is the cut on the park's day, and the cell a click on its middle takes. */
function cuttingCell(name: ReferenceParkName): { corner: number; cell: number } {
  const day = { ...referencePark(name).park, attack: null }
  const side = nextPart(day)
  if (side === null) throw new Error(`${name}: no part left to stake`)
  for (let corner = 0; corner < W * H; corner++) {
    const out = act(day, { type: 'stake', corner })
    if (out.ok && nightAhead(out.park)) return { corner, cell: cellOf(xOf(corner) + (side >> 1), yOf(corner) + (side >> 1)) }
  }
  throw new Error(`${name}: no stake is the cut`)
}

if (profile && process.env.DRIVE_NO_BUILD !== '1') {
  await build({ root, logLevel: 'warn', build: { minify: false } })
  process.env.DRIVE_NO_BUILD = '1'
}

type Frame = { callFrame: { functionName: string; url: string; lineNumber: number }; id: number; children?: number[]; hitCount?: number }

await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  for (let run = 0; run < runs; run++) {
    for (const name of parks) {
      const { corner, cell } = cuttingCell(name)
      await page.goto(url(`index.html?park=${name}`))
      await page.waitForFunction(() => window.__fb !== undefined, undefined, { timeout: 0, polling: 500 })
      const settle = () => page.evaluate(() => new Promise((done) => { let k = 12; const f = () => (--k <= 0 ? done(0) : requestAnimationFrame(f)); requestAnimationFrame(f) }))
      await settle()
      await page.waitForTimeout(1500)
      await page.click('.fb-pal button[data-action="stake"]')
      await settle()
      const at = await page.evaluate((c) => window.__fb!.screenAt(c), cell)
      const frame = timeFrame && await page.evaluate(async () => {
        const canvas = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0]!
        const gl = canvas.getContext('webgl2')!
        const next = () => new Promise((done) => requestAnimationFrame(done))
        await next()
        let t = performance.now()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const drawn = performance.now() - t
        await next()
        t = performance.now()
        canvas.toDataURL('image/jpeg', 0.75)
        return { drawn: drawn / 1000, picture: (performance.now() - t) / 1000, size: `${canvas.width}x${canvas.height}` }
      })
      const cdp = profile ? await page.context().newCDPSession(page) : null
      if (cdp) {
        await cdp.send('Profiler.enable')
        await cdp.send('Profiler.setSamplingInterval', { interval: 1000 })
        await cdp.send('Profiler.start')
      }
      const load = loadavg()[0]!.toFixed(2)
      const clicked = Date.now()
      if (at) await page.mouse.click(at.x, at.y)
      else await page.evaluate((c) => window.__fb!.act({ type: 'stake', corner: c }), corner)
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0, polling: 100 })
      const drawn = await page.evaluate(() => new Promise<number>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(performance.now())))))
      const wall = (Date.now() - clicked) / 1000
      const marks = await page.evaluate(() => Object.fromEntries(performance.getEntriesByType('mark').map((m) => [m.name, m.startTime])))
      const s = (a: string, b: string | number) => (((typeof b === 'number' ? b : marks[b]!) - marks[a]!) / 1000).toFixed(2)
      console.log(`${name} run ${run + 1} (${at ? 'click' : 'act'}, load ${load}): click to first night frame ${wall.toFixed(2)} s wall; from the mark: builder off ${s('cut', 'cut:builder-gone')}, level ${s('cut:builder-gone', 'cut:level')}, app ${s('cut:level', 'night:app')}, first step ${s('night:app', 'cut:mounted')}, first frame ${s('cut:mounted', drawn)}, all ${s('cut', drawn)} s${frame ? `; before it, one builder frame (${frame.size}) drawn ${frame.drawn.toFixed(2)} s, drawn with its picture ${frame.picture.toFixed(2)} s` : ''}`)
      if (cdp) {
        const { profile: p } = await cdp.send('Profiler.stop') as unknown as { profile: { nodes: Frame[]; samples: number[]; timeDeltas: number[] } }
        const byId = new Map(p.nodes.map((n) => [n.id, n]))
        const selfMs = new Map<number, number>()
        p.samples.forEach((id, i) => selfMs.set(id, (selfMs.get(id) ?? 0) + (p.timeDeltas[i] ?? 0) / 1000))
        const nameOf = (n: Frame) => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber + 1}`
        const self = new Map<string, number>(), total = new Map<string, number>()
        const walk = (id: number, above: ReadonlySet<string>): number => {
          const n = byId.get(id)!
          const key = nameOf(n)
          let t = selfMs.get(id) ?? 0
          self.set(key, (self.get(key) ?? 0) + t)
          const here = new Set(above).add(key)
          for (const c of n.children ?? []) t += walk(c, here)
          if (!above.has(key)) total.set(key, (total.get(key) ?? 0) + t)
          return t
        }
        walk(p.nodes[0]!.id, new Set())
        const top = (m: Map<string, number>, k: number) => [...m].filter(([n]) => !n.startsWith('(')).sort((a, b) => b[1] - a[1]).slice(0, k).map(([n, ms]) => `  ${ms.toFixed(0).padStart(7)} ms  ${n}`).join('\n')
        console.log(` heaviest by total:\n${top(total, 40)}\n heaviest by self:\n${top(self, 25)}`)
        await cdp.detach()
      }
    }
  }
})
