// Lets the brake off in a scripted zoo's night and says who answers, where they are, and what a tick costs. run.ts SEED [seconds] [up]
import { playRunning } from '../../src/core/running/play.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { IDLE_INPUT, type BreachState } from '../../src/contract/breach.ts'
import { distance, add, scale } from '../../src/core/geom/vec2.ts'
import { rumblesOf } from '../../src/core/breach/train.ts'
import { pensOfPacks } from '../../src/core/breach/animals/alongside.ts'
const n = Number(process.argv[2] ?? 3), seconds = Number(process.argv[3] ?? 130), up = process.argv[4] === 'up', away = process.argv[4] === 'away'
const [who, days] = ([['careful', 11], ['optimiser', 14], ['follower', 16]] as const)[n % 3]!
const { park } = playRunning(n, who, { days, leaves: true, coasters: 'good', lines: 'good' }).run
let act = withOneNight(atTheDoor(nightOf(park, n as never).act))
const { level } = act, c = level.own!.coasters![0]!, s = c.station
console.log('answers', c.of.answers.map((a) => `${a.pen}:${a.species} ${a.from.toFixed(0)}-${a.to.toFixed(0)}`).join(' '), 'packs', [...pensOfPacks(level)].filter(([, p]) => p !== null).map(([k, p]) => `${k}<${p}`).join(' '))
const front = add(s.brake.at, scale(s.front, 1.05))
const at = up ? c.top.at : front, feet = up ? c.top.at.y : s.deck
const { fell: _f, ...pl } = act.breach.player
const b0: BreachState = { ...act.breach, opening: null, phase: 'crossing', doorSince: null, player: { ...pl, at: { x: front.x, z: front.z }, feet: s.deck, yaw: Math.atan2(s.front.x, s.front.z), pitch: 0, inside: null } }
act = { ...act, breach: b0 }
let slow = 0, sum = 0, ticks = 0, let_ = false
const hits: string[] = []
const kinds: Record<string, number> = {}
for (let t = 0; t < seconds * 30; t++) {
  const use = process.argv[4] !== 'none' && act.breach.coasters![0]!.phase === 'stands' && !let_
  if (!use) let_ = true
  if (let_ && (up || away) && t % 30 === 0 && act.breach.player.at.x !== at.x) act = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: away ? { x: 5, z: 5 } : { x: at.x, z: at.z }, ...(away ? { feet: 0 } : { feet }) } } }
  const t0 = performance.now(), r = advanceBreach(act, { ...IDLE_INPUT, use }), ms = performance.now() - t0
  if (!r.ok || r.state.act !== 'breach') { console.log('over'); break }
  if (ms > 35) hits.push(`${(t / 30).toFixed(1)}s ${ms.toFixed(0)}`)
  act = r.state; slow = Math.max(slow, ms); sum += ms; ticks++
  for (const e of r.events) { if (e.kind === 'coaster') console.log(`${(t / 30).toFixed(1)} ${e.what} at ${e.at.x.toFixed(0)},${e.at.z.toFixed(0)},${e.at.y.toFixed(0)}`); if (['hurt', 'wakes', 'bigOneCalls'].includes(e.kind)) console.log((t / 30).toFixed(1), JSON.stringify(e)); kinds[e.kind] = (kinds[e.kind] ?? 0) + 1 }
  if (t % 90 === 0) {
    const b = act.breach, [r0] = rumblesOf(level, b)!
    const say = b.prowl!.filter((m) => m.runs || m.knows !== 'unaware' || m.visits).map((m) => { const p = b.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead'); return `${m.pack}${m.runs?.ran ? 'R' : m.runs ? 'c' : ''}${m.runs?.low ? 'low' : ''}${m.runs?.waits ? 'waits' : ''}:${m.visits ? 'visits' : m.knows}/${p.map((a) => `${a.prowl?.does ?? a.mode}@${distance(a.at, r0!.at).toFixed(0)}`).join('+')} you ${Math.min(...p.map((a) => distance(a.at, b.player.at))).toFixed(0)}` })
    console.log(`${(t / 30).toFixed(0)}s big ${b.headline.phase}:${b.headline.hunt?.leg}@${distance(b.headline.at, r0!.at).toFixed(0)} m ${r0!.m.toFixed(0)} v ${r0!.speed.toFixed(1)} y ${r0!.at.y.toFixed(0)} | ${say.join(' ; ')} | ${b.actors.filter((a) => a.pack === null && c.of.answers.some((x) => x.pen === a.pen)).map((a) => `${a.kind}${a.pen}:${a.penned ?? a.mode} ${distance(a.at, r0!.at).toFixed(0)}`).join(' ')}`)
  }
}
console.log('slow ticks', hits.join(' '))
console.log('ms a tick', (sum / ticks).toFixed(2), 'slowest', slow.toFixed(0), JSON.stringify(kinds))
