// Rides one line from its first station and prints what goes on.
import { playRunning } from '../../src/core/running/play.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { furnished } from '../../src/core/testing/ownZoo.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import { usableOf } from '../../src/core/breach/usable.ts'
import { cabinSpot } from '../../src/core/breach/cableways.ts'
import { distance } from '../../src/core/geom/vec2.ts'
const [seed, who, days, line] = [Number(process.argv[2] ?? 5), process.argv[3] ?? 'careful', Number(process.argv[4] ?? 9), Number(process.argv[5] ?? 0)], stand = process.argv[6] === 'stand'
const p = playRunning(seed, who as never, { days, leaves: true, lines: 'good' }).run.park
let act = withOneNight(nightOf(furnished(p), seed as never).act)
const c = act.level.own!.lines![line]!, s = c.stations[0]!
const toward = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.atan2(-(b.x - a.x), -(b.z - a.z))
const front = { x: s.lever.at.x + Math.sin(s.lever.facing) * 1.3, z: s.lever.at.z + Math.cos(s.lever.facing) * 1.3 }
act = { ...act, breach: { ...act.breach, opening: null, phase: 'crossing', armed: true, doorSince: null, player: { ...act.breach.player, at: front, feet: s.deck, yaw: toward(front, s.lever.at), inside: null } } }
let slow = 0, n = 0, boarded = false, out = false, knows = ''
const go = (input: Partial<FirstPersonInput>) => {
  const t = performance.now(); const r = advanceBreach(act, { ...IDLE_INPUT, ...input }); const ms = performance.now() - t; if (ms > slow) slow = ms; n++
  if (!r.ok || r.state.act !== 'breach') throw new Error('over'); act = r.state
  const b = act.breach
  for (const e of r.events) if (e.kind === 'cable' && e.what !== 'rung' || e.kind === 'hurt' || e.kind === 'fell' || e.kind === 'prowl' && (e.what === 'bark' || e.what === 'huh' || e.what === 'givesUp')) console.log((n / 30).toFixed(1), e.kind, 'what' in e ? e.what : '', 'at' in e ? `${distance(e.at as never, b.player.at).toFixed(0)} m off` : '')
  const now = b.prowl!.filter((m) => m.knows !== 'unaware').map((m) => { const a = b.actors.filter((x) => x.pack === m.pack && x.mode !== 'dead'); return `${m.pack}:${m.knows}${m.follows?.waits ? '(waits)' : ''}${m.follows?.saw ? '!' : ''}@${Math.min(...a.map((x) => distance(x.at, b.player.at))).toFixed(0)}` }).join(' ')
  const short = now.replace(/@\d+/g, ''); if (short !== knows || n % 300 === 0) { knows = short; console.log((n / 30).toFixed(1), b.cables![line]!.phase, 'feet', b.player.feet?.toFixed(1), b.player.up?.on ?? 'ground', '|', now) }
}
for (let i = 0; i < 60; i++) go({ crouch: true })
console.log('usable', JSON.stringify(usableOf(act.level, act.breach)))
for (let i = 0; i < 140; i++) go({ use: true })
for (let i = 0; i < 30 * 400 && !out; i++) {
  const b = act.breach, cab = b.cables![line]!, up = b.player.up
  if (up?.on === 'cabin') { boarded = true; if (cab.phase === 'waits' && cab.came) { const at = cabinSpot(c, cab.run, cab.cabin), door = { x: at.x + Math.cos(at.facing) * 3, z: at.z - Math.sin(at.facing) * 3 }; go({ moveZ: 1, yawDelta: toward(b.player.at, door) - b.player.yaw }) } else go({ crouch: !stand }); continue }
  if (boarded) { out = true; break }
  if (cab.phase === 'waits') { const at = cabinSpot(c, cab.run, cab.cabin), door = { x: at.x + Math.cos(at.facing) * 1.6, z: at.z - Math.sin(at.facing) * 1.6 }; const to = distance(b.player.at, door) > 0.5 && distance(b.player.at, at) > 1.5 ? door : at; go({ moveZ: 1, crouch: true, yawDelta: toward(b.player.at, to) - b.player.yaw }) } else go({ crouch: true })
}
console.log('out', out, act.breach.player.at, act.breach.player.feet, 'after', (n / 30).toFixed(1), 's; slowest tick', slow.toFixed(0), 'ms')
for (let i = 0; i < 30 * 50; i++) go({ crouch: true })
