/**
 * The people who sit by the island's roads of an evening (R432), and what the night finds where they sat, on the built page, from a game as the page keeps it:
 *   SAVE=island.txt node tools/look/camps.ts OUT [--day=5] [--hour=18.5] [--half=60,150] [--only=kettle,gramophone] [--no-night] [--no-day] [--press]
 * By day one picture of each camp that is out and each `half`, metres from the middle of the view to its top; `--day`: so many days on from the save's (0). `--press`: and what each of them says as he is pressed. By night the first road that
 * leads to each, he on it with his lamp on what lies there, and what is over as he comes out of its gate. SAVE: the browser's items as JSON, between SAVE and END or bare, standing on the island. `DRIVE_NO_BUILD=1` where dist/ is built.
 *   node tools/look/camps.ts OUT --after=Reyes,Dana [--island='seed=5&days=16'] [--back=3,9] [--wall]
 * The same people on so many evenings after a scripted island's big night, from which these men came home; `--wall`: and his wall, once the painter's picture hangs there.
 *   node tools/look/camps.ts OUT --build=bench,lamp,roof,flowers [--island='seed=5&days=9'] [--only=kettle]
 * He presses one of them on a scripted island and sets these for them from the card that opens; the bench first, and whoever goes over to it is seen on the way and there; and the night, with what he set beside what they left.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachState } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { CampKind, Goal, RoadKind } from '../../src/contract/journey.ts'
import { campsAt, campsNow, pictureHangs, type CampOut } from '../../src/core/areas/campsOut.ts'
import { roadAfter, type RoadAct } from '../../src/core/areas/roadThings.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { yawOf } from '../../src/core/breach/animals/prowlRounds.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { onToLeg } from '../../src/core/journey/legs.ts'
import { offLine, pointAlong } from '../../src/core/journey/roadLine.ts'
import type { AreasHooks } from '../../src/game/areas/areasGame.ts'
import { driveBuild, root } from '../drive.ts'
import { firstLeg, keptIsle } from '../play/whose.ts'

declare global { interface Window { __areas?: AreasHooks } }
const args = process.argv.slice(2), out = args.find((a) => !a.startsWith('--')) ?? 'shots/camps', save = process.env.SAVE!
const flag = (name: string): string | undefined => { const a = args.find((x) => x === `--${name}` || x.startsWith(`--${name}=`)); return a === undefined ? undefined : a.includes('=') ? a.slice(a.indexOf('=') + 1) : '' }
const after = flag('after'), build = flag('build')?.split(','), isle = after === undefined && !build ? keptIsle(save) : null, only = flag('only')?.split(','), hour = Number(flag('hour') ?? 18.5), halves = (flag('half') ?? '60,150').split(',').map(Number), days = Number(flag('day') ?? 0)
if (typeof isle === 'string') throw new Error(isle)
mkdirSync(out, { recursive: true })
mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })

/** He on the road before it, or so far from it, with his lamp on it; everything that hunts is dead and out of the picture. */
function stage(act: BreachAct, at: Vec2, facing: number, off = 4.6): BreachAct {
  const { level, breach: b } = act, line = level.road!.lines.map((l) => ({ l, o: offLine(l, at) })).sort((p, q) => p.o.d - q.o.d)[0]!, road = pointAlong(line.l, line.o.along).at
  const far = off > 4.6 ? off : Math.min(off, distance(road, at)), you = { x: at.x + Math.sin(facing) * far, z: at.z + Math.cos(facing) * far }
  const breach = { ...b, opening: null, doorSince: null, armed: true, rounds: 6, phase: 'crossing', trail: [], actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const, at: { x: -900, z: -900 } })),
    player: { ...b.player, at: you, feet: groundAt(level, you), yaw: yawOf(you, at), pitch: -0.2, stance: 'walk', stoop: 0, underground: null, inside: null, cooldown: 0 }, hands: { ...b.hands!, raised: 0, lamp: { on: true, at: b.tick, told: true } } }
  return { ...act, journey: { ...act.journey!, before: 0 as never }, breach: breach as unknown as BreachState }
}

