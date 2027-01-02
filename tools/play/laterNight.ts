/**
 * A night to begin in its middle, for a newcomer (newcomer.ts `open DIR PORT --game=OUT.json`): the scripted one who sneaks plays it from the guard's post on by the real rules, and it is kept as he comes through the gate of the next zone,
 * with the wounds, rounds, dressings and the open bars he then has. It is a kept game as the browser has it, so every later zone, the town, the card and the next morning follow as for a person.
 *
 *   ISLES=/tmp/isles node tools/play/laterNight.ts OUT.json 1265:18:sensible --done=3 [--way=sneak] [--minutes=150]      three zones done, he stands in the gate of the fourth
 *   ISLES=/tmp/isles node tools/play/laterNight.ts OUT.json 1265:18:sensible --done=last                                 all but the last
 *   ISLES=/tmp/isles node tools/play/laterNight.ts OUT.json 1265:18:sensible --done=0                                    nothing: the night's first moment, in the control room, with a morning after it
 *
 * It prints what he has behind him and on him: for the notes his player is given, as somebody would have written them who had played so far. Half an hour of the night takes some twenty seconds.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { deserialize, serialize } from 'node:v8'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { eggsForHim } from '../../src/core/areas/hatchery.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { gunRounds } from '../../src/core/breach/ownHands.ts'
import { waysDown } from '../../src/core/breach/waysDown.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { legOver } from '../../src/core/journey/clock.ts'
import { nextLeg } from '../../src/core/journey/legs.ts'
import { encodeNight } from '../../src/core/keep/nightKeep.ts'
import { eveningOf, keptGame, landed } from './pageNightFrom.ts'
import { player, type Way } from './waysPlayer.ts'

const flag = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or

/** The island as the night's address has it built (src/game/areas/startAreas.ts), kept in ISLES. */
function isleOf(seed: number, days: number, by: string): Isle {
  const dir = process.env.ISLES ?? '.audit/isles-later', file = `${dir}/${seed}-${days}-${by}.v8`
  if (existsSync(file)) return deserialize(readFileSync(file)) as Isle
  const isle = eggsForHim(playIsle(seed, landingZoo(seed), by as IslePlayer, days, { keepers: 'tunnel', breeds: 'none' }).isle)
  mkdirSync(dir, { recursive: true })
  writeFileSync(`${file}.${process.pid}`, serialize(isle))
  renameSync(`${file}.${process.pid}`, file)
  return isle
}
const on = ({ breach: b }: BreachAct): string => { const g = gunRounds(b); return `revolver ${g.revolver}${g.rifle === null ? '' : `, rifle ${g.rifle}`}, loose ${b.hands?.loose ?? 0}, ${b.hands?.roll === true ? 'a dressing' : 'no dressing'}, ${b.hurt === undefined ? 'whole' : `hurt for ${Math.round((b.tick - b.hurt.at) / TICK_HZ)} s`}, ${b.withYou.length} men with him, began again ${b.reloads} times` }

const [out, what] = process.argv.slice(2).filter((a) => !a.startsWith('--')) as [string, string], [seed, days = '18', by = 'sensible'] = what.split(':') as [string, string?, string?]
const run = eveningOf(isleOf(Number(seed), Number(days), by)), { isle } = run, way = flag('way', 'sneak') as Way
const done = flag('done', '3') === 'last' ? landed(isle).journey!.areas.length - 1 : Number(flag('done', '3'))
let act = landed(isle, done === 0), plays = player(way), stood = { at: act.breach.player.at, since: 0 }, legTicks = 0, ticks = 0, hurts = 0
console.log(`${what}: ${act.journey!.areas.join(' ')}; kept after ${done}`)
for (; done > 0; ticks++, legTicks++) {
  if (ticks > Number(flag('minutes', '150')) * 60 * TICK_HZ) throw new Error(`not there in ${flag('minutes', '150')} minutes: ${act.journey!.seen.join(' ')}`)
  const next = advanceBreach(act, plays(act, legTicks - stood.since)), { leg, seen } = act.journey!, name = leg.kind === 'area' ? leg.area : `road to ${leg.road.to.join('/')}`, at = Math.round(legTicks / TICK_HZ)
  if (!next.ok || next.state.act !== 'breach') throw new Error('that night was over before it was there')
  for (const e of next.events as readonly { kind: string; by?: unknown }[]) {
    if (e.kind === 'hurt') hurts++
    const by = e.kind === 'wentDown' ? waysDown(act.level).map((d) => ({ d, m: distance(d.at, act.breach.player.at) })).sort((a, b) => a.m - b.m)[0] : undefined
    if (['hurt', 'reloaded', 'mended', 'wentDown', 'relay', 'relayOn'].includes(e.kind)) console.log(`  ${name} ${at} s: ${e.kind}${by === undefined ? '' : ` by ${by.d.is}${by.d.pen === undefined ? '' : ` of pen ${by.d.pen}`}`}${typeof e.by === 'number' ? ` by ${act.breach.actors[e.by]?.kind}` : e.by === undefined ? '' : ` by ${String(e.by)}`} at ${act.breach.player.at.x.toFixed(0)},${act.breach.player.at.z.toFixed(0)}`)
  }
  act = next.state
  if (distance(act.breach.player.at, stood.at) > 9) stood = { at: act.breach.player.at, since: legTicks }
  if (!legOver(act)) continue
  console.log(`${name}: ${at} s, ${hurts} bites so far; ${on(act)}`)
  act = nextLeg(isle, act)
  plays = player(way)
  legTicks = 0
  stood = { at: act.breach.player.at, since: 0 }
  if (act.journey!.leg.kind !== 'area' || seen.length < done) continue
  // His own body stands in the gate before it is written down.
  for (let n = 0; n < 2; n++) { const step = advanceBreach(act, { ...plays(act, 0), moveZ: 0, moveX: 0, yawDelta: 0, pitchDelta: 0 }); if (step.ok && step.state.act === 'breach') act = step.state }
  break
}
writeFileSync(out, keptGame(run, `island ${seed}`, encodeNight(act, Date.now())))
console.log(`${out}: after ${(ticks / TICK_HZ / 60).toFixed(1)} minutes he stands in the gate of ${act.journey!.seen.at(-1)}, ${act.journey!.done.length} done (${act.journey!.done.join(' ')}); ${on(act)}`)
