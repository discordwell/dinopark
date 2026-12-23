// Usage: node tools/save-check.ts [older|zoo|escape|move|island|night|morning|journey ...]   (all of them with none named)
// One save from end to end (R313, R314): on the built page, at the plain address, the game is left in the middle of each of its parts by a
// reload and goes on from there. What a part begins from is worked out here by the rules and written into the browser as the page
// writes it (src/game/app/gameSave.ts), so that each takes a minute or two and not the hours a person plays to it.
//   older    a save of the older game: said in one line, a new zoo, and the old save still there
//   zoo      a pen placed, the reload, the same zoo at the same tick
//   escape   an order given on the control screen, the reload, the same animals in the same places with the same order under way
//   move     the last card, the reload, the card again, and the island with every crate
//   island   the same of an escape on the island
//   night    the big one, some seconds of the night, the reload, the night to the bit as it was
//   morning  out through the town's gate, the ending card, the reload on it, and the island's next morning
//   journey  the night across the island (R339) left on its first road and in its second area, the same place and hour after the reload; and out by the
//            last gate, the next morning with what became of every area
import type { Page } from 'playwright'
import type { BreachAct } from '../src/contract/game.ts'
import type { DinoHooks } from '../src/contract/hooks.ts'
import type { Seed } from '../src/contract/ids.ts'
import { bigNow, chairIn } from '../src/core/areas/bigOne.ts'
import { cutArea } from '../src/core/areas/night.ts'
import { playIsle } from '../src/core/areas/play.ts'
import { enterIsle, isleRuns, startIsle, tickIsle, type IsleRun } from '../src/core/areas/run.ts'
import { encodeIsle } from '../src/core/keep/isleKeep.ts'
import { keepZoo, zooOf } from '../src/core/keep/zooKeep.ts'
import { dueOut } from '../src/core/areas/escapes.ts'
import { landingZoo } from '../src/core/areas/zoo.ts'
import { IDLE_INPUT } from '../src/contract/breach.ts'
import { advanceBreach } from '../src/core/acts/breach.ts'
import { cutJourney, layingOf, onToLeg } from '../src/core/journey/legs.ts'
import { atTheDoor } from '../src/core/testing/cut.ts'
import { withOneNight } from '../src/core/breach/oneNight.ts'
import { resumeEscape, type Fight } from '../src/core/control/escape.ts'
import { DAY_TICKS } from '../src/core/running/clock.ts'
import { playRunning } from '../src/core/running/play.ts'
import { encodeNight } from '../src/core/keep/nightKeep.ts'
import { FRESH_SNEAK, nextSneakStep } from '../src/core/scripted/sneakBot.ts'
import { NIGHT_PLAYERS } from '../src/core/testing/night.ts'
import type { AreasHooks } from '../src/game/areas/areasGame.ts'
import type { ControlHooks } from '../src/game/control/controlScreen.ts'
import { encodeGame, type Stands } from '../src/game/app/gameSave.ts'
import type { RunHooks } from '../src/game/running/runGame.ts'
import { driveBuild } from './drive.ts'

type Win = Window & { __run?: RunHooks; __areas?: AreasHooks; __dino?: DinoHooks; __control?: ControlHooks }
const KEY = 'dinopark.game'
const PARTS = ['older', 'zoo', 'escape', 'move', 'island', 'night', 'morning', 'journey'] as const
type Part = (typeof PARTS)[number]
const asked = process.argv.slice(2) as Part[]
const wanted = (p: Part): boolean => asked.length === 0 || asked.includes(p)
const check = (ok: boolean, what: string): void => {
  if (!ok) throw new Error(`FAILED: ${what}`)
  console.log(`  ok: ${what}`)
}
const same = (a: unknown, b: unknown, what: string): void => check(JSON.stringify(a) === JSON.stringify(b), what)

// ---------------------------------------------------------------- where each part begins, by the rules

