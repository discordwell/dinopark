// Usage: node tools/look/door-minute.ts <out dir> [--parks compact,sprawling,exposed,<state>.json] [--every seconds] [--map]
// Round nine's first minute outside the door, on the test door's reference parks (built as the test page builds them at load):
// each park cut to the night as the test page cuts it (cutAt, atTheDoor) and the map taken. Then frames
// from the built game at 960x540: at the door, the eye turned (window.__fpEye) to the eight compass
// points; and the man walked in the rules along the line the map draws (manRoute, routeLeg), forward
// at the walk's pace, turning at each bend, the map down, every --every seconds (default 2) up to 60,
// each frame his own eye over the state as walked (animals, marks and the map's ink as they are then).
//
// Each frame prints two numbers. Near-black: Astra's measure (docs/art/looks/brochure/night-light/review.md),
// the share of the frame under 35 of 255 after a 3x3 mean at 320x180, the frame's print size. Lit: pixels
// of 70 or more that are not the night's signal red, in the top 60 percent of the 960x540 frame (above the
// hands, the held map and the eye's own pool on the ground at your feet). The first walk frame with at least
// LIT_SEEN lit pixels is the tool's guess at "something lit is on screen"; the eye then checks it is
// nameable on the frames themselves.
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { SiteCell } from '../../src/contract/ids.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { cellX, cellY } from '../../src/core/ids.ts'
import { isReferencePark } from '../../src/core/testing/referenceParks.ts'
import { buildReferencePark } from '../test-door/parks.ts'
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
/** A bend of the line counts as reached this near. */
const BEND_METRES = 2

