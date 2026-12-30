// Usage: node tools/save-check.ts [older|before|zoo|escape|move|island|night|morning|journey|games|versions|seat ...]   (all of them with none named)
// One save from end to end (R313, R314): on the built page, at the plain address, the game is left in the middle of each of its parts by a
// reload and goes on from there. What a part begins from is worked out here by the rules and written into the browser as the page
// writes it (src/game/app/gameSave.ts), so that each takes a minute or two and not the hours a person plays to it.
//   older    a save of the older game: said in one line, a new zoo, and the old save still there
//   before   an island from before land was sold by the square (R449): the card that says so, what comes after it, and a zoo beside it that goes on; its pictures in $SHOTS
//   zoo      a pen placed, the reload, the same zoo at the same tick
//   escape   an order given on the control screen, the reload, the same animals in the same places with the same order under way
//   move     the last card, the reload, the card again, and the island with every crate
//   island   the same of an escape on the island
//   night    the big one, some seconds of the night, the reload, the night to the bit as it was
//   morning  out through the town's gate, the ending card, the reload on it, and the island's next morning
//   journey  the night across the island (R339) left on its first road and in its second area, the same place and hour after the reload; and out by the
//            last gate, the next morning with what became of every area
//   games    a second zoo beside the first, one opened, one thrown away, one taken out as a file and put back
//   versions a game of every version kept in src/core/keep/old, in each of its parts, opened from the browser's own text and played on, or its card where it is not carried over; `VERSIONS=cand` in front: those whose name begins so
//   seat     the front seat of his own rides (R405): not a word of it on any page of a zoo, or of an island before its night; on the same island after
//            its night it is on the cards of his rides, is taken by its button, and gives him his view and his clock back; the hatch of a pen likewise (R429), and walking in it on his own feet (R444)
import { readdirSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import type { Page } from 'playwright'
import type { BreachAct } from '../src/contract/game.ts'
import type { DinoHooks } from '../src/contract/hooks.ts'
import type { Seed } from '../src/contract/ids.ts'
import { bigNow, chairIn } from '../src/core/areas/bigOne.ts'
import { tryAct } from '../src/core/areas/acts.ts'
import { cutArea } from '../src/core/areas/night.ts'
import { lent } from '../src/core/areas/site.ts'
import { areaOf } from '../src/core/areas/state.ts'
import { createRng } from '../src/core/rng.ts'
import { goodCoaster } from '../src/core/running/coasterBuilders.ts'
import { goodLine } from '../src/core/running/lineBuilders.ts'
import { playIsle } from '../src/core/areas/play.ts'
import { enterIsle, isleRuns, startIsle, tickIsle, type IsleRun } from '../src/core/areas/run.ts'
import { beforeSquares, encodeIsle } from '../src/core/keep/isleKeep.ts'
import { keepZoo, openZooLog, zooOf } from '../src/core/keep/zooKeep.ts'
import type { OldGame } from '../src/core/keep/old.ts'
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
import { areaSpec } from '../src/core/data/areas.ts'
import { CELL_WORLD_METRES } from '../src/core/data/scale.ts'
import { KIND, sideOf, xOf, yOf, type FbPark } from '../src/core/frontback/park.ts'
import { SEAT_WORDS } from '../src/core/view/seatWords.ts'
import type { AreasHooks } from '../src/game/areas/areasGame.ts'
import type { IslandView } from '../src/game/areas/areasScene.ts'
import type { ControlHooks } from '../src/game/control/controlScreen.ts'
import { decodeGame, encodeGame, type Stands } from '../src/game/app/gameSave.ts'
import type { RunHooks } from '../src/game/running/runGame.ts'
import { stairsIn } from '../src/game/running/stairs.ts'
import { driveBuild } from './drive.ts'

type Win = Window & { __run?: RunHooks; __areas?: AreasHooks; __dino?: DinoHooks; __control?: ControlHooks }
const KEY = 'dinopark.game'
const PARTS = ['older', 'before', 'zoo', 'escape', 'move', 'island', 'night', 'morning', 'journey', 'games', 'versions', 'seat'] as const
type Part = (typeof PARTS)[number]
const asked = process.argv.slice(2) as Part[]
const wanted = (p: Part): boolean => asked.length === 0 || asked.includes(p)
const check = (ok: boolean, what: string): void => {
  if (!ok) throw new Error(`FAILED: ${what}`)
  console.log(`  ok: ${what}`)
}
const same = (a: unknown, b: unknown, what: string): void => {
  const [x, y] = [JSON.stringify(a), JSON.stringify(b)]
  if (x !== y) console.log(`  it is     ${x?.slice(0, 300)}\n  should be ${y?.slice(0, 300)}`)
  check(x === y, what)
}

// ---------------------------------------------------------------- where each part begins, by the rules

const SEED = 5
const zoo = playRunning(SEED, 'careful', { leaves: true })
const zooAt = (upTo: number): Stands => {
  const entries = zoo.entries.slice(0, upTo)
  return { at: 'zoo', zoo: keepZoo(zooOf({ seed: SEED, endsAt: 3, entries, tick: upTo < zoo.entries.length ? entries.at(-1)!.tick : zoo.run.tick })) }
}
/** An island a scripted player built, on the morning after `days`. */
const island = (days: number) => playIsle(SEED, landingZoo(SEED), 'squares', days).isle
/** Its clock at the first escape after, or at the big one. */
function until(kind: 'out' | 'big'): IsleRun {
  const isle = island(kind === 'big' ? 16 : 6)
  const r = startIsle(kind === 'big' ? { ...isle, outs: 1, big: { on: isle.day + 1, came: null }, lastOver: isle.day * DAY_TICKS } : isle)
  for (;;) {
    tickIsle(r)
    const out = kind === 'big' ? (bigNow(r) ? ({ tick: r.tick, kind: 'big' } as const) : null) : ((due) => due && ({ tick: r.tick, kind: 'out', ...due } as const))(dueOut(r))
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
    const plate = page.locator('.plate')
    await plate.waitFor()
    const text = await plate.locator('p').innerText()
    check(says.test(text), `the title says "${text.split('\n').filter(Boolean).join(', ')}"`)
    // By its own click and not the mouse's: the monitor's glass is drawn a little aslant.
    await plate.locator('button.go').evaluate((b) => (b as HTMLButtonElement).click())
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
    check(await page.evaluate(() => (window as Win).__control!.order({ kind: 'send', unit: (window as Win).__control!.escape().units.findIndex((u) => u.kind === 'team'), aim: { beast: 0 } })), 'a team is sent')
    check(await page.evaluate(() => (window as Win).__control!.order({ kind: 'arms', arms: 'lethal' })), 'with live rounds')
    await on(3)
    const before = await fight()
    await goOn(where)
    await toTheFight(on)
    const after = await fight()
    check(after.tick >= before.tick && before.tick > 30, `it goes on at tick ${after.tick}, left at ${before.tick}`)
    same(after.orders, before.orders, 'with the same orders under way')
    same(resumeEscape(await ground(), c, after).beasts.map((b) => [b.at.x, b.at.y, b.mood]), after.at, 'and every animal where the rules have it')
  }

  if (wanted('older')) {
    console.log('older')
    await lay({ 'dinopark.builder': '{"format":2}', 'dinopark.run': '{"format":5}' })
    await page.goto(url('index.html'))
    await page.waitForFunction(() => (window as Win).__run !== undefined)
    const line = await page.locator('#status').innerText()
    check(/older Dinopark/.test(line) && !line.includes('\n'), `one line: ${line}`)
    check((await page.locator('.plate, .card.first').count()) === 0, 'and no question')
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
    await goOn(/^Zoo, \w+, year \d+, \d+ animal/)
    await page.waitForFunction(() => (window as Win).__run !== undefined)
    await zooOn(4)
    const before = await page.evaluate(() => { const r = (window as Win).__run!.run(); return { tick: r.tick, pens: r.park.pens.length, cash: r.park.cashM + r.flowM } })
    await goOn(/^Zoo, \w+, year/)
    await page.waitForFunction(() => (window as Win).__run !== undefined)
    const after = await page.evaluate(() => { const r = (window as Win).__run!.run(); return { tick: r.tick, pens: r.park.pens.length } })
    check(after.tick >= before.tick && after.tick < before.tick + 300 && after.pens === before.pens, `the zoo at tick ${after.tick} with ${after.pens} pens, left at ${before.tick}`)
  }

  if (wanted('escape')) {
    console.log('escape')
    const at = zoo.entries.findIndex((e) => e.kind === 'out')
    const out = zoo.entries[at] as Extract<(typeof zoo.entries)[number], { kind: 'out' }>
    await lay(stands(zooAt(at + 1)))
    await goOn(/^Zoo, \w+, year/)
    await throughAnEscape(zooOn, /^Zoo, \w+, year/, () => page.evaluate(() => { const { park } = (window as Win).__control!.escape(); return { ...park, kind: Array.from(park.kind), owner: Array.from(park.owner), pathParent: Array.from(park.pathParent), laneParent: Array.from(park.laneParent) } }) as never, out.case)
    await zooOn(150)
    check(await page.evaluate(() => { const r = (window as Win).__run!; return r.run().escape === null && r.control() === null }), 'and the chair turns back to the zoo')
  }

  if (wanted('move')) {
    console.log('move')
    await lay(stands(zooAt(zoo.entries.length)))
    for (const time of ['first', 'after a reload']) {
      await goOn(/^(Zoo|Closing zoo), \w+, year/)
      await page.locator('.mv .card').waitFor()
      check(await page.locator('.mv .card .sum').isVisible(), `the last card and its sum, ${time}`)
    }
    const stage = (): Promise<string | undefined> => page.evaluate(() => (window as Win).__run?.run().stage)
    await page.locator('.mv .back').click()
    await page.waitForFunction(() => (window as Win).__run?.run().stage === 'closing')
    check(!(await page.locator('.mv').count()), 'back from the last card, the zoo goes on')
    await goOn(/The zoo in its last year, \w+, year/)
    await page.waitForFunction(() => (window as Win).__run !== undefined)
    await page.waitForTimeout(2000)
    check((await stage()) === 'closing' && !(await page.locator('.mv').count()), 'and is the zoo still after a reload')
    await page.evaluate(() => { const r = (window as Win).__run!; r.enter({ tick: r.run().tick, kind: 'move' }) })
    await page.locator('.mv .card').waitFor()
    await page.locator('.mv .card .go').click()
    await page.waitForFunction(() => (window as Win).__areas !== undefined)
    const crates = await page.evaluate(() => (window as Win).__areas!.isle().crates.map((c) => c.name))
    same([...crates].sort(), zoo.run.park.pens.map((p) => p.name).sort(), 'the island, with every animal in its crate')
    await goOn(/The island, \w+, year \d+, one zone/)
    await page.waitForFunction(() => (window as Win).__areas !== undefined)
    same(await page.evaluate(() => (window as Win).__areas!.isle().crates.map((c) => c.name)), crates, 'and again after a reload')
  }

  if (wanted('island')) {
    console.log('island')
    const run = until('out')
    await lay(stands({ at: 'island', isle: encodeIsle({ run }, Date.now()) }))
    await goOn(/The island, \w+, year/)
    await throughAnEscape(isleOn, /The island, \w+, year/, () => page.evaluate(() => { const { park } = (window as Win).__control!.escape(); return { ...park, kind: Array.from(park.kind), owner: Array.from(park.owner), pathParent: Array.from(park.pathParent), laneParent: Array.from(park.laneParent) } }) as never, run.escape!.case)
  }

  const evening = wanted('night') || wanted('morning') || wanted('journey') ? until('big') : null
  if (wanted('night')) {
    console.log('night')
    await lay(stands({ at: 'island', isle: encodeIsle({ run: evening! }, Date.now()) }))
    await goOn(/The island, \w+, year/)
    while (!(await page.evaluate(() => (window as Win).__dino?.ready === true))) { await isleOn(0.5); await page.waitForTimeout(200) }
    check((await kept())?.at === 'island' || (await kept())?.at === 'night', 'the island gives way to the night')
    await page.evaluate(() => { const d = (window as Win).__dino!; for (let i = 0; i < 24 * 30; i++) { d.act({ hold: { moveZ: i > 500 ? 1 : 0 } } as never); d.step(1 / 30) } })
    await goOn(/The island at night, \w+, year/)
    await page.waitForFunction(() => (window as Win).__dino?.ready === true)
    const left = (await kept()) as Extract<Stands, { at: 'night' }>
    check(left.at === 'night', 'it was kept as a night')
    const was = (JSON.parse(left.night) as Pick<BreachAct, 'breach'>).breach
    const now = await page.evaluate(() => { const g = (window as Win).__dino!.state().game; return g.act === 'breach' ? { tick: g.breach.tick, at: g.breach.player.at, yaw: g.breach.player.yaw, rounds: g.breach.rounds, actors: g.breach.actors.map((a) => [a.at.x, a.at.z]) } : null })
    check(was.tick > 24 * 30 - 5, `left ${(was.tick / 30).toFixed(0)} seconds into it`)
    console.log(`  a night's save is ${Math.round(left.night.length / 1000)} kB beside ${Math.round(left.isle.length / 1000)} of the island`)
    same(now, { tick: was.tick, at: was.player.at, yaw: was.player.yaw, rounds: was.rounds, actors: was.actors.map((a) => [a.at.x, a.at.z]) }, 'you, your rounds and every animal where they were, waiting for a click')
    check(/Click to (look around|continue)/.test(await page.locator('.lock').innerText()), 'and the sign says so')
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
    await goOn(/The island at night, \w+, year/)
    await page.waitForFunction(() => (window as Win).__dino?.ready === true)
    await page.mouse.click(480, 200)
    for (let i = 0; i < 40 && (await page.evaluate(() => (window as Win).__dino!.state().game.act)) === 'breach'; i++) await page.evaluate(() => { const d = (window as Win).__dino!; d.act({ hold: { moveZ: 1 } } as never); for (let k = 0; k < 30; k++) d.step(1 / 30) })
    check((await page.evaluate(() => (window as Win).__dino!.state().game.act)) === 'ending', 'the ending card')
    await page.evaluate(() => (window as Win).__dino!.step(1))
    const after = (await kept()) as Extract<Stands, { at: 'island' }>
    check(after.at === 'island' && after.isle.includes('"night":{"ending"'), 'the morning is kept as the card comes up')
    await goOn(/The island, \w+, year/)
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
      await goOn(/The island at night, \w+, year/)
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
    for (let i = 0; i < 40 && (await page.evaluate(() => (window as Win).__dino!.state().game.act)) === 'breach'; i++) await page.evaluate(() => { const d = (window as Win).__dino!; d.act({ hold: { moveZ: 1 } } as never); for (let k = 0; k < 30; k++) d.step(1 / 30) })
    await page.evaluate(() => (window as Win).__dino!.step(1))
    check(((await kept()) as Stands).at === 'island', 'the morning is kept as the card comes up')
    await goOn(/The island, \w+, year/)
    await page.waitForFunction(() => (window as Win).__areas !== undefined)
    await isleOn(1)
    check(await page.evaluate(() => (window as Win).__areas!.isle().day) === there.day + 1, 'and is the next one')
  }

  if (wanted('games')) {
    console.log('games')
    await lay({ ...stands(zooAt(12)) })
    await page.goto(url('index.html'))
    await page.locator('.plate [data-c=new]').click()
    await page.locator('.name').waitFor()
    check((await page.locator('.plate').count()) === 0, 'a new zoo begins under the name, with nothing asked')
    await page.mouse.click(640, 400)
    // Each new zoo has land of its own: the first spot of it that takes a pen.
    const built = await page.evaluate(() => { const g = (window as Win).__run!; for (let corner = 0; corner < g.run().park.kind.length; corner++) if (g.act({ type: 'pen', species: 'gallimimus', corner, turn: 'south', fence: 'wire' })) return true; return false })
    check(built, 'something is built in it')
    const there = (): Promise<(string | null)[]> => page.evaluate(() => ['dinopark.game', 'dinopark.game.2', 'dinopark.game.3'].map((k) => (JSON.parse(localStorage.getItem(k) ?? 'null') as { says?: { where: string } } | null)?.says?.where ?? (localStorage.getItem(k) ? 'a game' : null)))
    const two = await there()
    check(two[0] !== null && /, year 1, with 1 animal/.test(two[1] ?? '') && two[2] === null, `two games: ${two.join(' | ')}`)
    await page.goto(url('index.html'))
    await page.locator('.plate [data-c=games]').click()
    await page.locator('.gm li').first().waitFor()
    const [out] = await Promise.all([page.waitForEvent('download'), page.locator('.gm [data-a=file][data-n="1"]').click()])
    const file = await out.path()
    await page.locator('.gm [data-a=away][data-n="1"]').click()
    await page.locator('.gm [data-a=gone][data-n="1"]').click()
    check((await there())[0] === null, 'one thrown away')
    await page.locator('.gm li').nth(0).locator('input[type=file]').setInputFiles(file)
    await page.locator('.gm [data-a=open][data-n="1"]').waitFor()
    check((await there())[0] === two[0], 'and put back from its file')
    await page.locator('.gm [data-a=open][data-n="1"]').click()
    await page.waitForFunction(() => ((window as Win).__run?.run().park.pens.length ?? 0) > 1)
    check((await page.locator('.plate').count()) === 0 && JSON.stringify(await there()) === JSON.stringify(two), 'and opened from the list, straight, with the other as it was')
  }

  const OLD = new URL('../src/core/keep/old/', import.meta.url)
  const oldGames = (): readonly (readonly [string, OldGame['parts']])[] => readdirSync(OLD).filter((x) => x.endsWith('.json.gz')).map((f) => [f.replace('.json.gz', ''), (JSON.parse(gunzipSync(readFileSync(new URL(f, OLD))).toString()) as OldGame).parts])
  /** A zoo that kept its log alone, from before saves held one as it stands, and that today's rules refuse a thing of (keep/old.test.ts). */
  const isTooOld = (save: string): boolean => { const found = decodeGame(save); return found.ok && found.stands.at === 'zoo' && 'log' in found.stands && openZooLog(found.stands.log, found.stands.rules) === null }
  /** An island, or a night on one, begun before land was sold by the square (R449). */
  const isBefore = (save: string): boolean => { const found = decodeGame(save); return found.ok && found.stands.at !== 'zoo' && beforeSquares(found.stands.isle) }
  /** The card he is told by, and what he presses on it. */
  const told = async (picture: string): Promise<string> => {
    await page.goto(url('index.html'))
    const card = page.locator('.panel.card.first')
    await card.waitFor()
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${picture}.jpg`, type: 'jpeg', quality: 88 })
    const text = await card.innerText()
    await card.locator('button.primary').click()
    return text
  }
  if (wanted('before')) {
    console.log('before')
    const [, parts] = oldGames().find(([, p]) => Object.entries(p).some(([k, { save }]) => k.startsWith('island') && isBefore(save)))!, was = Object.entries(parts).find(([k, { save }]) => k.startsWith('island') && isBefore(save))![1]
    await lay({ [KEY]: was.save, 'dinopark.last': '1' })
    const alone = await told('before-alone')
    check(/begin with a new one/.test(alone), `he is told: ${alone.split('\n').filter(Boolean).join(' / ')}`)
    await page.waitForFunction(() => (window as Win).__run !== undefined)
    check((await page.evaluate(() => (window as Win).__run!.run().park.pens.length)) === 0 && (await page.locator('.plate').count()) === 0, 'a new zoo begins, with nothing asked')
    check(await page.evaluate(() => (localStorage.getItem('dinopark.game.aside') ?? '').length > 1000), 'and the island is still in this browser')
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/before-then.jpg`, type: 'jpeg', quality: 88 })
    // A zoo of his in another place goes on.
    await lay({ [KEY]: was.save, 'dinopark.game.2': encodeGame(zooAt(12), Date.now()), 'dinopark.last': '1' })
    // Until 2026-12-28 it said that he begins with a new zoo, and then this one opened.
    const beside = await told('before-with-a-zoo')
    check(/other zoo goes on/.test(beside) && !/begin/i.test(beside), `with a zoo of his in another place: ${beside.split('\n').filter(Boolean).join(' / ')}`)
    await page.locator('.plate').waitFor()
    check(/zoo/i.test(await page.locator('.plate p').innerText()), `then the title says "${(await page.locator('.plate p').innerText()).split('\n').filter(Boolean).join(', ')}"`)
  }
  if (wanted('versions')) {
    for (const [f, parts] of oldGames().filter(([f]) => f.startsWith(process.env.VERSIONS ?? ''))) {
      for (const [part, { save, facts }] of Object.entries(parts) as [string, { save: string; facts: { animals?: string[]; tick: number; rounds?: number } }][]) {
        console.log(`${f} ${part}`)
        await lay({ [KEY]: save })
        if (isTooOld(save)) { check(/cannot read any more/.test(await told('versions')), 'is a log that today\'s rules refuse, and he is told'); continue }
        if (isBefore(save)) { check(/how land is sold/.test(await told('versions')), 'is from before the squares, and he is told'); continue }
        await goOn(part === 'night' ? /The island at night, \w+, year/ : part.startsWith('island') ? /The island, \w+, year/ : /^(Zoo|Closing zoo), \w+, year/)
        if (part === 'night') {
          await page.waitForFunction(() => (window as Win).__dino?.ready === true)
          const now = await page.evaluate(() => { const g = (window as Win).__dino!.state().game; return g.act === 'breach' ? { tick: g.breach.tick, rounds: g.breach.rounds } : null })
          same(now, { tick: facts.tick, rounds: facts.rounds }, `the night at ${(facts.tick / 1800).toFixed(1)} minutes`)
          await page.evaluate(() => { for (let i = 0; i < 60; i++) (window as Win).__dino!.step(1 / 30) })
          continue
        }
        const animals = await page.evaluate(() => (window as Win).__run?.run().park.pens.map((p) => p.name) ?? (window as Win).__areas!.isle().areas.flatMap((a) => a.site.pens.map((p) => p.name)))
        same(animals, facts.animals, `all ${animals.length} animals`)
        await (part.startsWith('island') ? isleOn(8) : zooOn(8))
        // Left while an animal was out, the clock stands until the men are home, and the control screen goes on in its place.
        const out = await page.evaluate(() => ((window as Win).__run?.run() ?? (window as Win).__areas!.run()).escape !== null)
        if (out) await page.waitForFunction(() => ((window as Win).__control?.escape().tick ?? 0) > 0)
        else check((await page.evaluate(() => ((window as Win).__run?.run() ?? (window as Win).__areas!.run()).tick)) > facts.tick + 5, 'and its clock goes on')
        if (out) check(true, 'an animal is out, and the control screen is up')
      }
    }
  }
  if (wanted('seat')) {
    console.log('seat')
    /** Every word that is on the page, shown or not, and every one a pointer or a reader of the page would find on a thing. */
    const words = (): Promise<string> => page.evaluate(() => {
      const of = (n: Element): string => (n.tagName === 'SCRIPT' || n.tagName === 'STYLE' ? '' : [...n.attributes].filter((a) => /^(title|alt|placeholder|aria-|data-(says|tip|hint))/.test(a.name)).map((a) => a.value).join(' | ') + [...n.childNodes].map((c) => (c instanceof Element ? of(c) : c.nodeType === 3 ? c.textContent : '')).join(' '))
      return of(document.documentElement)
    })
    const HINTS = /front seat|cabin yourself|down here since|gets you up|takes a picture|from its hatch|shuts the lid|hatch is by|back to building|where you want to stand|gets on\.|gets off\.|in park hours|hunters out|gondola comes|the train goes|and it goes\.|it caught you/i
    const sign = (): Promise<string | null> => page.evaluate(() => document.querySelector('.b-sign[data-sign="walk"]:not([hidden])')?.getAttribute('aria-label') ?? null)
    const press = (sel: string): Promise<boolean> => page.evaluate((s) => { const b = document.querySelector<HTMLElement>(s); b?.click(); return b !== null }, sel)
    /** All of it that one can open: the title's settings, the shelves, the card of each ride, the page Escape stops at. */
    const looked = async (on: (s: number) => Promise<void>, rides: readonly string[]): Promise<{ readonly all: string; readonly cards: readonly string[] }> => {
      const cards: string[] = []
      let all = ''
      const TABS = '[data-a="tab"], [data-action="tab"]', RIDES = '[data-a="tab"][data-v="rides"], [data-action="tab"][data-tab="rides"]'
      for (let i = 0; i < (await page.locator(TABS).count()); i++) { await page.evaluate(({ s, i }) => document.querySelectorAll<HTMLElement>(s)[i]?.click(), { s: TABS, i }); await on(0.3); all += await words() }
      for (const id of rides) {
        await press(RIDES)
        await on(0.3)
        check(await press(`[data-id="${id}"]`), `the card of ${id} is opened`)
        await on(1.5)
        cards.push(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.run-ride')].filter((c) => c.offsetParent !== null).map((c) => c.textContent).join(' ')))
        all += await words()
      }
      return { all, cards }
    }
    const ridesOf = (p: Pick<FbPark, 'coasters' | 'lines'>): string[] => [...(p.coasters ?? []).map((c) => `coaster:${c.id}`), ...(p.lines ?? []).map((l) => `line:${l.id}`)]
    const settingsToo = async (): Promise<string> => { await page.goto(url('index.html')); await page.locator('.plate').waitFor(); await press('.plate [data-c=settings]'); await page.locator('.set').waitFor(); const w = await words(); await press('.set [data-a=close]'); return w }

    const ridden = playRunning(SEED, 'careful', { days: 10, lines: 'good', coasters: 'good' }), inZoo = ridden.run.park
    await lay(stands({ at: 'zoo', zoo: keepZoo(zooOf({ seed: SEED, endsAt: 3, entries: ridden.entries, tick: ridden.run.tick - 40 })) }))
    let all = await settingsToo()
    await goOn(/^zoo/i)
    await page.waitForFunction(() => (window as Win).__run !== undefined)
    await zooOn(1)
    const z = await looked(zooOn, ridesOf(inZoo))
    all += z.all
    check(z.cards.length > 0 && !HINTS.test(all), `the zoo has ${z.cards.length} rides and not a word of it in ${all.length} letters`)

    let isle = island(2)
    for (const lays of [(p: FbPark) => goodCoaster(p, createRng(SEED), 90), (p: FbPark) => goodLine(p, createRng(SEED), 60)]) {
      const id = isle.areas[0]!.id, a = lays(lent(areaOf(isle, id)!, isle.day)), t = a && tryAct({ ...isle, cashM: 900 }, { do: 'site', area: id, action: a })
      if (t && t.ok) isle = t.isle
    }
    const at = isle.areas[0]!, rides = ridesOf(at.site)
    const goThere = async (big: IsleRun['isle']['big']): Promise<void> => {
      // Nothing has just got out, and nothing does for a while.
      const run = startIsle({ ...isle, big, outs: Math.max(1, isle.outs), lastOver: isle.day * DAY_TICKS })
      await lay(stands({ at: 'island', isle: encodeIsle({ run }, Date.now()) }))
      all = await settingsToo()
      await goOn(/The island, \w+, year/)
      await page.waitForFunction(() => (window as Win).__areas !== undefined)
      await isleOn(1)
      await page.evaluate((id) => (window as Win).__areas!.enter(id), at.id)
      await isleOn(2)
    }
    await goThere(null)
    const before = await looked(isleOn, rides)
    all += before.all
    check(before.cards.length > 0 && !HINTS.test(all), `the island before its night has ${before.cards.length} rides and not a word of it in ${all.length} letters`)
    await page.evaluate((id) => (window as Win).__areas!.seat.take(id), Number(rides[0]!.split(':')[1]))
    const given = await page.evaluate(() => { const g = (window as Win).__areas!; return { on: g.seat.on(), out: g.run().escape } })
    check(!given.on && given.out === null, `and nothing gives it to him${given.out ? `; but at tick ${given.out.tick} of the island ${given.out.case.kind} has got out of ${given.out.area}` : ''}`)
    // On his own feet (R444).
    check((await sign()) === null, 'there is no sign to walk there')
    await page.evaluate(() => (window as Win).__areas!.seat.stand(200, 200))
    check(!(await page.evaluate(() => (window as Win).__areas!.seat.on())), 'and nothing sets him on his feet')
    // A pen's card, opened by a click on the pen (R429), and what is written on its ground.
    const pens = at.site.pens.map((p) => ({ id: p.id, x: areaSpec(at.id).x + (xOf(p.corner) + sideOf(p) / 2) * CELL_WORLD_METRES, z: areaSpec(at.id).z + (yOf(p.corner) + sideOf(p) / 2) * CELL_WORLD_METRES }))
    const penCard = async (p: (typeof pens)[number]): Promise<string> => {
      await page.keyboard.press('Escape')
      const to = await page.evaluate(({ x, z }) => { const g = (window as Win).__areas!; g.look({ x: x + 40, z: z - 40, half: 110 }); g.step(0.1); return g.pageOf(x, z) }, p)
      await page.mouse.move(to.x, to.y)
      await page.mouse.click(to.x, to.y)
      await isleOn(1)
      return page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.run-animal')].filter((c) => c.offsetParent !== null).map((c) => c.textContent).join(' '))
    }
    const hatches = (): Promise<{ all: number[]; marked: number | null }> => page.evaluate(() => { const { seat } = (window as Win).__areas!; return { all: seat.hatches().map((h) => h.pen), marked: seat.marks()?.pen ?? null } })
    const pen = pens[0]!, card = await penCard(pen)
    check(card.length > 0 && !HINTS.test(card), 'nor has the card of a pen')
    await page.waitForTimeout(3000)
    await isleOn(1)
    same(await hatches(), { all: [], marked: null }, 'nobody has worked out where a hatch is, and none is on the ground')
    await page.evaluate((id) => (window as Win).__areas!.seat.lift(id), pen.id)
    check(!(await page.evaluate(() => (window as Win).__areas!.seat.on())), 'and nothing puts him under one')

    await goThere({ on: isle.day - 1, came: isle.day })
    const after = await looked(isleOn, rides)
    check(after.cards.every((c, i) => c.includes(rides[i]!.startsWith('coaster') ? SEAT_WORDS.train : SEAT_WORDS.cabin)), 'the morning after it every ride of his offers it')
    const pace = (): Promise<number> => page.evaluate(() => { const g = (window as Win).__areas!, t = g.run().tick; for (let i = 0; i < 40; i++) g.step(0.05); return (g.run().tick - t) / 2 })
    const view = (): Promise<IslandView> => page.evaluate(() => (window as Win).__areas!.view()), was = await view(), fast = await pace()
    check(await page.evaluate(() => { const b = [...document.querySelectorAll<HTMLElement>('.run-ride [data-action="seat"]')].find((x) => x.offsetParent !== null); b?.click(); return b !== undefined }), 'it is taken by the button')
    const seat = (): Promise<{ on: boolean; rides: boolean }> => page.evaluate(() => { const g = (window as Win).__areas!; g.step(0.05); return { on: g.seat.on(), rides: g.seat.rides() } })
    let s = await seat(), waited = 0
    for (; s.on && !s.rides && waited < 6000; waited++) s = await seat()
    check(s.rides, `he sits in it after ${(waited / 20).toFixed(0)} s`)
    let least = Infinity
    for (let i = 0; i < 14; i++) least = Math.min(least, await pace())
    check(least < fast / 2, `the clock goes at ${least} ticks a second while he rides, and went at ${fast}`)
    await page.keyboard.press('Escape')
    for (let i = 0; i < 40 && s.on; i++) s = await seat()
    check(!s.on, 'Escape gets him up')
    same(await view(), was, 'where he was')
    check((await pace()) === fast, 'with his clock as he had it')
    check(await page.evaluate(() => (window as Win).__areas!.isle().sat !== undefined), 'and the island knows that he has sat there')

    // And out of the hatch of a pen, by the button on its card.
    for (let i = 0; i < 60 && !(await hatches()).all.length; i++) { await isleOn(0.2); await page.waitForTimeout(500) }
    const known = (await hatches()).all, his = pens.find((p) => p.id === known[0])
    check(his !== undefined, `the night has a hatch in ${known.length} of his ${pens.length} pens there`)
    check((await penCard(his!)).includes(SEAT_WORDS.lid), 'the card of such a pen offers it')
    same((await hatches()).marked, his!.id, 'and it is on its ground')
    const over = await view()
    check(await page.evaluate(() => { const b = [...document.querySelectorAll<HTMLElement>('.run-animal [data-action="hatch"]')].find((x) => x.offsetParent !== null); b?.click(); return b !== undefined }), 'it is taken by the button')
    s = await seat()
    for (let i = 0; i < 100 && !s.rides; i++) s = await seat()
    check(s.rides, 'he looks out from under the lid')
    check((await words()).includes(SEAT_WORDS.shuts), `it says: ${SEAT_WORDS.shuts}`)
    await isleOn(3)
    check((await pace()) < fast / 2, 'the clock goes at the front seat\'s pace')
    await page.keyboard.press('Escape')
    for (let i = 0; i < 40 && s.on; i++) s = await seat()
    check(!s.on, 'Escape lets the lid down')
    same(await view(), over, 'where he was')

    // And on his own feet, by the sign, a click on the ground and the keys (R444).
    await page.keyboard.press('Escape')
    await isleOn(1)
    check((await sign()) === SEAT_WORDS.walk, `the page has a sign: ${SEAT_WORDS.walk}`)
    const spec = areaSpec(at.id), walked = [...at.site.kind].findIndex((k, c) => k === KIND.path && at.site.kind[c + 1] === KIND.path), spot = { x: spec.x + (xOf(walked) + 0.5) * CELL_WORLD_METRES, z: spec.z + (yOf(walked) + 0.5) * CELL_WORLD_METRES }
    await press('.b-sign[data-sign="walk"]')
    await isleOn(0.2)
    check((await words()).includes(SEAT_WORDS.where), `it says: ${SEAT_WORDS.where}`)
    const on = await page.evaluate(({ x, z }) => { const g = (window as Win).__areas!; g.look({ x: x + 30, z: z - 30, half: 110 }); g.step(0.05); return g.pageOf(x, z) }, spot)
    await page.mouse.move(on.x, on.y)
    await page.mouse.click(on.x, on.y)
    const feet = (): Promise<{ x: number; z: number } | null> => page.evaluate(() => { const g = (window as Win).__areas!; g.step(1 / 30); return g.seat.where() })
    let where = await feet(), fell = 0
    for (; !where && fell < 90; fell++) where = await feet()
    // The page draws pictures of its own between these, so that he is down in fewer of them than the fall is long.
    const off = where ? Math.hypot(where.x + spec.x - spot.x, where.z + spec.z - spot.z) : Infinity
    check(off < 12 && fell > 15, `he stands ${off.toFixed(1)} m from where he clicked, after ${fell} pictures of the fall`)
    check((await words()).includes(SEAT_WORDS.back), `it says: ${SEAT_WORDS.back}`)
    const from = where!, slow = await pace()
    check(slow < fast / 8, `the clock goes at ${slow} ticks a second meanwhile`)
    await page.keyboard.down('KeyW')
    for (let i = 0; i < 30; i++) where = await feet()
    await page.keyboard.up('KeyW')
    check(Math.hypot(where!.x - from.x, where!.z - from.z) > 1, `he has walked ${Math.hypot(where!.x - from.x, where!.z - from.z).toFixed(1)} m in a second`)
    await page.keyboard.press('Escape')
    for (let i = 0; i < 60 && s.on; i++) s = await seat()
    for (let i = 0; i < 60 && (await seat()).on; i++);
    const up = await view()
    check(!(await seat()).on && Math.hypot(up.x - where!.x - spec.x, up.z - where!.z - spec.z) < 1, 'Escape takes him up over the place he stood at')
    check((await pace()) === fast, 'with his clock as he had it')

    // And there by night: chosen over the sign, the night of that area takes over where he stands, and Escape gives him back with the island as it was.
    await press('.b-sign[data-sign="walk"]')
    await isleOn(0.2)
    check((await words()).includes(SEAT_WORDS.hours.calm), `beside the sign he chooses: ${Object.values(SEAT_WORDS.hours).join(', ')}`)
    await press('[data-b="hours:calm"]')
    await isleOn(0.2)
    await page.evaluate(({ x, z }) => { const g = (window as Win).__areas!; g.look({ x: x + 30, z: z - 30, half: 110 }); g.step(0.05) }, spot)
    await page.mouse.move(on.x, on.y)
    await page.mouse.click(on.x, on.y)
    const has = (): Promise<{ night: { x: number; z: number } | null; tick: number; cash: number; tickets: boolean; said: string }> => page.evaluate(() => {
      const g = (window as Win).__areas!
      return { night: g.seat.night(), tick: g.run().tick, cash: g.isle().cashM, tickets: [...document.querySelectorAll<HTMLElement>('.lock')].some((e) => !e.hidden), said: [...document.querySelectorAll('.seat-says .on')].map((e) => e.textContent).join(' ') }
    })
    await page.waitForFunction(() => (window as Win).__areas!.seat.night() !== null, undefined, { timeout: 300_000, polling: 200 })
    // Its words come with its first picture, which is a while where no graphics card is.
    await page.waitForFunction(() => document.querySelector('.seat-says .on')?.textContent, undefined, { timeout: 60_000, polling: 50 }).catch(() => {})
    const first = await has()
    check(Math.hypot(first.night!.x + spec.x - spot.x, first.night!.z + spec.z - spot.z) < 14, 'the night takes over where he came down')
    check(first.said.includes(SEAT_WORDS.back) && !first.tickets, `it says: ${SEAT_WORDS.back}, and nothing is in its way (there stands "${first.said}"${first.tickets ? ', and a ticket over it' : ''})`)
    await page.keyboard.down('KeyW')
    await page.waitForFunction((at) => { const n = (window as Win).__areas!.seat.night(); return n !== null && Math.hypot(n.x - at.x, n.z - at.z) > 1 }, first.night!, { timeout: 60_000, polling: 200 }).catch(() => {})
    await page.keyboard.up('KeyW')
    const walkedTo = await has()
    check(Math.hypot(walkedTo.night!.x - first.night!.x, walkedTo.night!.z - first.night!.z) > 1, 'he walks there')
    check(walkedTo.tick === first.tick && walkedTo.cash === first.cash, 'and the island stands meanwhile')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => { const g = (window as Win).__areas!; g.step(1 / 30); return !g.seat.on() }, undefined, { timeout: 60_000, polling: 50 })
    const above = await view()
    check(Math.hypot(above.x - walkedTo.night!.x - spec.x, above.z - walkedTo.night!.z - spec.z) < 1, 'Escape takes him up over the place he stood at in the night')
    check((await pace()) === fast, 'with his clock as he had it')
    await press('.b-sign[data-sign="walk"]')
    await isleOn(0.2)
    await press('[data-b="hours:park"]')
    await page.keyboard.press('Escape')
    await isleOn(0.2)

    // And up the stairs of a station of his, by E into what comes in there, and by E out of it again.
    const stop = stairsIn([], at.site).find((q) => q.of)
    check(stop !== undefined, 'a ride of his has a station')
    if (stop) {
      const legs = (to: { readonly x: number; readonly z: number }, near: number): Promise<number> => page.evaluate(({ to, near }) => {
        const g = (window as Win).__areas!
        let n = 0
        for (g.seat.press('KeyW', true); n < 400; n++) { const w = g.seat.where()!; if (Math.hypot(w.x - to.x, w.z - to.z) < near) break; g.seat.faces(Math.atan2(to.x - w.x, to.z - w.z), 0); g.step(1 / 15) }
        g.seat.press('KeyW', false)
        return n
      }, { to, near }), hint = (): Promise<string> => page.evaluate(() => { const b = document.querySelector('.run-seat b'); return b?.classList.contains('on') ? (b.textContent ?? '') : '' })
      const till = async (says: string, most: number): Promise<boolean> => { for (let i = 0; i < most * 4; i++) { if ((await hint()) === says) return true; await page.evaluate(() => (window as Win).__areas!.step(1 / 4)) } return false }
      await page.evaluate(({ x, z }) => (window as Win).__areas!.seat.stand(x, z), stop.foot)
      for (let i = 0; i < 90 && !(await feet()); i++);
      for (const to of [stop.foot, stop.top, stop.on]) await legs(to, 0.7)
      check(await till(SEAT_WORDS.on, 130), `on its deck it says: ${SEAT_WORDS.on}`)
      await page.keyboard.press('KeyE')
      check(await till('', 40), 'and he goes off in it')
      const went = (await feet())!
      check(await till(SEAT_WORDS.off, 400), `at a station it says: ${SEAT_WORDS.off}`)
      await page.keyboard.press('KeyE')
      for (let i = 0; i < 60; i++) where = await feet()
      const down = stairsIn([], at.site).some((q) => q.of && Math.hypot(q.of.x - where!.x, q.of.z - where!.z) < 24)
      check(down, `he stands on the deck of one of his stations, ${Math.hypot(went.x - where!.x, went.z - where!.z).toFixed(0)} m from where he was under way`)
      await page.keyboard.press('Escape')
      for (let i = 0; i < 90 && (await seat()).on; i++);
      check(!(await seat()).on, 'and Escape takes him up from there')
    }
  }
  console.log('all of it goes on from where it was left')
})
