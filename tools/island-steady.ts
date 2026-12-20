// Round five, step 2, a part of `pnpm check:island` (`--only=steady`): nothing a player can press moves under a pointer
// that rests (the third cold player, docs/play/island-aa: a second T. rex for $31M; stranger local-10, on the owner's
// Mac: Hunt for Tours as the view slid, Station for Field as the row reshuffled, land for Fence at the month's roll, and a
// zone bought in one click by an old "Click again to buy"). Each case rests the pointer where a person would, lets the
// thing happen that moved the screen (a month's roll, a setting, the T. rex arriving, the view gliding in to a zone, the
// pointer leaving held land), and fails when a button's box moved under it or a press then acted on something else.
import type { Page } from 'playwright'
import { ISLAND_PLAYERS, ISLAND_STYLE } from '../src/core/data/islandPlayers.ts'
import { ISLAND_LOOK } from '../src/core/data/islandLook.ts'
import { endMonth } from '../src/core/island/month.ts'
import { planMonth } from '../src/core/island/players.ts'
import { encodeIsland } from '../src/core/island/save.ts'
import type { Island } from '../src/core/island/state.ts'
import { islandClick, islandView } from '../src/core/island/view.ts'
import { islandGameAtTheCut } from '../src/core/testing/islands.ts'
import type { IslandHooks } from '../src/game/island/islandScreen.ts'

declare global {
  interface Window { __island?: IslandHooks }
}

type Box = readonly [number, number, number, number]
type Pt = { readonly x: number; readonly y: number }

/** The island a scripted player has made by the start of `month` (core's planMonth, as players.ts plays it), or null if cut before. */
function playedTo(seed: number, player: (typeof ISLAND_PLAYERS)[number], until: (isl: Island) => boolean): Island | null {
  let isl = islandGameAtTheCut(seed, player).landed
  for (let guard = 0; guard < 40; guard++) {
    if (until(isl)) return isl
    for (const a of planMonth(player, isl)) {
      const r = islandClick(isl, a)
      if (!r.ok) {
        if (ISLAND_STYLE[player].waits && r.refusal.code === 'cash') break
        continue
      }
      if (r.island.cut) return null
      isl = r.island
    }
    const next = endMonth(isl).island
    if (next.cut) return null
    isl = next
  }
  return null
}

