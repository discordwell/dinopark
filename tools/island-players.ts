// 07 build order step 10's check on the island's screen (round three, step 5), a part of `pnpm check:island`
// (`--only=players`): the rules' six scripted players (src/core/island/players.ts planMonth, 07 section 20) play from
// their own landing to the cut on the built page, every act a real click where the screen draws the thing to click, and
// the months, guests and cash the screen reads at the cut must be the rules' own (play.ts playIsland, the same clicks
// made in node). An act the screen offers no button for is made through the screen's own click path (hooks.act) and
// counted, so a player still reaches the cut and the count says what the screen lacks. Each player's medians are printed
// beside section 20's rows. With `--shots=<dir>`, a frame of each step-10 arrival as it first shows.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Page } from 'playwright'
import { ISLAND_PLAYERS, ISLAND_STYLE, PLAYER_RULES, type IslandPlayer } from '../src/core/data/islandPlayers.ts'
import { ISLAND_LOOK } from '../src/core/data/islandLook.ts'
import { endMonth } from '../src/core/island/month.ts'
import { playIsland } from '../src/core/island/play.ts'
import { planMonth } from '../src/core/island/players.ts'
import { encodeIsland } from '../src/core/island/save.ts'
import type { Island, IslandAct } from '../src/core/island/state.ts'
import { islandClick, islandView } from '../src/core/island/view.ts'
import { zooSourceLive } from '../src/core/island/zoo.ts'
import type { IslandHooks } from '../src/game/island/islandScreen.ts'

declare global {
  interface Window { __island?: IslandHooks }
}

/** 07 section 20's row "cut: month [range]; by part/bell", the median month for each player in ISLAND_PLAYERS' order. */
const SECTION_20_CUT_MONTH: Readonly<Record<string, number>> = { follower: 17, optimiser: 13, careful: 15, neglect: 14, firstTimer: 17.5, noSafari: 19 }

export interface PlayerRun {
  readonly player: IslandPlayer
  readonly seed: number
  readonly cut: { readonly month: number; readonly by: string } | null
  readonly guests: number
  readonly cashM: number
  readonly rules: { readonly cut: { readonly month: number; readonly by: string } | null; readonly guests: number; readonly cashM: number }
  readonly byScreen: number
  readonly byHook: Readonly<Record<string, number>>
}

const median = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2
}
const kindOf = (a: IslandAct): string => (a.do === 'build' ? `build ${a.what}` : a.do === 'herd' || a.do === 'pack' ? `${a.do} ${a.kind} ${a.n}` : a.do === 'buyPen' ? `penned ${a.species}` : a.do === 'single' ? `tick ${a.species}` : a.do)

