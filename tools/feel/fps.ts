// Usage: node tools/feel/fps.ts [park] [--sizes 1280x800,960x540,640x400,480x300] [--seconds 4]
// The feel lane, round two: what frame rate the built page draws the armed night at (tools/feel/night.ts, the park's
// animals in place) at each window size, counted by the page itself over `seconds`. Run it on a worker (on-worker.sh)
// to learn the largest window at which a judgement of feel (20 frames a second or more) can be made there.
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { driveBuild, root } from '../drive.ts'
import { armedNight } from './night.ts'

const args = process.argv.slice(2)
const flag = (name: string, fallback: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? fallback) : fallback
}
const park = (args.find((a) => !a.startsWith('--') && !/^[\dx.,]+$/.test(a)) ?? 'compact') as ReferenceParkName
const sizes = flag('--sizes', '1280x800,960x540,640x400,480x300').split(',').map((s) => s.split('x').map(Number) as [number, number])
const seconds = Number(flag('--seconds', '4'))

await driveBuild(20 * 60, async (page, url) => {
  await writeFile(join(root, 'dist', 'feel-fps.json'), JSON.stringify(armedNight(park, 30)))
  await page.goto(url('index.html?state=feel-fps.json'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0, polling: 200 })
  await page.waitForFunction(() => window.__dino?.state().screen === 'firstPerson', undefined, { timeout: 0, polling: 200 })
  await page.evaluate(() => {
    const w = window as unknown as { __frames: number }
    w.__frames = 0
    const count = () => {
      w.__frames++
      requestAnimationFrame(count)
    }
    requestAnimationFrame(count)
  })
  const frames = () => page.evaluate(() => ({ n: (window as unknown as { __frames: number }).__frames, at: performance.now() }))
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(1500)
    const a = await frames()
    await page.waitForTimeout(seconds * 1000)
    const b = await frames()
    console.log(`${width}x${height}: ${((1000 * (b.n - a.n)) / (b.at - a.at)).toFixed(1)} frames a second`)
  }
})
