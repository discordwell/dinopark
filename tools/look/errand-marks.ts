// Usage: node tools/look/errand-marks.ts <out dir> [--parks compact,exposed,sprawling] [--save]
// Round eleven (R126 (a), one lead): how many marks the night draws at the door and at each errand, from the built
// game. Each reference park is cut to the night at the door as the test page cuts it, the map taken (outside.ts),
// and the man walked in the rules to each stop of the line the map draws (manRoute) as the scripted player walks
// (towardCell, the rules' nav): at each relay he holds use until it is on, at a station he walks in. Frames at 960x540, the map down:
//   door        at the door, facing the line's first bend;
//   <n>-near    20 m short of stop n, facing it;
//   <n>-done    the tick stop n is done (its relay on, or inside the station), facing the next stop.
// Each frame prints the marks the frame drew by kind (window.__fpMarks, src/game/scene/marks.ts `counted`), and
// their sum; 'chevron' is the lead's. Occlusion is not counted: a mark behind a wall that the print hides counts.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { SiteCell } from '../../src/contract/ids.ts'
import { towardCell } from '../../src/core/scripted/breachBot.ts'
import { advanceGame } from '../../src/core/game.ts'
import { cellX, cellY } from '../../src/core/ids.ts'
import { manRoute, routeLeg } from '../../src/core/view/firstPersonView.ts'
import { SET } from '../../src/core/view/opening.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { execFileSync } from 'node:child_process'
import { driveBuild, root } from '../drive.ts'
import { outside } from './outside.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const outDir = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outDir) throw new Error('usage: node tools/look/errand-marks.ts <out dir> [--parks compact,exposed,sprawling]')
const parks = flag('--parks')?.split(',') ?? ['compact', 'exposed', 'sprawling']
/** A stop is photographed from this far. */
const NEAR_METRES = 20
const LIMIT_TICKS = 20 * 60 * 20

interface Shot { readonly name: string; readonly state: BreachAct; readonly yaw: number }

const yawTo = (from: { x: number; z: number }, to: { x: number; z: number }) => Math.atan2(-(to.x - from.x), -(to.z - from.z))

function shotsOf(start: BreachAct): Shot[] {
  const { level, park } = start
  const m = level.cellWorldMetres
  const centre = (c: SiteCell) => ({ x: (cellX(c) + 0.5) * m, z: (cellY(c) + 0.5) * m })
  const route = manRoute(level)
  const shots: Shot[] = []
  let state: GameState = start
  const step = (input: FirstPersonInput) => {
    const next = advanceGame(state, { act: 'breach', input })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    state = next.state
  }
  // Put the map down: it is up in the hands for SET.mapRaisedSeconds after it is picked up.
  for (let t = 0; t < (SET.mapRaisedSeconds + 0.5) * TICK_HZ; t++) step(IDLE_INPUT)
  let from = level.door
  let ticks = 0
  for (const [n, stop] of route.entries()) {
    if (state.act !== 'breach') break
    const relay = stop.kind === 'relay' ? level.relays.find((r) => r.cell === stop.cell) : undefined
    // The relay's box is not its cell's centre.
    const target = relay ? relay.box : centre(stop.cell)
    if (n === 0) {
      const line = routeLeg(level, park, from, stop.cell).map(centre)
      shots.push({ name: 'door', state: state as BreachAct, yaw: yawTo(state.breach.player.at, line[Math.min(1, line.length - 1)]!) })
    }
    let near = false
    const done = () => {
      const b = (state as BreachAct).breach
      return relay ? b.relaysOn[relay.id] === true : stop.kind === 'goal' ? b.phase !== 'crossing' : b.player.inside === stop.cell
    }
    while (state.act === 'breach' && !done() && ticks++ < LIMIT_TICKS) {
      const { at } = state.breach.player
      if (!near && Math.hypot(target.x - at.x, target.z - at.z) <= NEAR_METRES) {
        near = true
        shots.push({ name: `${n + 1}-${stop.kind}-near`, state, yaw: yawTo(at, target) })
      }
      // The scripted player's walk (the rules' nav) and its hold at a relay's box.
      step(towardCell(state, stop.cell, relay ? 'relay' : stop.kind === 'station' ? 'station' : 'cell', 0.7))
    }
    if (state.act !== 'breach' || !done()) {
      const p = state.act === 'breach' ? state.breach.player : null
      console.log(`stop ${n + 1} (${stop.kind}) not reached in the rules (at ${p?.at.x.toFixed(1)},${p?.at.z.toFixed(1)} inside ${p?.inside}, the stop ${target.x},${target.z}); the shots end here`)
      break
    }
    const next = route[n + 1]
    const nextAt = next ? (next.kind === 'relay' ? level.relays.find((r) => r.cell === next.cell)!.box : centre(next.cell)) : null
    if (nextAt) shots.push({ name: `${n + 1}-${stop.kind}-done`, state, yaw: yawTo(state.breach.player.at, nextAt) })
    from = stop.cell
  }
  return shots
}

