// Usage: node tools/way-post.ts [--who firstTimer,slow,skilled,stander] [--parks compact,sprawling,exposed] [--seeds 1,2,3] [--seconds 90]
// lane/way, 2026-12-19 (the brief's step 4, "the first minutes at the post"; the way lane's hand-played frames 001 to 008:
// a player stood at the door reading and two men died before they moved): the first `--seconds` of the map's night from
// the moment the checkpoint's scene ends, on the 27 nights of tools/way-nights.ts and, as `stander`, a player who stands
// at the post with the map up the whole time (the lesson's line shows on that first raise, LESSON.mostSeconds). One row a
// night: where the nearest hunter is as the scene ends (metres, its mode, in the frame or not), the second of the first
// growl (`tell`), the first hurt and the first man's fall, whether his fall lay in the player's frame (half
// NIGHT_PRINT.fovDegrees of the line of look, nothing between), and whether the lesson's seconds passed with nothing
// coming. Then per profile how many nights had each within the seconds.
import type { BreachProfile } from '../src/core/data/bot.ts'
import type { ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import type { GameState } from '../src/contract/game.ts'
import type { Vec2 } from '../src/core/geom/vec2.ts'
import { IDLE_INPUT, type BreachState } from '../src/contract/breach.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { LESSON, WAY_MEASURE } from '../src/core/data/mapNight.ts'
import { NIGHT_PRINT } from '../src/core/data/look.ts'
import { withWay } from '../src/core/breach/mapNight.ts'
import { wrapAngle } from '../src/core/breach/player.ts'
import { advanceGame } from '../src/core/game.ts'
import { distance } from '../src/core/geom/vec2.ts'
import { lineOfSight } from '../src/core/geom/ray.ts'
import { levelColliders } from '../src/level/geometry.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../src/core/scripted/breachBot.ts'
import { NIGHT_PLAYERS } from '../src/core/testing/night.ts'
import { atTheDoor } from '../src/core/testing/cut.ts'
import { doorNight } from './night-lead.ts'

type Who = BreachProfile | 'stander'

export interface PostRow {
  readonly park: ReferenceParkName
  readonly seed: number
  readonly who: Who
  /** The nearest hunter as the scene ends: metres, mode, in the frame. */
  readonly pair: { readonly metres: number; readonly mode: string; readonly inFrame: boolean } | null
  readonly growl: number | null
  readonly hurt: number | null
  readonly fell: number | null
  readonly fellInFrame: boolean | null
  /** Seconds walked away from the post by `--seconds`. */
  readonly away: number
}

const yawTo = (from: Vec2, to: Vec2): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))

function inFrame(state: GameState, at: Vec2): boolean {
  if (state.act !== 'breach') return false
  const p = state.breach.player
  return Math.abs(wrapAngle(yawTo(p.at, at) - p.yaw)) <= (NIGHT_PRINT.fovDegrees * Math.PI) / 360 && lineOfSight(levelColliders(state.level), p.at, at)
}

export function postNight(park: ReferenceParkName, seed: number, who: Who, seconds: number): PostRow {
  const start = withWay(doorNight(park, seed), 'map')
  let state: GameState = atTheDoor(start)
  let mind: BotMind = FRESH_MIND
  let armedTick = -1
  let post: Vec2 | null = null
  let pair: PostRow['pair'] = null
  let growl: number | null = null
  let hurt: number | null = null
  let fell: number | null = null
  let fellInFrame: boolean | null = null
  for (let i = 0; state.act === 'breach'; i++) {
    if (i > (seconds + 180) * TICK_HZ) throw new Error('the map was not taken')
    const b: BreachState = state.breach
    const armed = b.mapNight?.armedAt !== undefined
    if (armed && armedTick >= 0 && (b.tick as number) - armedTick >= seconds * TICK_HZ) break
    const step = who === 'stander' && armed ? { input: { ...IDLE_INPUT, map: true }, mind } : nextBreachStep(state, NIGHT_PLAYERS[who === 'stander' ? 'skilled' : who], 'escape', who === 'stander' ? 'skilled' : who, mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error('refused')
    const after = next.state
    if (after.act !== 'breach') {
      state = after
      break
    }
    if (armedTick < 0 && after.breach.mapNight?.armedAt !== undefined) {
      armedTick = after.breach.tick as number
      post = after.breach.player.at
      const hunters = after.breach.actors.filter((a) => a.pack !== null && a.mode !== 'dead')
      const near = hunters.reduce<(typeof hunters)[number] | null>((n, a) => (n === null || distance(a.at, post!) < distance(n.at, post!) ? a : n), null)
      if (near !== null) pair = { metres: Math.round(distance(near.at, post)), mode: near.mode, inFrame: inFrame(after, near.at) }
    }
    if (armedTick >= 0) {
      const t = Math.round((((after.breach.tick as number) - armedTick) / TICK_HZ) * 10) / 10
      for (const e of next.events) {
        if (e.kind === 'tell' && growl === null) growl = t
        if (e.kind === 'hurt' && hurt === null) hurt = t
        if (e.kind === 'hit' && e.hit.takenBy !== 'player' && fell === null) {
          fell = t
          fellInFrame = inFrame(after, e.hit.fell?.at ?? e.at)
        }
      }
    }
    state = after
  }
  const away = state.act === 'breach' && post !== null ? Math.round(distance(state.breach.player.at, post)) : 0
  return { park, seed, who, pair, growl, hurt, fell, fellInFrame, away }
}

const main = (): void => {
  const args = process.argv.slice(2)
  const flag = (name: string, or: string): string => {
    const i = args.indexOf(name)
    return i >= 0 ? (args[i + 1] ?? or) : or
  }
  const whos = flag('--who', 'firstTimer,slow,skilled,stander').split(',') as Who[]
  const parks = flag('--parks', 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
  const seeds = flag('--seeds', WAY_MEASURE.seeds.join(',')).split(',').map(Number)
  const seconds = Number(flag('--seconds', '90'))
  const rows: PostRow[] = []
  for (const who of whos) for (const park of parks) for (const seed of seeds) {
    const r = postNight(park, seed, who, seconds)
    rows.push(r)
    console.log(JSON.stringify(r))
  }
  const within = (x: number | null, s: number): boolean => x !== null && x <= s
  console.log(`who         nights  growl<=${LESSON.mostSeconds}s growl<=${seconds}s hurt<=${seconds}s fell<=${seconds}s fell_in_frame  pair<=60m`)
  for (const who of whos) {
    const r = rows.filter((x) => x.who === who)
    const n = (f: (x: PostRow) => boolean): string => String(r.filter(f).length).padStart(8)
    console.log(`${who.padEnd(11)} ${String(r.length).padStart(6)} ${n((x) => within(x.growl, LESSON.mostSeconds) || within(x.hurt, LESSON.mostSeconds))} ${n((x) => within(x.growl, seconds))} ${n((x) => within(x.hurt, seconds))} ${n((x) => within(x.fell, seconds))} ${n((x) => x.fellInFrame === true)} ${n((x) => x.pair !== null && x.pair.metres <= 60)}`)
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main()
