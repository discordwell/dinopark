// Usage: node tools/look/day-land.ts <out dir> [--park sprawling] name:x,z,step ...
// The builder's day on a test park with the night's ground under it (`&night=one`; src/game/builder/dayLand.ts): the land
// laid, then a frame at each place, `step` the zoom (1 the nearest, 9 the whole park).
import { mkdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { driveBuild } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args.splice(i, 2)[1] ?? null) : null
}
const park = flag('--park') ?? 'sprawling'
const [out, ...eyes] = args as [string, ...string[]]
await mkdir(resolve(out), { recursive: true })
await driveBuild(1800, async (page, url) => {
  page.on('pageerror', (e) => console.log('page error', e.message))
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(url(`index.html?headless=1&park=${park}&way=map&night=one`))
  await page.waitForFunction(() => window.__fb !== undefined, undefined, { timeout: 0 })
  // The land is laid by a worker as the builder's frames go by.
  for (let i = 0; i < 240; i++) {
    await page.evaluate(() => window.__fb!.step(1 / 30))
    const made = await page.evaluate(() => (window as unknown as { __dayLand?: number }).__dayLand ?? 0)
    if (made > 0) break
    await page.waitForTimeout(500)
  }
  for (const e of eyes) {
    const [name, rest] = e.split(':') as [string, string]
    const [x, z, step] = rest.split(',').map(Number) as [number, number, number]
    await page.evaluate(([x, z, step]) => {
      window.__fb!.look(x, z, step)
      for (let i = 0; i < 90; i++) window.__fb!.step(1 / 30)
    }, [x, z, step] as const)
    await page.screenshot({ path: join(resolve(out), `${name}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
    console.log(name)
  }
})