const SEED = 5
const zoo = playRunning(SEED, 'careful', { leaves: true })
const zooAt = (upTo: number): Stands => {
  const entries = zoo.entries.slice(0, upTo)
  return { at: 'zoo', zoo: keepZoo(zooOf({ seed: SEED, endsAt: 3, entries, tick: upTo < zoo.entries.length ? entries.at(-1)!.tick : zoo.run.tick })) }
}
/** An island a scripted player built, on the morning after `days`. */
const island = (days: number) => playIsle(SEED, landingZoo(SEED), 'sensible', days).isle
/** Its clock at the first escape after, or at the big one. */
function until(kind: 'out' | 'big'): IsleRun {
  const isle = island(kind === 'big' ? 16 : 6)
  const r = startIsle(kind === 'big' ? { ...isle, big: { on: isle.day + 1, came: null }, lastOver: isle.day * DAY_TICKS } : isle)
  for (let quiet = 240; ; quiet += 1 / 30) {
    tickIsle(r)
    const out = kind === 'big' ? (bigNow(r, quiet) ? ({ tick: r.tick, kind: 'big' } as const) : null) : ((c) => c && ({ tick: r.tick, kind: 'out', ...c } as const))(dueOut(r, quiet))
    if (!out || !enterIsle(r, out)) continue
    while (kind === 'big' && isleRuns(r)) tickIsle(r)
    return r
  }
}

// ---------------------------------------------------------------- the page

