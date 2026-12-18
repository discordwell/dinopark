// Usage: node tools/look/route-frames.ts <state> <out dir> [--every metres] [--legs 0,1,2] [--size 960x540]
// Round eight's "no black field": a frame every 20 m (or --every) along the man's route of a saved breach
// state (.audit/look-states): the line the map draws (manRoute, each leg by routeLeg) from the door to
// the strongpoint, the eye at 1.65 m facing along it, over the state as saved (its relays, lamps and
// animals). For each frame it prints, in the top three quarters of the frame (the hands hang below) and
// leaving signal red aside, how many pixels are lit (70 of 255 or more) and how many stand off their
// row's middle grey by more than 14 levels (a shape against the ground, the mist or the sky), in
// 960x540 pixels: a frame low on both shows nothing but ground and red dashes, which the eye then
// checks on the frames themselves.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { GameState } from '../../src/contract/game.ts'
import type { SiteCell } from '../../src/contract/ids.ts'
import { cellX, cellY } from '../../src/core/ids.ts'
import { manRoute, routeLeg } from '../../src/core/view/firstPersonView.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const [file, outDir] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!file || !outDir) throw new Error('usage: node tools/look/route-frames.ts <state> <out dir> [--every metres] [--legs 0,1,2]')
const every = Number(flag('--every') ?? 20)
const legs = flag('--legs')?.split(',').map(Number) ?? null
const game = JSON.parse(await readFile(join(root, '.audit', 'look-states', file), 'utf8')) as GameState
if (game.act !== 'breach') throw new Error(`${file} is not a breach state`)
const { level, park } = game
const m = level.cellWorldMetres
const centre = (c: SiteCell) => ({ x: (cellX(c) + 0.5) * m, z: (cellY(c) + 0.5) * m })

// The line as the map draws it, leg by leg, in world metres.
const stops = manRoute(level)
const eyes: { leg: number; x: number; z: number; yaw: number }[] = []
let from = level.door
stops.forEach((stop, leg) => {
  const line = routeLeg(level, park, from, stop.cell).map(centre)
  from = stop.cell
  if (legs && !legs.includes(leg)) return
  let carry = 0
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!]
    const length = Math.hypot(b.x - a.x, b.z - a.z)
    const yaw = Math.atan2(-(b.x - a.x), -(b.z - a.z))
    for (let d = carry; d < length; d += every) eyes.push({ leg, x: a.x + ((b.x - a.x) * d) / length, z: a.z + ((b.z - a.z) * d) / length, yaw })
    carry = (carry - length) % every
    if (carry < 0) carry += every
  }
})

const out = join(root, outDir)
await mkdir(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  // The map down: the walk is looked at, not the paper.
  // Round nine: and not knocked into the frame by a warning (R81), which hung it in the top three quarters counted here.
  const { knocked: _, ...held } = game.breach.map ?? { raisedSeconds: 0, circle: null, notes: [] }
  const down = game.breach.map ? { ...game.breach, map: { ...held, raisedSeconds: 0, circle: null } } : game.breach
  await writeFile(join(served, 'route.json'), JSON.stringify({ ...game, breach: down }))
  const size = flag('--size')?.split('x').map(Number)
  if (size) await page.setViewportSize({ width: size[0]!, height: size[1]! })
  await page.goto(url('index.html?headless=1&seed=1&state=look-states/route.json'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  let empty = 0
  let dark = 0
  for (const [i, eye] of eyes.entries()) {
    // Lit pixels that are not the night's red, above the hands, read back from the frame as drawn.
    const lit = await page.evaluate((e) => {
      ;(window as unknown as { __fpEye?: unknown }).__fpEye = { x: e.x, z: e.z, y: 1.65, yaw: e.yaw, pitch: 0.02 }
      window.__dino!.step(0)
      const c = document.querySelector<HTMLCanvasElement>('body > canvas')!
      const gl = c.getContext('webgl2')!
      const [width, height] = [gl.drawingBufferWidth, gl.drawingBufferHeight]
      const data = new Uint8Array(width * height * 4)
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data)
      let n = 0
      let shape = 0
      // Rows from the bottom: the top three quarters are the rows above a quarter of the height.
      for (let y = Math.floor(height * 0.25); y < height; y++) {
        const row: number[] = []
        for (let x = 0; x < width; x++) {
          const p = (y * width + x) * 4
          const [r, g, b] = [data[p]!, data[p + 1]!, data[p + 2]!]
          const red = r > 2 * g && r > 2 * b
          if (!red && Math.max(r, g, b) >= 70) n++
          row.push(red ? -1 : Math.max(r, g, b))
        }
        // A shape: a pixel that stands off its row's middle grey (ground, mist or sky) by more than 14 levels, red aside.
        const grey = row.filter((v) => v >= 0).sort((a, b) => a - b)
        const mid = grey[grey.length >> 1] ?? 0
        for (const v of row) if (v >= 0 && Math.abs(v - mid) > 14) shape++
      }
      const k = (960 * 540) / (width * height)
      return { lit: n * k, shape: shape * k }
    }, eye)
    const name = `${String(i).padStart(3, '0')}-leg${eye.leg}.png`
    await page.screenshot({ path: join(out, name) })
    const blank = lit.lit < 40 && lit.shape < 2000
    // Round nine: mist's banded edge alone passes the shape count, so a frame with nothing lit the size of a lamp counts dark too.
    const unlit = lit.lit < 200
    if (blank) empty++
    if (unlit) dark++
    console.log(`${name}  ${eye.x.toFixed(0)},${eye.z.toFixed(0)}  yaw ${((eye.yaw * 180) / Math.PI).toFixed(0)}  lit ${lit.lit.toFixed(0)}  shape ${lit.shape.toFixed(0)}${blank ? '  EMPTY?' : unlit ? '  DARK' : ''}`)
  }
  console.log(`${eyes.length} frames, ${empty} with under 40 lit pixels and under 2000 shape pixels that are not red (nothing but ground and red dashes), ${dark} with under 200 lit pixels`)
})
