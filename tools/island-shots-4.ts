// Usage: node tools/island-shots-4.ts [--seed=6] [--out=docs/play/island-screen-4] [--only=a,b]
// Round four's frames at 1280 by 800 on the built page: step 2's unexplained, each settled (the sign's "+N" with its
// kind's head, the keep's suggestion and the settings on hover, Locked's pens, the view's cells, a full bed on the letter,
// the asked T. rex lit, the one-row build bar, the wheel's lenses, the red head), step 3's (a pen the night broke and
// when it mends, the stars, the cover on a hold, the restaurant arriving and paying) and step 4's coats, far and close,
// with what a frame costs. The page's clock moves only by its hooks (`headless=1`); islands from the scripted players
// are put on the screen as a reload opens them (hooks.load). Each frame's line says what the screen read.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Page } from 'playwright'
import { ISLAND_LOOK } from '../src/core/data/islandLook.ts'
import { ISLAND_PLAYERS, ISLAND_STYLE, PLAYER_RULES, type IslandPlayer } from '../src/core/data/islandPlayers.ts'
import { endMonth } from '../src/core/island/month.ts'
import { islandMorningAfter } from '../src/core/island/morning.ts'
import { islandNight } from '../src/core/island/night.ts'
import { planMonth } from '../src/core/island/players.ts'
import { encodeIsland } from '../src/core/island/save.ts'
import { islandStart } from '../src/core/island/start.ts'
import type { Island, IslandAct } from '../src/core/island/state.ts'
import { islandClick, islandView, type IslandView } from '../src/core/island/view.ts'
import { zooSourceLive } from '../src/core/island/zoo.ts'
import { islandGameAtTheCut } from '../src/core/testing/islands.ts'
import { landingZoo } from '../src/game/island/islandStart.ts'
import type { IslandHooks } from '../src/game/island/islandScreen.ts'
import { driveBuild, root } from './drive.ts'

declare global {
  interface Window { __island?: IslandHooks }
}

