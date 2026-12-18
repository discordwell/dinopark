// Usage: node tools/feel/look.ts [park]
// The feel lane, round one, step 8 (mouse-look): on the built page, armed on a reference park's night, the click that
// holds the mouse, then the same hand movement (200 px to the right, in 20 moves) made at the page's own frame rate
// and with the browser slowed to about half of it (CPU throttling): the angle the view turned each time, against what
// the look speed says (0.0025 rad a pixel), and the turn the first movement after the click made.
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { driveBuild, root } from '../drive.ts'
import { armedNight } from './night.ts'

const park = (process.argv[2] ?? 'compact') as ReferenceParkName
const RADIANS_PER_PIXEL = 0.0025

await driveBuild(20 * 60, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await writeFile(join(root, 'dist', 'feel-look.json'), JSON.stringify(armedNight(park, 24, { alone: true })))
  await page.goto(url('index.html?state=feel-look.json'))
  await page.waitForFunction(() => window.__dino?.ready === true && window.__dino.state().screen === 'firstPerson', undefined, { timeout: 0, polling: 200 })
  const yaw = () => page.evaluate(() => {
    const g = window.__dino!.state().game
    return g.act === 'breach' ? g.breach.player.yaw : NaN
  })
  const fps = () =>
    page.evaluate(
      () =>
        new Promise<number>((done) => {
          let n = 0
          const t0 = performance.now()
          const count = () => (performance.now() - t0 < 1500 ? (n++, requestAnimationFrame(count)) : done((n * 1000) / (performance.now() - t0)))
          requestAnimationFrame(count)
        }),
    )
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
  await page.mouse.move(640, 400)
  await page.waitForTimeout(500)
  const before = await yaw()
  await page.mouse.click(640, 400)
  await page.waitForTimeout(800)
  const locked = await page.evaluate(() => document.pointerLockElement !== null)
  const afterClick = await yaw()
  // The first movement after the click: 10 px.
  await page.mouse.move(650, 400)
  await page.waitForTimeout(500)
  const first = await yaw()
  console.log(`held the mouse: ${locked}; the click turned the view ${wrap(afterClick - before).toFixed(4)} rad; the first 10 px after it turned ${wrap(first - afterClick).toFixed(4)} rad (expected ${(-10 * RADIANS_PER_PIXEL).toFixed(4)})`)
  const cdp = await page.context().newCDPSession(page)
  let x = 650
  for (const rate of [1, 2, 4]) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate })
    await page.waitForTimeout(800)
    const at = await fps()
    const y0 = await yaw()
    for (let i = 0; i < 20; i++) {
      x += 10
      await page.mouse.move(x, 400)
      await page.waitForTimeout(16)
    }
    await page.waitForTimeout(800)
    const turned = wrap((await yaw()) - y0)
    console.log(`CPU slowed ${rate}x, ${at.toFixed(1)} frames a second: 200 px turned ${turned.toFixed(4)} rad (expected ${(-200 * RADIANS_PER_PIXEL).toFixed(4)})`)
    x -= 200
    await page.mouse.move(x, 400, { steps: 20 })
    await page.waitForTimeout(500)
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
})
