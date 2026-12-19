// Usage: node tools/look/job-light-frames.ts <out dir> [--parks compact,exposed,sprawling] [--metres 150] [--save all|facing]
// Look round twenty-four, step 1 (R157 (1): a light over each job, the next pulsing): from the built game at each test
// park's door with the map taken (outside.ts), and from a walk lamp's foot about --metres from the next job, turns the
// eye (window.__fpEye; the rules' player stays at the door) through 36 headings, 10 degrees apart, level, and for each
// frame (960x540) says whether the next job's light is in the frame (its middle projected inside it), and whether it is
// seen: in its square, 60 page pixels or more are tealer than the same frame drawn without the jobs' lights
// (window.__fpNoJobLights), so nothing the frame draws stands in front of it (the scenery, the hands or the rifle), and
// its square is clear of the corner's sign and the faces (the HUD's .door and .faces). Prints per park and spot the headings in frame, seen, and seen when facing it (the heading nearest its
// bearing); saves the facing frame (or every frame with --save all).
import * as T from 'three'
import { mkdir, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { JOB_LIGHT, NIGHT_PRINT } from '../../src/core/data/look.ts'
import { driveBuild, root } from '../drive.ts'
import { outside } from './outside.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import { advanceGame } from '../../src/core/game.ts'
import { SET } from '../../src/core/view/opening.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const outArg = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg) throw new Error('usage: node tools/look/job-light-frames.ts <out dir>')
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
const parks = flag('--parks', 'compact,exposed,sprawling').split(',')
const metres = Number(flag('--metres', '150'))
const saveAll = flag('--save', 'facing') === 'all'
const [W, H] = [960, 540]
const EYE_Y = 1.65
await mkdir(out, { recursive: true })

interface Spot { readonly name: string; readonly x: number; readonly z: number }
interface Plan { readonly park: string; readonly file: string; readonly light: { x: number; z: number }; readonly spots: readonly Spot[] }

const plans: Plan[] = []
const served = join(root, 'dist', 'look-states')
const states: [string, BreachAct][] = []
for (const park of parks) {
  // The map down: it is up in the hands for SET.mapRaisedSeconds after it is taken.
  let act = await outside(park)
  for (let t = 0; t < (SET.mapRaisedSeconds + 0.5) * TICK_HZ; t++) {
    const next = advanceGame(act, { act: 'breach', input: IDLE_INPUT })
    if (!next.ok || next.state.act !== 'breach') throw new Error(`${park}: the night ended putting the map down`)
    act = next.state
  }
  const view = breachView(act, [])
  const next = view.jobLights?.find((l) => l.state === 'next')
  if (!next) throw new Error(`${park}: no next job's light`)
  const door = { x: act.breach.player.at.x, z: act.breach.player.at.z }
  // The walk lamp whose foot is nearest `metres` from the job, the nearer the door the better among those within 10 m of it.
  const far = view.lamps
    .map((l) => ({ x: l.at.x, z: l.at.z, d: Math.hypot(l.at.x - next.at.x, l.at.z - next.at.z) }))
    .filter((l) => Math.abs(l.d - metres) <= 10)
    .sort((a, b) => Math.hypot(a.x - door.x, a.z - door.z) - Math.hypot(b.x - door.x, b.z - door.z))[0]
  const spots: Spot[] = [{ name: 'door', ...door }]
  if (far) spots.push({ name: `m${metres}`, x: far.x + 1, z: far.z + 1 })
  else console.log(`${park}: no walk lamp ${metres} m from the next job`)
  const file = `jl-${park}.json`
  states.push([file, act])
  plans.push({ park, file, light: next.at, spots })
  console.log(`${park}: next job's light at ${next.at.x.toFixed(1)},${next.at.z.toFixed(1)}; ${spots.map((s) => `${s.name} ${Math.hypot(s.x - next.at.x, s.z - next.at.z).toFixed(0)} m`).join(', ')}`)
}

const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, W / H, NIGHT_PRINT.near, 1e5)
camera.rotation.order = 'YXZ'
/** Where the light's middle falls on the screen (page pixels, from the top left), or null behind the eye. */
function project(spot: Spot, yaw: number, light: { x: number; z: number }): { x: number; y: number } | null {
  camera.position.set(spot.x, EYE_Y, spot.z)
  camera.rotation.set(0, yaw, 0)
  camera.updateMatrixWorld()
  const p = new T.Vector3(light.x, JOB_LIGHT.height, light.z).project(camera)
  if (p.z > 1) return null
  return { x: ((p.x + 1) / 2) * W, y: ((1 - p.y) / 2) * H }
}

