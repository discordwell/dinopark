// The night played by words and named actions, with no browser and no picture: for testing balance fast and often.
// tools/play/README.md says how to play it.
//
//   node tools/play/night.ts <park> [seed] [port] [--reaction-ms=250] [--out=dir]
//     park: compact | sprawling | exposed (the test door's reference parks) | thin | rich | fenced (its islands at the cut)
//           | landing | stables | safari (an area of the island of areas as a scripted player has it in month 30: ?areas=1&seed=2&months=30&cut=)
//     seed: the night's seed (default: the park's own, as the test door plays it); port: default 47890
//     --fight=wound, --way=map: the test door's &fight=wound and &way=map (the second fight; the map's night, no arrow);
//     --night=one with --way=map: &night=one, the land, the keepers' rooms and the hunters' rounds
//   curl 'localhost:47890/?op=look'                     what you see, hear and read on the screen, as text
//   curl 'localhost:47890/?op=act&do=walk&dir=12&ms=2000'
//   curl 'localhost:47890/?op=map'                       the held map's face (raise it first: do=raise)
//   curl 'localhost:47890/?op=state'                     the whole truth as JSON, for an analyst, never for a player
//   curl 'localhost:47890/?op=end'                       ends the night and prints the summary; op=close stops the server
import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import * as exact from '../../src/core/geom/exactMath.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { islandNight } from '../../src/core/island/night.ts'
import { newRisk } from '../../src/core/park/newPark.ts'
import { areaNight, cutArea } from '../../src/core/areas/night.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { newArea } from '../../src/core/areas/site.ts'
import { areaOf } from '../../src/core/areas/state.ts'
import { HEARTS, type HeartId } from '../../src/core/data/areas.ts'
import { landingZoo } from '../../src/game/island/islandStart.ts'
import { withFight } from '../../src/core/breach/animals/pack.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { withFace } from '../../src/core/breach/nightFace.ts'
import { atTheDoor, cutAt } from '../../src/core/testing/cut.ts'
import { REFERENCE_ISLAND_NAMES, referenceIsland, type ReferenceIslandName } from '../../src/core/testing/islands.ts'
import { REFERENCE_PARK_NAMES, referencePark, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { createNightPlay, DEFAULT_ACT_MS, REACTION_MS, summaryText, type Action, type Held } from './nightPlay.ts'
import { mapText, truthOf } from './nightText.ts'

export const NIGHT_PARKS = [...REFERENCE_PARK_NAMES, ...REFERENCE_ISLAND_NAMES] as const
/** Those, and the areas of the island: every place these tools open by name. */
export const NIGHT_PLACES = [...NIGHT_PARKS, ...HEARTS] as const
/** The seed and the month an area's night is cut at where none is said. */
export const AREA_NIGHT = { seed: 2, months: 30 } as const

/** The test door's switches for a night (src/game/app/testDoor.ts): the second fight and the map's night. */
export interface DoorSwitches {
  readonly fight?: 'wound'
  readonly way?: 'map'
  /** R260: with `way`: 'map', the one night: rounds, keeper rooms and ground with height. */
  readonly night?: 'one'
  /** lane/no-screen: the test door's &face=one, on the map's night only. */
  readonly face?: 'one'
}

/**
 * The night at the door on a test park or island, as the test door makes it (`attack=door`): the same cut, the same seed
 * by default, and its switches laid on the night at the door as the door lays them.
 */
export function nightAtTheDoor(park: string, seedArg?: number, switches: DoorSwitches = {}): { readonly act: BreachAct; readonly seed: number } {
  /** The builder's park where there is one, for the printed map's names and coats. */
  let built: FbPark | undefined
  const fought = (act: BreachAct): BreachAct => {
    const hurt = switches.fight === 'wound' ? withFight(act, 'wound') : act
    const way = switches.night === 'one' ? withOneNight(hurt) : withWay(hurt, switches.way)
    return switches.face === 'one' ? withFace(way, built) : way
  }
  if ((REFERENCE_PARK_NAMES as readonly string[]).includes(park)) {
    const found = referencePark(park as ReferenceParkName)
    const seed = seedArg ?? found.seed
    built = found.park
    return { act: fought(atTheDoor(nightOf(found.park, seed as Seed).act)), seed }
  }
  if ((REFERENCE_ISLAND_NAMES as readonly string[]).includes(park)) {
    const game = referenceIsland(park as ReferenceIslandName)
    const seed = seedArg ?? game.seed
    const { act } = cutAt({ version: 1, act: 'build', seed: seed as Seed, park: islandNight(game.island).state, risk: newRisk(), round: 'seriesA' })
    return { act: fought(atTheDoor(act)), seed }
  }
  if ((HEARTS as readonly string[]).includes(park)) {
    const seed = seedArg ?? AREA_NIGHT.seed
    const heart = park as HeartId
    let isle = playIsle(seed, landingZoo(seed), 'sensible', AREA_NIGHT.months).isle
    if (!areaOf(isle, heart)) isle = { ...isle, areas: [...isle.areas, newArea(seed, heart, 0)] }
    built = areaNight(isle, heart)!.park
    return { act: fought(atTheDoor(cutArea(isle, heart)!.act)), seed }
  }
  throw new Error(`no test park named ${park}; try ${NIGHT_PLACES.join(', ')}`)
}

const DIRS: Readonly<Record<string, number>> = { forward: 12, ahead: 12, right: 3, back: 6, left: 9 }

/** A heading as a clock hour (12 ahead, 3 right) to the input's (moveX, moveZ); the four hours exact. */
function heading(dir: string | null): { moveX: number; moveZ: number } {
  const hour = dir === null ? 12 : (DIRS[dir] ?? Number(dir))
  if (!Number.isFinite(hour)) throw new Error(`dir=${dir} is not a clock hour (1 to 12) or forward, back, left, right`)
  const cardinal: Readonly<Record<number, { moveX: number; moveZ: number }>> = { 12: { moveX: 0, moveZ: 1 }, 0: { moveX: 0, moveZ: 1 }, 3: { moveX: 1, moveZ: 0 }, 6: { moveX: 0, moveZ: -1 }, 9: { moveX: -1, moveZ: 0 } }
  const a = (hour * Math.PI) / 6
  return cardinal[hour] ?? { moveX: exact.sin(a), moveZ: exact.cos(a) }
}

const STOP: Partial<Held> = { moveX: 0, moveZ: 0, sprint: false, crouch: false, use: false }

/**
 * The tool's choice (2026-12-20) of how words hold keys: a walk holds until another verb changes it (a person keeps
 * holding W while looking), `use` stands still to hold E, `stop` keeps the map as it is, `wait` changes nothing.
 *
 * An act's words to actions and a count of ticks. `do` is one verb or several joined by commas, all taking effect at
 * once. Walking, running or sneaking holds that until another verb changes it; `stop` lets go of every key but the map.
 */
export function parseAct(q: URLSearchParams): { readonly actions: Action[]; readonly ticks: number } {
  const verbs = (q.get('do') ?? 'wait').split(',').filter(Boolean)
  const num = (name: string): number => {
    const v = Number(q.get(name))
    if (!q.has(name) || !Number.isFinite(v)) throw new Error(`${name}= is needed as a number`)
    return v
  }
  const actions: Action[] = []
  for (const verb of verbs) {
    switch (verb) {
      case 'walk':
      case 'run':
      case 'sneak':
        actions.push({ kind: 'hold', hold: { ...heading(q.get('dir')), sprint: verb === 'run', crouch: verb === 'sneak', use: false } })
        break
      case 'stop': actions.push({ kind: 'hold', hold: STOP }); break
      case 'use': actions.push({ kind: 'hold', hold: { moveX: 0, moveZ: 0, sprint: false, use: true } }); break
      // Degrees to the right; the rules' yaw turns left as it grows.
      case 'turn': actions.push({ kind: 'turn', radians: (-num('deg') * Math.PI) / 180 }); break
      case 'tilt': actions.push({ kind: 'tilt', radians: (num('up') * Math.PI) / 180 }); break
      case 'fire': actions.push({ kind: 'fire' }); break
      case 'raise': actions.push({ kind: 'hold', hold: { map: true } }); break
      case 'lower': actions.push({ kind: 'hold', hold: { map: false } }); break
      // lane/no-screen (R238), under --face=one: the gun up at the eye and down, the cylinder out (it loads while it is held) and shut, the other gun.
      case 'aim': actions.push({ kind: 'hold', hold: { aim: true } }); break
      case 'hip': actions.push({ kind: 'hold', hold: { aim: false } }); break
      case 'open': actions.push({ kind: 'hold', hold: { open: true } }); break
      case 'shut': actions.push({ kind: 'hold', hold: { open: false } }); break
      case 'swap': actions.push({ kind: 'swap' }); break
      case 'choose': {
        const pick = q.get('pick')
        if (pick !== 'escape' && pick !== 'contain') throw new Error('choose needs pick=escape or pick=contain')
        actions.push({ kind: 'choose', choice: pick })
        break
      }
      case 'wait': break
      default: throw new Error(`unknown do=${verb}; verbs: walk run sneak stop use turn tilt fire raise lower choose wait, and under --face=one aim hip open shut swap`)
    }
  }
  const amount = q.has('ticks') ? num('ticks') : ((q.has('ms') ? num('ms') : DEFAULT_ACT_MS) * TICK_HZ) / 1000
  if (amount < 0) throw new Error('a count of time must not be negative')
  return { actions, ticks: Math.round(amount) }
}

const HELP = `ops: look | act&do=<verbs>&ms=<n>|ticks=<n> | map | state | end | close
verbs (join with commas to do at once): walk|run|sneak&dir=<clock hour or forward/back/left/right>, stop, use (hold E),
turn&deg=<right +, left ->, tilt&up=<degrees>, fire, raise, lower (the map), choose&pick=escape|contain, wait; under --face=one: aim, hip, open (hold: look, then load), shut, swap
`

function main(): void {
  const args = process.argv.slice(2)
  const flags = new Map(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=') as [string, string]))
  // The tool's choice (2026-12-20): 47890, the first port of this tool's range.
  const [park, seedArg, portArg = '47890'] = args.filter((a) => !a.startsWith('--'))
  if (!park) throw new Error(`usage: node tools/play/night.ts <park> [seed] [port] [--reaction-ms=${REACTION_MS}] [--out=dir] [--fight=wound] [--way=map] [--night=one]; parks: ${NIGHT_PLACES.join(', ')}`)
  const switches: DoorSwitches = { ...(flags.get('fight') === 'wound' ? { fight: 'wound' as const } : {}), ...(flags.get('way') === 'map' ? { way: 'map' as const } : {}), ...(flags.get('night') === 'one' ? { night: 'one' as const } : {}), ...(flags.get('face') === 'one' ? { face: 'one' as const } : {}) }
  const { act, seed } = nightAtTheDoor(park, seedArg === undefined || seedArg === '' || seedArg === '-' ? undefined : Number(seedArg), switches)
  const reactionMs = flags.has('reaction-ms') ? Number(flags.get('reaction-ms')) : REACTION_MS
  let out = resolve(flags.get('out') ?? `.audit/play/night-${park}-${seed}`)
  for (let n = 2; !flags.has('out') && existsSync(out); n++) out = resolve(`.audit/play/night-${park}-${seed}-${n}`)
  const night = createNightPlay({ start: act, park, seed, reactionMs, out })

  const look = (): string => night.look().text
  const run = (op: string, q: URLSearchParams): string => {
    switch (op) {
      case 'look': return look()
      case 'act': {
        if (night.over) return `The night is over.\n${summaryText(night.end())}`
        const { actions, ticks } = parseAct(q)
        night.act(actions, ticks, q.get('do') ?? 'wait')
        return night.over ? `${look()}\n${summaryText(night.end())}` : look()
      }
      case 'map': {
        const s = night.state
        if (s.act !== 'breach') return 'The night is over.\n'
        const text = mapText(s, breachView(s, []).hud.map)
        night.note('map', { text })
        return text
      }
      case 'state': {
        const s = night.state
        night.note('state', {})
        return JSON.stringify(s.act === 'breach' ? truthOf(s, night.tick, night.held) : { tick: night.tick, act: s.act, card: s.act === 'ending' ? s.card : null }) + '\n'
      }
      case 'end': return summaryText(night.end())
      case 'close':
        night.end()
        setTimeout(() => process.exit(0), 50)
        return 'closing\n'
      default: return HELP
    }
  }
  const server = createServer((request, response) => {
    const q = new URL(request.url ?? '/', 'http://localhost').searchParams
    try {
      response.end(run(q.get('op') ?? 'help', q))
    } catch (error) {
      response.writeHead(400).end(`${error instanceof Error ? error.message : String(error)}\n`)
    }
  })
  // Port 0 takes a free port; the line names the one it took.
  server.listen(Number(portArg), '127.0.0.1', () => {
    const address = server.address()
    const port = typeof address === 'object' && address !== null ? address.port : portArg
    console.log(`night on ${park} (seed ${seed}${switches.fight ? ', fight=wound' : ''}${switches.way ? ', way=map' : ''}${switches.face ? ', face=one' : ''}) at port ${port}, reaction ${reactionMs} ms; transcript in ${out}`)
  })
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) main()
