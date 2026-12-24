// Whether a night can be finished: every place it sends him to is walked to from where he wakes, and no ground is got on to and not off.
//
//   node tools/play/finish.ts [--who=follower,careful,optimiser] [--seeds=1-36] [--as=bare,built,full] [--more=parks,isles,journey [--days=5,9,24] [--players=sensible,zookeeper,hasty]] [--only=follower:16,built:2] [--jobs=3] [--why]
//
// - `bare`: the scripted builder's zoo with nothing he built for pleasure; `built`: with his gondolas, coasters and garden as he laid them; `full`: with all of the garden (testing/ownZoo.ts).
// - lost: a hatch, a keepers' gate, a hut's rack, the radio or the town's gate that no place in reach comes near; a gondola's and a coaster's stair are counted apart (`rides`).
// - held: ground outside a shut pen that one gets on to and not off on one's own feet, or in a pen and not out by its gate either; in square metres, with where the largest is.
// - `--islands=1-60`: each of those islands, its age by its number, by each of `--players`: the landing alone and every leg of its journey.
// --body: his own body is put on every ground that is said to hold him, and tries to leave it.
// --why: what stands between, by the cheapest way through it.
import { spawn } from 'node:child_process'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { shutOff, walksOf, type ShutOff } from '../../src/core/breach/wayThrough.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { netOf, nodeNear } from '../../src/core/ground/ways.ts'
import { spotOf } from '../../src/core/ground/world.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { cutArea } from '../../src/core/areas/night.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { newArea } from '../../src/core/areas/site.ts'
import { areaOf } from '../../src/core/areas/state.ts'
import { HEART, type HeartId } from '../../src/core/data/areas.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import type { Journey } from '../../src/contract/journey.ts'
import { goalsOf } from '../../src/core/journey/areas.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { withoutRides } from '../../src/core/frontback/rides.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { furnished } from '../../src/core/testing/ownZoo.ts'
import { seedsOf, startOf } from './one-night.ts'

const DAYS = { follower: 16, careful: 11, optimiser: 14 } as const
type Who = keyof typeof DAYS
const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or

/** The nights of one scripted zoo, by name. */
function* nightsOf(what: string, as: readonly string[]): Generator<readonly [string, () => BreachAct]> {
  const [who, seed, days, player = 'sensible'] = what.split(':') as [string, string?, string?, IslePlayer?]
  if (who === 'journey') {
    // Every leg of the night across that island in his own order (R339): each area as he comes to it, and the road out of it.
    const isle = playIsle(Number(seed), landingZoo(Number(seed)), player, Number(days), { desk: 'good' }).isle
    // And the landing's night by itself, as it was before the journey and as an old save has it.
    const alone = cutArea(isle, 'landing')
    if (alone !== null) yield [`${what} landing alone`, () => withOneNight(atTheDoor(alone.act))]
    let j = cutJourney(isle)?.act.journey
    while (j !== undefined) {
      const at: Journey = j, area = at.seen.at(-1)!
      yield [`${what} ${area}`, () => layLeg(isle, at)]
      const road: Journey = legAfter(isle, { ...at, done: [...at.done, area] }, 'road'), [to] = goalsOf(road)
      yield [`${what} road from ${area}`, () => layLeg(isle, road)]
      j = to === undefined || to === 'town' ? undefined : legAfter(isle, road, to)
    }
    return
  }
  if (who in HEART) {
    const { isle } = playIsle(Number(seed), landingZoo(Number(seed)), 'sensible', 22)
    // An area he did not open is laid as it stands when it opens.
    const cut = cutArea(areaOf(isle, who as HeartId) === undefined ? { ...isle, areas: [...isle.areas, newArea(Number(seed), who as HeartId, 0)] } : isle, who as HeartId)
    if (cut !== null) yield [what, () => withOneNight(atTheDoor(cut.act))]
    return
  }
  if (!(who in DAYS)) {
    const start = startOf(who, seed === undefined ? undefined : Number(seed))
    if (start !== null) yield [what, () => start.act]
    return
  }
  const n = Number(seed) as Seed
  const { park } = playRunning(n, who as Who, { days: DAYS[who as Who], leaves: true, lines: 'good', coasters: 'good' }).run
  for (const how of as) {
    const given = how === 'bare' ? withoutRides({ ...park, decor: [] }) : how === 'full' ? furnished(park) : park
    yield [`${who} ${seed} ${how}`, () => withOneNight(atTheDoor(nightOf(given, n).act))]
  }
}

/**
 * Whether his own body gets off ground the net says holds him: put on it, he pushes each way for eight seconds, down and upright, and stands in the end where a way leads home, on his feet or by a
 * keepers' gate. The net knows half metres and the bodies' rules know all of it.
 */