await driveBuild(3600, async (page, url) => {
  await mkdir(served, { recursive: true })
  for (const [file, act] of states) await writeFile(join(served, file), JSON.stringify(act))
  for (const plan of plans) {
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/${plan.file}`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.evaluate(() => window.__dino!.step(0.1))
    for (const spot of plan.spots) {
      const bearing = Math.atan2(-(plan.light.x - spot.x), -(plan.light.z - spot.z))
      const facing = Math.round((((bearing * 180) / Math.PI + 360) % 360) / 10) % 36
      let inFrame = 0
      let seen = 0
      let seenFacing = false
      const rows: string[] = []
      for (let k = 0; k < 36; k++) {
        const yaw = (k * 10 * Math.PI) / 180
        await page.evaluate((e) => {
          ;(window as unknown as { __fpEye?: unknown }).__fpEye = e
          window.__dino!.step(0.05)
        }, { x: spot.x, z: spot.z, y: EYE_Y, yaw, pitch: 0 })
        const at = project(spot, yaw, plan.light)
        const inside = at !== null && at.x >= 0 && at.x < W && at.y >= 0 && at.y < H
        let teal = 0
        let underHud = false
        const png = await page.screenshot()
        if (inside) {
          const half = (JOB_LIGHT.pixels * (H / NIGHT_PRINT.rows)) / 2 + 3
          const box = { left: at.x - half, top: at.y - half, right: at.x + half, bottom: at.y + half }
          underHud = await page.evaluate((b) => [...document.querySelectorAll('.fp-hud .door, .fp-hud .faces')].some((el) => {
            const r = el.getBoundingClientRect()
            return !(el as HTMLElement).hidden && r.width > 0 && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top
          }), box)
          // The same frame without the jobs' lights: the light is what differs, teal-ward, in its square.
          await page.evaluate(() => {
            ;(window as unknown as { __fpNoJobLights?: boolean }).__fpNoJobLights = true
            window.__dino!.step(0)
          })
          const bare = await page.screenshot()
          await page.evaluate(() => {
            delete (window as unknown as { __fpNoJobLights?: boolean }).__fpNoJobLights
            window.__dino!.step(0)
          })
          teal = await page.evaluate(async ({ with_, without, b }) => {
            const read = async (data: string) => {
              const image = new Image()
              image.src = data
              await image.decode()
              const canvas = new OffscreenCanvas(image.width, image.height)
              const ctx = canvas.getContext('2d')!
              ctx.drawImage(image, 0, 0)
              const [x0, y0] = [Math.max(0, Math.floor(b.left)), Math.max(0, Math.floor(b.top))]
              const [x1, y1] = [Math.min(image.width, Math.ceil(b.right)), Math.min(image.height, Math.ceil(b.bottom))]
              return x1 <= x0 || y1 <= y0 ? new Uint8ClampedArray(0) : ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data
            }
            const [a, z] = [await read(with_), await read(without)]
            let n = 0
            for (let i = 0; i < a.length; i += 4) if (a[i + 1]! - z[i + 1]! > 12 && a[i + 2]! - z[i + 2]! > 12) n++
            return n
          }, { with_: `data:image/png;base64,${png.toString('base64')}`, without: `data:image/png;base64,${bare.toString('base64')}`, b: box })
        }
        const shown = inside && teal >= 60 && !underHud
        inFrame += inside ? 1 : 0
        seen += shown ? 1 : 0
        if (k === facing) seenFacing = shown
        rows.push(`${String(k * 10).padStart(3)} ${inside ? 'in' : '--'} teal ${String(teal).padStart(4)}${underHud ? ' under the HUD' : ''}${shown ? ' SEEN' : ''}`)
        if (saveAll || k === facing) await writeFile(join(out, `${plan.park}-${spot.name}-${String(k * 10).padStart(3, '0')}.png`), png)
      }
      await writeFile(join(out, `${plan.park}-${spot.name}.txt`), rows.join('\n') + '\n')
      const d = Math.hypot(plan.light.x - spot.x, plan.light.z - spot.z)
      console.log(`${plan.park} ${spot.name} (${d.toFixed(0)} m): in frame ${inFrame}/36, seen ${seen}/36, facing (${facing * 10} deg) ${seenFacing ? 'seen' : 'NOT seen'}`)
    }
    await page.evaluate(() => {
      delete (window as unknown as { __fpEye?: unknown }).__fpEye
    })
  }
})
