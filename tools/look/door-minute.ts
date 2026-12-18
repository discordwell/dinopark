// Usage: node tools/look/door-minute.ts <out dir> [--parks compact,sprawling,exposed] [--every seconds]
// Round nine's first minute outside the door, on the test door's reference parks (public/test/parks):
// each park cut to the night as the test page cuts it (cutAt, atTheDoor), the map taken, then frames
// from the built game at 960x540 with the eye stood (window.__fpEye) at the door facing the eight
// compass points, and along the line the map draws (manRoute, routeLeg) at the walk's
// pace (PLAYER.walk, 3 m/s) every --every seconds (default 2) up to 60, facing along the line. The man
// stays at the door in the rules: animals, lamps and relays are as they are at the night's first step.
//
// Each frame prints two numbers. Near-black: Astra's measure (docs/art/looks/brochure/night-light/review.md),
// the share of the frame under 35 of 255 after a 3x3 mean at 320x180, the frame's print size, above the
// held map. Lit: pixels
// of 70 or more that are not the night's signal red, in the top 65 percent of the 960x540 frame (the held
// map's daylight postcard fills the rest), as tools/look/route-frames.ts counts them. The first walk frame with at least
// LIT_SEEN lit pixels is the tool's guess at "something lit is on screen"; the eye then checks it is
// nameable on the frames themselves.
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { SiteCell } from '../../src/contract/ids.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { advanceGame } from '../../src/core/game.ts'
import { cellX, cellY } from '../../src/core/ids.ts'
import { decodeSave } from '../../src/core/save.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../../src/core/testing/cut.ts'
import { manRoute, routeLeg } from '../../src/core/view/firstPersonView.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const outDir = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outDir) throw new Error('usage: node tools/look/door-minute.ts <out dir> [--parks compact,sprawling,exposed] [--every seconds]')
const parks = flag('--parks')?.split(',') ?? ['compact', 'sprawling', 'exposed']
const every = Number(flag('--every') ?? 2)
/** Lit pixels (of 960x540) that make a frame worth the eye's look: a lamp's pool, a lit pane, a banner. */
const LIT_SEEN = 400
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const

