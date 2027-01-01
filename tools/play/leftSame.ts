/**
 * Whether a night that was left and opened again goes on as the same night that was not: on every leg of whole scripted nights it is left each so many seconds, as the page writes it, opened as the page opens it (laid anew, through
 * what a worker's message keeps of it), and both go on by the same inputs. What is told apart by being the very same thing (`===`), a number that meant something only where it was given, or a field the save has not, comes out here.
 *
 *   node tools/play/leftSame.ts 1225-1228 [--days=18] [--player=sensible] [--way=driver] [--every=45] [--on=10] [--legs=99] [--jobs=3]
 *
 * A line a leg; for the first difference its path and both values. Exit 1 where there is one.
 */
import { spawn } from 'node:child_process'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { legOver } from '../../src/core/journey/clock.ts'
import { layAnyway } from '../../src/core/journey/layAnyway.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { cutJourney, nextLeg } from '../../src/core/journey/legs.ts'
import { encodeNight, journeyIn, openNight } from '../../src/core/keep/nightKeep.ts'
import { jsonDiff } from '../proof/run.ts'
import { seedsOf } from './one-night.ts'
import { player, type Way } from './waysPlayer.ts'

const args = process.argv.slice(2), flag = (name: string, or: string): string => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const EVERY = Number(flag('every', '45')) * TICK_HZ, ON = Number(flag('on', '10')) * TICK_HZ, LEGS = Number(flag('legs', '99')), MOST = 25 * 60 * TICK_HZ

function one(seed: number): boolean {
  const isle = playIsle(seed, landingZoo(seed), flag('player', 'sensible') as IslePlayer, Number(flag('days', '18')), { keepers: 'tunnel' }).isle, cut = cutJourney(isle)
  if (cut === null) { console.log(`--  ${seed}: no night`); return true }
  // As the game itself lays it (isleDay.ts `toNight`).
  let act = layAnyway(isle, startJourney(isle)), good = true
  for (let n = 0; n < LEGS; n++) {
    const { leg } = act.journey!, name = `${n + 1}:${leg.kind === 'area' ? leg.area : `road to ${leg.road.to.join('/')}`}`, mind = player(flag('way', 'driver') as Way)
    let stood = { at: act.breach.player.at, since: act.breach.tick as number }, twin: { act: BreachAct; since: number } | null = null, asked = 0, ticks = 0, over = false, laid: BreachAct | null = null
    const found: string[] = []
    for (; ticks < MOST && !legOver(act); ticks++) {
      const input = mind(act, act.breach.tick - stood.since), next = advanceBreach(act, input)
      if (!next.ok) throw new Error('the rules refused a step')
      if (twin !== null) {
        const went = advanceBreach(twin.act, input)
        if (!went.ok || went.state.act !== next.state.act) { found.push(`left at ${Math.round(twin.since / TICK_HZ)} s: one is ${next.state.act}, the other ${went.ok ? went.state.act : 'refused'}`); twin = null }
        else if (went.state.act === 'breach') {
          twin.act = went.state
          if (ticks - twin.since >= ON) {
            const d = jsonDiff(JSON.parse(JSON.stringify((next.state as BreachAct).breach)), JSON.parse(JSON.stringify(twin.act.breach)))
            if (d !== null) found.push(`left at ${Math.round(twin.since / TICK_HZ)} s, ${ON / TICK_HZ} s on: ${JSON.stringify(d).slice(0, 300)}`)
            twin = null
          }
        }
      }
      if (next.state.act !== 'breach') { over = true; break }
      act = next.state
      if (distance(act.breach.player.at, stood.at) > 9) stood = { at: act.breach.player.at, since: act.breach.tick }
      if (ticks % EVERY === EVERY - 1 && !legOver(act)) {
        const text = encodeNight(act, 0), journey = journeyIn(text, isle)
        // Its ground once a leg: it is the same each time he comes back to it.
        if (journey !== null) laid ??= structuredClone(layAnyway(isle, journey, true))
        const back = journey === null || laid === null ? null : openNight(text, { ...laid, journey })
        asked++
        if (back === null) found.push(`left at ${Math.round(ticks / TICK_HZ)} s it is not opened`)
        else twin = { act: back, since: ticks }
      }
    }
    console.log(`${found.length === 0 ? 'ok ' : 'BAD'} ${seed} ${name}: left ${asked} times in ${(ticks / TICK_HZ / 60).toFixed(1)} min${found.length === 0 ? '' : `, ${found.length} otherwise\n      ${found.slice(0, 4).join('\n      ')}`}`)
    good &&= found.length === 0
    if (over) break
    if (!legOver(act)) { console.log(`--  ${seed} ${name}: he finds no way on`); break }
    act = nextLeg(isle, act)
  }
  return good
}

if (flag('one', '') !== '') process.exit(one(Number(flag('one', ''))) ? 0 : 1)
const todo = seedsOf(args.find((a) => !a.startsWith('--')) ?? '1225').filter((s) => s !== undefined), passed = args.filter((a) => a.startsWith('--') && !a.startsWith('--jobs='))
await Promise.all(Array.from({ length: Number(flag('jobs', '3')) }, async () => {
  for (let seed = todo.shift(); seed !== undefined; seed = todo.shift()) {
    const child = spawn(process.execPath, [import.meta.filename, `--one=${seed}`, ...passed], { stdio: ['ignore', 'inherit', 'inherit'] })
    if ((await new Promise((done) => child.on('close', done))) !== 0) process.exitCode = 1
  }
}))
