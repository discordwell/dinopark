/**
 * Looks at one thing of the island on its page, played with the mouse as somebody plays it, and says what stood there:
 *   OUT=shots node tools/areas/look.ts [thing ...]        range  the range with its herd and pack: a gondola drawn over them, its card, the chase, a train
 *   wish  the hatchery's sign, the animal drawn and pinned; shop  what is for sale, till when; class  who stands at a rail; room  one beside another; window  a pool before a resort
 * `DRIVE_NO_BUILD=1` where dist/ is built. On a machine with a build (dinopark's worker), never beside another one.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { areaAct, type AreaAct } from '../../src/core/areas/acts.ts'
import { besideIt, spotsFor } from '../../src/core/areas/partyAsks.ts'
import { seenSo } from '../../src/core/areas/parties.ts'
import { placeFor } from '../../src/core/areas/places.ts'
import { viewCells } from '../../src/core/areas/reading.ts'
import { lent } from '../../src/core/areas/site.ts'
import { nextOut } from '../../src/core/areas/escapes.ts'
import type { Area, Isle } from '../../src/core/areas/state.ts'
import { HATCHERY, areaSpec, type HeartId } from '../../src/core/data/areas.ts'
import { pointAt, trainAt } from '../../src/core/frontback/coaster.ts'
import { readCoasters } from '../../src/core/frontback/coasterRead.ts'
import { cellOf, penEnds } from '../../src/core/frontback/park.ts'
import { createRng } from '../../src/core/rng.ts'
import { lineClock } from '../../src/core/running/clock.ts'
import { goodCoaster } from '../../src/core/running/coasterBuilders.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import type { RunHooks } from '../../src/game/running/runGame.ts'
import type { ControlHooks } from '../../src/game/control/controlScreen.ts'
import { driveBuild } from '../drive.ts'

declare global { interface Window { __areas?: AreasHooks; __run?: RunHooks; __control?: ControlHooks } }
const out = process.env.OUT ?? 'shots', things = process.argv.slice(2)
mkdirSync(out, { recursive: true })

await driveBuild(3000, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const step = (s: number): Promise<void> => page.evaluate((n) => { for (let left = n; left > 0.001;) { const d = Math.min(left, left > 1 ? 0.1 : 0.05); window.__areas!.step(d); left -= d } }, s)
  const words = (q: string): Promise<string> => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.innerText.trim().replace(/\s*\n\s*/g, ' / ')).join(' || ').slice(0, 1200), q)
  const click = async (x: number, y: number): Promise<void> => { await page.mouse.move(x - 7, y - 3); await page.mouse.move(x, y); await step(0.25); await page.mouse.down(); await step(0.05); await page.mouse.up(); await step(0.35) }
  const press = async (q: string, has = ''): Promise<boolean> => {
    const p = await page.evaluate(([s, h]) => { const e = [...document.querySelectorAll<HTMLElement>(s!)].find((b) => b.getBoundingClientRect().width > 0 && (b.textContent ?? '').includes(h!)); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } }, [q, has])
    if (!p) { console.log('nothing to press', q, has); return false }
    await click(p.x, p.y)
    return true
  }
  const shot = async (n: string): Promise<void> => { await page.screenshot({ path: join(out, `${n}.jpg`), type: 'jpeg', quality: 80 }); console.log('shot', n) }
  const open = async (query: string): Promise<void> => { await page.goto(url(`index.html?${query}&headless=1`)); await page.waitForFunction(() => window.__areas !== undefined, undefined, { timeout: 180_000 }); await step(0.8) }
  const act = (a: AreaAct): Promise<boolean> => page.evaluate((x) => window.__areas!.act(x), a)
  /** Where a place of an area, in its squares, is on the page. */
  const at = (id: HeartId, x: number, y: number): Promise<{ x: number; y: number }> => page.evaluate(([a, b]) => window.__areas!.pageOf(a!, b!), [areaSpec(id).x + x * 24, areaSpec(id).z + y * 24])
  const look = async (id: HeartId, x: number, y: number, half: number): Promise<void> => { await page.evaluate(([i, v]) => { window.__areas!.enter(i as never); window.__areas!.look(v as never) }, [id, { x: areaSpec(id).x + x * 24, z: areaSpec(id).z + y * 24, half }] as const); await step(0.2) }
  /** The island as it stands on the page, and one area of it. */
  const wholeNow = async (): Promise<Isle> => JSON.parse(await page.evaluate(() => JSON.stringify(window.__areas!.isle(), (_, v) => (ArrayBuffer.isView(v) ? { cells: [...(v as Uint8Array)] } : v))), (k, v) => (v?.cells && ['kind', 'owner', 'pathParent', 'laneParent'].includes(k) ? (k === 'kind' ? Uint8Array.from(v.cells) : Int16Array.from(v.cells)) : v)) as Isle
  const areaNow = async (id: HeartId): Promise<Area> => (await wholeNow()).areas.find((a) => a.id === id)!

  /** The island on the page with something of it as a check wants it. */
  const with_ = (f: string, arg: unknown = null): Promise<void> => page.evaluate(([body, a]) => { const run = window.__areas!.run() as unknown as { isle: unknown }; run.isle = (new Function('isle', 'arg', body as string) as (i: unknown, a: unknown) => unknown)(run.isle, a) }, [f, arg] as const)
  const isleNow = (): Promise<{ readonly day: number; readonly crates: readonly { readonly key: number; readonly name: string; readonly who?: number }[]; readonly areas: readonly { readonly id: HeartId; readonly site: { readonly pens: readonly { readonly id: number; readonly name: string; readonly species: string; readonly who?: number; readonly corner: number }[] }; readonly resorts: readonly { readonly id: number; readonly corner: number }[] }[] }> => page.evaluate(() => JSON.parse(JSON.stringify(window.__areas!.isle())) as never)

  if (things.includes('wish')) {
    await open('areas=1&days=1&seed=4&cash=70')
    await page.keyboard.press('Space')
    await page.evaluate(() => window.__areas!.look({ x: 1400, z: 860, half: 1000 })); await step(1)
    console.log('signs', await words('.ar .area'))
    await shot('wish-sign')
    await press('.ar .area .wish'); await step(0.5)
    await press('.breed.book [data-b="kind"][data-v="tyrannosaurus"]')
    await press('.breed.book [data-b="copy"][data-t="crown"]')
    await press('.breed.book [data-b="tin"][data-side="0"][data-v="violet"]'); await press('.breed.book [data-b="tin"][data-side="1"][data-v="rust"]')
    await step(0.6); console.log('page', await words('.breed.book')); await shot('wish-page')
    await press('.breed.book [data-b="pin"]'); await step(1)
    console.log('pinned', await words('.ar .area .wish'), '|', await words('.breed.wantstrip')); await shot('wish-pinned')
  }
  if (things.includes('shop')) {
    await open('areas=1&days=3&seed=2')
    await page.keyboard.press('Space')
    await with_('return { ...isle, cashM: arg, loanM: 0 }', 9)
    await act({ do: 'want', want: { species: 'gallimimus', name: 'Kevzilla', genes: { crown: ['crest', 'crest'], marking: ['stripes', 'stripes'] } } } as never)
    await look('landing', 15, 10, 200)
    await press('.ar .tools [data-a="tab"][data-v="animals"]')
    console.log('shop', await words('.ar .tools'))
    await press('.ar .tools .tile', 'Gallimimus'); await step(1)
    console.log('in hand', await words('.ar .tools .foot')); await shot('shop')
  }
  if (things.includes('class')) {
    await open('areas=1&days=4&seed=3&cash=60')
    const at4 = await isleNow(), pen = at4.areas[0]!.site.pens.find((p) => p.who !== undefined)!
    await with_('return { ...isle, given: [{ kind: "class", nth: 0, species: arg.species, name: arg.name, who: arg.who, on: isle.day, came: true }] }', pen)
    await page.evaluate(() => { window.__areas!.skip(500); window.__areas!.answer() })
    await with_('return { ...isle, given: isle.given.map((g) => ({ ...g, on: isle.day })) }')
    const stood = (await areaNow('landing')).site.pens.find((p) => p.id === pen.id)!, front = penEnds(stood).front
    await look('landing', front % 30, Math.floor(front / 30), 62); await step(1)
    await shot('class')
  }
  if (things.includes('room')) {
    await open('areas=1&days=5&seed=3')
    await page.keyboard.press('Space')
    await with_('return { ...isle, cashM: arg, loanM: 0 }', 90)
    // Of the pairs there are, one whose place is there, and one for whom a click makes it.
    const whole_ = await wholeNow(), all = whole_.areas[0]!.site.pens.filter((p) => p.who !== undefined), kinds = new Map<string, readonly [(typeof all)[number], (typeof all)[number]]>()
    for (const a of all) for (const b of all) {
      const p = { who: [a.who!, b.who!], how: 'rail' as const }, out_ = a === b || seenSo(whole_, p) || kinds.size > 2 ? null : areaAct({ ...whole_, cashM: 900 }, { do: 'crate', area: 'landing', pen: a.id })
      if (!out_?.ok) continue
      const crate = out_.isle.crates.find((x) => x.who === a.who)!
      const found = placeFor(out_.isle, 'landing', { part: { pen: crate.species, genes: crate.genes }, ignore: -1, act: (area, corner, turn) => ({ do: 'uncrate', area, crate: crate.key, corner, turn }), asks: (i, into) => spotsFor(i, p, { who: a.who!, crate }, into), both: (after, into) => besideIt(after, p, a.who!, into) })
      const kind = found.best && found.best.way.fed > 0 ? 'here' : found.makes ? 'makes' : found.both ? 'both' : 'none'
      if (!kinds.has(kind)) kinds.set(kind, [a, b])
    }
    for (const [kind, [a, b]] of kinds) {
      if (kind === 'none') continue
      await with_('return { ...arg.isle, crates: arg.isle.crates, cashM: 90, areas: isle.areas, party: { kind: "sees", nth: 0, how: "rail", on: isle.day + 1, by: isle.day + 5, paysM: 25, costM: 3, who: arg.who, friend: { kind: "film", nth: 0 } } }', { who: [a.who, b.who], isle: JSON.parse(JSON.stringify({ ...whole_, areas: [] })) })
      await act({ do: 'crate', area: 'landing', pen: a.id })
      await look('landing', 15, 10, 230)
      await press('.ar .tools [data-a="tab"][data-v="animals"]'); await press('.ar .tools .crates .tile', a.name)
      for (let i = 0; i < 40; i++) await step(0.1)
      console.log('room', kind, a.name, 'by', b.name, await words('.ar .tools .foot'), '| signs', await words('.ar .chip.here')); await shot(`room-${kind}`)
      await page.keyboard.press('Escape'); await step(0.3)
      await act({ do: 'uncrate', area: 'landing', crate: (await isleNow()).crates.find((x) => x.who === a.who)!.key, corner: a.corner, turn: a.turn })
    }
    if (process.env.PAIR !== '1') return
    const on = await isleNow(), pens = on.areas[0]!.site.pens.filter((p) => p.who !== undefined)
    await with_('return { ...isle, party: { kind: "sees", nth: 0, how: "rail", on: isle.day + 1, by: isle.day + 5, paysM: 25, costM: 3, who: arg, friend: { kind: "film", nth: 0 } } }', [pens[0]!.who, pens.at(-1)!.who])
    await act({ do: 'crate', area: 'landing', pen: pens[0]!.id })
    await look('landing', 15, 10, 230)
    await press('.ar .tools [data-a="tab"][data-v="animals"]')
    await press('.ar .tools .crates .tile', pens[0]!.name)
    for (let i = 0; i < 25; i++) await step(0.1)
    console.log('room', await words('.ar .tools .foot'), '| signs', await words('.ar .chip.here')); await shot('room')
  }
  if (things.includes('window')) {
    // The first island with a pen before a window.
    for (const seed of [3, 4, 5, 6, 7, 8]) {
      await open(`areas=1&days=6&seed=${seed}&cash=60`)
      const on = await areaNow('landing')
      if (on.resorts.some((r) => viewCells(r).some((c) => on.site.pens.some((p) => p.id === on.site.owner[c])))) break
    }
    await page.keyboard.press('Space')
    await with_('return { ...isle, cashM: arg, loanM: 0 }', 60)
    await look('landing', 15, 10, 150)
    await press('.ar .tools [data-a="tab"][data-v="garden"]')
    console.log('garden', await words('.ar .tools'))
    await press('.ar .tools button', 'Pool'); await step(0.5); await shot('window-hand')
    const a = await areaNow('landing')
    // Over the squares of the pens that a window looks on, till one of them says what it has of it.
    outer: for (const r of a.resorts) for (const c of viewCells(r)) if (a.site.pens.some((p) => p.id === a.site.owner[c])) for (const [dx, dy] of [[0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]] as const) {
      const g = await at('landing', (c % 30) + dx, Math.floor(c / 30) + dy)
      await page.mouse.move(g.x, g.y); await step(0.06)
      const says = await words('.ar .tip, .run-hand'); if (process.env.SAY) console.log(c, says)
      if (says.includes('window here')) { console.log('window', says); await shot('window'); break outer }
    }
  }

  if (things.includes('thought')) {
    // In the zoo: what a small picture over a head means, said over that head the first time (R380).
    await page.goto(url('index.html?day=run&played=follower&days=2&seed=5&headless=1')); await page.waitForFunction(() => window.__run !== undefined, undefined, { timeout: 180_000 })
    const said = new Set<string>()
    for (let i = 0; i < 700 && said.size < 6; i++) {
      await page.evaluate(() => { for (let k = 0; k < 5; k++) window.__run!.step(0.1) })
      const now = await words('.run-said:not([hidden])')
      if (!now || said.has(now)) continue
      said.add(now); console.log('said', now)
      if (said.size < 5) await shot(`thought${said.size}`)
    }
  }
  if (things.includes('young')) {
    await open('areas=1&days=13&seed=3&breeds=goal')
    await page.keyboard.press('Space')
    // Day after day, till some are grown that may be sold together, and till three eggs lie on the lamp.
    let sold = false, lit = false
    for (let half = 0; half < 24 && !(sold && lit); half++) {
      await page.evaluate((n) => { window.__areas!.skip(n); window.__areas!.answer() }, half ? 540 : 1)
      const { areas } = await wholeNow(), grown = areas.find((a) => (a.brood?.young.filter((y) => y.days >= HATCHERY.growDays).length ?? 0) > 1), eggs = areas.find((a) => a.brood?.clutches.some((x) => !x.settled))
      if (grown && !sold) {
        sold = true
        await look(grown.id, 14, 10, 190); await press('.ar .tools [data-a="tab"][data-v="young"]')
        console.log('young', await words('.ar .tools'))
        if (await press('.ar .tools button', 'Sell')) { console.log('asked', await words('.dp-no, .ar .tools')); await shot('young') }
      }
      if (!eggs || lit) continue
      lit = true
      await look(eggs.id, 14, 10, 190); await press('.ar .tools [data-a="tab"][data-v="young"]')
      // An animal drawn that one of the eggs is a step to.
      const c = eggs.brood!.clutches.find((x) => !x.settled)!
      const g = c.eggs.map((e) => e.genes).sort((x, y) => Object.keys(y).length - Object.keys(x).length)[0]!
      await act({ do: 'want', want: { species: c.species, name: 'Kevzilla', genes: g } } as never)
      await press('.ar .tools [data-b="lamp"]'); await step(0.6)
      console.log('lamp', await words('.breed.lampcard'), '|', await words('.breed.wantstrip')); await shot('lamp')
    }
  }
  if (things.includes('after')) {
    // The first frames of the map after the control room has closed (day-4, D153: one picture of nothing but blue sea).
    await open('areas=1&days=6&seed=3')
    await page.evaluate(() => { window.__areas!.skip(420); window.__areas!.answer() })
    const isle = await wholeNow(), tick = await page.evaluate(() => window.__areas!.run().tick), out_ = nextOut(isle, tick)
    if (!out_) return void console.log('nobody would get out')
    await page.evaluate((e) => window.__areas!.enterLog(e as never), { tick, kind: 'out', area: out_.area, case: out_.case })
    let there = false, n = 0, home = false
    for (let i = 0; i < 4000; i++) {
      // With nobody sent it calms down and goes home by itself: what the room says of it.
      if (!home && await page.evaluate(() => window.__control?.escape().beasts.some((b) => b.mood === 'in' && b.fate === null && b.seen) ?? false)) { home = true; await shot('goes-home') }
      const now = await page.evaluate(() => { const g = window.__areas!; let k = 0; const was = g.control() !== null; do g.step(0.1); while (++k < 10 && (g.control() !== null) === was); return g.control() !== null })
      if (now) there = true
      if (there && !now) { await shot(`after${n++}`); if (n > 2) break }
    }
    console.log('the room was', there, 'pictures', n)
  }

  if (things.includes('fence')) {
    await open('areas=1&days=1&seed=1&cash=600')
    await page.keyboard.press('Space')
    await act({ do: 'buy', area: 'safari' })
    await act({ do: 'range', area: 'safari', range: null, from: cellOf(4, 6), to: cellOf(14, 12) })
    await look('safari', 16, 11, 190); await step(0.5)
    await press('.ar .tools [data-a="tab"][data-v="range"]'); await press('.ar .tools .tile', 'Fence new range')
    const from = await at('safari', 17.5, 9.5), to = await at('safari', 24.5, 15.5)
    await page.mouse.move(from.x, from.y); await step(0.2); await page.mouse.down(); await step(0.1); await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2); await step(0.2); await page.mouse.move(to.x, to.y); await step(0.4)
    console.log('second range', await words('.ar .tip')); await shot('fence'); await page.mouse.up(); await step(0.3)
  }
  if (things.includes('range')) {
    await open('areas=1&days=1&seed=1&cash=600')
    await page.keyboard.press('Space')
    await act({ do: 'buy', area: 'safari' })
    await act({ do: 'range', area: 'safari', range: null, from: cellOf(4, 6), to: cellOf(17, 14) })
    const range = (await areaNow('safari')).ranges[0]!.id
    for (const kind of ['gallimimus', 'gallimimus', 'velociraptor', 'velociraptor'] as const) await act({ do: 'lot', area: 'safari', range, kind })
    await look('safari', 13, 9.5, 190)
    await step(1)
    await press('.ar .tools [data-a="tab"][data-v="rides"]')
    console.log('tiles', await words('.ar .tools button'))
    await press('.ar .tools button', 'Gondola')
    const go = async (x: number, y: number): Promise<void> => { const p = await at('safari', x, y); await click(p.x, p.y) }
    await go(17, 4)
    console.log('station', await words('.run-hand'))
    await press('button[data-next="high"]')
    await go(16.5, 5.5)
    const far = await at('safari', 14.5, 15.5)
    await page.mouse.move(far.x - 5, far.y); await page.mouse.move(far.x, far.y); await step(0.5)
    console.log('over them', await words('.run-hand'))
    await shot('range-hand')
    await click(far.x, far.y)
    await go(18.5, 6)
    const home = await at('safari', 17, 3.5)
    await page.mouse.move(home.x - 5, home.y); await page.mouse.move(home.x, home.y); await step(0.5)
    console.log('home', await words('.run-hand'))
    await shot('range-home')
    await click(home.x, home.y)
    await step(1)
    console.log('card', await words('.run-ride'))
    await shot('range-card')
    const bar = await page.evaluate(() => { const b = document.querySelector('.run-ride .strip')?.getBoundingClientRect(); return b ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : null })
    if (bar) { await page.mouse.move(bar.x, bar.y); await step(0.3); console.log('tip', await words('.run-tip')); await shot('range-tip') }
    if (things.includes('tip')) return
    // Built, and the chase from above.
    const posts = (await areaNow('safari')).site.lines?.at(-1)
    console.log('stands', JSON.stringify(posts?.posts))
    await press('button', 'Build it')
    await step(2)
    await page.keyboard.press('Escape')
    await page.keyboard.press('Space')
    await page.evaluate(() => window.__areas!.skip(420))
    await look('safari', 11, 10, 95)
    for (let i = 0; i < 400 && !(await page.evaluate(() => window.__areas!.chasing())); i++) await step(0.2)
    await step(2.2)
    await shot('range-chase')
    // A train along their fence.
    const site = { ...lent(await areaNow('safari')), cashM: 900 }, laid = goodCoaster(site, createRng(5), 60, 90)
    if (!laid || !(await act({ do: 'site', area: 'safari', action: laid }))) return void console.log('no coaster')
    const park = lent(await areaNow('safari')), c = park.coasters!.at(-1)!, r = readCoasters(park).get(c.id)!
    const a = r.answers.reduce((p, q) => (q.worth > p.worth ? q : p)), m = pointAt(r.run, (a.from + a.to) / 2)
    console.log(`Thrill ${r.thrill}, ${r.answers.map((x) => `${x.name} ${x.does} ${x.from.toFixed(1)} to ${x.to.toFixed(1)} +${x.worth}`).join('; ')}`)
    const tick = await page.evaluate(() => window.__areas!.run().tick)
    let k = 0
    while (k < 5000) { const t = trainAt(r.run, c.trains, 0, lineClock(tick + k)); if (!t.stands && t.s > a.from - 3.2 && t.s < a.from - 2.4) break; k++ }
    await page.evaluate((n) => { window.__areas!.skip(n); window.__areas!.answer() }, k)
    await look('safari', m.x, m.y, 80)
    for (let i = 0; i < 3; i++) { await step(0.7); await shot(`range-train${i}`) }
  }
})