export async function playersOnScreen(page: Page, url: (file: string) => string, seeds: number, fail: (s: string) => void, shotsDir: string | null): Promise<PlayerRun[]> {
  const clockOn = (s: number) => page.evaluate((x) => window.__island!.seconds(x), s)
  const glided = () => clockOn(ISLAND_LOOK.glideSeconds + 0.05)
  const stateJson = () => page.evaluate(() => JSON.stringify(window.__island!.state()))
  const selectedNow = () => page.evaluate(() => window.__island!.selected())
  const clickAt = async (p: { x: number; y: number }) => {
    await page.mouse.move(p.x, p.y)
    await page.mouse.click(p.x, p.y)
  }
  /** A zone's ground where a person would click it: clear of any other zone's sign or pin. */
  const clickZone = async (zone: number): Promise<void> => {
    const p = await page.evaluate((z) => {
      const poly = document.querySelector<SVGPolygonElement>(`.il svg.zones polygon[data-zone="${z}"]`)!
      const b = poly.getBoundingClientRect()
      const c = window.__island!.zoneAt(z)
      const spots = [[0, 0], [0, 0.22], [0, -0.22], [0.2, 0], [-0.2, 0], [0.12, 0.18], [-0.12, 0.18]].map(([fx, fy]) => ({ x: c.x + fx! * b.width, y: c.y + fy! * b.height }))
      const at = (q: { x: number; y: number }) => document.elementFromPoint(q.x, q.y)
      return spots.find((q) => at(q) === poly) ?? spots.find((q) => at(q)?.closest(`.zg[data-zone="${z}"]`)) ?? c
    }, zone)
    await clickAt(p)
  }
  const toMap = async () => {
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    await glided()
  }
  const selectZone = async (zone: number): Promise<boolean> => {
    if ((await selectedNow()) === zone) return true
    await toMap()
    await clickZone(zone)
    await glided()
    return (await selectedNow()) === zone
  }
  const press = async (sel: string): Promise<boolean> => {
    const b = await page.$(sel)
    if (!b) return false
    // A button drawn under another (the bottom bar over a switch) is no button a person can press: say so, no retry.
    // Found again by its selector at the click: the sign and the build bar draw anew when the pointer's hover previews
    // them, so the button under the pointer is a new one by the time it is pressed, as a person's press finds it.
    try {
      await page.locator(sel).first().click({ timeout: 2000 })
    } catch {
      // What stands over it, or why it cannot be pressed, so the screen's fault is named.
      const why = await b.evaluate((e) => {
        const r = e.getBoundingClientRect()
        if (r.width === 0) return 'not drawn'
        if (r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) return `off the window at ${r.left.toFixed(0)},${r.top.toFixed(0)}`
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        return top && top !== e && !e.contains(top) ? `under ${top.tagName.toLowerCase()}.${top.getAttribute('class') ?? ''}${top.closest('[class]') && top.closest('[class]') !== top ? ` in .${top.closest('[class]')!.getAttribute('class')}` : ''}` : 'unsteady'
      })
      missed.push(`${sel} (${why})`)
      return false
    }
    await glided()
    return true
  }

  /** The act by the screen's own buttons; false where the screen shows nothing to make it with. */
  async function byButtons(a: IslandAct, island: Island): Promise<boolean> {
    const v = islandView(island)
    switch (a.do) {
      case 'take':
        await toMap()
        await clickZone(a.zone)
        await clickZone(a.zone)
        await glided()
        return true
      case 'set':
        return (await selectZone(a.zone)) && press(`.il .zg.sel [data-set="${a.to}"]`)
      case 'build':
        return (await selectZone(a.zone)) && press(`.il .build [data-piece="${a.what}"]`)
      case 'plant':
        return (await selectZone(a.zone)) && press(`.il .build [data-piece="field"]`)
      case 'runway':
        return (await selectZone(v.landing.zone)) && press(`.il .build [data-piece="runway"]`)
      case 'pen': {
        if (a.zone !== v.landing.zone) await toMap()
        if (!(await press(`.il .crates [data-crate="${a.crate}"]`))) return false
        await clickZone(a.zone)
        await glided()
        return true
      }
      case 'herd':
      case 'pack':
      case 'buyPen': {
        const kind = a.do === 'buyPen' ? a.species : a.kind
        const n = a.do === 'buyPen' ? a.heads : a.n
        const lot = v.animals.find((l) => l.kind === kind)
        if (!lot || lot.heads !== n || (a.do === 'buyPen') !== (kind === 'tyrannosaurus')) return false
        await toMap()
        if (!(await press(`.il .lots [data-lot="${kind}"]`))) return false
        await clickZone(a.zone)
        await glided()
        return true
      }
      case 'keep': {
        if (!(await selectZone(a.zone))) return false
        for (let i = 0; i < 30; i++) {
          const k = await page.evaluate((z) => window.__island!.view().zones[z]!.open?.sign?.keep ?? null, a.zone)
          if (!k) return false
          if (k.n === a.n) return true
          const which = a.n === null ? 'off' : a.n === k.suggested ? 'suggest' : a.n < (k.n ?? k.suggested) ? 'minus' : 'plus'
          if (!(await press(`.il .zg.sel [data-keep="${which}"]`))) return false
        }
        return false
      }
      case 'single':
        return (await selectZone(a.zone)) && press(`.il .build [data-tick="${a.species}"]`)
      case 'ice':
        if (!(await press(`.il .build [data-ice="mark"]`))) return false
        await clickZone(a.zone)
        await glided()
        return true
      case 'stake':
        return press(`.il .build [data-ice="stake"]`)
      default:
        return false
    }
  }

  const runs: PlayerRun[] = []
  const missed: string[] = []
  for (const player of ISLAND_PLAYERS) {
    for (let seed = 1; seed <= seeds; seed++) {
      const g = playIsland(player, seed, zooSourceLive(player, seed))
      // No onCut (main.ts &nonight=1): the screen stops on its day's last frame, so the cut is read on it.
      await page.goto(url(`?island=1&seed=${seed}&headless=1&nonight=1`))
      await page.waitForFunction(() => window.__island !== undefined, null, { timeout: 120_000 })
      if (!(await page.evaluate((t) => window.__island!.load(t), encodeIsland(g.landed, 0)))) {
        fail(`${player}, seed ${seed}: the screen would not open the player's landing from its save (hooks.load).`)
        continue
      }
      let island = g.landed
      let byScreen = 0
      const byHook: Record<string, number> = {}
      const seen = new Set<string>()
      const shot = async (name: string) => {
        if (!shotsDir || seen.has(name) || seed !== 1) return
        seen.add(name)
        await clockOn(0.05)
        await page.waitForTimeout(1500)
        await writeFile(join(shotsDir, `${player}-${name}.jpg`), await page.screenshot({ type: 'jpeg', quality: 86 }))
      }
      let broke = false
      const waits = ISLAND_STYLE[player].waits
      while (!island.cut && island.month < PLAYER_RULES.monthsMost && !broke) {
        for (const a of planMonth(player, island)) {
          if (island.cut) break
          const r = islandClick(island, a)
          if (!r.ok) {
            if (waits && r.refusal.code === 'cash') break
            continue
          }
          const before = await stateJson()
          const took = await byButtons(a, island).catch(() => false)
          let after = await stateJson()
          const want = JSON.stringify(r.island)
          if (after !== want && after === before) {
            await page.evaluate((c) => window.__island!.act(c as never), a)
            after = await stateJson()
            byHook[kindOf(a)] = (byHook[kindOf(a)] ?? 0) + 1
          } else if (took) byScreen++
          if (after !== want) {
            fail(`${player}, seed ${seed}, month ${island.month}: after "${kindOf(a)}" the screen's island is not the rules' (${JSON.stringify(a)}): islandScreen.ts made a different click than the one asked.`)
            broke = true
            break
          }
          island = r.island
          const v = islandView(island)
          if (a.do === 'ice') await shot('ice-marked')
          if (island.cut) await shot('the-bell')
          if (v.kitchen.restaurants > 0) await shot('restaurant')
          if (a.do === 'single') await shot('tick')
          if (a.do === 'buyPen') await shot('rex-penned')
        }
        if (island.cut || broke) break
        const inMonth = await page.evaluate(() => window.__island!.inMonth())
        await clockOn(ISLAND_LOOK.monthSeconds - inMonth)
        island = endMonth(island).island
        if ((await stateJson()) !== JSON.stringify(island)) {
          fail(`${player}, seed ${seed}: at the end of month ${island.month - 1} the screen's island is not the rules'.`)
          broke = true
        }
        const v = islandView(island)
        await clockOn(0.3)
        if (v.hunter) await shot('hunter')
        if (v.rexAsked) await shot('rex-asked')
        if (v.letter?.id === 'investors') await shot('investors')
        if (v.ice) await shot('ice-asked')
        if (v.zones.some((z) => (z.open?.lastMonth?.killsM ?? 0) > 0)) await shot('kills')
        if (v.zones.some((z) => z.open?.riding)) await shot('riding')
        if (!v.letter) await shot('no-letter')
      }
      const seenOn = await page.evaluate(() => {
        const v = window.__island!.view()
        return { cut: v.cut ? { month: v.cut.month, by: v.cut.by } : null, guests: v.guests, cashM: v.cashM }
      })
      const rv = islandView(g.island)
      const rules = { cut: g.island.cut ? { month: g.island.cut.month, by: g.island.cut.by } : null, guests: rv.guests, cashM: rv.cashM }
      if (JSON.stringify(seenOn.cut) !== JSON.stringify(rules.cut) || seenOn.guests !== rules.guests || Math.abs(seenOn.cashM - rules.cashM) > 1e-6)
        fail(`${player}, seed ${seed}: at the cut the screen reads month ${seenOn.cut?.month ?? 'none'} (${seenOn.cut?.by ?? '-'}), ${seenOn.guests} guests, $${seenOn.cashM.toFixed(1)}M; the rules' own player reached month ${rules.cut?.month ?? 'none'} (${rules.cut?.by ?? '-'}), ${rules.guests} guests, $${rules.cashM.toFixed(1)}M.`)
      runs.push({ player, seed, ...seenOn, rules, byScreen, byHook })
      if (missed.length) console.log(`    buttons shown but not pressable (covered): ${[...new Set(missed.splice(0))].join(', ')}`)
      const hooks = Object.entries(byHook).map(([k, n]) => `${k} x${n}`).join(', ')
      console.log(`  ${player} seed ${seed}: cut ${seenOn.cut ? `month ${seenOn.cut.month} by ${seenOn.cut.by}` : 'none'}, ${seenOn.guests} guests, $${seenOn.cashM.toFixed(1)}M (rules: month ${rules.cut?.month}, ${rules.guests}, $${rules.cashM.toFixed(1)}M); ${byScreen} acts by the screen's buttons${hooks ? `, by its click path only: ${hooks}` : ''}`)
    }
  }
  console.log('  medians at the cut, the screen beside 07 section 20 ("cut: month" row; months from the landing, 0 first):')
  for (const player of ISLAND_PLAYERS) {
    const mine = runs.filter((r) => r.player === player)
    if (!mine.length) continue
    const m = median(mine.map((r) => r.cut?.month ?? NaN))
    console.log(`    ${player.padEnd(11)} month ${m} (section 20: ${SECTION_20_CUT_MONTH[player]}), guests ${median(mine.map((r) => r.guests))}, cash $${median(mine.map((r) => r.cashM)).toFixed(1)}M, over ${mine.length} seed(s)`)
  }
  return runs
}

export async function ensureDir(dir: string | null): Promise<void> {
  if (dir) await mkdir(dir, { recursive: true })
}
