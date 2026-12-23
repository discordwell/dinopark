/**
 * A scripted builder's running zoo on the real page, in pictures: the game src/core/running/play.ts plays for a seed is
 * played again on `?day=run` entry by entry at its own ticks, and the page is shot at its moments: each letter and stamp,
 * the noon, the evening and the night of each day, an animal out, the news of the closure, the lease, the move's last
 * card. With --cost it prints what a frame of the page costs in the browser's own work as the zoo fills.
 *
 *   node tools/play/runningShots.ts <outDir> [seed=7] [player=follower] [--cost] [--leaves] [--from=9]
 *
 * --leaves: the player's own closing year, with his answers to what each month offers, in place of five months of waiting.
 * --from: the first day whose pictures are wanted; the days before it are only played.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import { DAY_TICKS, tickAt } from '../../src/core/running/clock.ts'
import { playRunning } from '../../src/core/running/play.ts'
import type { PlayerName } from '../../src/core/frontback/players.ts'
import { driveBuild } from '../drive.ts'

declare global {
  interface Window { __run?: RunHooks }
}

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const out = args[0] ?? 'shots/running'
const seed = Number(args[1] ?? 7)
const player = (args[2] ?? 'follower') as PlayerName
const cost = process.argv.includes('--cost'), leaves = process.argv.includes('--leaves')
const from = Number(process.argv.find((a) => a.startsWith('--from='))?.slice(7) ?? 1)
const size = { width: 1280, height: 800 }
mkdirSync(out, { recursive: true })

const game = playRunning(seed, player, { leaves })
console.log(`${player} on seed ${seed}: ${game.entries.length} entries, ends on day ${game.run.park.day + 1}, ${game.run.met.length} out`)

/** The moments worth a picture, by tick. */
const marks: { tick: number; name: string }[] = []
for (const e of game.run.events) {
  if (e.kind === 'letter') marks.push({ tick: e.tick + 5, name: `letter-${e.round}` })
  if (e.kind === 'stamp') marks.push({ tick: e.tick + 8, name: `stamp-${e.round}-${e.stamp}` })
}
for (let day = 0; day <= game.run.park.day; day++) {
  for (const [hour, name] of [[8.6, 'morning'], [12, 'noon'], [15.5, 'afternoon'], [19.6, 'evening'], [20.8, 'dusk']] as const) marks.push({ tick: day * DAY_TICKS + tickAt(hour), name: `day${day + 1}-${name}` })
}
marks.sort((a, b) => a.tick - b.tick)
marks.splice(0, marks.findIndex((m) => m.tick >= (from - 1) * DAY_TICKS))

await driveBuild(3000, async (page, url) => {
  await page.setViewportSize(size)
  await page.goto(url(`index.html?day=run&seed=${seed}&headless=1`))
  await page.waitForFunction(() => window.__run !== undefined)
  let n = 0
  const shoot = async (name: string): Promise<void> => {
    await page.evaluate(() => { for (let i = 0; i < 6; i++) window.__run!.step(0.12) })
    await page.screenshot({ path: join(out, `${String(++n).padStart(3, '0')}-${name}.jpg`), type: 'jpeg', quality: 82 })
  }
  const to = (tick: number): Promise<number> => page.evaluate((t) => { window.__run!.skip(t - window.__run!.run().tick); return window.__run!.run().tick }, tick)
  let i = 0
  const goes = game.entries.find((e) => e.kind === 'move')?.tick ?? Infinity
  for (const m of marks.filter((m) => m.tick < goes)) {
    while (i < game.entries.length && game.entries[i]!.tick <= m.tick) {
      const e = game.entries[i++]!
      await to(e.tick)
      if (e.kind === 'result' && e.tick >= (from - 1) * DAY_TICKS) await shoot('out')
      if (!(await page.evaluate((x) => window.__run!.enter(x), e))) console.log(`refused at ${e.tick}: ${JSON.stringify(e).slice(0, 120)}`)
    }
    await to(m.tick)
    await shoot(m.name)
    if (cost && /noon/.test(m.name)) {
      // The page's own work a frame: a window too small to cost the software picture much.
      await page.setViewportSize({ width: 160, height: 100 })
      const r = await page.evaluate(() => {
        const h = window.__run!
        for (let k = 0; k < 5; k++) h.step(1 / 60)
        const from = performance.now()
        for (let k = 0; k < 60; k++) h.step(1 / 60)
        return { ms: (performance.now() - from) / 60, parties: h.run().parties.length }
      })
      console.log(`${m.name}: ${r.ms.toFixed(2)} ms a frame with ${r.parties} parties inside`)
      await page.setViewportSize(size)
      // And whole, the picture drawn to its end, with a pen's card shut and open: its window draws the zoo once more.
      const whole = (): Promise<number> => page.evaluate(() => {
        const h = window.__run!, gl = document.querySelector('canvas')!.getContext('webgl2') as WebGL2RenderingContext, px = new Uint8Array(4)
        const frame = (): void => { h.step(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px) }
        frame()
        const from = performance.now()
        for (let k = 0; k < 12; k++) frame()
        return (performance.now() - from) / 12
      })
      const shut = await whole()
      const pen = await page.evaluate(() => { const h = window.__run!, p = h.run().park.pens[0]!; return h.screenAt(p.corner + 31) })
      if (pen) {
        await page.mouse.click(pen.x, pen.y)
        const open = await whole()
        const card = await page.evaluate(() => { const el = document.querySelector<HTMLElement>('.run-animal'); return el !== null && !el.hidden })
        console.log(`  at ${size.width} by ${size.height}, drawn in software: ${shut.toFixed(0)} ms, with a card open ${card ? open.toFixed(0) : '(no card came)'} ms`)
        await page.keyboard.press('Escape')
      }
    }
  }
  if (leaves) {
    for (; i < game.entries.length; i++) {
      await to(game.entries[i]!.tick)
      await page.evaluate((x) => window.__run!.enter(x), game.entries[i]!)
    }
    await page.evaluate(() => window.__run!.step(0.1))
  } else {
    // The closing year: its news, a month or two, the lease, and the way out.
    await to(game.run.tick + 30)
    for (let k = 0; k < 4; k++) {
      await shoot(`closure-${k}`)
      await page.evaluate(() => { for (let s = 0; s < 32; s++) window.__run!.step(0.5) })
    }
    await page.evaluate(() => { window.__run!.enter({ tick: 0, kind: 'lobby' }) })
    for (let month = 1; month <= 5; month++) {
      await to((Math.floor(game.run.tick / DAY_TICKS) + month) * DAY_TICKS + 40)
      await page.evaluate(async () => { const r = window.__run!; if (r.run().escape) await r.answer() })
      await shoot(`month-${month}`)
    }
    await page.evaluate(async () => { const r = window.__run!; for (let g = 0; g < 9000 && !r.run().move!.said.includes('lease'); g++) { if (r.run().escape) await r.answer(); r.skip(1) } })
    await shoot('lease')
    await page.evaluate(() => { window.__run!.enter({ tick: 0, kind: 'move' }); window.__run!.step(0.1) })
  }
  await page.waitForSelector('.mv .card', { timeout: 60_000 })
  await page.waitForTimeout(1500)
  await page.screenshot({ path: join(out, `${String(++n).padStart(3, '0')}-moved.jpg`), type: 'jpeg', quality: 82 })
  await page.click('.mv .card button')
  await page.waitForTimeout(6000)
  await page.screenshot({ path: join(out, `${String(++n).padStart(3, '0')}-island.jpg`), type: 'jpeg', quality: 82 })
  console.log(`${n} pictures in ${out}`)
})
