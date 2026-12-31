/**
 * Where the night's ground is not his park, counted over many islands of several players and purses: every leg of a night is laid and nobody walks it (tools/play/noWayOut.ts walks). One line a leg, and at the end how many.
 *   node tools/areas/nightGround.ts --islands=1-50 [--players=squares,zookeeper] [--purses=1,0.8] [--days=18,20,22,24] [--jobs=3] [--list=lane,ends] [--prints]
 *
 * - lane, walk, trail: a square of his ways that does not lie there. unnamed: anything else of his day that is another by night and stands in no list (src/core/convert/compare.ts).
 * - ends: two gates of a road nearer to each other than NEAR metres and on one side of the ground.
 * - gate: a gate out of the zone or off the road, open, that he does not get through who goes straight at its middle.
 * - door: something of a house before a keepers' gate, inside or outside.
 * - deck: a guests' feeding deck whose foot is more than a metre under the ground by day.
 * - cable: a high land with its kind's whole hall and no cable to it, though his paper marks one.
 * - shut: the entrance of a zone by a road, which he has not been to and the night still goes to.
 * `--prints`: each leg's ground as its print, to count between two commits how many are another. `--before`: each zone as one is laid that a night of writing 6 was left in, each road as one begun before 2026-12-29 (keep/nightKeep.ts). `--legs=1`: the first so many zones of a night alone.
 * `--things`: in place of all that, of each zone every kind of thing the day draws and how the night has it (src/core/convert), his staff paths as tunnels, and the day's ground against the night's (thingsRun.ts): a line of JSON a
 * zone, which thingsTable.ts adds up. `--keepers=tunnel`: his player digs his keepers' ways and lays none over the ground (areas/play.ts). `--furnished`: every second island is one whose player builds everything there is (src/core/testing/furnishedIsle.ts).
 */