/** The night as the test page opens it at `?park=<name>&attack=door`, with the map then taken. */
async function outside(name: string): Promise<BreachAct> {
  // A name ending .json is a night already at the door, saved in .audit/look-states (a park cut early, say).
  const at = async (): Promise<BreachAct> => {
    if (name.endsWith('.json')) return JSON.parse(await readFile(join(root, '.audit', 'look-states', name), 'utf8')) as BreachAct
    if (!isReferencePark(name)) throw new Error(`${name}: not a reference park`)
    return atTheDoor(cutAt(buildReferencePark(name)).act)
  }
  let state: GameState = await at()
  for (let i = 0; state.act === 'breach' && state.breach.opening !== null; i++) {
    if (i > 600) throw new Error(`${name}: the map was not taken`)
    const next = advanceGame(state, { act: 'breach', input: nextOpeningInput(state) })
    if (!next.ok) throw new Error(`${name}: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  if (state.act !== 'breach') throw new Error(`${name}: the night ended at the door`)
  return state
}

interface Shot { readonly name: string; readonly state: BreachAct; readonly yaw: number | null; readonly seconds: number | null }

/** The door's eight looks, then the man walked along the map's line, a state every `every` seconds. */
function shotsOf(start: BreachAct): Shot[] {
  const { level, park } = start
  const m = level.cellWorldMetres
  const centre = (c: SiteCell) => ({ x: (cellX(c) + 0.5) * m, z: (cellY(c) + 0.5) * m })
  // Yaw 0 looks to -Z, the map's north; a compass heading h (clockwise) is yaw -h.
  const shots: Shot[] = COMPASS.map((c, i) => ({ name: `door-${c}`, state: start, yaw: (-i * Math.PI) / 4, seconds: null }))
  // The whole line, leg after leg, as the map draws it.
  const line: { x: number; z: number }[] = []
  let from = level.door
  for (const stop of manRoute(level)) {
    line.push(...routeLeg(level, park, from, stop.cell).map(centre))
    from = stop.cell
  }
  let state: GameState = start
  let bend = 0
  const ticks = 60 * TICK_HZ
  for (let t = 0; t <= ticks && state.act === 'breach'; t++) {
    if (t % Math.round(every * TICK_HZ) === 0) shots.push({ name: `walk-${String(t / TICK_HZ).padStart(2, '0')}s`, state, yaw: null, seconds: t / TICK_HZ })
    const { at, yaw } = state.breach.player
    while (bend < line.length - 1 && Math.hypot(line[bend]!.x - at.x, line[bend]!.z - at.z) < BEND_METRES) bend++
    const to = line[bend]
    if (!to) break
    const want = Math.atan2(-(to.x - at.x), -(to.z - at.z))
    const turn = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw))
    const next = advanceGame(state, { act: 'breach', input: { ...IDLE_INPUT, moveZ: Math.abs(turn) < 0.6 ? 1 : 0, yawDelta: turn } })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    state = next.state
  }
  return shots
}

/** Astra's near-black: the share under 35/255 of the 3x3 mean of the frame at 320x180, in grey. */
function nearBlack(file: string): number {
  const grey = execFileSync('convert', [file, '-filter', 'Box', '-resize', '320x180!', '-colorspace', 'Gray', '-statistic', 'Mean', '3x3', '-depth', '8', 'gray:-'])
  let n = 0
  for (const v of grey) if (v < 35) n++
  return n / grey.length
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
    const rows: { shot: Shot; near: number; lit: number }[] = []
    let loaded: BreachAct | null = null
    for (const shot of shotsOf(act)) {
      if (shot.state !== loaded) {
        await writeFile(join(served, `door-${name}.json`), JSON.stringify(shot.state))
        await page.goto(url(`index.html?headless=1&seed=1&state=look-states/door-${name}.json`))
        await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
        loaded = shot.state
      }
      const { at, pitch } = shot.state.breach.player
      const eye = shot.yaw === null ? null : { x: at.x, z: at.z, y: 1.65, yaw: shot.yaw, pitch }
      const lit = await page.evaluate((e) => {
        ;(window as unknown as { __fpEye?: unknown }).__fpEye = e ?? undefined
        window.__dino!.step(0)
        const gl = document.querySelector<HTMLCanvasElement>('body > canvas')!.getContext('webgl2')!
        const [width, height] = [gl.drawingBufferWidth, gl.drawingBufferHeight]
        const data = new Uint8Array(width * height * 4)
        gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data)
        let n = 0
        // Rows from the bottom: the top 60 percent, above the hands, the held map and the eye's own pool.
        for (let y = Math.floor(height * 0.4); y < height; y++)
          for (let x = 0; x < width; x++) {
            const p = (y * width + x) * 4
            const [r, g, b] = [data[p]!, data[p + 1]!, data[p + 2]!]
            if (!(r > 2 * g && r > 2 * b) && Math.max(r, g, b) >= 70) n++
          }
        return (n * 960 * 540) / (width * height)
      }, eye)
      const file = join(out, `${name.replace(/\.json$/, '')}-${shot.name}.png`)
      await page.screenshot({ path: file })
      const near = nearBlack(file)
      rows.push({ shot, near, lit })
      const yaw = shot.yaw ?? shot.state.breach.player.yaw
      console.log(`${name}-${shot.name}.png  ${at.x.toFixed(0)},${at.z.toFixed(0)}  yaw ${((yaw * 180) / Math.PI).toFixed(0)}  near-black ${(near * 100).toFixed(1)}%  lit ${lit.toFixed(0)}${(shot.state.breach.map?.raisedSeconds ?? 0) > 0 ? '  (map up)' : ''}`)
    }
    const mean = (r: typeof rows) => (r.length === 0 ? 0 : (100 * r.reduce((a, b) => a + b.near, 0)) / r.length)
    const door = rows.filter((r) => r.shot.seconds === null)
    const walk = rows.filter((r) => r.shot.seconds !== null)
    // The map raised in the hands is daylight paper, not the night lit.
    const seen = walk.find((r) => r.lit >= LIT_SEEN && (r.shot.state.breach.map?.raisedSeconds ?? 0) === 0)
    const line = `${name}: door eight ways near-black ${mean(door).toFixed(1)}% (lit in ${door.filter((r) => r.lit >= LIT_SEEN).length} of 8); walk near-black ${mean(walk).toFixed(1)}% over ${walk.length} frames; first walk frame with ${LIT_SEEN}+ lit pixels at ${seen ? `${seen.shot.seconds} s` : 'none in 60 s'}`
    summary.push(line)
    // `--map`: the map held up at the door and at 20 s on, 4.2 s (its circle open on you).
    if (args.includes('--map'))
      for (const shot of shotsOf(act).filter((s) => s.seconds === 0 || s.seconds === 20)) {
        await writeFile(join(served, `door-${name}.json`), JSON.stringify(shot.state))
        await page.goto(url(`index.html?headless=1&seed=1&state=look-states/door-${name}.json`))
        await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
        await page.keyboard.down('KeyM')
        await page.evaluate(() => window.__dino!.step(4.2))
        await page.screenshot({ path: join(out, `${name.replace(/\.json$/, '')}-map-${shot.name}.png`) })
        await page.keyboard.up('KeyM')
      }
  }
})
for (const line of summary) console.log(line)
