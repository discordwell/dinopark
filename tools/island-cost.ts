// Usage: node tools/island-cost.ts [--seed=6]
// What a frame of the island's first screen costs on this machine's GL, zoomed out and zoomed in on the landing: each
// frame drawn and waited out (islandScene's cost), with and without art's stencil shadows, and the page's frames a
// second as the hand's `fps` counts them. Prints one line a view.
import type { Page } from 'playwright'
import type { IslandHooks } from '../src/game/island/islandScreen.ts'
import { driveBuild } from './drive.ts'

declare global {
  interface Window { __island?: IslandHooks }
}

const seed = Number(process.argv.find((a) => a.startsWith('--seed='))?.split('=')[1] ?? 6)

const fps = (page: Page) =>
  page.evaluate(() => new Promise<number>((done) => {
    let frames = 0
    const start = performance.now()
    const tick = (): void => {
      frames++
      if (performance.now() - start < 2000) requestAnimationFrame(tick)
      else done(frames / ((performance.now() - start) / 1000))
    }
    requestAnimationFrame(tick)
  }))

await driveBuild(60 * 5, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(url(`?island=1&seed=${seed}`))
  await page.waitForFunction(() => window.__island !== undefined, null, { timeout: 120_000 })
  const report = async (view: string): Promise<void> => {
    await page.waitForTimeout(2500)
    const all = await page.evaluate(() => window.__island!.cost(10))
    const bare = await page.evaluate(() => window.__island!.cost(10, 'shadow'))
    const f = await fps(page)
    console.log(`${view}: ${all.ms.toFixed(1)} ms a frame (${all.triangles} triangles, ${all.calls} calls); without shadows ${bare.ms.toFixed(1)} ms (${bare.triangles}, ${bare.calls}); page ${f.toFixed(1)} frames a second`)
  }
  await report('zoomed out')
  const landing = await page.evaluate(() => window.__island!.view().landing.zone)
  const p = await page.evaluate((z) => window.__island!.zoneAt(z), landing)
  await page.mouse.move(p.x, p.y)
  await page.mouse.wheel(0, -200)
  await page.waitForFunction(() => window.__island!.zoomed() !== null)
  await report('zoomed in on the landing')
})
