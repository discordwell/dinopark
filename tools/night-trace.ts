// Usage: node tools/night-trace.ts <compact|sprawling|exposed|all|persona:from-to|fb:player:rounds:from-to> [skilled|firstTimer|screen|all] [every-seconds] [quiet] [json] [night=<from>-<to>] [held=05|<switch,...>]
// `night=` plays each park (reference or fb) on those night seeds, the park built once (tools/night-parks.ts);
// without it a park's night seed is its own, as the test page has it. Each night also prints 05 section 8's
// columns as tools/night-measure.ts reads them (the line `(05)`, and `oracle` in the JSON).
// A scripted park is `careful:1-10` (a persona of src/core/scripted/personas.ts and its seeds, played to
// the breach by its scripted builder). `json` adds one JSON line of the counts per night (for tables).
// Round eight (R113, R115): one night on a reference park (built as the test page builds it, cut to the attack),
// played by a scripted night player, printed every `every` seconds (10): where the player is, what
// it walks at, the nearest animal (metres, kind, mode, attention), what is in view; and each loud
// act (a relay's horn, a shot, a sprint, a flare) with what it woke and whether any came within 30 m
// in the next 30 s. Then R113's counts (a) to (d), the walk, the longest stretch from a refuge and
// R115's shots at stands. `quiet` prints only the counts. The scripted players' minds, not the rules,
// decide where they walk; the counts read the rules' state as the strangers could not.
import type { BreachState } from '../src/contract/breach.ts'
import type { BreachAct, GameEvent, GameState } from '../src/contract/game.ts'
import { nightReader, playNight } from './night-measure.ts'
import { heldOfArg, nightOn, type ParkName } from './night-parks.ts'
import { holding05 } from '../src/core/breach/held.ts'
import { BAND_MEASURE, SCREEN_PROFILES, type BreachProfile } from '../src/core/data/bot.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { lineOfSight } from '../src/core/geom/ray.ts'
import { distance, type Vec2 } from '../src/core/geom/vec2.ts'
import { cellCentreWorld, cellOfWorld, cellX, cellY } from '../src/core/ids.ts'
import { walkSecondsTo } from '../src/core/scripted/breachBot.ts'
import { cutAt } from '../src/core/testing/cut.ts'
import { REFERENCE_PARK_NAMES, type ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { buildReferencePark } from './test-door/parks.ts'
import { levelColliders, levelNav } from '../src/level/geometry.ts'
import { seedOf } from '../src/core/ids.ts'
import type { Persona } from '../src/core/scripted/personas.ts'
import { runToBreach } from '../src/core/scripted/run.ts'
import { doorOpen, doorRelaysOf, hornsWhenOn, refugeDark, socketsDone, socketsOf } from '../src/core/breach/power.ts'
import { nightOf } from '../src/core/frontback/night.ts'
import type { FbPark } from '../src/core/frontback/park.ts'
import { playGame } from '../src/core/frontback/play.ts'
import type { PlayerName } from '../src/core/frontback/players.ts'

const args = process.argv.slice(2)
const quiet = args.includes('quiet') || args.includes('json')
const json = args.includes('json')
const nightArg = args.find((a) => a.startsWith('night='))
const heldArg = args.find((a) => a.startsWith('held='))
const held = heldOfArg(heldArg?.slice('held='.length))
const [which = 'all', who = 'all', everyArg = '10'] = args.filter((a) => a !== 'quiet' && a !== 'json' && a !== nightArg && a !== heldArg)
const nightRange = nightArg === undefined ? null : (nightArg.slice('night='.length).split('-').map(Number) as [number, number?])
const nightSeeds = nightRange === null ? [null] : Array.from({ length: (nightRange[1] ?? nightRange[0]) - nightRange[0] + 1 }, (_, i) => nightRange[0] + i)

/** The nights to play: a reference park cut to the attack, or a persona's park played to its breach. */
function starts(spec: string): { readonly name: string; readonly start: (nightSeed: number | null) => BreachAct }[] {
  if (spec === 'all') return REFERENCE_PARK_NAMES.flatMap(starts)
  // Round nine (step 5): `fb:<player>:<rounds>:<from>-<to>`, a park of the new builder (04) played by the core
  // lane's scripted player through that many rounds (6: to the end), converted to the night by `nightOf`.
  const fb = /^fb:([a-zA-Z]+):(\d+):(\d+)-(\d+)$/.exec(spec)
  if (fb) {
    const [, player, rounds, from, to] = fb as unknown as [string, PlayerName, string, string, string]
    return Array.from({ length: Number(to) - Number(from) + 1 }, (_, i) => Number(from) + i).map((seed) => ({
      name: `fb:${player}:${rounds}:${seed}`,
      start: (nightSeed) => {
        // Rounds 6 is the park at the cut, kept (night-parks.ts); an earlier round is played to once a night.
        if (Number(rounds) >= 6 && nightSeed !== null) return nightOn(`six-${player}-${seed}` as ParkName, nightSeed, held)
        let at: FbPark | null = null
        const game = playGame(seed, player, (_p, _a, after) => {
          if (after.round >= Number(rounds) && at === null) at = after
        })
        const cut = nightOf(at ?? game.park, seedOf(nightSeed ?? seed))
        if (cut.act.act !== 'breach') throw new Error(`${player} seed ${seed} gave no night`)
        return cut.act
      },
    }))
  }
  const persona = /^([a-zA-Z]+):(\d+)-(\d+)$/.exec(spec)
  if (persona) {
    const [, who, from, to] = persona as unknown as [string, Persona, string, string]
    return Array.from({ length: Number(to) - Number(from) + 1 }, (_, i) => Number(from) + i).map((seed) => ({
      name: `${who}:${seed}`,
      start: () => {
        const run = runToBreach({ seed: seedOf(seed), persona: who, maxInputs: 2_000_000 })
        if (run.final.act !== 'breach') throw new Error(`${who} seed ${seed} never reached the breach`)
        return run.final
      },
    }))
  }
  return [{
    name: spec,
    start: (nightSeed) => {
      if (nightSeed !== null) return nightOn(spec as ParkName, nightSeed, held)
      return cutAt(buildReferencePark(spec as ReferenceParkName)).act
    },
  }]
}
const profiles: BreachProfile[] = who === 'all' ? ['skilled', 'firstTimer', 'screen'] : [who as BreachProfile]
const every = Number(everyArg) * TICK_HZ

/** R113's numbers, as the ruling words them (BAND_MEASURE: the measure, not a rule). */
const NEAR = BAND_MEASURE.nearMetres
const STRETCH = BAND_MEASURE.quietSeconds
/** Heard: an animal feeding this near (the view's FEEDING.metres) or any not ignoring you within NEAR. */
const HEAR = BAND_MEASURE.hearMetres

const fmt = (n: number, d = 0): string => n.toFixed(d)
const cellName = (b: BreachAct, at: Vec2): string => {
  const c = cellOfWorld(at, b.level.cellWorldMetres)
  return c === null ? '(off)' : `(${cellX(c)},${cellY(c)})`
}

interface Loud {
  readonly t: number
  readonly what: string
  readonly at: Vec2
  readonly woke: Set<number>
  came: boolean
}

function trace(name: string, nightSeed: number | null, start: BreachAct, profile: BreachProfile): string {
  const level = start.level
  const colliders = levelColliders(level)
  levelNav(level)
  const m = level.cellWorldMetres
  const refuges: Vec2[] = [
    ...level.stations.map((s) => cellCentreWorld(s.cell, m)),
    ...(level.closedCenters ?? []).map((c) => cellCentreWorld(c.door, m)),
    ...level.tunnels.filter((t) => t.open).flatMap((t) => [cellCentreWorld(t.labDoor, m), cellCentreWorld(t.hatch, m)]),
  ]
  const deathWalks: number[] = []
  let diedAt: Vec2 | null = null
  const oracle = nightReader(start)
  let mapAt = -1
  let firstNear: number | null = null
  let lastPressure = -1
  let longestQuiet = 0
  let quietFrom = -1
  let metres = 0
  let refugeGap = 0
    let shots = 0
  let shotsHolding = 0
  let letGo = 0
  let holds = 0
  let wasHolding = false
  const louds: Loud[] = []
  const lines: string[] = []
  const relayTimes: string[] = []
  let deaths = 0
  let lastRounds: number | null = null
  // (d): the rounds in hand as the crossing ends, before the strongpoint's own refill.
  let roundsAtStrongpoint: number | null = null
  let armedAt: number | null = null
  let errandsUnarmed = 0
  // Round nine (R122, R121): when the first errand's horn sounded (the lead relay is silent), and how
  // often the rifle ran dry (armed, rounds down to none).
  let firstHornAt: number | null = null
  let dry = 0
  let rackRounds = 0
  const strikes: string[] = []
  let detailHits = 0
  const seconds = (t: number): number => t / TICK_HZ
  const played = playNight(start, profile, (t) => {
    oracle.read(t)
    const { tick, mind } = t
    const act: BreachAct = t.before
    const b: BreachState = act.breach
    const events: readonly GameEvent[] = t.events
    if (t.after.act === 'breach') {
      const nb = t.after.breach
      lastRounds = nb.armed ? nb.rounds : null
      if (armedAt === null && nb.armed) armedAt = tick
      if (nb.armed && nb.rounds === 0 && !(b.armed && b.rounds === 0)) dry++
      if (events.some((e) => e.kind === 'refilled')) rackRounds += nb.rounds - (b.armed ? b.rounds : 0)
      if (firstHornAt === null && events.some((e) => e.kind === 'noise' && e.noise.kind === 'relay')) firstHornAt = tick
      if (!nb.armed) errandsUnarmed += events.filter((e) => e.kind === 'jobPulled' && hornsWhenOn(level.relays[e.job]!)).length
      if (nb.player.inside === level.strongpoint && b.player.inside !== level.strongpoint && roundsAtStrongpoint === null) roundsAtStrongpoint = b.armed ? b.rounds : null
      const d = distance(b.player.at, nb.player.at)
      if (d < 2) metres += d
      if (mapAt < 0 && nb.map !== null && nb.opening === null) mapAt = tick
      const outside = nb.player.inside === null && nb.player.underground === null && nb.opening === null
      // 04 section 7: the walk's farthest point from a refuge, in seconds at a walk; and each death's walk back.
      // The strongpoint is a refuge once its door is open (round nine).
      const open = doorOpen(level, nb.relaysOn) ? [cellCentreWorld(level.strongpoint, level.cellWorldMetres)] : []
      if (outside && mapAt >= 0 && tick % TICK_HZ === 0) refugeGap = Math.max(refugeGap, walkSecondsTo(level, nb.player.at, [...refuges, ...open]))

      // Pressure: an animal seen within NEAR (line of sight) or heard within HEAR, or anything not ignoring you within NEAR.
      const me = nb.player.at
      const alive = nb.actors.filter((a) => a.mode !== 'dead')
      const pressed = alive.some((a) => {
        const dm = distance(a.at, me)
        const att = nb.attention[a.id]?.state ?? 'ignoring'
        return (dm <= NEAR && lineOfSight(colliders, me, a.at)) || dm <= HEAR || (att !== 'ignoring' && dm <= NEAR)
      }) || (nb.headline.phase !== 'away' && distance(nb.headline.at, me) <= NEAR)
      if (mapAt >= 0 && outside) {
        if (pressed) {
          if (quietFrom >= 0) longestQuiet = Math.max(longestQuiet, tick - quietFrom)
          quietFrom = -1
          lastPressure = tick
        } else if (quietFrom < 0) quietFrom = tick
      }
      if (mapAt >= 0 && firstNear === null) {
        const ignoring = alive.find((a) => distance(a.at, me) <= NEAR && lineOfSight(colliders, me, a.at) && (nb.attention[a.id]?.state ?? 'ignoring') === 'ignoring')
        if (ignoring) firstNear = tick - mapAt
      }
      const holding = nb.holding !== null && 'relay' in nb.holding.target
      if (holding && !wasHolding) holds++
      if (!holding && wasHolding && !events.some((e) => e.kind === 'jobPulled')) letGo++
      wasHolding = holding
      for (const e of events) {
        if (e.kind === 'shot') {
          shots++
          // A shot at a stand: while a relay hold is under way (begun and not finished) or within 20 s of letting go of one.
          if (holding || nb.relayProgress.some((p, i) => p > 0 && !nb.relaysOn[i])) shotsHolding++
        }
        // One loud act per kind a second (a sprint is loud every tick it lasts).
        if (e.kind === 'noise' && !louds.some((l) => l.what === e.noise.kind && tick - l.t < TICK_HZ)) louds.push({ t: tick, what: e.noise.kind, at: e.noise.at, woke: new Set(), came: false })
        if (e.kind === 'strikeStart') strikes.push(fmt(seconds(tick)))
        if (e.kind === 'jobPulled') relayTimes.push(`r${e.job}${hornsWhenOn(level.relays[e.job]!) ? ` (${e.packs} called)` : ' (no horn)'} at ${fmt(seconds(tick))} s, ${e.done} of ${e.needed}`)
        if (e.kind === 'attention' && e.state !== 'ignoring' && e.by !== null && e.by !== 'sight' && e.by !== 'ground' && e.by !== 'companion') {
          const loud = [...louds].reverse().find((l) => l.what === e.by && tick - l.t <= 3 * TICK_HZ)
          loud?.woke.add(e.actor)
        }
        if (e.kind === 'hit') {
          if (e.hit.takenBy === 'player') {
            if (e.hit.died) {
              deaths++
              diedAt = b.player.at
            }
          } else detailHits++
        }
      }
      if (diedAt !== null && events.some((e) => e.kind === 'reloaded')) {
        deathWalks.push(walkSecondsTo(level, nb.player.at, [diedAt]))
        diedAt = null
      }
      for (const l of louds) {
        if (l.came || tick - l.t > 30 * TICK_HZ) continue
        if ([...l.woke].some((id) => nb.actors[id] !== undefined && nb.actors[id].mode !== 'dead' && distance(nb.actors[id].at, me) <= NEAR)) l.came = true
      }
      if (!quiet && tick % every === 0) {
        const nearest = alive.map((a) => ({ a, d: distance(a.at, me) })).sort((x, y) => x.d - y.d)[0]
        const seen = alive.filter((a) => distance(a.at, me) <= 34 && lineOfSight(colliders, me, a.at)).length
        const target = mind.eye.target
        const aim = SCREEN_PROFILES.includes(profile) ? ` aims ${target ? `${target.kind} ${cellName(act, target.at)} ${fmt(distance(me, target.at))} m` : 'none'}` : ''
        const what = nearest ? `${fmt(nearest.d)} m ${nearest.a.kind} ${nearest.a.mode} ${nb.attention[nearest.a.id]?.state ?? '?'}` : 'none'
        const refuge = nb.player.inside !== null ? (refugeDark(level, nb.relaysOn, nb.player.inside) ? ' in dark refuge' : ' in station') : ''
        lines.push(`  ${fmt(seconds(tick)).padStart(5)} s ${cellName(act, me).padEnd(8)} sockets ${socketsDone(level, nb.relaysOn)}/${socketsOf(level)} ${nb.armed ? `rifle ${nb.rounds}` : 'unarmed'} deaths ${nb.reloads}${refuge}${nb.holding ? ' HOLDING' : ''} | nearest ${what} | in sight ${seen}${aim}`)
      }
    }
  })
  const state: GameState = played.final
  const tick = played.ticks
  const ended = state.act === 'ending' ? state.card.ending : 'none'
  const out: string[] = []
  out.push(`== ${name} / ${profile}: ${ended}, ${fmt(seconds(tick) / 60, 1)} min, ${fmt(metres)} m, deaths ${state.act === 'ending' ? state.card.reloads : deaths}, detail hits ${detailHits}, map at ${fmt(seconds(mapAt))} s`)
  if (quietFrom >= 0) longestQuiet = Math.max(longestQuiet, tick - quietFrom)
  out.push(`  (a) first animal in sight within ${NEAR} m, ignoring: ${firstNear === null ? 'never' : `${fmt(seconds(firstNear))} s after the map`}`)
  out.push(`  (b) longest stretch outside with nothing seen within ${NEAR} m or heard within ${HEAR} m: ${fmt(seconds(longestQuiet))} s (over ${STRETCH} s: ${longestQuiet > STRETCH * TICK_HZ ? 'yes' : 'no'})`)
  const after = louds.filter((l) => l.what === 'relay')
  out.push(`  (c) jobs (sockets ${socketsOf(level)} of ${doorRelaysOf(level).length}): ${relayTimes.join(', ') || 'none'}; horns ${after.length}, each woke [${after.map((l) => l.woke.size).join(', ')}], came within ${NEAR} m in 30 s [${after.map((l) => (l.came ? 'y' : 'n')).join(', ')}]`)
  out.push(`      the headline's strikes at [${strikes.join(', ')}] s`)
  const shotLouds = louds.filter((l) => l.what !== 'relay')
  out.push(`      other loud acts: ${shotLouds.length} (${[...new Set(shotLouds.map((l) => l.what))].join(', ')}), woke ${shotLouds.reduce((s, l) => s + l.woke.size, 0)}`)
  const card = state.act === 'ending' ? state.card : null
  out.push(`  (d) detail dead ${card ? card.fates.filter((f) => f.fate === 'died').length : '?'}, detail hits ${detailHits}, player deaths ${card?.reloads ?? deaths}, rounds left ${roundsAtStrongpoint ?? lastRounds ?? 'never armed'} (at the strongpoint, before its refill); rifle at ${armedAt === null ? 'never' : `${fmt(seconds(armedAt))} s`}, first horn at ${firstHornAt === null ? 'never' : `${fmt(seconds(firstHornAt))} s`}, errands done unarmed ${errandsUnarmed}, ran dry ${dry} times, rounds given ${rackRounds}`)
  out.push(`  refuge: farthest point of the walk from a refuge ${fmt(refugeGap)} s at a walk; walks back after deaths [${deathWalks.map((x) => fmt(x)).join(', ')}] s; R115: holds ${holds}, let go ${letGo}, shots ${shots}, at stands ${shotsHolding}`)
  const o = oracle.row(name, nightSeed ?? start.seed, profile === 'firstTimer' ? 'firstTimer' : 'skilled', state, tick)
  out.push(`  (05) night seed ${o.nightSeed}: first shot ${o.firstShot === null ? 'never' : `${fmt(o.firstShot)} s`}, shots ${o.shots}, kills ${o.kills}, first night ${o.lostFirst ? 'lost' : 'kept'} (lost ${o.lostNights}), men lost ${o.menLost}, rounds at the shelter ${o.roundsAtShelter ?? '-'}, ran dry ${o.dry}, packs met ${o.packsMet} passed ${o.packsPassed}; minutes with nothing at stake ${fmt(100 * o.idleShare)}%, longest ${fmt(o.quietSeconds)} s, with a decision ${fmt(100 * o.decidedShare)}%`)
  if (json) {
    const horns = louds.filter((l) => l.what === 'relay')
    out.push(`JSON ${JSON.stringify({
      park: name, profile, ending: ended, minutes: seconds(tick) / 60, metres, deaths: card?.reloads ?? deaths, detailDead: card ? card.fates.filter((f) => f.fate === 'died').length : null, detailHits,
      a: firstNear === null ? null : seconds(firstNear), b: seconds(longestQuiet), horns: horns.length, hornsWoke: horns.filter((l) => l.woke.size > 0).length, hornsCame: horns.filter((l) => l.came).length,
      roundsLeft: roundsAtStrongpoint ?? lastRounds, armedAt: armedAt === null ? null : seconds(armedAt), errandsUnarmed,
      firstHornAt: firstHornAt === null ? null : seconds(firstHornAt), armedBeforeHorn: armedAt !== null && (firstHornAt === null || armedAt <= firstHornAt), dry, rackRounds, refugeGap, deathWalks, holds, letGo, shots, shotsAtStands: shotsHolding, strikes: strikes.length,
      oracle: { ...o, perMinute: undefined },
    })}`)
  }
  if (!quiet) out.push(...lines)
  for (const l of louds) if (!quiet && l.woke.size > 0) out.push(`  loud ${l.what} at ${fmt(seconds(l.t))} s ${cellName(start, l.at)}: woke ${l.woke.size} (${[...l.woke].map((id) => start.breach.actors[id]?.kind ?? id).join(', ')})${l.came ? ', came within 30 m' : ''}`)
  return out.join('\n')
}

for (const { name, start } of starts(which)) {
  for (const nightSeed of nightSeeds) {
    const act = holding05(start(nightSeed), held)
    for (const profile of profiles) console.log(trace(nightSeed === null ? name : `${name}@${nightSeed}`, nightSeed, act, profile))
  }
}
