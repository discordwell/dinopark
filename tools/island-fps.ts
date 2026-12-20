// Usage: node tools/island-fps.ts [--player=noSafari] [--seed=1] [--months=0,5,10,15,19] [--played] [--nocut]
// What a frame of the island costs as it grows (round four; the stranger who started at the move: "The frame rate fell
// from 60.2 to 7.2 fps" by island month 21): a scripted player's island at each month is put on the screen as a reload
// opens it, and for the whole island and the landing close up this prints the page's frames a second, a drawn frame's
// cost (islandScene's cost: each frame drawn and waited out), its triangles and draw calls, and the page's element count.
// With --played the player plays on one page from its landing, month after month on the page's own clock, to the cut and
// on past it: what a session keeps (and a reload would drop) shows as it grows. There each frame is waited out
// (hooks.timeDraws), so the frames a second are the frames the page drew, not the browser's ticks.
import type { Page } from 'playwright'
import { ISLAND_STYLE, PLAYER_RULES, type IslandPlayer } from '../src/core/data/islandPlayers.ts'
import { ISLAND_LOOK } from '../src/core/data/islandLook.ts'
import { endMonth } from '../src/core/island/month.ts'
import { planMonth } from '../src/core/island/players.ts'
import { encodeIsland } from '../src/core/island/save.ts'
import type { Island, IslandAct } from '../src/core/island/state.ts'
import { islandClick } from '../src/core/island/view.ts'
import { oursOf } from '../src/core/island/zones.ts'
import { islandGameAtTheCut } from '../src/core/testing/islands.ts'
import type { IslandHooks } from '../src/game/island/islandScreen.ts'
import { driveBuild } from './drive.ts'

declare global {
  interface Window { __island?: IslandHooks }
}

