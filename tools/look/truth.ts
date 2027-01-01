// What his hand, his pen and his guns say, each at its own place on the built page: the same pictures of two builds, to be laid side by side (2027-01-01).
//
//   node tools/look/truth.ts OUT NAME ...                              (pnpm vite build first; no name: lists them)
//   node tools/look/truth.ts sheet OUT.jpg BEFORE AFTER NAME 0,2,4     pictures 0, 2 and 4 of it of two such folders, the one over the other
//
// (The map in his hands: tools/paper/inhand.ts --moment=later.) Each state is laid once and kept in OUT/states; the page takes it up, his keys go down for some seconds, and a picture is taken every so often; beside it, in OUT/NAME.txt, what his hand is at and what was heard.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { add, distance, forward, scale, type Vec2 } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { roadNight } from '../../src/core/journey/road.ts'
import { metresOf, pointAlong } from '../../src/core/journey/roadLine.ts'
import { usableOf } from '../../src/core/breach/usable.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { inDeadCar } from '../../src/core/testing/deadCar.ts'
import { legTo } from '../../src/core/testing/isleWith.ts'
import { oneNight, stepNight } from '../../src/core/testing/oneNight.ts'
import { AT, ZONES } from '../../src/core/testing/zonesThere.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { keepPointerInPage } from '../proof/pagePointer.ts'

const root = resolve(import.meta.dirname, '../..'), [outArg = 'boat-out/truth', ...names] = process.argv.slice(2), out = resolve(outArg)
type Keys = Partial<FirstPersonInput>
interface Shot { readonly make: () => BreachAct; /** What he does, one after another: for so many seconds, a picture every so many. */ readonly does: readonly { readonly keys: Keys; readonly seconds: number; readonly every?: number }[]; readonly size?: readonly [number, number] }

const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
const alone = (act: BreachAct): BreachAct => ({ ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const, at: { x: -900, z: -900 } })) } })
const you = (act: BreachAct, p: Partial<BreachAct['breach']['player']> & { readonly at: Vec2 }): BreachAct => {
  const { feet: _f, fell: _l, ...was } = act.breach.player
  return { ...act, breach: { ...act.breach, opening: null, armed: true, player: { ...was, inside: null, underground: null, pitch: 0, feet: groundAt(act.level, p.at), ...p } } }
}
const hands = (act: BreachAct, h: Partial<NonNullable<BreachAct['breach']['hands']>>, more: Partial<BreachAct['breach']> = {}): BreachAct => ({ ...act, breach: { ...act.breach, ...more, hands: { ...act.breach.hands!, ...h } } })
const hurt = (act: BreachAct): BreachAct => ({ ...act, breach: { ...act.breach, tick: (act.breach.tick + 600) as Tick, hurt: { at: act.breach.tick, by: 'fall' } as NonNullable<BreachState['hurt']> } })
/** What takes long to lay, kept in OUT/states for the next run. */
const kept = (name: string, make: () => BreachAct): BreachAct => { const file = join(out, 'states', `${name}.json`); if (!existsSync(file)) writeFileSync(file, JSON.stringify(make())); return JSON.parse(readFileSync(file, 'utf8')) as BreachAct }
/** A landing as the night begins in it; and out of its opening, as his hands are his own. */
const begun = (): BreachAct => kept('_begun', () => legTo(playIsle(3, landingZoo(3), 'squares', 18, { desk: 'good', keepers: 'tunnel' }).isle, 'landing'))
const played = (till: (act: BreachAct) => boolean): BreachAct => { let act = begun(); while (!till(act)) act = stepNight(act, nextOpeningInput(act)).act; return act }
const landing = (): BreachAct => alone(kept('_out', () => played((a) => a.breach.opening === null)))
const road = (seed: number): BreachAct => alone(roadNight({ seed, zones: ZONES, from: AT.stables, to: [AT.high, AT.hatchery], late: 1, bad: [1, 1], hunters: ['velociraptor'], wild: 'triceratops', strays: [], cars: { drove: 1 } }, oneNight('compact')))
const spent = (rifle: boolean): BreachAct => { const a = landing(); return hands(a, { chambers: Array(6).fill('spent') as 'spent'[], loose: 0 }, { rounds: 0, mapNight: { ...a.breach.mapNight!, ...(rifle ? { gun: 'rifle' as const, holstered: { gun: 'pistol' as const, rounds: 0 } } : {}) } }) }