export async function steady(page: Page, url: (file: string) => string, fail: (s: string) => void): Promise<void> {
  const clockOn = (s: number) => page.evaluate((x) => window.__island!.seconds(x), s)
  const glided = () => clockOn(ISLAND_LOOK.glideSeconds + 0.05)
  const open = async (seed: number, isl: Island): Promise<void> => {
    await page.goto(url(`?island=1&seed=${seed}&headless=1`))
    await page.waitForFunction(() => window.__island !== undefined, null, { timeout: 120_000 })
    await page.evaluate((t) => window.__island!.load(t), encodeIsland(isl, 0))
    await glided()
  }
  /** Every button a press can land on now, by what it does (its data- attributes), with its box. */
  const boxes = (): Promise<Record<string, Box>> => page.evaluate(() => {
    const out: Record<string, [number, number, number, number]> = {}
    for (const b of document.querySelectorAll<HTMLElement>('.il .bar-bottom button, .il .zg.sel [data-set], .il .zg.sel [data-keep]')) {
      if (b.closest('[hidden]') || getComputedStyle(b).visibility === 'hidden' || b.getClientRects().length === 0) continue
      const key = [...b.attributes].filter((a) => a.name.startsWith('data-')).map((a) => `${a.name}=${a.value}`).join(',')
      const r = b.getBoundingClientRect()
      out[key] = [r.left, r.top, r.width, r.height]
    }
    return out
  })
  /** What a press at `p` would land on: a button by what it does, a zone, or nothing. */
  const under = (p: Pt): Promise<string> => page.evaluate((q) => {
    const t = document.elementFromPoint(q.x, q.y)
    const b = t?.closest('button')
    if (b && getComputedStyle(b).visibility !== 'hidden') return [...b.attributes].filter((a) => a.name.startsWith('data-')).map((a) => `${a.name}=${a.value}`).join(',')
    const z = t?.closest('[data-zone]')?.getAttribute('data-zone')
    return z ? `zone ${z}` : 'nothing'
  }, p)
  const words = (): Promise<string> => page.evaluate(() => [...document.querySelectorAll('.il .bar-bottom button')].map((b) => `${b.className}|${b.textContent}`).join('/'))
  const middle = async (sel: string): Promise<Pt | null> => page.evaluate((s) => {
    const r = document.querySelector(s)?.getBoundingClientRect()
    return r && r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null
  }, sel)
  const zoneSpot = (zone: number): Promise<Pt> => page.evaluate((z) => {
    const poly = document.querySelector<SVGPolygonElement>(`.il svg.zones polygon[data-zone="${z}"]`)!
    const b = poly.getBoundingClientRect()
    const c = window.__island!.zoneAt(z)
    const spots = [[0, 0], [0, 0.22], [0, -0.22], [0.2, 0], [-0.2, 0], [0.12, 0.18], [-0.12, 0.18]].map(([fx, fy]) => ({ x: c.x + fx! * b.width, y: c.y + fy! * b.height }))
    return spots.find((q) => document.elementFromPoint(q.x, q.y) === poly) ?? c
  }, zone)
  const selectZone = async (zone: number): Promise<boolean> => {
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    await glided()
    const p = await zoneSpot(zone)
    await page.mouse.move(p.x, p.y)
    await page.mouse.click(p.x, p.y)
    await glided()
    return (await page.evaluate(() => window.__island!.selected())) === zone
  }
  /** The boxes that moved between two readings (present in both), as "what: dx,dy". */
  const movedBetween = (a: Record<string, Box>, b: Record<string, Box>): string[] =>
    Object.keys(a).filter((k) => b[k] && a[k]!.some((v, i) => Math.abs(v - b[k]![i]!) > 0.5)).map((k) => `${k} by ${(b[k]![0] - a[k]![0]).toFixed(0)},${(b[k]![1] - a[k]![1]).toFixed(0)}`)

  const SEED = 6
  const player = 'follower' as const

  // 1. A month's roll, the pointer resting on the build bar (local-10: Station for Field, land for Fence).
  {
    const isl = playedTo(SEED, player, (i) => i.month >= 8 && islandView(i).zones.filter((z) => z.land === 'ours').length >= 3)
    if (!isl) fail(`No island of the ${player} on seed ${SEED} reaches month 8 with three zones: the month's roll under a resting pointer is not checked.`)
    else {
      await open(SEED, isl)
      const v = islandView(isl)
      const zone = v.zones.filter((z) => z.open).sort((a, b) => b.open!.build.length - a.open!.build.length)[0]!.zone
      if (!(await selectZone(zone))) fail(`A click on zone ${zone} of ours did not select it: the month's roll under a resting pointer is not checked.`)
      else {
        const pieces = await page.$$eval('.il .build button[data-piece]', (bs) => bs.length)
        const at = await middle(`.il .build button[data-piece]:nth-child(${Math.max(1, Math.ceil(pieces / 2))})`)
        if (!at) fail(`Zone ${zone} selected showed no build bar: the month's roll under a resting pointer is not checked.`)
        else {
          await page.mouse.move(at.x, at.y)
          const b0 = await boxes()
          const u0 = await under(at)
          const w0 = await words()
          const moved: string[] = []
          let changed = 0
          let w = w0
          for (let m = 0; m < 6; m++) {
            await clockOn(ISLAND_LOOK.monthSeconds)
            const now = await words()
            if (now !== w) changed++
            w = now
            moved.push(...movedBetween(b0, await boxes()))
            // A button that goes leaves its place empty under the pointer: a press there does nothing.
            const u = await under(at)
            if (u !== u0 && u !== 'nothing') moved.push(`under the pointer ${u0} became ${u}`)
            if ((await page.evaluate(() => window.__island!.view().cut)) !== null) break
          }
          if (moved.length) fail(`Six months rolled with the pointer resting on zone ${zone}'s build bar (on ${u0}) and buttons moved under it: ${[...new Set(moved)].slice(0, 4).join('; ')}. Nothing in the bar moves while the pointer is over it (islandScreen.ts place).`)
          // A press now lands on what the pointer rested on: never on land behind, never another piece.
          const cash = await page.evaluate(() => window.__island!.view().cashM)
          await page.mouse.down()
          await page.mouse.up()
          const tip = await page.evaluate(() => document.querySelector<HTMLElement>('.il .tip.pinned:not([hidden])')?.innerText ?? '')
          if (/again/i.test(tip)) fail(`After six months' roll a press on ${u0} held land behind the bar ("${tip.replace(/\s+/g, ' ')}").`)
          const cashAfter = await page.evaluate(() => window.__island!.view().cashM)
          console.log(`  six months rolled under a pointer resting on ${u0} (zone ${zone}): the bar's words changed ${changed} times, ${moved.length} moves; a press then spent ${(cash - cashAfter).toFixed(1)}`)
          // Off the bar, it is laid out anew.
          await page.mouse.move(at.x, 100)
          await clockOn(0.05)
          const held = await page.$$eval('.il .bar-bottom button.kept, .il .bar-bottom button.gone', (bs) => bs.length)
          if (held) fail(`With the pointer off the bar ${held} buttons still stand pinned or empty: the bar is laid out anew when the pointer leaves (islandScreen.ts barEl pointerleave).`)
        }
      }
    }
  }

  // 2. A setting picked on the switch, the pointer staying on it; then with the pointer resting on the bar.
  {
    const isl = playedTo(SEED, player, (i) => i.month >= 4 && islandView(i).zones.some((z) => z.open && z.zone !== islandView(i).landing.zone))
    const v = isl && islandView(isl)
    const z = v?.zones.find((q) => q.open && q.zone !== v.landing.zone && q.open.switch.some((s) => !s.lit && s.offer.ok))
    if (!isl || !z) fail(`No island of the ${player} on seed ${SEED} has a zone off the landing with a setting to pick: a setting under a resting pointer is not checked.`)
    else {
      await open(SEED, isl)
      if (await selectZone(z.zone)) {
        const to = z.open!.switch.find((s) => !s.lit && s.offer.ok)!.setting
        const at = (await middle(`.il .zg.sel [data-set="${to}"]`))!
        await page.mouse.move(at.x, at.y)
        const b0 = await boxes()
        await page.mouse.down()
        await page.mouse.up()
        await clockOn(0.5)
        const lit = await page.evaluate((s) => document.querySelector(`.il .zg.sel [data-set="${s}"]`)?.classList.contains('lit') ?? false, to)
        if (!lit) fail(`A press on ${to} on zone ${z.zone}'s switch did not set it.`)
        const sw = movedBetween(Object.fromEntries(Object.entries(b0).filter(([k]) => k.startsWith('data-set'))), await boxes())
        const u = await under(at)
        if (sw.length || u !== `data-set=${to}`) fail(`Picking ${to} on zone ${z.zone} moved the switch under the pointer (${sw.join('; ') || `now over ${u}`}).`)
        // The bar under a resting pointer as the setting changes (the third cold player: "after picking Tours").
        const back = z.open!.setting
        const pieces = await page.$$eval('.il .build button[data-piece]', (bs) => bs.length)
        const on = await middle(`.il .build button[data-piece]:nth-child(${pieces})`)
        if (on) {
          await page.mouse.move(on.x, on.y)
          const b1 = await boxes()
          const u1 = await under(on)
          await page.evaluate(([zone, s]) => window.__island!.act({ do: 'set', zone: zone as number, to: s as never }), [z.zone, back] as const)
          await clockOn(0.1)
          const bar = movedBetween(b1, await boxes())
          const u2 = await under(on)
          if (bar.length || u2 !== u1) fail(`Setting zone ${z.zone} back to ${back} moved the build bar under a resting pointer (${bar.slice(0, 3).join('; ') || `${u1} became ${u2}`}).`)
          console.log(`  ${to} picked on zone ${z.zone} with the pointer staying: the switch held (${sw.length} moves); back to ${back} with the pointer on ${u1}: the bar held (${bar.length} moves)`)
        }
      } else fail(`A click on zone ${z.zone} of ours did not select it: a setting under a resting pointer is not checked.`)
    }
  }

  // 3. The T. rex arriving on the animal bar under a resting pointer (the third cold player's second T. rex).
  {
    let found: Island | null = null
    for (const p of ISLAND_PLAYERS) {
      found = playedTo(SEED, p, (i) => !islandView(i).rexAsked && islandView(endMonth(i).island).rexAsked && islandView(i).hunter?.wants?.species !== 'tyrannosaurus')
      if (found) break
    }
    if (!found) console.log(`  the T. rex arriving: no scripted player on seed ${SEED} stands a month before the investors ask for one; not checked`)
    else {
      await open(SEED, found)
      await page.keyboard.press('Escape')
      await glided()
      const at = await middle('.il .lots button[data-lot]:last-child')
      if (!at) fail('The animal bar showed no lot: the T. rex arriving is not checked.')
      else {
        await page.mouse.move(at.x, at.y)
        const b0 = await boxes()
        const u0 = await under(at)
        const inMonth = await page.evaluate(() => window.__island!.inMonth())
        await clockOn(ISLAND_LOOK.monthSeconds - inMonth + 0.1)
        const asked = await page.evaluate(() => window.__island!.view().rexAsked)
        const moved = movedBetween(b0, await boxes())
        const u1 = await under(at)
        if (!asked) fail('The month that should have asked for a T. rex did not, on the page.')
        if (moved.length || u1 !== u0) fail(`The T. rex arrived on the animal bar under a pointer resting on ${u0} and the row moved (${moved.slice(0, 3).join('; ') || `${u0} became ${u1}`}).`)
        await page.mouse.move(at.x, 120)
        await clockOn(0.05)
        const rex = await page.$('.il .lots button[data-lot="tyrannosaurus"]:not(.gone)')
        if (!rex) fail('With the pointer off the bar the T. rex the investors asked for is not on it.')
        console.log(`  the T. rex arrived under a pointer resting on ${u0}: ${moved.length} moves; on the bar once the pointer left: ${rex !== null}`)
      }
    }
  }

  // 4. The view gliding in to a zone: no button shows until it stands where it stays (local-10: Hunt bought for Tours).
  {
    const isl = playedTo(SEED, player, (i) => i.month >= 4 && islandView(i).zones.filter((z) => z.open).length >= 2)
    if (isl) {
      await open(SEED, isl)
      await page.evaluate(() => window.__island!.glideAlways())
      const v = islandView(isl)
      const zone = v.zones.find((z) => z.open && z.zone !== v.landing.zone)!.zone
      await page.keyboard.press('Escape')
      await page.keyboard.press('Escape')
      await glided()
      const p = await zoneSpot(zone)
      await page.mouse.move(p.x, p.y)
      await page.mouse.click(p.x, p.y)
      const seen: Record<string, Box>[] = []
      for (let t = 0; t < ISLAND_LOOK.glideSeconds + 0.2; t += 0.05) {
        seen.push(await boxes())
        await clockOn(0.05)
      }
      seen.push(await boxes())
      const moved = seen.slice(1).flatMap((b, i) => movedBetween(seen[i]!, b).filter((k) => k.startsWith('data-set') || k.startsWith('data-keep')))
      const shown = seen.filter((b) => Object.keys(b).some((k) => k.startsWith('data-set'))).length
      if (!shown) fail(`Zone ${zone} selected from the whole island never showed its switch.`)
      if (moved.length) fail(`The view glided in to zone ${zone} with its switch showing and moving (${[...new Set(moved)].slice(0, 3).join('; ')}): a button shows only where it stays.`)
      console.log(`  the view glided in to zone ${zone}: the switch showed in ${shown} of ${seen.length} readings, ${moved.length} moves`)
    }
  }

  // 5. Land held by a first click is let go when the pointer leaves it, and at the month's roll (local-10's one-click buy).
  {
    const isl = playedTo(SEED, player, (i) => i.month >= 2)
    const v = isl && islandView(isl)
    const wild = v?.zones.filter((z) => z.land === 'wild' && z.take.ok) ?? []
    if (!isl || wild.length < 2) fail(`No island of the ${player} on seed ${SEED} has two wild zones to take: held land is not checked.`)
    else {
      await open(SEED, isl)
      const [a, b] = [wild[0]!.zone, wild[1]!.zone]
      const pa = await zoneSpot(a)
      const pb = await zoneSpot(b)
      const land = () => page.evaluate((z) => window.__island!.view().zones[z]!.land, a)
      await page.mouse.move(pa.x, pa.y)
      await page.mouse.click(pa.x, pa.y)
      await page.mouse.move(pb.x, pb.y, { steps: 4 })
      await page.mouse.move(pa.x, pa.y, { steps: 4 })
      await page.mouse.click(pa.x, pa.y)
      const left = await land()
      if (left !== 'wild') fail(`Wild zone ${a} was clicked once, the pointer went over zone ${b} and came back, and one more click bought it: held land is let go when the pointer leaves it (islandScreen.ts hoverOn).`)
      await page.mouse.move(pb.x, pb.y, { steps: 4 })
      await page.mouse.move(pa.x, pa.y, { steps: 4 })
      await page.mouse.click(pa.x, pa.y)
      const inMonth = await page.evaluate(() => window.__island!.inMonth())
      await clockOn(ISLAND_LOOK.monthSeconds - inMonth + 0.1)
      await page.mouse.click(pa.x, pa.y)
      const rolled = await land()
      if (rolled !== 'wild') fail(`Wild zone ${a} was clicked once, the month rolled, and one more click bought it at the new month's price: held land is let go at the month's roll.`)
      console.log(`  held land: after the pointer left it ${left}, after the month rolled ${rolled}`)
    }
  }
}