/** What the night of an island has of each camp, seen from so far off. */
function nightsOf(isle: Isle, off?: number): ReadonlyMap<string, BreachAct> {
  const nights = new Map<string, BreachAct>()
  for (let act = firstLeg(isle)!, n = 0; n < 9; n++) {
    const { leg } = act.journey!
    if (leg.kind === 'road') for (const { kind, by, over } of leg.road.camps ?? []) {
      const f = act.level.finds?.find((x) => x.kind === kind), name = `${kind}${over ? '-over' : ''}`
      if (f === undefined) { console.log(`${kind}: NOT on the road from ${leg.road.from} to ${leg.road.to.join()}`); continue }
      const his = act.level.road?.things?.filter((t) => t.by === by).map((t) => `${t.kind}${t.burns ? ' burning' : ''}`).join(', ')
      console.log(`${name}: on the road from ${leg.road.from} to ${leg.road.to.join()}, before ${by}${his ? `, with his ${his}` : ''}`)
      if (!nights.has(name) && (only === undefined || only.includes(kind)) && (off === undefined || his)) nights.set(name, stage(act, f.at, f.facing, off))
    }
    if (leg.kind === 'road' && leg.road.to.includes('town')) break
    act = onToLeg(isle, act, 1)
  }
  return nights
}