const arg = (name: string, fallback: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback
const player = arg('player', 'noSafari') as IslandPlayer
const seed = Number(arg('seed', '1'))
const months = arg('months', '0,5,10,15,19').split(',').map(Number)

/** The player's island at the start of each asked month (its clicks of the months before made), up to its cut. */
function islandsAt(): Map<number, Island> {
  const out = new Map<number, Island>()
  let isl = islandGameAtTheCut(seed, player).landed
  while (isl.month < PLAYER_RULES.monthsMost) {
    if (months.includes(isl.month)) out.set(isl.month, isl)
    if (isl.cut || isl.month >= Math.max(...months)) break
    for (const a of plan(isl)) {
      if (isl.cut) break
      const r = islandClick(isl, a)
      if (!r.ok) {
        if (ISLAND_STYLE[player].waits && r.refusal.code === 'cash') break
        continue
      }
      isl = r.island
    }
    if (isl.cut) break
    isl = endMonth(isl).island
  }
  return out
}

const fps = (page: Page) =>
  page.evaluate(() => new Promise<number>((done) => {
    let frames = 0
    const start = performance.now()
    const tick = (): void => {
      frames++
      if (performance.now() - start < 3000) requestAnimationFrame(tick)
      else done(frames / ((performance.now() - start) / 1000))
    }
    requestAnimationFrame(tick)
  }))

const played = process.argv.includes('--played')
/** Round five, step 2b: the player never stakes the Ice Age's ground, so the day runs on to month 22 as stranger local-10's did. */
const nocut = process.argv.includes('--nocut')
const plan = (isl: Island): IslandAct[] => planMonth(player, isl).filter((a) => !nocut || (a.do !== 'stake' && a.do !== 'ice'))

/** The page on one session: the player's clicks through the screen's click path, the months on its clock. */
async function playOn(page: Page): Promise<void> {
  const draws = (ms: number) => page.evaluate((w) => new Promise<{ ticks: number; drawn: number; drawMs: number; worst: number }>((done) => {
    const all = window.__island!.timeDraws()
    const from = performance.now()
    const n0 = all.length
    setTimeout(() => {
      const xs = all.slice(n0).filter((d) => d.at >= from)
      const drawn = xs.filter((d) => d.drew)
      const gaps = xs.slice(1).map((d, i) => d.at - xs[i]!.at)
      done({ ticks: xs.length / (w / 1000), drawn: drawn.length / (w / 1000), drawMs: drawn.reduce((a, d) => a + d.ms, 0) / Math.max(1, drawn.length), worst: Math.max(0, ...gaps) })
    }, w)
  }), ms)
  const measure = async (label: string): Promise<void> => {
    await page.waitForTimeout(1500)
    // Long enough to hold several of the walkers' steps, each one a picture of the island.
    const d = await draws(15000)
    const nodes = await page.evaluate(() => document.querySelectorAll('*').length)
    const c = await page.evaluate(() => window.__island!.cost(5))
    console.log(`${label}: ${d.ticks.toFixed(1)} frames a second (${d.drawn.toFixed(1)} drew the island, ${d.drawMs.toFixed(0)} ms each; longest gap ${d.worst.toFixed(0)} ms); a drawn frame ${c.ms.toFixed(0)} ms, ${c.triangles} triangles, ${c.calls} calls; ${nodes} elements`)
  }
  let isl = islandGameAtTheCut(seed, player).landed
  await page.evaluate((t) => window.__island!.load(t), encodeIsland(isl, 0))
  await page.evaluate(() => void window.__island!.timeDraws())
  const toMap = async (): Promise<void> => {
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
  }
  while (isl.month < PLAYER_RULES.monthsMost) {
    if (months.includes(isl.month)) {
      await toMap()
      await measure(`month ${isl.month + 1} played (${oursOf(isl).length} zones ours), the whole island`)
    }
    if (isl.cut) break
    for (const a of plan(isl)) {
      if (isl.cut) break
      const r = islandClick(isl, a)
      if (!r.ok) {
        if (ISLAND_STYLE[player].waits && r.refusal.code === 'cash') break
        continue
      }
      const n0 = await page.evaluate(() => window.__island!.timeDraws().length)
      await page.evaluate((c) => window.__island!.act(c as never), a)
      isl = r.island
      if (isl.cut) {
        // Round five, step 5: what the frames right after the cut cost (round four saw one of 14.9 s on w2), and whose.
        for (let i = 0; i < 10; i++) await page.evaluate(() => window.__island!.seconds(0.5))
        await page.waitForTimeout(8000)
        const after = await page.evaluate((n) => window.__island!.timeDraws().slice(n), n0)
        const worst = [...after].sort((x, y) => y.ms - x.ms).slice(0, 3)
        console.log(`the cut (${a.do} at month ${isl.month + 1}, ${await page.evaluate(() => window.__island!.zoomed() === null ? 'the whole island' : 'a zone close')}): ${after.length} frames in the 8 s after it, ${after.filter((d) => d.drew).length} drew the island; longest ${worst.map((d) => `${d.ms.toFixed(0)} ms (making the pieces ${d.buildMs.toFixed(0)} ms)`).join(', ')}`)
      }
    }
    if (isl.cut) break
    // The month runs out on the page's clock in steps a frame might take, the screen drawing between them.
    for (let left = ISLAND_LOOK.monthSeconds - (await page.evaluate(() => window.__island!.inMonth())); left > 0; left -= 2) {
      await page.evaluate((x) => window.__island!.seconds(x), Math.min(2, left))
    }
    isl = endMonth(isl).island
    if ((await page.evaluate(() => JSON.stringify(window.__island!.state()))) !== JSON.stringify(isl)) {
      console.log(`month ${isl.month}: the screen's island is not the rules' (the player's clicks went another way); stopped`)
      return
    }
  }
  await toMap()
  await measure(`at the cut, month ${isl.month + 1} (${isl.cut ? isl.cut.by : 'no cut'})`)
  await page.evaluate(() => window.__island!.seconds(30))
  await measure('at the cut, 30 s on')
}

await driveBuild(60 * 15, async (page, url) => {
  if (played) {
    await page.setViewportSize({ width: 1280, height: 800 })
    // Played to its cut and past it: with no onCut (&nonight=1) the island stays on the page, so its frames after the cut are its own.
    await page.goto(url(`?island=1&nonight=1&seed=${seed}`))
    await page.waitForFunction(() => window.__island !== undefined, null, { timeout: 120_000 })
    return playOn(page)
  }
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(url(`?island=1&seed=${seed}`))
  await page.waitForFunction(() => window.__island !== undefined, null, { timeout: 120_000 })
  const at = islandsAt()
  const measure = async (label: string): Promise<void> => {
    await page.waitForTimeout(2500)
    const c = await page.evaluate(() => window.__island!.cost(10))
    const f = await fps(page)
    const nodes = await page.evaluate(() => document.querySelectorAll('*').length)
    console.log(`${label}: page ${f.toFixed(1)} frames a second; a drawn frame ${c.ms.toFixed(1)} ms, ${c.triangles} triangles, ${c.calls} calls; ${nodes} elements`)
  }
  for (const m of months) {
    const isl = at.get(m)
    if (!isl) {
      console.log(`month ${m + 1}: the ${player} on seed ${seed} never stood there (cut first)`)
      continue
    }
    await page.evaluate((t) => window.__island!.load(t), encodeIsland(isl, 0))
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    await measure(`month ${m + 1} (${oursOf(isl).length} zones ours), the whole island`)
    const landing = await page.evaluate(() => window.__island!.view().landing.zone)
    const p = await page.evaluate((z) => window.__island!.zoneAt(z), landing)
    await page.mouse.move(p.x, p.y)
    await page.mouse.wheel(0, -200)
    await measure(`month ${m + 1}, the landing close`)
  }
})
