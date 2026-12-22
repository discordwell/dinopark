/**
 * Stills of the night from chosen places, for looking at a world's ground (home/world-enclosure, 2026-12-22):
 *
 *   node tools/world-shots.ts <outDir> [--world enclosure] [--no-build] name:x,z:tx,tz[:crouch][:s=20] ...
 *
 * One night at the test door's address, out of the tunnel with the pistol in hand; each still stands the eye at x,z looking
 * at tx,tz (crouched, at the crouched eye), after `s` seconds of the night have gone by with the player at the post, so the
 * pairs are where their rounds have them. The eye is a look tool's (window.__fpEye): nothing in the night knows of it.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, root } from './drive.ts'
import { nightOf } from '../src/core/frontback/night.ts'
import { referencePark } from '../src/core/testing/referenceParks.ts'
import { atTheDoor } from '../src/core/testing/cut.ts'
import { withWay } from '../src/core/breach/mapNight.ts'
import { withRoom } from '../src/core/breach/room.ts'
import { withWorld } from '../src/core/breach/world.ts'
import { advanceGame } from '../src/core/game.ts'
import { nextOpeningInput } from '../src/core/scripted/breachBot.ts'
import { PLAYER } from '../src/core/data/breach.ts'
import { WORLD_WALK } from '../src/core/data/enclosure.ts'
import { IDLE_INPUT } from '../src/contract/breach.ts'
import type { GameState } from '../src/contract/game.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import type { WorldKind } from '../src/contract/world.ts'

const args = process.argv.slice(2)
const opt = (name: string): string | undefined => (args.includes(name) ? args.splice(args.indexOf(name), 2)[1] : undefined)
const world = opt('--world') ?? 'enclosure'
if (args.includes('--no-build')) process.env.DRIVE_NO_BUILD = String(args.splice(args.indexOf('--no-build'), 1).length)
const [outArg, ...views] = args
if (outArg === undefined) throw new Error('usage: node tools/world-shots.ts <outDir> name:x,z:tx,tz[:crouch][:s=20] ...')

const found = referencePark('compact')
let state: GameState = withWorld(withRoom(withWay(atTheDoor(nightOf(found.park, found.seed as never).act), 'map')), world === 'none' ? undefined : (world as WorldKind))
for (let i = 0; state.act === 'breach' && state.breach.opening !== null; i++) {
  if (i > 3000) throw new Error('the opening did not end')
  const next = advanceGame(state, { act: 'breach', input: nextOpeningInput(state) })
  if (!next.ok) throw new Error(JSON.stringify(next.refusal))
  state = next.state
}

// The map raised once and lowered, as a first minute has it: no line of the lesson stands over the pictures.
for (let i = 0; i < 6 * TICK_HZ && state.act === 'breach'; i++) {
  const next = advanceGame(state, { act: 'breach', input: { ...IDLE_INPUT, map: i < 3 * TICK_HZ } })
  if (!next.ok) throw new Error(JSON.stringify(next.refusal))
  state = next.state
}

await driveBuild(3000, async (page, url) => {
  const out = join(process.cwd(), outArg)
  await mkdir(out, { recursive: true })
  await mkdir(join(root, 'dist', 'look-states'), { recursive: true })
  await writeFile(join(root, 'dist', 'look-states', 'world.json'), JSON.stringify(state))
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(url('index.html?headless=1&state=look-states/world.json'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 300_000 })
  let gone = 0
  for (const v of views) {
    const [name, at, look, ...more] = v.split(':')
    const [x, z] = at!.split(',').map(Number) as [number, number]
    const [tx, tz] = look!.split(',').map(Number) as [number, number]
    const until = Number(more.find((m) => m.startsWith('s='))?.slice(2) ?? 0)
    const y = more.includes('crouch') ? WORLD_WALK.crouchedEye : PLAYER.eyeHeight
    const yaw = Math.atan2(-(tx - x), -(tz - z))
    await page.evaluate(({ eye, wait }) => {
      const w = window as unknown as { __fpEye: unknown; __fpNoHeld: boolean }
      w.__fpEye = eye
      w.__fpNoHeld = true
      window.__dino!.step(Math.max(1 / 30, wait))
    }, { eye: { x, z, y, yaw, pitch: -0.03 }, wait: until - gone })
    gone = Math.max(gone, until)
    await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 85 })
    // What the frame cost: its draws and triangles, and a frame's time on this machine over ten (to set beside the same place on another ground).
    const cost = await page.evaluate(() => {
      const w = window as unknown as { __fpCost?: () => { calls: number; triangles: number } }
      // A pixel read back after each, so the time is until the frame is drawn and not until it is asked for.
      const gl = document.querySelector('canvas')!.getContext('webgl2')!
      const pixel = new Uint8Array(4)
      const from = performance.now()
      for (let i = 0; i < 10; i++) {
        window.__dino!.step(1 / 30)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      }
      return { ...(w.__fpCost?.() ?? { calls: -1, triangles: -1 }), ms: (performance.now() - from) / 10 }
    })
    gone += 10 / 30
    console.log(`${name}: ${cost.calls} draws, ${cost.triangles} triangles, ${cost.ms.toFixed(0)} ms a frame here`)
  }
})