const arg = (name: string, fallback: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback
const seed = Number(arg('seed', '6'))
const out = join(root, arg('out', 'docs/play/island-screen-4'))
const only = arg('only', '').split(',').filter((x) => x !== '')
const doing = (part: string): boolean => only.length === 0 || only.includes(part)

/** A scripted player's island from its landing, month by month, until `want` holds of the view (or the cut). */
function islandWhen(player: IslandPlayer, s: number, want: (v: IslandView, i: Island) => boolean): Island | null {
  return islandBefore(player, s, want)?.at ?? null
}
/** The same, with the island as it stood just before that month's end (its clicks made), so the screen can end the month itself. */
function islandBefore(player: IslandPlayer, s: number, want: (v: IslandView, i: Island) => boolean): { at: Island; before: Island } | null {
  const g = islandGameAtTheCut(s, player)
  let isl = g.landed
  while (!isl.cut && isl.month < PLAYER_RULES.monthsMost) {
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
    const before = isl
    isl = endMonth(isl).island
    if (want(islandView(isl), isl)) return { at: isl, before }
  }
  return null
}
/** The first of the players and seeds 1 to 6 whose island comes to `want`. */
function findIsland(want: (v: IslandView, i: Island) => boolean): { island: Island; who: string } | null {
  for (let s = 1; s <= 6; s++) for (const p of ISLAND_PLAYERS) {
    const isl = islandWhen(p, s, want)
    if (isl) return { island: isl, who: `${p} seed ${s} month ${isl.month + 1}` }
  }
  return null
}

const zoneAt = (page: Page, zone: number) => page.evaluate((z) => window.__island!.zoneAt(z), zone)
const clockOn = (page: Page, s: number) => page.evaluate((x) => window.__island!.seconds(x), s)

await driveBuild(60 * 20, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await mkdir(out, { recursive: true })
  const shot = async (name: string, note = ''): Promise<void> => {
    await clockOn(page, 0.05)
    await page.waitForTimeout(1500)
    await writeFile(join(out, `${name}.jpg`), await page.screenshot({ type: 'jpeg', quality: 86 }))
    const read = await page.evaluate(() => ({
      letter: document.querySelector('.il .letter')?.textContent?.trim() ?? '',
      full: document.querySelector('.il .letter .full')?.getAttribute('data-full') ?? '',
      line: window.__island!.line() ?? '',
      bar: [...document.querySelectorAll('.il .bar-bottom button')].map((b) => `${b.textContent?.trim()}${b.classList.contains('lit') ? '*' : ''}`).join(' | '),
      rows: [...document.querySelectorAll('.il .bar-bottom > span:not([hidden])')].map((s) => {
        const tops = new Set([...s.querySelectorAll('button')].map((b) => Math.round(b.getBoundingClientRect().top)))
        return tops.size
      }),
      barTop: Math.round(Math.min(...[...document.querySelectorAll('.il .bar-bottom button')].map((b) => b.getBoundingClientRect().top))),
      more: [...document.querySelectorAll('.il .zg .more')].map((m) => m.textContent).join(' '),
      tags: [...document.querySelectorAll('.il .tags .tag')].map((t) => t.textContent?.trim()).join(' | '),
      tip: (document.querySelector('.il .tip') as HTMLElement | null)?.hidden ? '' : document.querySelector('.il .tip')?.textContent ?? '',
    }))
    console.log(`${name}${note ? ` (${note})` : ''}: [${read.letter}]${read.full ? ` full:${read.full}` : ''} tip "${read.tip}" more "${read.more}" tags [${read.tags}] bar rows ${JSON.stringify(read.rows)} top ${read.barTop} [${read.bar}] line "${read.line}"`)
  }
  const settle = async () => {
    await clockOn(page, ISLAND_LOOK.glideSeconds + 0.1)
    await page.waitForTimeout(1500)
  }
  const clickZone = async (zone: number): Promise<void> => {
    const p = await zoneAt(page, zone)
    await page.mouse.move(p.x, p.y)
    await page.mouse.click(p.x, p.y)
  }
  const away = () => page.mouse.move(1270, 640)
  const month = async () => clockOn(page, ISLAND_LOOK.monthSeconds - (await page.evaluate(() => window.__island!.inMonth())))
  const load = async (isl: Island, asMorning = false) => {
    await page.evaluate(([t, m]) => window.__island!.load(t as string, m as boolean), [encodeIsland(isl, 0), asMorning] as const)
    await settle()
  }
  const select = async (zone: number) => {
    await page.keyboard.press('Escape')
    await settle()
    await clickZone(zone)
    await settle()
  }
  // What a frame costs where the view stands (islandScene's cost: each frame drawn and waited out).
  const cost = async (label: string) => {
    const c = await page.evaluate(() => window.__island!.cost(60))
    console.log(`cost ${label}: ${c.ms.toFixed(2)} ms a frame (${(1000 / c.ms).toFixed(0)} a second), ${c.triangles} triangles, ${c.calls} calls`)
  }

  await page.goto(url(`?island=1&seed=${seed}&headless=1`))
  await page.waitForFunction(() => window.__island !== undefined, null, { timeout: 120_000 })

  // A painted zoo lands (R150): its crates carry coats, so the bar, the pens and their tags wear them.
  const coats = ['rust', 'moss', 'slate', 'ochre', 'ash', 'sand']
  const zoo = landingZoo(seed)
  const painted = islandStart(seed, { ...zoo, crates: zoo.crates.map((c, i) => ({ ...c, coat: coats[i % coats.length] })) })
  const landing = islandView(painted).landing.zone

  if (doing('open')) {
    await load(painted)
    await away()
    await shot('2-first-wheel')
    for (;;) {
      const crate = await page.$('.il .crates button:not(.gone)')
      if (!crate) break
      await crate.click()
      await settle()
      await clickZone(landing)
    }
    await clockOn(page, 2)
    await away()
    // Step 4: where the player stands after the crates (the landing's distance), then close, then the whole island.
    await shot('4-coats-landing')
    await cost('landing')
    // Close: the wheel rolled in over the pens.
    const pens = await page.evaluate(() => {
      const t = [...document.querySelectorAll('.il .tags .tag')].map((e) => e.getBoundingClientRect())
      return t.length ? { x: t.reduce((a, r) => a + r.left + r.width / 2, 0) / t.length, y: t.reduce((a, r) => a + r.bottom, 0) / t.length } : null
    })
    if (pens) {
      await page.mouse.move(pens.x, pens.y)
      for (let i = 0; i < 4; i++) {
        await page.mouse.wheel(0, -240)
        await settle()
      }
    }
    await clockOn(page, 3)
    await shot('4-coats-close')
    await cost('close')
    await page.keyboard.press('Escape')
    await settle()
    await page.keyboard.press('Escape')
    await settle()
    await away()
    await shot('4-coats-far')
    await cost('far')
  }

  if (doing('play')) {
    await load(painted)
    for (;;) {
      const crate = await page.$('.il .crates button:not(.gone)')
      if (!crate) break
      await crate.click()
      await settle()
      await clickZone(landing)
    }
    // Land held: its feeds, cover and view's cells; a forest next to ours if there is one, else the cheapest.
    const layout = await page.evaluate(() => window.__island!.view().zones.map((z) => ({ zone: z.zone, x: z.x, y: z.y, land: z.land, terrain: z.terrain, priceM: z.priceM })))
    const L = layout[landing]!
    const touching = (z: { x: number; y: number }, o: { x: number; y: number }) => Math.abs(z.x - o.x) + Math.abs(z.y - o.y) === 1
    const near = layout.filter((z) => z.land === 'wild' && touching(z, L)).sort((a, b) => a.priceM - b.priceM)
    const grass = near.find((z) => z.terrain === 'grass') ?? near[0]!
    const forest = near.find((z) => z.terrain === 'forest')
    await page.keyboard.press('Escape')
    await settle()
    if (forest) {
      await clickZone(forest.zone)
      await shot('2-view-forest-held')
      await page.keyboard.press('Escape')
      await settle()
    }
    await clickZone(grass.zone)
    await shot('2-view-grass-held')
    await clickZone(grass.zone)
    await settle()
    await page.click('.il .lots [data-lot="gallimimus"]')
    await clickZone(grass.zone)
    await page.click('.il .zg.sel [data-set="tours"]')
    await away()
    await month()
    await page.click('.il .lots [data-lot="velociraptor"]')
    await clickZone(grass.zone)
    await away()
    // Months on until the first red head (the keep's line), or the beds fill (the letter's ring).
    let red = false
    let full = false
    for (let m = 0; m < 10 && !(red && full); m++) {
      await month()
      const v = await page.evaluate(() => window.__island!.view())
      if (!full && v.landing.bedsFull) {
        full = true
        await away()
        await shot('2-beds-full')
      }
      if (!red && v.zones.some((z) => (z.open?.sign?.pack?.red ?? 0) > 0)) {
        red = true
        await select(grass.zone)
        await away()
        await shot('2-red-head')
        for (const k of ['suggest', 'off'] as const) {
          if (await page.$(`.il .zg.sel [data-keep="${k}"]`)) {
            await page.hover(`.il .zg.sel [data-keep="${k}"]`)
            await shot(`2-keep-${k}-hover`)
          }
        }
      }
    }
    // Step 4: the painted kind loose in its herd, from where the player stands (the landing's distance) and close.
    await page.keyboard.press('Escape')
    await settle()
    await away()
    await shot('4-herd-coats')
    await select(grass.zone)
    for (const s of ['roam', 'hunt', 'locked'] as const) {
      if (await page.$(`.il .zg.sel [data-set="${s}"]:not(.lit)`)) {
        await page.hover(`.il .zg.sel [data-set="${s}"]`)
        await shot(`2-${s}-hover`)
      }
    }
    // Locked on the landing: its pens are why it earns.
    await select(landing)
    if (await page.$('.il .zg.sel [data-set="tours"]:not(.lit)')) {
      await page.click('.il .zg.sel [data-set="tours"]')
      await settle()
    }
    if (await page.$('.il .zg.sel [data-set="locked"]:not(.lit)')) {
      await page.hover('.il .zg.sel [data-set="locked"]')
      await shot('2-locked-landing-hover')
    }
    await away()
    await shot('2-build-bar')
    const bare = await page.$('.il .build button.bare')
    if (bare) {
      await bare.hover()
      await shot('2-build-bar-hover')
    }
  }

  if (doing('found')) {
    // The sign past its rows: one kind's "+N" with its head.
    const more = findIsland((v) => v.zones.some((z) => (z.open?.sign?.prey?.more ?? 0) + (z.open?.sign?.pack?.more ?? 0) > 0))
    if (more) {
      await load(more.island)
      const v = islandView(more.island)
      const z = v.zones.find((x) => (x.open?.sign?.prey?.more ?? 0) + (x.open?.sign?.pack?.more ?? 0) > 0)!
      await select(z.zone)
      await away()
      await shot('2-more-heads', more.who)
    }
    // The investors' T. rex: the head beside the letter, the lot lit on the bar.
    const rex = findIsland((v) => v.bar.kind === 'letter' && v.bar.next === 'rex')
    if (rex) {
      await load(rex.island)
      await page.keyboard.press('Escape')
      await settle()
      await away()
      await shot('2-rex-lit', rex.who)
    }
    // A meet, a bridge and a miss as moments on the letter: loaded the month before, the screen ends the month itself.
    for (const [how, want] of [['bridged', (v: IslandView) => v.bar.kind === 'letter' && v.bar.letter.bridged]] as const) {
      let found: { at: Island; before: Island; who: string } | null = null
      for (let s = 1; s <= 6 && !found; s++) for (const p of ISLAND_PLAYERS) {
        const r = islandBefore(p, s, want)
        if (r) { found = { ...r, who: `${p} seed ${s} month ${r.at.month + 1}` }; break }
      }
      if (!found) continue
      await load(found.before)
      await page.keyboard.press('Escape')
      await settle()
      await away()
      await month()
      await page.waitForTimeout(200)
      await writeFile(join(out, `5-${how}-moment.jpg`), await page.screenshot({ type: 'jpeg', quality: 86 }))
      console.log(`5-${how}-moment (${found.who}): [${await page.evaluate(() => document.querySelector('.il .letter')?.textContent?.trim() ?? '')}] drops [${await page.evaluate(() => [...document.querySelectorAll('.il .drop')].map((d) => d.textContent).join(' '))}]`)
    }
    // The day's end (rule 14's part N on island 6, which the third cold player took for a freeze): its line, nothing opens.
    {
      let cut: { before: Island; act: IslandAct; who: string } | null = null
      for (const p of ISLAND_PLAYERS) {
        let isl = islandGameAtTheCut(6, p).landed
        while (!cut && !isl.cut && isl.month < PLAYER_RULES.monthsMost) {
          for (const a of planMonth(p, isl)) {
            const r = islandClick(isl, a)
            if (!r.ok) {
              if (ISLAND_STYLE[p].waits && r.refusal.code === 'cash') break
              continue
            }
            if (r.island.cut) {
              cut = { before: isl, act: a, who: `${p} seed 6 month ${isl.month + 1}` }
              break
            }
            isl = r.island
          }
          if (cut || isl.cut) break
          isl = endMonth(isl).island
        }
        if (cut) break
      }
      if (cut) {
        await load(cut.before)
        await page.keyboard.press('Escape')
        await settle()
        await page.evaluate((c) => window.__island!.act(c as never), cut.act)
        await clockOn(page, ISLAND_LOOK.monthSeconds)
        const ours = await page.evaluate(() => window.__island!.view().landing.zone)
        const p = await zoneAt(page, ours)
        await page.mouse.click(p.x, p.y)
        await settle()
        await shot('5-day-over', cut.who)
      }
    }
    // The restaurant arriving: the month after a pack was cut to its keep, lit on the bar with its line, then built and paying.
    // Loaded the month before, so the screen ends the month that lights it and the assistant says its line then.
    const lit = (v: IslandView) => v.zones.some((z) => (z.open?.build ?? []).some((p) => p.what === 'restaurant' && p.lit))
    const kitchen = (() => {
      for (let s = 1; s <= 6; s++) for (const p of ISLAND_PLAYERS) {
        const r = islandBefore(p, s, lit)
        if (r) return { ...r, who: `${p} seed ${s} month ${r.at.month + 1}` }
      }
      return null
    })()
    if (kitchen) {
      await load(kitchen.before)
      await month()
      const v = islandView(kitchen.at)
      const z = v.zones.find((x) => (x.open?.build ?? []).some((p) => p.what === 'restaurant' && p.lit))!
      await select(z.zone)
      await away()
      await shot('3-restaurant-lit', kitchen.who)
      const b = await page.$('.il .build [data-piece="restaurant"]')
      if (b) {
        await b.click()
        await settle()
        await away()
        await shot('3-restaurant-built')
        await clockOn(page, ISLAND_LOOK.monthSeconds - (await page.evaluate(() => window.__island!.inMonth())))
        await page.waitForTimeout(300)
        await shot('3-restaurant-takings')
      }
    }
  }

  if (doing('night')) {
    // A pen the night broke, and when it mends: the follower's island at the cut, its night laid, the morning after.
    const g = islandGameAtTheCut(1, 'follower')
    const night = islandNight(g.island)
    const pen = night.placed.find((p) => p.from === 'pen')
    const pack = night.placed.find((p) => p.from === 'pack')
    const broken = night.placed.filter((p) => p.from === 'pen' && p.id !== pen?.id).slice(0, 2).map((p) => p.id)
    const dead = [...(pack ? [{ home: pack.id, count: 2 }] : []), ...(pen ? [{ home: pen.id, count: 1 }] : [])]
    const after = islandMorningAfter(g.island, night, { ending: 'contain', way: 'plane', broken, dead, fallen: [] })
    const v = islandView(after)
    const z = v.zones.find((x) => x.pens.some((p) => p.mendsAt !== undefined))
    console.log(`night: broken pens ${v.zones.flatMap((x) => x.pens.filter((p) => p.mendsAt !== undefined).map((p) => `${p.name} mends ${p.mendsAt}`)).join(', ') || 'none'}`)
    await load(after, true)
    await away()
    await shot('3-broken-pen-far')
    if (z) {
      // Close by the wheel over the pens, not by a selection, whose switch and keep would stand over their tags.
      const c = await zoneAt(page, z.zone)
      await page.mouse.move(c.x, c.y)
      for (let i = 0; i < 3; i++) {
        await page.mouse.wheel(0, -240)
        await settle()
      }
      const tag = await page.evaluate(() => {
        const r = document.querySelector('.il .tags .tag.broken')?.getBoundingClientRect()
        return r ? { x: r.left + r.width / 2, y: r.bottom + 40 } : null
      })
      if (tag) {
        await page.mouse.move(tag.x, tag.y)
        for (let i = 0; i < 2; i++) {
          await page.mouse.wheel(0, -240)
          await settle()
        }
      }
      await away()
      await shot('3-broken-pen-close')
      await month()
      await shot('3-pen-mended-close')
    }
  }
})