/** The night as the test page opens it at `?park=<name>&attack=door`, with the map then taken. */
async function outside(name: string): Promise<BreachAct> {
  const save = decodeSave(await readFile(join(root, 'public', 'test', 'parks', `${name}.json`), 'utf8'))
  if (!save.ok) throw new Error(`${name}: ${save.reason}`)
  let state: GameState = atTheDoor(cutAt(save.game).act)
  for (let i = 0; state.act === 'breach' && state.breach.opening !== null; i++) {
    if (i > 600) throw new Error(`${name}: the map was not taken`)
    const next = advanceGame(state, { act: 'breach', input: nextOpeningInput(state) })
    if (!next.ok) throw new Error(`${name}: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  if (state.act !== 'breach') throw new Error(`${name}: the night ended at the door`)
  return state
}

interface Eye { readonly name: string; readonly x: number; readonly z: number; readonly yaw: number; readonly seconds: number | null }

/** The door's eight looks and the first leg's walk, `every` seconds apart. */
function eyesOf(act: BreachAct): Eye[] {
  const { level, park, breach } = act
  const m = level.cellWorldMetres
  const centre = (c: SiteCell) => ({ x: (cellX(c) + 0.5) * m, z: (cellY(c) + 0.5) * m })
  const at = breach.player.at
  // Yaw 0 looks to -Z, the map's north; a compass heading h (clockwise) is yaw -h.
  const eyes: Eye[] = COMPASS.map((c, i) => ({ name: `door-${c}`, x: at.x, z: at.z, yaw: (-i * Math.PI) / 4, seconds: null }))
  // The whole line, leg after leg, as the map draws it.
  const line = [{ x: at.x, z: at.z }]
  let from = level.door
  for (const stop of manRoute(level)) {
    line.push(...routeLeg(level, park, from, stop.cell).map(centre))
    from = stop.cell
  }
  if (line.length < 2) return eyes
  const lengths = line.slice(1).map((b, i) => Math.hypot(b.x - line[i]!.x, b.z - line[i]!.z))
  const total = lengths.reduce((a, b) => a + b, 0)
  /** The point `d` metres along the line, facing the point 6 m on (the way a walker looks ahead). */
  const along = (d: number) => {
    let rest = Math.min(d, total)
    for (const [i, length] of lengths.entries()) {
      if (rest <= length || i === lengths.length - 1) {
        const [a, b] = [line[i]!, line[i + 1]!]
        const f = length === 0 ? 0 : rest / length
        return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f }
      }
      rest -= length
    }
    return line[line.length - 1]!
  }
  for (let s = 0; s <= 60 && s * PLAYER.walk <= total; s += every) {
    const p = along(s * PLAYER.walk)
    const ahead = along(s * PLAYER.walk + 6)
    const yaw = Math.hypot(ahead.x - p.x, ahead.z - p.z) < 0.5 ? eyes.at(-1)!.yaw : Math.atan2(-(ahead.x - p.x), -(ahead.z - p.z))
    eyes.push({ name: `walk-${String(s).padStart(2, '0')}s`, x: p.x, z: p.z, yaw, seconds: s })
  }
  return eyes
}

/**
 * Astra's near-black: the share under 35/255 of the 3x3 mean of the frame at 320x180, in grey, over the
 * rows above the held map (the top 65 percent), so the daylight postcard does not count as the night lit.
 */
function nearBlack(file: string): number {
  const grey = execFileSync('convert', [file, '-filter', 'Box', '-resize', '320x180!', '-colorspace', 'Gray', '-statistic', 'Mean', '3x3', '-depth', '8', 'gray:-'])
  const world = grey.subarray(0, 320 * Math.round(180 * 0.65))
  let n = 0
  for (const v of world) if (v < 35) n++
  return n / world.length
}

const out = join(root, outDir)
await mkdir(out, { recursive: true })
const states = new Map<string, BreachAct>()
for (const name of parks) states.set(name, await outside(name))
const summary: string[] = []
await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const [name, act] of states) {
    await writeFile(join(served, `door-${name}.json`), JSON.stringify(act))
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/door-${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    const rows: { eye: Eye; near: number; lit: number }[] = []
    for (const eye of eyesOf(act)) {
      const lit = await page.evaluate((e) => {
        ;(window as unknown as { __fpEye?: unknown }).__fpEye = { x: e.x, z: e.z, y: 1.65, yaw: e.yaw, pitch: 0.02 }
        window.__dino!.step(0)
        const gl = document.querySelector<HTMLCanvasElement>('body > canvas')!.getContext('webgl2')!
        const [width, height] = [gl.drawingBufferWidth, gl.drawingBufferHeight]
        const data = new Uint8Array(width * height * 4)
        gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data)
        let n = 0
        // Rows from the bottom: above the held map's top edge (a third of the height up), the world alone.
        for (let y = Math.floor(height * 0.35); y < height; y++)
          for (let x = 0; x < width; x++) {
            const p = (y * width + x) * 4
            const [r, g, b] = [data[p]!, data[p + 1]!, data[p + 2]!]
            if (!(r > 2 * g && r > 2 * b) && Math.max(r, g, b) >= 70) n++
          }
        return (n * 960 * 540) / (width * height)
      }, eye)
      const file = join(out, `${name}-${eye.name}.png`)
      await page.screenshot({ path: file })
      const near = nearBlack(file)
      rows.push({ eye, near, lit })
      console.log(`${name}-${eye.name}.png  ${eye.x.toFixed(0)},${eye.z.toFixed(0)}  yaw ${((eye.yaw * 180) / Math.PI).toFixed(0)}  near-black ${(near * 100).toFixed(1)}%  lit ${lit.toFixed(0)}`)
    }
    const mean = (r: typeof rows) => (r.length === 0 ? 0 : (100 * r.reduce((a, b) => a + b.near, 0)) / r.length)
    const door = rows.filter((r) => r.eye.seconds === null)
    const walk = rows.filter((r) => r.eye.seconds !== null)
    const seen = walk.find((r) => r.lit >= LIT_SEEN)
    const line = `${name}: door eight ways near-black ${mean(door).toFixed(1)}% (lit in ${door.filter((r) => r.lit >= LIT_SEEN).length} of 8); walk near-black ${mean(walk).toFixed(1)}% over ${walk.length} frames; first walk frame with ${LIT_SEEN}+ lit pixels at ${seen ? `${seen.eye.seconds} s` : 'none in 60 s'}`
    summary.push(line)
  }
})
for (const line of summary) console.log(line)
