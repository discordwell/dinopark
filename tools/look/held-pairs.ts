// Usage: node tools/look/held-pairs.ts <before dist> <after dist> <out dir> [--parks compact,exposed,sprawling]
// Look round twenty-four, step 3 (HELD_LIGHT): the same frames from two builds, to say whether a person could tell the held
// pieces lit by every lamp from them lit by the nearest few. Each test park at its door with the map taken and put down
// (as job-light-frames.ts), and under the nearest lit lamp of the way (window.__fpEye at its foot, a metre off, facing
// the next job), at 960x540 on the headless clock, without the rain (window.__fpNoRain), which falls by chance. Prints per frame the pixels that differ at all, those that differ by
// more than 8 of 255 in a channel (two of the print's 31 levels), and the largest difference; saves before | after side
// by side with their difference four times over as <park>-<spot>.png.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceGame } from '../../src/core/game.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { SET } from '../../src/core/view/opening.ts'
import { outside } from './outside.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const [beforeArg, afterArg, outArg] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!beforeArg || !afterArg || !outArg) throw new Error('usage: node tools/look/held-pairs.ts <before dist> <after dist> <out dir>')
const parks = flag('--parks', 'compact,exposed,sprawling').split(',')
const out = resolve(outArg)
await mkdir(out, { recursive: true })

interface Eye { x: number; z: number; y: number; yaw: number; pitch: number }
const shots: { park: string; act: BreachAct; spots: { name: string; eye: Eye | null }[] }[] = []
for (const park of parks) {
  let act = await outside(park)
  for (let t = 0; t < (SET.mapRaisedSeconds + 0.5) * TICK_HZ; t++) {
    const next = advanceGame(act, { act: 'breach', input: IDLE_INPUT })
    if (!next.ok || next.state.act !== 'breach') throw new Error(`${park}: the night ended putting the map down`)
    act = next.state
  }
  const view = breachView(act, [])
  const at = act.breach.player.at
  const lamp = view.lamps.filter((l) => l.on && l.way).sort((a, b) => Math.hypot(a.at.x - at.x, a.at.z - at.z) - Math.hypot(b.at.x - at.x, b.at.z - at.z))[0]
  const job = view.jobLights?.find((l) => l.state === 'next')?.at ?? at
  const spots: { name: string; eye: Eye | null }[] = [{ name: 'door', eye: null }]
  if (lamp) {
    const foot = { x: lamp.at.x + 1, z: lamp.at.z }
    spots.push({ name: 'lamp', eye: { ...foot, y: 1.65, yaw: Math.atan2(-(job.x - foot.x), -(job.z - foot.z)), pitch: 0 } })
  }
  shots.push({ park, act, spots })
}

const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' }
function serve(dist: string) {
  const server = createServer((req, res) => {
    const path = decodeURIComponent((req.url ?? '/').split('?')[0]!)
    let file = join(dist, path)
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (!existsSync(file)) file = join(dist, 'index.html')
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' })
    createReadStream(file).pipe(res)
  })
  return new Promise<{ port: number; close: () => void }>((done) => server.listen(0, '127.0.0.1', () => done({ port: (server.address() as { port: number }).port, close: () => server.close() })))
}

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
page.setDefaultTimeout(600_000)
const frames: Record<string, Buffer> = {}
for (const [label, dist] of [['before', resolve(beforeArg)], ['after', resolve(afterArg)]] as const) {
  await mkdir(join(dist, 'look-states'), { recursive: true })
  for (const s of shots) await writeFile(join(dist, 'look-states', `held-${s.park}.json`), JSON.stringify(s.act))
  const server = await serve(dist)
  for (const s of shots) {
    await page.goto(`http://127.0.0.1:${server.port}/index.html?headless=1&seed=1&state=look-states/held-${s.park}.json`)
    await page.waitForFunction(() => (window as unknown as { __dino?: { ready?: boolean } }).__dino?.ready === true, undefined, { timeout: 0 })
    for (const spot of s.spots) {
      await page.evaluate((e) => {
        const w = window as unknown as { __fpEye?: unknown; __fpNoRain?: boolean; __dino: { step(s: number): void } }
        // The rain falls by chance; both builds without it, so what differs is the light.
        w.__fpNoRain = true
        if (e) w.__fpEye = e
        else delete w.__fpEye
        w.__dino.step(0.1)
      }, spot.eye)
      frames[`${label}:${s.park}-${spot.name}`] = await page.screenshot()
    }
  }
  server.close()
}
for (const s of shots)
  for (const spot of s.spots) {
    const name = `${s.park}-${spot.name}`
    const [a, b] = [frames[`before:${name}`]!, frames[`after:${name}`]!]
    const result = await page.evaluate(async ({ a, b }) => {
      const load = async (data: string) => {
        const image = new Image()
        image.src = data
        await image.decode()
        return image
      }
      const [ia, ib] = [await load(a), await load(b)]
      const canvas = new OffscreenCanvas(ia.width * 3 + 16, ia.height)
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(ia, 0, 0)
      ctx.drawImage(ib, ia.width + 8, 0)
      const pa = ctx.getImageData(0, 0, ia.width, ia.height).data
      const pb = ctx.getImageData(ia.width + 8, 0, ib.width, ib.height).data
      let any = 0
      let big = 0
      let most = 0
      const diff = new ImageData(ia.width, ia.height)
      const box = { left: Infinity, top: Infinity, right: -1, bottom: -1 }
      for (let i = 0; i < pa.length; i += 4) {
        const d = Math.max(Math.abs(pa[i]! - pb[i]!), Math.abs(pa[i + 1]! - pb[i + 1]!), Math.abs(pa[i + 2]! - pb[i + 2]!))
        if (d > 0) any++
        if (d > 8) {
          big++
          const [x, y] = [(i / 4) % ia.width, Math.floor(i / 4 / ia.width)]
          box.left = Math.min(box.left, x)
          box.right = Math.max(box.right, x)
          box.top = Math.min(box.top, y)
          box.bottom = Math.max(box.bottom, y)
        }
        most = Math.max(most, d)
        diff.data.set([Math.min(255, d * 4), Math.min(255, d * 4), Math.min(255, d * 4), 255], i)
      }
      // The third panel: the difference, four times over.
      ctx.putImageData(diff, ia.width * 2 + 16, 0)
      const blob = await canvas.convertToBlob({ type: 'image/png' })
      const bytes = new Uint8Array(await blob.arrayBuffer())
      let bin = ''
      for (const x of bytes) bin += String.fromCharCode(x)
      return { any, big, most, box, total: pa.length / 4, png: btoa(bin) }
    }, { a: `data:image/png;base64,${a.toString('base64')}`, b: `data:image/png;base64,${b.toString('base64')}` })
    await writeFile(join(out, `${name}.png`), Buffer.from(result.png, 'base64'))
    console.log(`${name}: differ ${result.any} px (${((100 * result.any) / result.total).toFixed(2)}%), by more than 8/255 ${result.big} px (${((100 * result.big) / result.total).toFixed(2)}%), most ${result.most}/255${result.big > 0 ? `, within x ${result.box.left}-${result.box.right}, y ${result.box.top}-${result.box.bottom}` : ''}`)
  }
await browser.close()
