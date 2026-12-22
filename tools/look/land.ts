// Usage: node tools/look/land.ts <out dir> [--park compact] [--flat] [--at seconds] [--time n [--hide regex]] [--hud] name:x,z,yaw,pitch[,height[,seconds]] ...
// Frames of the one night's land (src/contract/land.ts) from any place on it: the eye stands `height` metres (1.65) over the
// ground at x, z and looks along `yaw` degrees (0 north, 90 west, 180 south, 270 east), `pitch` degrees up. The night runs
// `--at` seconds first, its player standing where it begins, and on to an eye's own `seconds` when it has them (eyes in the
// order of their times), so a pair can be met on its round. `--flat`: the same places on the map's night as it is without the land. `--time n` draws each frame n times and says what one costs, `--hide` without what is named so (patch:land, plant., fence., prop.), so what each costs is read off.
import { mkdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { groundOf, surfaceAt } from '../../src/core/land/ground.ts'
import { oneNight } from '../../src/core/testing/oneNight.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { driveBuild } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args.splice(i, 2)[1] ?? null) : null
}
const at = Number(flag('--at') ?? 1)
const timed = Number(flag('--time') ?? 0)
const hide = flag('--hide')
const flat = args.includes('--flat') && args.splice(args.indexOf('--flat'), 1).length > 0
const hud = args.includes('--hud') && args.splice(args.indexOf('--hud'), 1).length > 0
const park = (flag('--park') ?? 'compact') as ReferenceParkName
const address = flag('--address') ?? `park=${park}&attack=door&way=map${flat ? '' : '&night=one'}`
const [out, ...eyes] = args as [string, ...string[]]
const land = oneNight(park).level.land!
await mkdir(resolve(out), { recursive: true })
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width: 640, height: 400 })
  await page.goto(url(`index.html?headless=1&${address}`))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  await page.evaluate((s) => window.__dino!.step(s), at)
  // The place alone: no words over it and nothing in the hands (`--hud` keeps both).
  if (!hud) {
    await page.addStyleTag({ content: 'body > :not(canvas) { visibility: hidden !important }' })
    await page.evaluate(() => ((window as unknown as { __fpNoHeld?: boolean }).__fpNoHeld = true))
  }
  let now = at
  for (const e of eyes) {
    const [name, rest] = e.split(':') as [string, string]
    const [x, z, yaw, pitch, height = 1.65, seconds = 0] = rest.split(',').map(Number) as [number, number, number, number, number?, number?]
    if (seconds > now) {
      await page.evaluate((s) => window.__dino!.step(s), seconds - now)
      now = seconds
    }
    const eye = { x, z, y: (flat ? 0 : surfaceAt(groundOf(land), x, z)) + height, yaw: (yaw * Math.PI) / 180, pitch: (pitch * Math.PI) / 180 }
    const cost = await page.evaluate(([e, n, hide]) => {
      ;(window as unknown as { __fpEye?: unknown }).__fpEye = e
      window.__dino!.step(1 / 30)
      window.__dino!.step(1 / 30)
      if (hide !== null) (window as unknown as { __fpHideNear: (near: unknown) => number }).__fpHideNear({ x: e.x, z: e.z, r: 200, owners: hide })
      const gl = document.querySelector<HTMLCanvasElement>('body > canvas')!.getContext('webgl2')!
      const pixel = new Uint8Array(4)
      const t0 = performance.now()
      for (let i = 0; i < n; i++) {
        window.__dino!.step(0)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      }
      const ms = n > 0 ? (performance.now() - t0) / n : null
      const c = (window as unknown as { __fpCost?: () => { calls: number; triangles: number } }).__fpCost?.()
      const game = window.__dino!.state().game
      // Which animals stand within 40 m, how far off and at what yaw, to aim the next look by.
      const near = game.act !== 'breach' ? [] : game.breach.actors.filter((a) => a.mode !== 'dead' && Math.hypot(a.at.x - e.x, a.at.z - e.z) < 40).map((a) => `${a.kind} ${Math.round(Math.hypot(a.at.x - e.x, a.at.z - e.z))} m at ${Math.round((Math.atan2(-(a.at.x - e.x), -(a.at.z - e.z)) * 180) / Math.PI)}`)
      return { calls: c?.calls, triangles: c?.triangles, ms, tick: game.act === 'breach' ? game.breach.tick : null, near }
    }, [eye, timed, hide] as const)
    await page.screenshot({ path: join(resolve(out), `${name}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
    console.log(name, JSON.stringify(cost))
  }
})
