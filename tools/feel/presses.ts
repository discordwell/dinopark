// Usage: node tools/feel/presses.ts [park] [--n 12] [--rates 3,5,8] [--hold 60]
// The feel lane, round one, step 1 ("every press fires, or says why not"): opens the built page on a reference park's
// night, armed and emptied of animals (tools/feel/night.ts), holds the mouse with a real click, and makes `n` real
// presses of the main button at each rate (presses a second, each held `hold` ms), as a person pressing quickly
// would. Prints per rate the presses, the rounds they spent, the dry clicks, and the frame rate the page drew at
// while they were made (under 20 a second is not a judgement of feel). Run it on a worker (on-worker.sh): the
// machine the agents share draws a frame or two a second.
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { AMMO } from '../../src/core/data/breach.ts'
import { driveBuild, root } from '../drive.ts'
import { armedNight } from './night.ts'

const args = process.argv.slice(2)
const flag = (name: string, fallback: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? fallback) : fallback
}
const park = (args.find((a) => !a.startsWith('--') && !/^[\d.,]+$/.test(a)) ?? 'compact') as ReferenceParkName
const n = Number(flag('--n', '12'))
const rates = flag('--rates', '3,5,8').split(',').map(Number)
const holdMs = Number(flag('--hold', '60'))
const rounds = 999

await driveBuild(30 * 60, async (page, url) => {
  await writeFile(join(root, 'dist', 'feel-presses.json'), JSON.stringify(armedNight(park, rounds, { alone: true })))
  await page.goto(url('index.html?state=feel-presses.json'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0, polling: 200 })
  await page.waitForFunction(() => window.__dino?.state().screen === 'firstPerson', undefined, { timeout: 0, polling: 200 })
  // Frames drawn, counted by the page itself.
  await page.evaluate(() => {
    const w = window as unknown as { __frames: number }
    w.__frames = 0
    const count = () => {
      w.__frames++
      requestAnimationFrame(count)
    }
    requestAnimationFrame(count)
  })
  const box = await page.locator('canvas').first().boundingBox()
  if (!box) throw new Error('no canvas')
  const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  await page.mouse.click(centre.x, centre.y)
  await page.waitForTimeout(500)
  const locked = await page.evaluate(() => document.pointerLockElement !== null)
  console.log(`park ${park}; the click held the mouse: ${locked}`)
  if (!locked) throw new Error('the view did not hold the mouse: no press can fire')
  const read = () =>
    page.evaluate(() => {
      const g = window.__dino!.state().game
      return { rounds: g.act === 'breach' ? g.breach.rounds : -1, frames: (window as unknown as { __frames: number }).__frames, now: performance.now() }
    })
  for (const rate of rates) {
    // The rifle cools down between sets.
    await page.waitForTimeout(1000)
    await page.evaluate(() => void ((window as unknown as { __heard: unknown[] }).__heard = []))
    const before = await read()
    const period = 1000 / rate
    for (let i = 0; i < n; i++) {
      const start = Date.now()
      await page.mouse.down()
      await page.waitForTimeout(holdMs)
      await page.mouse.up()
      await page.waitForTimeout(Math.max(0, period - (Date.now() - start)))
    }
    const during = await read()
    // A press held for the rate is given its shot when the rifle allows: time for the last one.
    await page.waitForTimeout(600)
    const after = await read()
    const heard = await page.evaluate(() => ((window as unknown as { __heard?: { sound: string }[] }).__heard ?? []).map((h) => h.sound))
    const fps = ((during.frames - before.frames) * 1000) / (during.now - before.now)
    const spent = before.rounds - after.rounds
    const dry = heard.filter((s) => s === 'rifle.dry').length
    // The most the rifle's rate gives for these presses: the first at once, then one each fireSeconds until the last press's.
    const allowed = Math.min(n, Math.ceil(((n - 1) * period) / 1000 / AMMO.fireSeconds - 1e-9) + 1)
    console.log(`rate ${rate}/s: ${n} presses, ${spent} shots (the rate allows ${allowed}), ${dry} dry; ${fps.toFixed(1)} frames a second`)
  }
})