await driveBuild(3000, async (page, url) => {
  page.setDefaultTimeout(600_000)
  const byNight = async (nights: ReadonlyMap<string, BreachAct>): Promise<void> => {
    await page.setViewportSize({ width: 800, height: 500 })
    for (const [name, state] of nights) {
      writeFileSync(join(root, 'dist', 'look-states', 'camps.json'), JSON.stringify(state))
      await page.goto('about:blank')
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/camps.json&n=${name}`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      await page.addStyleTag({ content: '.bare-hud{display:none!important}' })
      await page.evaluate(() => { for (let i = 0; i < 40; i++) window.__dino!.step(1 / 60) })
      await page.screenshot({ path: join(out, `${name}-night.jpg`), type: 'jpeg', quality: 86 })
      console.log('shot', name, 'by night')
    }
  }
  if (flag('no-night') === undefined && isle) await byNight(nightsOf(isle))
  if (flag('no-night') === undefined && build) {
    // The night is the kept island's, with the same things before every gate of it: the page's own island does not go through JSON.
    const kept = keptIsle(save), sets = (by: Goal): RoadAct[] => build.map((kind) => ({ do: 'byRoad', by, kind: kind as RoadKind, ink: kind === 'roof' ? 0 : 1 }))
    if (typeof kept !== 'string') await byNight(nightsOf(campsAt(kept).flatMap((c) => sets(c.by)).reduce((i, a) => roadAfter(i, a)!.isle, kept), 7.5))
  }
  if (flag('no-day') !== undefined) return
  await page.setViewportSize({ width: 1280, height: 800 })
  if (build) await page.goto(url(`index.html?areas=1&headless=1&${flag('island') ?? 'seed=5&days=9'}`))
  else if (after === undefined) {
    const items = JSON.parse(readFileSync(save, 'utf8').replace(/^[^{]*/, '').replace(/[^}]*$/, '')) as Record<string, string>
    await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(url('blank'))
    await page.evaluate((all) => { localStorage.clear(); for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v) }, items)
    await page.goto(url('index.html'))
    const go = page.locator('.plate button.go')
    await go.waitFor()
    await go.evaluate((e) => (e as HTMLButtonElement).click())
  } else await page.goto(url(`index.html?areas=1&headless=1&${flag('island') ?? 'seed=5&days=16'}&morning=${after}`))
  await page.waitForFunction(() => window.__areas !== undefined)
  const step = (s: number): Promise<void> => page.evaluate((n) => { for (let left = n; left > 0.001; left -= 0.05) window.__areas!.step(0.05) }, s)
  const shot = async (name: string): Promise<void> => { await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 86 }); console.log('shot', name) }
  /** Those out now, of the island as the page has it. */
  const isleNow = async (): Promise<Isle> => JSON.parse(await page.evaluate(() => { const { isle } = window.__areas!.run(); return JSON.stringify({ areas: isle.areas, seed: isle.seed, day: isle.day, big: isle.big, bred: isle.bred, crew: isle.crew, camps: isle.camps, byRoad: isle.byRoad, guests: isle.guests }) })) as Isle
  /** On to this hour of the day so many days from today. */
  const goTo = async (d: number, h: number): Promise<void> => {
    await page.evaluate(([d, h]) => { const a = window.__areas!, day = 1080, t = a.run().tick, at = Math.round((h! - 7) * 70); a.skip(d! * day + at - (t % day)) }, [d, h])
    await step(0.2)
  }
  const look = async (name: string): Promise<void> => {
    const live = await isleNow(), all = campsNow(live, hour)
    console.log(`the island’s day ${live.day + 1}, its night ${JSON.stringify(live.big)}; out: ${all.map((c) => `${c.kind} before ${c.by}`).join(', ') || 'nobody'}`)
    for (const c of all) {
      if (only !== undefined && !only.includes(c.kind as CampKind)) continue
      for (const half of halves) {
        await page.evaluate(({ at, half }) => window.__areas!.look({ x: at.x, z: at.z, half }), { at: c.at, half })
        await step(0.6)
        await shot(`${c.kind}-${name}-${half}`)
      }
      if (flag('press') === undefined) continue
      for (const w of (await page.evaluate(() => window.__areas!.camps())).filter((x) => distance(x, c.at) < 60)) {
        await page.mouse.move(w.on.x - 6, w.on.y - 3); await page.mouse.move(w.on.x, w.on.y); await step(0.1); await page.mouse.down(); await page.mouse.up(); await step(0.4)
        console.log(`${w.who}:`, await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.run-said')].filter((e) => !e.hidden).map((e) => e.innerText).join(' | ')))
        await shot(`${c.kind}-${name}-says-${w.who}`)
      }
    }
  }
  await step(1)
  if (build) {
    const whole = async (): Promise<Isle> => JSON.parse(await page.evaluate(() => JSON.stringify(window.__areas!.run().isle))) as Isle
    /** On to the first evening from tomorrow on, or from today, that has whom he builds for. */
    const evening = async (from: number): Promise<CampOut> => {
      const i = await whole(), d = Array.from({ length: 12 }, (_, k) => from + k).find((k) => campsNow({ ...i, day: i.day + k }, hour).some((c) => only === undefined || only.includes(c.kind)))!
      await goTo(d, hour)
      return campsNow(await whole(), hour).find((c) => only === undefined || only.includes(c.kind))!
    }
    const c = await evening(0), was = (await whole()).cashM, where = (): Promise<ReturnType<AreasHooks['camps']>> => page.evaluate(() => window.__areas!.camps())
    await page.evaluate(({ at, half }) => window.__areas!.look({ x: at.x, z: at.z, half }), { at: c.at, half: 45 })
    await step(0.5)
    const one = (await where()).filter((x) => distance(x, c.at) < 60)[0]!
    await page.mouse.move(one.on.x - 6, one.on.y - 3); await page.mouse.move(one.on.x, one.on.y); await step(0.1); await page.mouse.down(); await page.mouse.up(); await step(0.4)
    await shot(`${c.kind}-card`)
    for (const kind of build) {
      const button = page.locator(`[data-a="forThem"][data-v="${kind}"]`)
      if (!(await button.isVisible())) { console.log(`NO BUTTON for a ${kind}`); continue }
      await button.click()
      await step(1.2)
      if (kind === 'bench') { await shot(`${c.kind}-goes`); await step(4); await shot(`${c.kind}-sits`) }
    }
    const set = await whole()
    console.log(`he set ${set.byRoad?.map((t) => t.kind).join(', ') ?? 'NOTHING'} before ${c.by} for the ${c.kind}; $${((was - set.cashM) * 1e6).toFixed(0)}; the hour ${(7 + (await page.evaluate(() => window.__areas!.run().tick % 1080)) / 70).toFixed(1)}`)
    await shot(`${c.kind}-built`)
    return
  }
  // The clock stands while a picture is taken: an evening is over in twenty seconds, and one takes a second or two here.
  if (after === undefined) { await page.keyboard.press('Space'); await goTo(days, hour); await look('day'); return }
  const came = (await isleNow()).big!.came!
  /** On to an evening after the night, the first being 1. */
  const evening = async (n: number, h: number): Promise<void> => goTo(came + n - 1 - (await page.evaluate(() => Math.floor(window.__areas!.run().tick / 1080))), h)
  for (const n of (flag('back') ?? '3').split(',').map(Number)) { await evening(n, hour); await look(`back-${n}`) }
  if (flag('wall') === undefined) return
  const start = await isleNow(), n = Array.from({ length: 40 }, (_, i) => i + 1).find((k) => pictureHangs({ ...start, day: came + k - 1 }))!
  await evening(n, 8)
  await step(1)
  // By whatever button of the page leads there: the hotel's, or his book's.
  const press = (...of: string[]): Promise<boolean> => page.evaluate((all) => { const b = all.map((s) => document.querySelector<HTMLElement>(s)).find((e) => e !== null); b?.click(); return b != null }, of)
  const wall = ['[data-a="wall"]', '[data-b="page"][data-v="wall"]']
  if (!(await press(...wall))) { await press('[data-b="want"]'); await step(0.5); if (!(await press(...wall))) console.log('NO BUTTON leads to the wall') }
  await step(0.5)
  console.log(`the wall on morning ${n} after it:`, await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.his-wall figcaption')].map((e) => e.innerText).join(' | ') || 'NOTHING'))
  await shot('wall')
})
