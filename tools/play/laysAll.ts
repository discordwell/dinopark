// Whether every zone and every road of a night across the island can be laid at all: no night is played and nothing is asked of a leg, each is laid as the page's worker lays it (src/game/app/oneNight.worker.ts), and what throws
// is named by its place in the code. (Till 2026-12-31 it was found by the way: a resort of island 1109 threw as it was cut, and so did every road on whose skyline it stood.)
//
//   node tools/play/laysAll.ts [--islands=1-60] [--keepers=back|tunnel] [--players=sensible,squares,zoos,breeder] [--days=18,20,22,24] [--jobs=4] [--cut] [--visits]
//
// Islands, days and players go by turns as in noWayOut.ts, and ISLES is the folder it reads too: the islands are kept there, one folder for each kind of keepers' ways. An island takes about a minute to play and one to lay. The legs
// are those of one night, from each fork by one arm or the other, each laid by itself: one that throws does not hide the next. `--cut`: every zone of the island is only cut, in some seconds, which is the part that throws where his
// ground is small. `--visits`: besides, each zone as he visits it on a calm night and on a hunted one, those without animals too.
// One line an island; at the end every error by its place, with how many legs and which islands.
import { fork } from 'node:child_process'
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

/** What came of an island: how many legs, and of each that threw its name and the place. */
interface Asked { readonly legs: number; readonly threw: readonly (readonly [place: string, leg: string])[] }
function ask(seed: number): Asked {
  const threw: (readonly [string, string])[] = []
  let legs = 0
  try { for (const [name, lay] of asked(isleOf(seed), seed)) { legs++; try { lay() } catch (e) { threw.push([placeOf(e), name]) } } } catch (e) { threw.push([placeOf(e), 'the island']) }
  return { legs, threw }
}
/** A process goes on from island to island, for the first legs of each take three times as long as the rest; after so many it is let go with all it has remembered. */
const ISLANDS_EACH = 12
if (process.send !== undefined) {
  process.on('message', (seed: number) => process.send!(ask(seed)))
} else {
  const todo = seedsOf(arg('islands', '1-60')), errors = new Map<string, { legs: number; readonly islands: Set<number> }>(), all = { islands: 0, legs: 0, thrown: 0 }
  await Promise.all(Array.from({ length: Number(arg('jobs', '4')) }, async () => {
    while (todo.length > 0) {
      const child = fork(import.meta.filename, process.argv.slice(2))
      for (let n = 0, seed = todo.shift(); seed !== undefined; seed = ++n < ISLANDS_EACH ? todo.shift() : undefined) {
        const from = performance.now()
        const { legs, threw } = await new Promise<Asked>((done) => {
          const died = (code: number | null): void => done({ legs: 0, threw: [[`?: its process ended with ${code}`, 'the island']] })
          child.once('exit', died).once('message', (m) => { child.off('exit', died); done(m as Asked) }).send(seed!)
        })
        all.islands++
        all.legs += legs
        all.thrown += threw.length
        for (const [place] of threw) { const e = errors.get(place) ?? { legs: 0, islands: new Set() }; e.legs++; e.islands.add(seed); errors.set(place, e) }
        console.log(`${threw.length === 0 ? 'ok ' : 'BAD'} ${seed} ${legs} legs ${((performance.now() - from) / 1000).toFixed(0)} s`)
        for (const [place, name] of threw) console.log(`      ${name}: ${place}`)
        if (!child.connected) break
      }
      child.kill()
    }
  }))
  for (const [place, { legs, islands }] of [...errors].sort((a, b) => b[1].legs - a[1].legs)) console.log(`${place}\n      ${legs} legs, islands ${[...islands].sort((a, b) => a - b).join(' ')}`)
  console.log(`${KEEPERS}${CUT ? ', only cut' : ''}: ${all.islands} islands, ${all.legs} legs, ${all.thrown} not laid`)
}