import { onFoot } from '../../src/core/breach/roomPlace.ts'
import { spawn } from 'node:child_process'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Journey } from '../../src/contract/journey.ts'
import { areaNight } from '../../src/core/areas/night.ts'
import { differencesOf, unnamed } from '../../src/core/convert/compare.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { isLift } from '../../src/core/breach/chair.ts'
import { gateFrame } from '../../src/core/breach/gateWay.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { HEIGHTS } from '../../src/core/data/ground.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { add, distance, forward, scale, type Vec2 } from '../../src/core/geom/vec2.ts'
import { groundAt, inTheWay, isEdge, topAt, worldOf } from '../../src/core/ground/world.ts'
import { roadFrom, startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { isleSheetOf } from '../../src/core/paper/isle.ts'
import { printOf } from '../../src/core/save.ts'
import { breachScenery } from '../../src/core/view/firstPersonView.ts'
import { allClear, gatesOut, throughGate, throughKeepers } from '../play/getsOff.ts'
import { seedsOf } from '../play/one-night.ts'

type What = 'lane' | 'walk' | 'trail' | 'unnamed' | 'ends' | 'gate' | 'door' | 'deck' | 'cable' | 'shut'
interface Found { readonly what: What; readonly at: Vec2; readonly why: string }
/** Two gates of a road on one side of its ground keep so far apart, metres. */
const NEAR = 40

const standing = (level: BreachAct['level'], p: Vec2, metres: number, tall: number): string[] => {
  const y = groundAt(level, p)
  return [...new Set(collidersIn(worldOf(level).set, { min: { x: p.x - metres, z: p.z - metres }, max: { x: p.x + metres, z: p.z + metres } }, (c) => c.blocksMove && c.lets !== 'person' && !isEdge(c) && inTheWay(c, y, tall)).filter((c) => signedDistance(c.shape, p).distance < metres).map((c) => c.id))]
}

/** Who goes straight at the middle of each gate out of here, all of it open (tools/play/getsOff.ts), and does not get through: where he stopped, metres before the gate and to the side of its middle, and what is there. */
function gates(act: BreachAct): Found[] {
  const open = allClear(act), { level } = act
  return gatesOut(level).flatMap((e): Found[] => {
    const went = throughGate(open, e, 0)
    if (went?.over === true) return []
    if (went === null) return [{ what: 'gate', at: e.at, why: `one does not come to the place before the gate to ${e.to}` }]
    const { at, feet } = went.stopped.breach.player, f = forward(e.yaw), d = { x: at.x - e.at.x, z: at.z - e.at.z }, y = feet ?? groundAt(level, at), ahead = add(at, scale(f, -0.5))
    const by = collidersIn(worldOf(level).set, { min: { x: at.x - 1, z: at.z - 1 }, max: { x: at.x + 1, z: at.z + 1 } }, (c) => c.blocksMove && c.lets !== 'person' && inTheWay(c, y, 1.6)).filter((c) => signedDistance(c.shape, at).distance < 0.8).map((c) => c.id)
    return [{ what: 'gate', at, why: `to ${e.to}: stops ${(d.x * f.x + d.z * f.z).toFixed(1)} m before it, ${(d.x * -f.z + d.z * f.x).toFixed(1)} aside, feet ${y.toFixed(2)}, before him ${groundAt(level, ahead).toFixed(2)} and ${topAt(level, ahead).toFixed(2)}, by ${[...new Set(by)].join(', ') || 'nothing'}` }]
  })
}

function ofArea(isle: Isle, j: Journey, act: BreachAct): Found[] {
  const { level, park } = act, area = isle.areas.find((a) => a.id === (j.leg as { area: string }).area)!, out: Found[] = []
  const { zone } = areaNight(isle, area.id)!, WAYS: Readonly<Partial<Record<string, What>>> = { staff: 'lane', walk: 'walk', trail: 'trail' }
  for (const d of differencesOf(zone, act)) { const t = zone.things.get(d.of)!, what = WAYS[t.kind]; if (what !== undefined && d.how === 'missing' && d.part !== 'flowers') out.push({ what, at: t.at, why: `${d.of} ${d.part ?? ''} missing` }) }
  for (const d of unnamed(zone, act)) out.push({ what: 'unnamed', at: zone.things.get(d.of)!.at, why: `${d.of} ${d.part ?? ''} ${d.how}` })
  out.push(...gates(act))
  for (const h of (level.rooms ?? []).flatMap((r) => r.pens)) if (h.fence === 'whole') for (const [side, p] of [['outside', onFoot(h).outside], ['inside', h.gate.inside]] as const) {
    // The lodge's cold room is gone into on hands and knees, from under the house (data/houses/hearts/safari.ts).
    const by = standing(level, p, PLAYER.radius, h.stall === undefined ? HEIGHTS.you.stand : HEIGHTS.you.crouch).filter((id) => /^(built|line|way:wall|seen:built)/.test(id))
    if (by.length > 0) out.push({ what: 'door', at: p, why: `pen ${h.pen}${h.stall === undefined ? '' : ', a stall of the house'}, ${side}: ${by.join(', ')}; ${(['in', 'out'] as const).map((way) => (distance(throughKeepers(act, h, way).act.breach.player.at, way === 'in' ? h.gate.inside : onFoot(h).outside) < 0.6 ? `goes ${way}` : `does NOT go ${way}`)).join(', ')}` })
  }
  for (const e of breachScenery(level, park).entities.filter((x) => x.asset === 'platform.deck')) { const y = groundAt(level, e.at); if (y < -1) out.push({ what: 'deck', at: e.at, why: `${e.key} ${y.toFixed(1)}` }) }
  const marks = isleSheetOf(j).areas.find((a) => a.id === area.id) as { way?: string } | undefined
  if (marks?.way === 'cable' && !(level.own?.lines ?? []).some(isLift)) out.push({ what: 'cable', at: level.way!.town.gate.at, why: `${gateFrame(level.way!, level.rooms![0]!.mast.at).out.toFixed(0)} m to its hall` })
  return out
}

function ofRoad(j: Journey, act: BreachAct): Found[] {
  const road = act.level.road!, out: Found[] = [], side = (yaw: number): number => ((Math.round(yaw / (Math.PI / 2)) % 4) + 4) % 4
  road.ends.forEach((a, i) => road.ends.slice(i + 1).forEach((b) => { const d = distance(a.at, b.at); if (d < NEAR && side(a.yaw) === side(b.yaw)) out.push({ what: 'ends', at: a.at, why: `${d.toFixed(1)} m: ${a.to ?? 'where he comes in'} and ${b.to}` }) }))
  out.push(...gates(act))
  for (const g of road.shut ?? []) if (!j.seen.includes(g.area) && j.areas.includes(g.area)) out.push({ what: 'shut', at: g.at, why: g.area })
  return out
}

/** A leg's print, and by itself where the hunters stop on their rounds, the way they walk between, what stands and lies there to hide by or to find, and who is there; of a road how near two of its gates on one side are. */
function printsOf({ ground, level, breach }: BreachAct): string {
  const rounds = level.prowl?.rounds ?? [], ends = level.road?.ends ?? [], gaps = ends.flatMap((a, i) => ends.slice(i + 1).filter((b) => Math.cos(a.yaw - b.yaw) > 0.7).map((b) => distance(a.at, b.at)))
  const of = (thing: unknown): string => printOf(thing).slice(0, 8)
  return `#${ground} stops=${of(rounds.map((r) => [r.pack, r.habit, r.home.x, r.home.z, r.places.map((p) => [p.at.x, p.at.z, p.why])]))} rings=${of(rounds.map((r) => r.ring.map((p) => [p.x, p.z])))} hides=${of([level.land?.stands, level.land?.mounds])} things=${of([level.land?.things, level.loose])} who=${breach.actors.length}:${of(breach.actors.map((a) => [a.kind, a.at.x, a.at.z]))}${gaps.length === 0 ? '' : ` gap=${Math.min(...gaps).toFixed(0)}`}`
}

const BEFORE: { readonly laidBy?: 2 } = process.argv.includes('--before') ? { laidBy: 2 } : {}
/** Each area of the night in the order it goes, and the road out of each. */
function* legsOf(isle: Isle): Generator<readonly [string, () => Found[], () => string]> {
  // The journey as its first leg has it: that knows what is on his map.
  const first = layLeg(isle, startJourney(isle)), begun = first.journey!
  for (const [n, area] of begun.areas.slice(0, Number(arg('legs', '99'))).entries()) {
    const seen = begun.areas.slice(0, n + 1), j: Journey = { ...begun, seen, done: begun.areas.slice(0, n), leg: { ...(n === 0 ? begun.leg : {}), kind: 'area', area, ...('laidBy' in BEFORE ? { laidBy: 6 } : {}) } as Journey['leg'] }
    let act: BreachAct | undefined = n === 0 && !('laidBy' in BEFORE) ? first : undefined
    const lay = (): BreachAct => (act ??= layLeg(isle, j))
    yield [area, () => ofArea(isle, j, lay()), () => printsOf(lay())]
    const on: Journey = { ...j, done: seen }, r: Journey = { ...on, leg: { kind: 'road', road: { ...roadFrom(isle, on), ...BEFORE } } }
    let laid: BreachAct | undefined
    const road = (): BreachAct => (laid ??= layLeg(isle, r))
    yield [`road from ${area}`, () => ofRoad(on, road()), () => printsOf(road())]
  }
}

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const prints = process.argv.includes('--prints'), list = arg('list', '').split(',').filter(Boolean)

const things = process.argv.includes('--things')
if (things && process.argv.includes('--one')) {
  const { islandOf } = await import('./thingsRun.ts')
  islandOf(arg('what', ''))
  process.exit(0)
}
if (process.argv.includes('--one')) {
  const [seed, days, player, purse] = arg('what', '').split(':') as [string, string, IslePlayer, string]
  try {
    const zoo = landingZoo(Number(seed)), isle = playIsle(Number(seed), { ...zoo, cashM: zoo.cashM * Number(purse) }, player, Number(days), { desk: 'good', ...(process.argv.includes('--keepers=tunnel') ? { keepers: 'tunnel' as const } : {}) }).isle
    for (const [name, found, print] of legsOf(isle)) {
      const name_ = `${seed}:${days}:${player}:${purse} ${name}`
      try {
        const all = found()
        console.log(`${all.length === 0 ? 'ok ' : 'NOT'} ${name_}${prints ? ` ${print()}` : ''}`)
        for (const f of all) console.log(`      ${f.what} at ${f.at.x.toFixed(1)},${f.at.z.toFixed(1)}: ${f.why}`)
      } catch (e) { console.log(`ERR ${name_} ${String((e as Error).stack).split('\n').slice(0, 3).join(' | ')}`) }
    }
  } catch (e) { console.log(`ERR ${seed}:${days}:${player}:${purse} island ${String((e as Error).stack).split('\n').slice(0, 3).join(' | ')}`) }
  process.exit(0)
}

const days = arg('days', '18,20,22,24').split(','), players = arg('players', 'squares').split(','), purses = arg('purses', '1').split(',')
// Every island by one player and one purse, turn about, so that the same islands always ask the same.
const [P, U] = [players.length, purses.length]
const todo = seedsOf(arg('islands', '1-50')).map(Number).map((s) => `${s}:${days[Math.floor(s / (P * U)) % days.length]}:${players[s % P]}:${purses[Math.floor(s / P) % U]}${process.argv.includes('--furnished') && Math.floor(s / (P * U)) % 2 === 1 ? ':all' : ''}`)
const legs = { zones: 0, roads: 0, broke: 0 }, on = new Map<string, Set<string>>()
await Promise.all(Array.from({ length: Number(arg('jobs', '3')) }, async () => {
  for (let next = todo.shift(); next !== undefined; next = todo.shift()) {
    const child = spawn(process.execPath, [import.meta.filename, '--one', `--what=${next}`, ...process.argv.filter((a) => a === '--prints' || a === '--before' || a === '--things' || a === '--keepers=tunnel' || a.startsWith('--legs='))], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    child.stdout.on('data', (d) => { out += d })
    await new Promise((done) => child.on('close', done))
    let leg = ''
    for (const line of out.split('\n')) {
      if (/^(ok |NOT)/.test(line)) { leg = line; if (line.includes(' road from ')) legs.roads++; else legs.zones++; if (prints || list.length === 0) console.log(line) }
      else if (line.startsWith('INV ')) { legs.zones++; console.log(line) }
      else if (line.startsWith('ERR')) { legs.broke++; console.log(line) }
      else if (line.startsWith('      ')) { const what = line.trim().split(' ')[0]!; on.set(what, (on.get(what) ?? new Set()).add(leg)); if (list.length === 0 || list.includes(what)) console.log(list.length === 0 ? line : `${leg.slice(4)}${line.slice(5)}`) }
    }
  }
}))
console.log(`${legs.zones} zones, ${legs.roads} roads, ${legs.broke} broke${[...on].map(([what, of]) => `; ${what} on ${of.size}`).join('')}`)