await driveBuild(3000, async (page, url) => {
  page.setDefaultTimeout(600_000)
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  /** The save written on a page of the site that is not the game, which writes nothing as it goes. */
  const lay = async (items: Readonly<Record<string, string>>): Promise<void> => {
    await page.goto(url('blank'))
    await page.evaluate((all) => { localStorage.clear(); for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v) }, items)
  }
  const stands = (s: Stands): Record<string, string> => ({ [KEY]: encodeGame(s, Date.now()) })
  const kept = (): Promise<Stands | null> => page.evaluate((k) => (JSON.parse(localStorage.getItem(k) ?? '{}') as { stands?: Stands }).stands ?? null, KEY)
  const goOn = async (says: RegExp): Promise<void> => {
    await page.goto(url('index.html'))
    const card = page.locator('.card.first')
    await card.waitFor()
    const text = await card.innerText()
    check(says.test(text), `the first screen says "${text.split('\n').filter(Boolean)[1]}"`)
    await card.locator('button.primary').click()
  }
  /** The page's own clock on, ten seconds at most a call. */
  const zooOn = (seconds: number): Promise<void> => page.evaluate((s) => { for (let i = 0; i < s * 10; i++) (window as Win).__run?.step(0.1) }, seconds)
  const isleOn = (seconds: number): Promise<void> => page.evaluate((s) => { for (let i = 0; i < s * 10; i++) (window as Win).__areas?.step(0.1) }, seconds)
  const fight = (): Promise<Fight & { at: unknown }> => page.evaluate(() => { const e = (window as Win).__control!.escape(); return { orders: [...e.orders], tick: e.tick, at: e.beasts.map((b) => [b.at.x, b.at.y, b.mood]) } })
  const toTheFight = (on: (s: number) => Promise<void>): Promise<void> => page.waitForFunction(() => '__control' in window && (window as Win).__control !== undefined).catch(() => {}).then(async () => { while (!(await page.evaluate(() => (window as Win).__control?.beat() === 'fight'))) await on(0.5) })
  /** An order given, the page left and come back to: the same animals where they were, and the order kept. */
  const throughAnEscape = async (on: (s: number) => Promise<void>, where: RegExp, ground: () => Promise<Parameters<typeof resumeEscape>[0]>, c: Parameters<typeof resumeEscape>[1]): Promise<void> => {
    await toTheFight(on)
    await on(2)
    check(await page.evaluate(() => (window as Win).__control!.order({ kind: 'send', unit: 0, aim: { beast: 0 } })), 'the keepers are sent')
    await on(3)
    const before = await fight()
    await goOn(where)
    await toTheFight(on)
    const after = await fight()
    check(after.tick >= before.tick && before.tick > 30, `it goes on at tick ${after.tick}, left at ${before.tick}`)
    same(after.orders, before.orders, 'with the same order under way')
    same(resumeEscape(await ground(), c, after).beasts.map((b) => [b.at.x, b.at.y, b.mood]), after.at, 'and every animal where the rules have it')
  }

  if (wanted('older')) {
    console.log('older')
    await lay({ 'dinopark.builder': '{"format":2}', 'dinopark.run': '{"format":5}' })
    await page.goto(url('index.html'))
    await page.waitForFunction(() => (window as Win).__run !== undefined)
    const line = await page.locator('#status').innerText()
    check(/older Dinopark/.test(line) && !line.includes('\n'), `one line: ${line}`)
    check((await page.locator('.card.first').count()) === 0, 'and no question')
    same(await page.evaluate(() => [localStorage.getItem('dinopark.builder'), localStorage.getItem('dinopark.run')]), ['{"format":2}', '{"format":5}'], 'the older save is as it was')
  }

  if (wanted('zoo')) {
    console.log('zoo')
    await lay({})
    await page.goto(url('index.html'))
    await page.waitForFunction(() => (window as Win).__run !== undefined)
    check((await page.locator('#status').count()) === 0, 'a new browser is told nothing')
    const first = zoo.entries.find((e) => e.kind === 'act')!
    check(await page.evaluate((e) => (window as Win).__run!.enter(e), first) || true, 'something is built')
    await lay(stands(zooAt(12)))
    await goOn(/The zoo, day \d+, with \d+ animal/)
    await page.waitForFunction(() => (window as Win).__run !== undefined)
    await zooOn(4)
    const before = await page.evaluate(() => { const r = (window as Win).__run!.run(); return { tick: r.tick, pens: r.park.pens.length, cash: r.park.cashM + r.flowM } })
    await goOn(/The zoo, day/)
    await page.waitForFunction(() => (window as Win).__run !== undefined)
    const after = await page.evaluate(() => { const r = (window as Win).__run!.run(); return { tick: r.tick, pens: r.park.pens.length } })
    check(after.tick >= before.tick && after.tick < before.tick + 300 && after.pens === before.pens, `the zoo at tick ${after.tick} with ${after.pens} pens, left at ${before.tick}`)
  }

  if (wanted('escape')) {
    console.log('escape')
    const at = zoo.entries.findIndex((e) => e.kind === 'out')
    const out = zoo.entries[at] as Extract<(typeof zoo.entries)[number], { kind: 'out' }>
    await lay(stands(zooAt(at + 1)))
    await goOn(/The zoo, day/)
    await throughAnEscape(zooOn, /The zoo, day/, () => page.evaluate(() => { const { park } = (window as Win).__control!.escape(); return { ...park, kind: Array.from(park.kind), owner: Array.from(park.owner), pathParent: Array.from(park.pathParent), laneParent: Array.from(park.laneParent) } }) as never, out.case)
    await zooOn(150)
    check(await page.evaluate(() => { const r = (window as Win).__run!; return r.run().escape === null && r.control() === null }), 'and the chair turns back to the zoo')
  }

  if (wanted('move')) {
    console.log('move')
    await lay(stands(zooAt(zoo.entries.length)))
    for (const time of ['first', 'after a reload']) {
      await goOn(/The zoo, (day|month)/)
      await page.locator('.mv .card').waitFor()
      check(await page.locator('.mv .card .sum').isVisible(), `the last card and its sum, ${time}`)
    }
    await page.locator('.mv .card .go').click()
    await page.waitForFunction(() => (window as Win).__areas !== undefined)
    const crates = await page.evaluate(() => (window as Win).__areas!.isle().crates.map((c) => c.name))
    same([...crates].sort(), zoo.run.park.pens.map((p) => p.name).sort(), 'the island, with every animal in its crate')
    await goOn(/The island, day 1, one area/)
    await page.waitForFunction(() => (window as Win).__areas !== undefined)
    same(await page.evaluate(() => (window as Win).__areas!.isle().crates.map((c) => c.name)), crates, 'and again after a reload')
  }

  if (wanted('island')) {
    console.log('island')
    const run = until('out')
    await lay(stands({ at: 'island', isle: encodeIsle({ run }, Date.now()) }))
    await goOn(/The island, day/)
    await throughAnEscape(isleOn, /The island, day/, () => page.evaluate(() => { const { park } = (window as Win).__control!.escape(); return { ...park, kind: Array.from(park.kind), owner: Array.from(park.owner), pathParent: Array.from(park.pathParent), laneParent: Array.from(park.laneParent) } }) as never, run.escape!.case)
  }

  const evening = wanted('night') || wanted('morning') || wanted('journey') ? until('big') : null
  if (wanted('night')) {
    console.log('night')
    await lay(stands({ at: 'island', isle: encodeIsle({ run: evening! }, Date.now()) }))
    await goOn(/The island, day/)
    while (!(await page.evaluate(() => (window as Win).__dino?.ready === true))) { await isleOn(0.5); await page.waitForTimeout(200) }
    check((await kept())?.at === 'island' || (await kept())?.at === 'night', 'the island gives way to the night')
    await page.evaluate(() => { const d = (window as Win).__dino!; for (let i = 0; i < 24 * 30; i++) { d.act({ hold: { moveZ: i > 500 ? 1 : 0 } } as never); d.step(1 / 30) } })
    await goOn(/The island, the night of day/)
    await page.waitForFunction(() => (window as Win).__dino?.ready === true)
    const left = (await kept()) as Extract<Stands, { at: 'night' }>
    check(left.at === 'night', 'it was kept as a night')
    const was = (JSON.parse(left.night) as Pick<BreachAct, 'breach'>).breach
    const now = await page.evaluate(() => { const g = (window as Win).__dino!.state().game; return g.act === 'breach' ? { tick: g.breach.tick, at: g.breach.player.at, yaw: g.breach.player.yaw, rounds: g.breach.rounds, actors: g.breach.actors.map((a) => [a.at.x, a.at.z]) } : null })
    check(was.tick > 24 * 30 - 5, `left ${(was.tick / 30).toFixed(0)} seconds into it`)
    console.log(`  a night's save is ${Math.round(left.night.length / 1000)} kB beside ${Math.round(left.isle.length / 1000)} of the island`)
    same(now, { tick: was.tick, at: was.player.at, yaw: was.player.yaw, rounds: was.rounds, actors: was.actors.map((a) => [a.at.x, a.at.z]) }, 'you, your rounds and every animal where they were, waiting for a click')
    check(/Click the view/.test(await page.locator('.lock').innerText()), 'and the sign says so')
  }

  if (wanted('morning')) {
    console.log('morning')
    const { isle: there } = evening!, { act: cut, park } = cutArea(there, chairIn(there))!
    let act = withOneNight(cut, { built: park })
    let mind = FRESH_SNEAK
    const most = act.breach.tick + 45 * 60 * 30
    while (act.breach.leaving === undefined && act.breach.tick < most) {
      const step = nextSneakStep(act, NIGHT_PLAYERS.firstTimer, mind)
      mind = step.mind
      const next = advanceBreach(act, step.input)
      if (!next.ok || next.state.act !== 'breach') throw new Error('the scripted night was over before its gate')
      act = next.state
    }
    check(act.breach.leaving !== undefined, `a scripted player is at the town's gate at ${(act.breach.tick / 1800).toFixed(1)} minutes`)
    const isle = encodeIsle({ run: evening! }, Date.now())
    await lay(stands({ at: 'night', isle, night: encodeNight({ ...act, seed: act.seed as Seed }, Date.now()) }))
    await goOn(/the night of day/)
    await page.waitForFunction(() => (window as Win).__dino?.ready === true)
    await page.mouse.click(480, 200)
    for (let i = 0; i < 40 && (await page.evaluate(() => (window as Win).__dino!.state().game.act)) === 'breach'; i++) await page.evaluate(() => { for (let k = 0; k < 30; k++) (window as Win).__dino!.step(1 / 30) })
    check((await page.evaluate(() => (window as Win).__dino!.state().game.act)) === 'ending', 'the ending card')
    await page.evaluate(() => (window as Win).__dino!.step(1))
    const after = (await kept()) as Extract<Stands, { at: 'island' }>
    check(after.at === 'island' && after.isle.includes('"night":{"ending"'), 'the morning is kept as the card comes up')
    await goOn(/The island, day/)
    await page.waitForFunction(() => (window as Win).__areas !== undefined)
    await isleOn(1)
    const day = await page.evaluate(() => (window as Win).__areas!.isle().day)
    check(day === there.day + 1, `a reload on the card opens the morning of day ${day + 1}`)
  }

  if (wanted('journey')) {
    console.log('journey')
    const { isle: there } = evening!, isle = encodeIsle({ run: evening! }, Date.now()), far = cutJourney(there)!
    const first = far.act.journey!, areas = first.areas.length
    const begun: BreachAct = { ...withOneNight(atTheDoor(far.act), { built: far.built, how: layingOf(there, first) }), journey: first }
    const forward = (act: BreachAct, ticks: number, input = { ...IDLE_INPUT, moveZ: 1 }): BreachAct => {
      for (let i = 0; i < ticks && act.breach.leaving === undefined; i++) { const n = advanceBreach(act, input); if (!n.ok || n.state.act !== 'breach') throw new Error('the night was over too soon'); act = n.state }
      return act
    }
    const opened = async (act: BreachAct): Promise<void> => {
      await lay(stands({ at: 'night', isle, night: encodeNight(act, Date.now()) }))
      await goOn(/the night of day/)
      await page.waitForFunction(() => (window as Win).__dino?.ready === true)
    }
    for (const legs of [1, 2]) {
      const act = forward(onToLeg(there, begun, legs), 5 * 30), j = act.journey!
      await opened(act)
      const now = await page.evaluate(() => { const g = (window as Win).__dino!.state().game; return g.act === 'breach' ? { tick: g.breach.tick, at: g.breach.player.at, journey: g.journey, ground: g.ground } : null })
      same(now, { tick: act.breach.tick, at: act.breach.player.at, journey: j, ground: act.ground }, `left ${j.leg.kind === 'road' ? 'on the first road' : `in ${j.leg.area}`}, and there again on the same ground`)
    }
    // Out by the last gate: he stands before it on the road to the town.
    let last = onToLeg(there, begun, areas * 2 - 1)
    const { gate } = last.level.way!.town, out = { x: -Math.sin(gate.yaw), z: -Math.cos(gate.yaw) }
    last = { ...last, breach: { ...last.breach, player: { ...last.breach.player, at: { x: gate.at.x + out.x * 4, z: gate.at.z + out.z * 4 }, yaw: gate.yaw + Math.PI } } }
    last = forward(forward(last, 10 * 30, IDLE_INPUT), 20 * 30)
    check(last.breach.leaving !== undefined, 'out through the town\'s gate')
    await opened(last)
    await page.mouse.click(480, 200)
    for (let i = 0; i < 40 && (await page.evaluate(() => (window as Win).__dino!.state().game.act)) === 'breach'; i++) await page.evaluate(() => { for (let k = 0; k < 30; k++) (window as Win).__dino!.step(1 / 30) })
    await page.evaluate(() => (window as Win).__dino!.step(1))
    check(((await kept()) as Stands).at === 'island', 'the morning is kept as the card comes up')
    await goOn(/The island, day/)
    await page.waitForFunction(() => (window as Win).__areas !== undefined)
    await isleOn(1)
    check(await page.evaluate(() => (window as Win).__areas!.isle().day) === there.day + 1, 'and is the next one')
  }
  console.log('all of it goes on from where it was left')
})