function getsOff(begun: BreachAct, held: ShutOff['held'][number]): boolean {
  const { level, breach: b } = begun, net = netOf(level), w = walksOf(level)
  return [true, false].some((crouch) => Array.from({ length: 16 }, (_, k) => k).some((k) => {
    let act: BreachAct = { ...begun, breach: { ...b, opening: null, armed: true, doorSince: null, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...b.player, at: { x: held.at.x, z: held.at.z }, feet: held.at.y, yaw: (k * Math.PI) / 8, inside: null, underground: null, stance: crouch ? 'crouch' : 'walk' } } }
    for (let t = 0; t < 8 * TICK_HZ; t++) {
      const next = advanceBreach(act, { ...IDLE_INPUT, moveZ: 1, crouch })
      if (!next.ok || next.state.act !== 'breach') return false
      act = next.state
    }
    const n = nodeNear(net, 'person', spotOf(level, act.breach.player), 1)
    return n !== -1 && w.home[n] === 1 && distance(act.breach.player.at, held.at) > 3
  }))
}

const square = (s: ShutOff): string => `lost ${s.lost.length}${s.lost.length === 0 ? '' : ` (${s.lost.map((g) => `${g.name} ${g.at.x.toFixed(1)},${g.at.z.toFixed(1)}`).join('; ')})`} rides ${s.rides.length}${s.rides.length === 0 ? '' : ` (${s.rides.map((g) => `${g.name} ${g.at.x.toFixed(1)},${g.at.z.toFixed(1)}`).join('; ')})`} held ${s.held.map((h) => `${h.square.toFixed(1)} m2 at ${h.at.x.toFixed(1)},${h.at.z.toFixed(1)},${h.at.y.toFixed(1)}${h.pen === undefined ? '' : ` pen ${h.pen}`}`).join('; ') || '0'}`

if (process.argv.includes('--one')) {
  const why = process.argv.includes('--why')
  for (const [name, lay] of nightsOf(arg('what', ''), arg('as', 'bare,built,full').split(','))) {
    const t = performance.now()
    try {
      const act = lay(), { level } = act
      const ms = performance.now() - t
      const s = shutOff(level)
      const bad = s.lost.length + s.rides.length + s.held.length > 0
      console.log(`${bad ? 'BAD' : 'ok '} ${name} ${(ms / 1000).toFixed(1)} s ${bad ? square(s) : ''}`)
      if (process.argv.includes('--body')) for (const h of s.held) console.log(`      ${getsOff(act, h) ? 'gets off' : 'HELD    '} ${name}: ${h.at.x},${h.at.z} y ${h.at.y.toFixed(1)}, ${h.square} m2${h.pen === undefined ? '' : ` in pen ${h.pen}`}`)
      if (why && bad) for (const g of [...s.lost, ...s.rides, ...s.held]) console.log(`      ${'name' in g ? g.name : 'held'} ${g.at.x.toFixed(1)},${g.at.z.toFixed(1)}: ${g.through()}`)
    } catch (e) { console.log(`ERR ${name} ${String((e as Error).stack).slice(0, 300)}`) }
  }
  process.exit(0)
}

const more = arg('more', '')
const only = arg('only', ''), islands = arg('islands', '')
const todo = only !== '' ? only.split(',') : islands !== '' ? seedsOf(islands)!.flatMap((s) => arg('players', 'sensible,zookeeper,hasty').split(',').map((p) => `journey:${s}:${[9, 24, 16][s! % 3]}:${p}`)) : [
  ...arg('who', 'follower,careful,optimiser').split(',').filter((w) => w !== '').flatMap((w) => seedsOf(arg('seeds', '1-36'))!.map((s) => `${w}:${s}`)),
  ...(more.includes('parks') ? ['compact', 'sprawling', 'exposed', 'thin', 'rich', 'fenced', ...Array.from({ length: 12 }, (_, i) => `built:${i + 1}`)] : []),
  ...(more.includes('journey') ? seedsOf(arg('seeds', '1-36'))!.flatMap((s) => arg('days', '5,9,24').split(',').flatMap((d) => arg('players', 'sensible').split(',').map((p) => `journey:${s}:${d}:${p}`))) : []),
  ...(more.includes('isles') ? Array.from({ length: 12 }, (_, i) => Object.keys(HEART).map((h) => `${h}:${i + 1}`)).flat() : []),
]
const [asked, bad] = [{ n: 0 }, { n: 0 }]
await Promise.all(Array.from({ length: Number(arg('jobs', '3')) }, async () => {
  for (let next = todo.shift(); next !== undefined; next = todo.shift()) {
    const child = spawn(process.execPath, [import.meta.filename, '--one', `--what=${next}`, `--as=${arg('as', 'bare,built,full')}`, ...['--why', '--body'].filter((a) => process.argv.includes(a))], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    child.stdout.on('data', (d) => { out += d })
    await new Promise((done) => child.on('close', done))
    process.stdout.write(out)
    asked.n += out.split('\n').filter((l) => /^(BAD|ok |ERR)/.test(l)).length
    bad.n += out.split('\n').filter((l) => /^(BAD|ERR)/.test(l)).length
  }
}))
console.log(`${asked.n} nights laid, ${bad.n} that cannot be finished or hold him`)
