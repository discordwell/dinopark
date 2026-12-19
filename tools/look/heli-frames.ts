// Usage: node tools/look/heli-frames.ts <out dir> <state> [--at 2,6,14,26,30,34,44] [--near 26] [--fps 10]
// Look round twenty-three, step 2 (b): the helicopter flying in from the last pull (src/game/fp/flight.ts). Opens the
// built game at a saved state a moment before the last job is pulled, holds E there until it is pulled, and saves a
// frame at each --at second after the pull from two eyes (window.__fpEye; the rules' player stays at the job): `pull`,
// where the player stands and faces at the pull, three metres back so the job's own box frames less of the sky; and
// `pad`, --near metres from the helicopter's pad, toward the player, facing it and a little up. Prints the view's
// helicopter clip at each frame and the pad.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { HELI_FLIGHT } from '../../src/core/data/look.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const [outArg, stateArg] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg || !stateArg) throw new Error('usage: node tools/look/heli-frames.ts <out dir> <state>')
const at = flag('--at', '2,6,14,26,30,34,44').split(',').map(Number)
const near = Number(flag('--near', '26'))
const fps = Number(flag('--fps', '10'))
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
await mkdir(out, { recursive: true })

interface Ent { asset: string; at: { x: number; y: number; z: number }; facing: number; clip: string | null }
await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  await writeFile(join(served, 'heli.json'), await readFile(isAbsolute(stateArg) ? stateArg : join(root, stateArg), 'utf8'))
  await page.goto(url('index.html?headless=1&seed=1&state=look-states/heli.json'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  await page.evaluate((d) => window.__dino!.step(d), 1 / fps)
  await page.evaluate(() => window.__dino!.act({ hold: { use: true } }))
  const heli = () => page.evaluate(() => {
    const v = window.__dino!.view() as unknown as { view: { entities: Ent[]; camera: { at: { x: number; z: number }; yaw: number } } }
    return { heli: v.view.entities.find((e) => e.asset === 'vehicle.helicopter') ?? null, shelter: v.view.entities.find((e) => e.asset === 'building.strongpoint') ?? null, eye: v.view.camera }
  })
  let seen = await heli()
  for (let i = 0; !seen.heli; i++) {
    if (i > 30 * fps) throw new Error('no last pull within 30 s of holding E')
    await page.evaluate((d) => window.__dino!.step(d), 1 / fps)
    seen = await heli()
  }
  await page.evaluate(() => window.__dino!.act({ hold: { use: false } }))
  const { heli: h, shelter, eye } = seen as { heli: Ent; shelter: Ent | null; eye: { at: { x: number; z: number }; yaw: number } }
  const turn = shelter?.facing ?? 0
  const [px, pz] = HELI_FLIGHT.pad
  const pad = { x: h.at.x + px * Math.cos(turn) + pz * Math.sin(turn), z: h.at.z - px * Math.sin(turn) + pz * Math.cos(turn) }
  const [dx, dz] = [eye.at.x - pad.x, eye.at.z - pad.z]
  const d = Math.hypot(dx, dz)
  const stand = { x: pad.x + (dx / d) * near, z: pad.z + (dz / d) * near }
  const eyes = {
    pull: { x: eye.at.x + Math.sin(eye.yaw) * 3, z: eye.at.z + Math.cos(eye.yaw) * 3, y: 1.65, yaw: eye.yaw, pitch: 0.12 },
    pad: { ...stand, y: 1.65, yaw: Math.atan2(-(pad.x - stand.x), -(pad.z - stand.z)), pitch: 0.12 },
  }
  console.log(`pad ${pad.x.toFixed(1)},${pad.z.toFixed(1)}; the player ${d.toFixed(0)} m from it, facing ${((eye.yaw * 180) / Math.PI).toFixed(0)} deg`)
  let t = 0
  for (const s of at) {
    while (t < s - 1e-6) {
      await page.evaluate((dt) => window.__dino!.step(dt), 1 / fps)
      t += 1 / fps
    }
    const clip = Math.min(1, s / HELI_FLIGHT.seconds) >= 1 ? 'heliWait' : 'flying'
    for (const [name, e] of Object.entries(eyes)) {
      await page.evaluate((probe) => {
        ;(window as unknown as { __fpEye?: unknown }).__fpEye = probe
        window.__dino!.step(0)
      }, e)
      const file = join(out, `${name}-${s.toFixed(1)}.png`)
      await page.screenshot({ path: file })
      console.log(`${s.toFixed(1)} s ${name} (${clip}): ${file}`)
    }
    await page.evaluate(() => ((window as unknown as { __fpEye?: unknown }).__fpEye = undefined))
  }
})