/**
 * The marks as the eye finds them: the frame against the same frame drawn without marks, the pixels that
 * differ grown by MERGE_PIXELS so one mark's strokes join, counted as blobs of at least MIN_PIXELS (a mark the
 * scene hides behind a wall is no blob).
 */
const MERGE_PIXELS = 4
const MIN_PIXELS = 4
function seen(file: string, bare: string): number {
  const text = execFileSync('convert', [file, bare, '-compose', 'difference', '-composite', '-colorspace', 'Gray', '-threshold', '6%', '-morphology', 'Dilate', `Square:${MERGE_PIXELS}`,
    '-define', 'connected-components:verbose=true', '-define', `connected-components:area-threshold=${MIN_PIXELS}`, '-connected-components', '8', 'null:'], { encoding: 'utf8' })
  // One row per blob after the header; the white ones are marks, the black one is the rest of the frame.
  return text.split('\n').filter((l) => /srgb\(255,255,255\)|gray\(255\)/.test(l)).length
}

const out = join(root, outDir)
await mkdir(out, { recursive: true })
const states = new Map<string, BreachAct>()
for (const name of parks) states.set(name, await outside(name))
const totals: string[] = []
await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const [name, act] of states) {
    for (const shot of shotsOf(act)) {
      await writeFile(join(served, `marks-${name}.json`), JSON.stringify(shot.state))
      // --save: each shot's state for tools/look/walk.ts to go on from.
      if (args.includes('--save')) await writeFile(join(root, '.audit', 'look-states', `marks-${name}-${shot.name}.json`), JSON.stringify(shot.state))
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/marks-${name}.json`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      const { at, pitch } = shot.state.breach.player
      const draw = (bare: boolean) =>
        page.evaluate(([e, bare]) => {
          const w = window as unknown as { __fpEye?: unknown; __fpNoMarks?: boolean; __fpMarks: () => Record<string, number> }
          w.__fpEye = e
          w.__fpNoMarks = bare
          window.__dino!.step(0)
          return w.__fpMarks()
        }, [{ x: at.x, z: at.z, y: 1.65, yaw: shot.yaw, pitch }, bare] as const)
      const file = join(out, `${name}-${shot.name}.png`)
      const bare = join(out, `.bare.png`)
      await draw(true)
      await page.screenshot({ path: bare })
      const marks = await draw(false)
      await page.screenshot({ path: file })
      const sum = Object.values(marks).reduce((a, b) => a + b, 0)
      const line = `${name}-${shot.name}.png  seen ${seen(file, bare)}  drawn ${sum}  ${Object.entries(marks).sort().map(([k, v]) => `${k} ${v}`).join(', ')}`
      totals.push(line)
      console.log(line)
    }
  }
})
await writeFile(join(out, 'marks.txt'), totals.join('\n') + '\n')
