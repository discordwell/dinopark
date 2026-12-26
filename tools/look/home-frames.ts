// Usage: node tools/look/home-frames.ts OUT --at="SEED/AREA/NAME/SECONDS[/down|feet|deck|stair];..." [--size=800x500] [--states]
// R389: him by the pen of an animal he is fond of (src/core/breach/atHome.ts) after so many seconds of standing there quietly, on the built page, he looking at it, or to where its voice comes from; `down`: at the ground
// inside its fence; `deck`: from the open edge of the feeding deck by its pen (breach/decks.ts); `stair`: at that deck from before its stair. Every hunter but its own is dead, so that nothing disturbs them. ISLES: the folder ways.ts keeps islands in (SEED-16.v8).
//   --states  only writes dist/look-states/home-N.json, to be played from (?state=look-states/home-N.json)
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { deserialize } from 'node:v8'
import { IDLE_INPUT, type BreachState } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { whereIs } from '../../src/core/breach/atHome.ts'
import { DECK } from '../../src/core/breach/decks.ts'
import { breachScenery } from '../../src/core/view/firstPersonView.ts'
import { penSquare } from '../../src/core/breach/roomPlace.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { tickOf } from '../../src/core/ids.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { driveBuild, root } from '../drive.ts'
import { besideThePen } from '../play/homes.ts'

const flags = new Map(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const k = a.indexOf('='); return [a.slice(2, k < 0 ? undefined : k), k < 0 ? '' : a.slice(k + 1)] }))
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'home-frames'), served = join(root, 'dist', 'look-states')

async function stood(spec: string): Promise<BreachAct> {
  const [seed, area, name, seconds, how] = spec.split('/') as [string, string, string, string, string?], down = how === 'down' || how === 'feet' ? how : undefined
  const isle = deserialize(await readFile(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, j = startJourney(isle), k = j.areas.indexOf(area as never)
  const act = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area: area as never } }), { level, breach: b } = act
  const l = level.loved!.find((x) => x.name === name)!, deck = how !== 'deck' && how !== 'stair' ? undefined : breachScenery(level, act.park).entities.find((e) => e.asset === 'platform.deck' && act.park.views.some((v) => `view:${v.id}` === e.key && v.pen === l.pen))!
  const on = (x: number, z: number): { x: number; z: number } => ({ x: deck!.at.x + x * Math.cos(deck!.facing) + z * Math.sin(deck!.facing), z: deck!.at.z - x * Math.sin(deck!.facing) + z * Math.cos(deck!.facing) })
  const at = deck === undefined ? besideThePen(act, l)! : how === 'deck' ? on(0, 2) : on(10.5, -4.5), feet = how === 'deck' ? groundAt(level, deck!.at) + DECK.high : groundAt(level, at), w = whereIs(level, b, l), sq = penSquare(level.animals.find((x) => x.pen === l.pen)!.cells, level.cellWorldMetres), mid = { x: (sq.min.x + sq.max.x) / 2, z: (sq.min.z + sq.max.z) / 2 }
  const own = 'pack' in w && w.pack !== null ? w.pack.id : null
  let s: BreachAct = { ...act, breach: { ...b, actors: b.actors.map((a) => (a.pack === null || a.pack === own ? a : { ...a, mode: 'dead' as const, at: { x: -400, z: -400 } })), opening: null, phase: 'crossing', armed: true, tick: tickOf(TICK_HZ), player: { ...b.player, at, feet, yaw: Math.atan2(-(mid.x - at.x), -(mid.z - at.z)), underground: null, inside: null, stance: 'walk' } } as BreachState }
  for (let t = 0; t < Number(seconds) * TICK_HZ; t++) { const n = advanceBreach(s, IDLE_INPUT); if (n.state.act === 'breach') s = n.state }
  const now = whereIs(level, s.breach, l), n = s.breach.homes?.find((x) => x.pen === l.pen), it = down !== undefined || how === 'stair' ? null : 'at' in now ? now.at : (n?.home === undefined ? null : n.at ?? null), to = how === 'stair' ? on(2, -1.56) : it ?? mid
  console.log(`${spec}: ${now.is}, ${n?.does ?? 'nothing'}, ${it === null ? 'nothing seen of it' : `${distance(it, at).toFixed(1)} m from him`}`)
  const high = it === null ? 1.4 : 2.2, pitch = down === 'feet' ? -1 : down !== undefined ? -0.42 : Math.atan2(groundAt(level, to) + high - (feet + 1.62), Math.max(4, distance(to, at)))
  return { ...s, breach: { ...s.breach, player: { ...s.breach.player, yaw: Math.atan2(-(to.x - at.x), -(to.z - at.z)), pitch } } }
}

const specs = flags.get('at')!.split(';'), states = [] as BreachAct[]
for (const spec of specs) states.push(await stood(spec))
await mkdir(served, { recursive: true })
if (flags.has('states')) for (const [i, s] of states.entries()) await writeFile(join(served, `home-${i}.json`), JSON.stringify(s))
else {
  await mkdir(out, { recursive: true })
  const [width, height] = (flags.get('size') ?? '800x500').split('x').map(Number) as [number, number]
  await driveBuild(3600, async (page, url) => {
    await page.setViewportSize({ width, height })
    page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
    for (const [i, s] of states.entries()) {
      await writeFile(join(served, `home-${i}.json`), JSON.stringify(s))
      await page.goto('about:blank')
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/home-${i}.json`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      await page.evaluate(() => { window.__dino!.step(1 / 30); window.__dino!.step(0) })
      await page.waitForTimeout(1500)
      await page.evaluate(() => { for (let k = 0; k < 12; k++) window.__dino!.step(1 / 30); window.__dino!.step(0) })
      await page.screenshot({ path: join(out, `${String(i).padStart(2, '0')}-${specs[i]!.replaceAll('/', '-')}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
    }
  })
}
