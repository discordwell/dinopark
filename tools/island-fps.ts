// Usage: node tools/island-fps.ts [--player=noSafari] [--seed=1] [--months=0,5,10,15,19]
// What a frame of the island costs as it grows (round four; the stranger who started at the move: "The frame rate fell
// from 60.2 to 7.2 fps" by island month 21): a scripted player's island at each month is put on the screen as a reload
// opens it, and for the whole island and the landing close up this prints the page's frames a second, a drawn frame's
// cost (islandScene's cost: each frame drawn and waited out), its triangles and draw calls, and the page's element count.
import type { Page } from 'playwright'
import { ISLAND_STYLE, PLAYER_RULES, type IslandPlayer } from '../src/core/data/islandPlayers.ts'
import { endMonth } from '../src/core/island/month.ts'
import { planMonth } from '../src/core/island/players.ts'
import { encodeIsland } from '../src/core/island/save.ts'
import type { Island } from '../src/core/island/state.ts'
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
    for (const a of planMonth(player, isl)) {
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

await driveBuild(60 * 15, async (page, url) => {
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
