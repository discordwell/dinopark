// Whether every zone and every road of a night across the island can be laid at all: no night is played and nothing is asked of a leg, each is laid as the page's worker lays it (src/game/app/oneNight.worker.ts), and what throws
// is named by its place in the code. (Till 2026-12-31 it was found by the way: a resort of island 1109 threw as it was cut, and so did every road on whose skyline it stood.)
//
//   node tools/play/laysAll.ts [--islands=1-60] [--keepers=back|tunnel] [--players=sensible,squares,zoos,breeder] [--days=18,20,22,24] [--jobs=4] [--cut] [--visits]
//
// Islands, days and players go by turns as in noWayOut.ts, and ISLES is the folder it reads too: the islands are kept there, one folder for each kind of keepers' ways. An island takes about a minute to play and one to lay. The legs
// are those of one night, from each fork by one arm or the other, each laid by itself: one that throws does not hide the next. `--cut`: every zone of the island is only cut, in some seconds, which is the part that throws where his
// ground is small. `--visits`: besides, each zone as he visits it on a calm night and on a hunted one, those without animals too.
// One line an island; at the end every error by its place, with how many legs and which islands.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { deserialize, serialize } from 'node:v8'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Journey } from '../../src/contract/journey.ts'
import { cutArea } from '../../src/core/areas/night.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { postsOf } from '../../src/core/breach/posts.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
import { nightMade } from '../../src/core/ground/made.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { breachScenery, warmAllLeads } from '../../src/core/view/firstPersonView.ts'
import { layVisit } from '../../src/core/visit/lay.ts'
import { seedsOf } from './one-night.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const KEEPERS = arg('keepers', 'back') as 'tunnel' | 'back', DAYS = arg('days', '18,20,22,24').split(',').map(Number), PLAYERS = arg('players', 'sensible,squares,zoos,breeder').split(',') as IslePlayer[]
const CUT = process.argv.includes('--cut'), VISITS = process.argv.includes('--visits')

function isleOf(seed: number): Isle {
  const days = DAYS[seed % DAYS.length]!, player = PLAYERS[seed % PLAYERS.length]!, dir = process.env.ISLES, file = `${dir}/${seed}-${days}.v8`
  if (dir && existsSync(file)) return deserialize(readFileSync(file)) as Isle
  const { isle } = playIsle(seed, landingZoo(seed), player, days, { desk: 'good', keepers: KEEPERS })
  if (dir) { mkdirSync(dir, { recursive: true }); writeFileSync(`${file}.${process.pid}`, serialize(isle)); renameSync(`${file}.${process.pid}`, file) }
  return isle
}

/** What the night was laid without, for it could not be read (core/convert), counts as not laid. */
const whole = (act: BreachAct): void => { if (act.park.unsaid !== undefined) throw new Error(`laid without ${act.park.unsaid.join('; ')}`) }
/** What the page's worker makes of a night before it hands it over. */
const handedOver = (act: BreachAct): void => { whole(act); warmAllLeads(act.level); nightMade(act.level); postsOf(act); breachScenery(act.level, act.park, act.risk) }

/** Every leg of the island's night by its name, and how it is laid. */
function* legsOf(isle: Isle, seed: number): Generator<readonly [string, () => void]> {
  let j: Journey = startJourney(isle)
  yield ['the cut', () => { j = cutJourney(isle)!.act.journey! }]
  for (let n = 0; ; n++) {
    const at = j, { leg } = at
    yield [leg.kind === 'area' ? leg.area : `road from ${leg.road.from}`, () => handedOver(layLeg(isle, at))]
    if (leg.kind === 'area') j = legAfter(isle, { ...at, done: [...at.done, leg.area] }, 'road')
    else if (leg.road.to[0] === 'town') return
    else j = legAfter(isle, at, leg.road.to[(seed + n) % leg.road.to.length]!)
  }
}
function* asked(isle: Isle, seed: number): Generator<readonly [string, () => void]> {
  if (CUT) for (const { id } of isle.areas) yield [id, () => whole(cutArea(isle, id)!.act)]
  else yield* legsOf(isle, seed)
  if (VISITS) for (const { id } of isle.areas) for (const kind of ['calm', 'hunted'] as const) yield [`${id}, visited, ${kind}`, () => { if (CUT) whole(cutArea(isle, id, kind === 'calm')!.act); else handedOver(layVisit(isle, id as HeartId, kind)) }]
}

/** The place in the code an error came from, and what it says. */
const placeOf = (e: unknown): string => { const [says, ...at] = String((e as Error).stack ?? e).split('\n'); return `${at.map((l) => /src\/[^)]*/.exec(l)?.[0]).find((l) => l !== undefined) ?? '?'}: ${says}` }

if (process.argv.includes('--one')) {
  const seed = Number(arg('one-of', '')), isle = isleOf(seed)
  let legs = 0
  for (const [name, lay] of asked(isle, seed)) { legs++; try { lay() } catch (e) { console.log(`#${JSON.stringify([placeOf(e), name])}`) } }
  console.log(legs)
  process.exit(0)
}

const todo = seedsOf(arg('islands', '1-60')), errors = new Map<string, { legs: number; readonly islands: Set<number> }>(), all = { islands: todo.length, legs: 0, thrown: 0 }
await Promise.all(Array.from({ length: Number(arg('jobs', '4')) }, async () => {
  for (let seed = todo.shift(); seed !== undefined; seed = todo.shift()) {
    const from = performance.now(), pass = ['keepers', 'players', 'days'].map((k) => `--${k}=${{ keepers: KEEPERS, players: PLAYERS.join(','), days: DAYS.join(',') }[k]}`)
    const child = spawn(process.execPath, [import.meta.filename, '--one', `--one-of=${seed}`, ...pass, ...(CUT ? ['--cut'] : []), ...(VISITS ? ['--visits'] : [])], { stdio: ['ignore', 'pipe', 'pipe'] })
    let out = '', err = ''
    child.stdout.on('data', (d) => { out += d })
    child.stderr.on('data', (d) => { err += d })
    const code = await new Promise((done) => child.on('close', done)), lines = out.split('\n').filter(Boolean)
    const threw = lines.filter((l) => l.startsWith('#')).map((l) => JSON.parse(l.slice(1)) as [string, string])
    // The island itself could not be played, or its process died.
    if (code !== 0) threw.push([placeOf({ stack: err.split('\n').filter((l) => /Error|^ {4}at /.test(l)).join('\n') }), 'the island'])
    all.legs += Number(lines.at(-1) ?? 0) || 0
    all.thrown += threw.length
    for (const [place] of threw) { const e = errors.get(place) ?? { legs: 0, islands: new Set() }; e.legs++; e.islands.add(seed); errors.set(place, e) }
    console.log(`${threw.length === 0 ? 'ok ' : 'BAD'} ${seed} ${lines.at(-1) ?? 0} legs ${((performance.now() - from) / 1000).toFixed(0)} s`)
    for (const [place, name] of threw) console.log(`      ${name}: ${place}`)
  }
}))
for (const [place, { legs, islands }] of [...errors].sort((a, b) => b[1].legs - a[1].legs)) console.log(`${place}\n      ${legs} legs, islands ${[...islands].sort((a, b) => a - b).join(' ')}`)
console.log(`${KEEPERS}${CUT ? ', only cut' : ''}: ${all.islands} islands, ${all.legs} legs, ${all.thrown} not laid`)