/** On a road, the first of these that has a shore: on its bank, his face to the water. */
function shore(): { readonly act: BreachAct; readonly at: Vec2; readonly out: Vec2 } {
  for (const seed of [3, 5, 8, 2]) {
    const act = kept(`_road${seed}`, () => road(seed)), w = act.level.land!.ways.find((x) => x.deep !== undefined)
    if (w === undefined) continue
    const k = Math.floor(w.at.length / 2), out = { x: w.at[k]![0], z: w.at[k]![1] }, n = { x: w.at[k + 1]![0] - w.at[k - 1]![0], z: w.at[k + 1]![1] - w.at[k - 1]![1] }, l = Math.hypot(n.x, n.z), to = [1, -1].map((s) => add(out, { x: (-n.z / l) * s * (w.half + 3), z: (n.x / l) * s * (w.half + 3) }))
    return { act, out, at: act.level.land!.runs.filter((r) => r.kind === 'deep').some((r) => distance(r.a, to[0]!) < 16) ? to[0]! : to[1]! }
  }
  throw new Error('no shore')
}
/** The gate at the end of an arm that is nearest to a place, and the place on its road so many metres before it. */
const nameBy = (act: BreachAct, p: Vec2): { readonly gate: Vec2; readonly before: (metres: number) => Vec2 } => { const r = act.level.road!, i = r.ends.slice(1).map((e, k) => [distance(e.at, p), k] as const).sort((a, b) => a[0] - b[0])[0]![1], line = r.lines[i]!; return { gate: r.ends[i + 1]!.at, before: (metres) => pointAlong(line, metresOf(line) - metres).at } }

const SHOTS: Readonly<Record<string, Shot>> = {
  nameshore: { make: () => { const { act, at } = shore(); return you(act, { at, yaw: yawTo(at, nameBy(act, at).gate) }) }, does: [{ keys: {}, seconds: 0.3 }] },
  nameroad: { make: () => { const { act, at } = shore(), n = nameBy(act, at), p = n.before(Math.min(distance(at, n.gate), 260)); return you(act, { at: p, yaw: yawTo(p, n.gate) }) }, does: [{ keys: {}, seconds: 0.3 }] },
  // Where E takes a whole man the last step to a door that he has not in reach yet; and there he is hurt, with no dressing.
  arm: { make: () => {
    const at = (k: BreachAct): string | undefined => usableOf(k.level, k.breach)?.kind
    for (const a of [alone(oneNight('compact')), landing()]) for (const d of a.level.rooms!.flatMap((r) => r.ways).map((w) => w.door)) for (const metres of [4.4, 4, 3.6, 3.3, 3]) {
      const whole = you(a, { at: add(d.before, scale(forward(d.facing + Math.PI), metres)), yaw: d.facing })
      if (at(whole) === 'way') continue
      let k = whole
      for (let i = 0; i < 2 * TICK_HZ && at(k) !== 'way'; i++) k = stepNight(k, { ...IDLE_INPUT, use: true }).act
      if (at(k) === 'way') return hurt(whole)
    }
    throw new Error('no door is taken by a last step')
  }, does: [{ keys: {}, seconds: 0.3, every: 0.3 }, { keys: { use: true }, seconds: 2.4, every: 0.8 }] },
  rounds: { make: () => kept('_out', () => played((a) => a.breach.opening === null)), does: [{ keys: {}, seconds: 3.6, every: 0.6 }] },
  held: { make: () => played((a) => (a.breach.opening?.out?.seconds ?? 0) >= 2), does: [{ keys: {}, seconds: 0.4, every: 0.4 }, { keys: { moveZ: 1 }, seconds: 4.2, every: 0.6 }] },
  heldaside: { make: () => { const a = JSON.parse(readFileSync(join(out, 'states', 'held.json'), 'utf8')) as BreachAct; return { ...a, breach: { ...a.breach, player: { ...a.breach.player, yaw: a.breach.player.yaw + 1.75 } } } }, does: [{ keys: {}, seconds: 0.2 }] },
  rifle: { make: () => spent(true), does: [{ keys: {}, seconds: 0.4, every: 0.4 }, { keys: { open: true }, seconds: 1.5, every: 0.5 }] },
  cylinder: { make: () => spent(false), does: [{ keys: { open: true }, seconds: 2.4, every: 0.4 }, { keys: {}, seconds: 1.2, every: 0.4 }] },
  battery: { make: () => { const a = road(2), w = a.level.road!.jeeps[0]!.wants!, wreck = a.level.land!.things.find((t) => t.id === 'jeep:part')!, nose = add(wreck.at, scale(forward(a.level.road!.jeeps[0]!.yaw), 0)), from = add(w.at, scale({ x: (w.at.x - nose.x) / Math.max(0.1, distance(w.at, nose)), z: (w.at.z - nose.z) / Math.max(0.1, distance(w.at, nose)) }, 2.2)); return you(a, { at: from, yaw: yawTo(from, wreck.at), pitch: -0.2 }) }, does: [{ keys: {}, seconds: 1, every: 0.5 }, { keys: { use: true }, seconds: 1, every: 0.5 }] },
  door: { make: () => { const a = inDeadCar({ seed: 1, pair: { knows: 'coming', metres: 40 } }), { jeep: s, ...p } = a.breach.player; return { ...a, breach: { ...a.breach, player: { ...p, at: s!.door, yaw: yawTo(s!.door, a.breach.jeeps![0]!.at) } } } }, does: [{ keys: { use: true }, seconds: 3, every: 0.5 }] },
  water: { make: () => { const { act, at, out: to } = shore(); return you(act, { at, yaw: yawTo(at, to) }) }, does: [{ keys: { moveZ: 1 }, seconds: 9, every: 0.75 }] },
}
if (outArg === 'sheet') {
  const [to, before, after, name, which] = names as [string, string, string, string, string], n = which.split(',')
  const row = (dir: string, said: string): string[] => n.flatMap((k) => ['-label', `${said}, ${name} ${k}`, join(dir, `${name}-${k.padStart(2, '0')}.png`)])
  const made = spawnSync('montage', [...row(before, 'before'), ...row(after, 'after'), '-tile', `${n.length}x2`, '-geometry', '480x+4+4', '-quality', '86', to])
  if (made.status !== 0) throw new Error(String(made.stderr))
  process.exit(0)
}
if (names.length === 0) { console.log(Object.keys(SHOTS).join(' ')); process.exit(0) }
mkdirSync(join(out, 'states'), { recursive: true })
const stateOf = (name: string): string => { const file = join(out, 'states', `${name}.json`); if (!existsSync(file)) writeFileSync(file, JSON.stringify(SHOTS[name]!.make())); return readFileSync(file, 'utf8') }
const TYPES: Readonly<Record<string, string>> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' }
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url!, 'http://x').pathname), file = join(root, 'dist', path)
  if (!file.startsWith(join(root, 'dist')) || !existsSync(file)) { res.writeHead(404).end(); return }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
})
await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
const base = `http://127.0.0.1:${(server.address() as { port: number }).port}/`, browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  for (const name of names) {
    const state = stateOf(name), { does, size = [640, 360] } = SHOTS[name]!, page = await browser.newPage({ viewport: { width: size[0]!, height: size[1]! } }), lines: string[] = []
    page.setDefaultTimeout(300_000)
    await page.addInitScript(keepPointerInPage)
    page.on('pageerror', (e) => console.error(`${name}: ${e.message}`))
    await page.route('**/truth-state.json', (r) => r.fulfill({ json: JSON.parse(state) as object }))
    await page.goto(`${base}index.html?headless=1&seed=1&state=truth-state.json`)
    await page.waitForFunction(() => (window as unknown as { __dino?: { ready: boolean } }).__dino?.ready === true, undefined, { timeout: 0 })
    let n = 0, t = 0, now = JSON.parse(state) as BreachAct
    for (const { keys, seconds, every = seconds } of does) for (let s = 0; s < seconds - 1e-6; s += every) {
      await page.evaluate(([k, ticks]) => {
        const d = (window as unknown as { __dino: { act(x: object): unknown; step(s: number): void } }).__dino
        d.act({ hold: k as object })
        for (let i = 0; i < (ticks as number); i++) d.step(1 / 30)
      }, [keys, Math.round(every * TICK_HZ)] as const)
      // The same by the rules alone, for what the page does not say.
      const heard: string[] = []
      for (let i = 0; i < Math.round(every * TICK_HZ); i++) { const r = stepNight(now, { ...IDLE_INPUT, ...keys }); now = r.act; heard.push(...breachView(now, r.events).sounds.filter((c) => c.sound !== 'voice.say').map((c) => c.sound)) }
      const p = now.breach.player, h = breachView(now, []).hands
      const said = JSON.stringify({ hand: h?.reach?.grip ?? null, took: h?.took?.what ?? null, x: +p.at.x.toFixed(2), z: +p.at.z.toFixed(2), yaw: +p.yaw.toFixed(2), rounds: now.breach.rounds, coat: now.breach.hands?.loose, circle: now.breach.map?.circle?.radiusMetres.toFixed(1), jeep: now.breach.jeeps?.[0]?.door?.shut, heard })
      t += every
      await page.screenshot({ path: join(out, `${name}-${String(n++).padStart(2, '0')}.png`) })
      lines.push(`${t.toFixed(2)} s ${JSON.stringify(keys)} ${said}`)
    }
    writeFileSync(join(out, `${name}.txt`), `${lines.join('\n')}\n`)
    await page.close()
    console.log(`${name}: ${n} pictures`)
  }
} finally { await browser.close(); server.close() }
