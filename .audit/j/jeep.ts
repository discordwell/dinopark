// The jeep by itself: gets in, turns the key, drives an arm to its end, gets down and hides; a line for what comes of it.
import { existsSync, readFileSync } from 'node:fs'
import { decodeIsle } from '../../src/core/areas/save.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { nightAtTheDoor } from '../../tools/play/night.ts'
import { roadNight } from '../../src/core/journey/road.ts'
import { onJeep } from '../../src/core/journey/jeep.ts'
import { JEEP } from '../../src/core/data/journey.ts'
import { distance } from '../../src/core/geom/vec2.ts'
void existsSync; void readFileSync; void decodeIsle
const seed = Number(process.argv[2] ?? 17), lean = Number(process.argv[3] ?? 0)
const door = nightAtTheDoor('compact', 1, { way: 'map' })!
const fresh = roadNight({ seed, from: 'landing', to: ['stables', 'aviary', 'safari'], late: Number(process.argv[4] ?? 0), bad: [1, 2, 3], hunters: ['velociraptor', 'dilophosaurus'], wild: 'triceratops', strays: [] }, door.act)
const j = fresh.level.road!.jeeps[0]!
console.log('jeep', j, 'blocks', fresh.level.road!.blocks.map((b) => `${b.what} at ${Math.round(b.along)}`).join(', '), 'packs', fresh.level.packs.length)
let act: BreachAct = { ...fresh, breach: { ...fresh.breach, player: { ...fresh.breach.player, at: onJeep({ at: j.at, yaw: j.yaw }, JEEP.door), yaw: j.yaw - Math.PI / 2, underground: null, inside: null } } }
let t = 0, phase = 'in', last = '', hurts = 0
const step = (input: Partial<FirstPersonInput>): void => {
  const n = advanceBreach(act, { ...IDLE_INPUT, ...input } as FirstPersonInput)
  if (!n.ok || n.state.act !== 'breach') throw new Error('over')
  for (const e of n.events) {
    if (e.kind === 'jeep' && e.what !== 'struck') console.log(`${(t / 30).toFixed(1)} jeep ${e.what}`)
    if (e.kind === 'prowl' && ['bark', 'searches', 'givesUp'].includes(e.what)) console.log(`${(t / 30).toFixed(1)} pair ${e.pack} ${e.what} at ${distance(e.at, n.state.breach.player.at).toFixed(0)} m`)
    if (e.kind === 'hurt') { hurts++; console.log(`${(t / 30).toFixed(1)} HURT`) }
  }
  act = n.state; t++
}
step({ use: true })
for (let i = 0; i < 40; i++) step({})
for (let i = 0; i < 120 && !act.breach.jeeps![0]!.runs; i++) step({ use: true })
phase = 'drive'
for (let i = 0; i < 30 * 200 && act.breach.jeeps![0]!.dead === undefined; i++) {
  step({ moveZ: 1, moveX: lean })
  if (t % 150 === 0) { const r = act.breach.jeeps![0]!.road!; console.log(`${(t / 30).toFixed(0)} s arm ${r.arm} along ${r.along.toFixed(0)} off ${r.off.toFixed(1)} pace ${r.pace.toFixed(1)}; with it ${act.breach.prowl!.filter((m) => m.follows?.line === -1).map((m) => `${m.pack}@${Math.min(...act.breach.actors.filter((a) => a.pack === m.pack).map((a) => distance(a.at, act.breach.player.at))).toFixed(0)}`).join(' ')}`) }
}
step({ use: true })
const from = act.breach.player.at
for (let i = 0; i < 30 * 45; i++) {
  // Off the road and down, straight away from its nose's side.
  const away = distance(act.breach.player.at, from) < 22
  step({ moveZ: away ? 1 : 0, crouch: !away, yawDelta: i < 40 ? Math.atan2(Math.sin(act.breach.jeeps![0]!.yaw + 1.75 - act.breach.player.yaw), Math.cos(act.breach.jeeps![0]!.yaw + 1.75 - act.breach.player.yaw)) : 0 })
  if (process.argv.includes('trace') && i % 30 === 0) { const j = act.breach.jeeps![0]!; console.log(`  ${(t / 30).toFixed(0)} me ${act.breach.player.at.x.toFixed(0)},${act.breach.player.at.z.toFixed(0)} jeep ${j.at.x.toFixed(0)},${j.at.z.toFixed(0)}: ${act.breach.actors.filter((a) => a.pack !== null && act.breach.prowl!.find((m) => m.pack === a.pack)?.follows !== undefined).map((a) => `${a.pack}:${a.at.x.toFixed(0)},${a.at.z.toFixed(0)} ${a.prowl?.does}`).join('  ')}`) }
  const now = act.breach.prowl!.map((m) => `${m.pack}:${m.knows}`).join(' ')
  if (now !== last && i % 15 === 0) { last = now; console.log(`${(t / 30).toFixed(1)} ${now}; me ${distance(act.breach.player.at, act.breach.jeeps![0]!.at).toFixed(0)} m off it, struck ${act.breach.jeeps![0]!.struck}, nearest ${Math.min(...act.breach.actors.filter((a) => a.mode !== 'dead').map((a) => distance(a.at, act.breach.player.at))).toFixed(0)} m`) }
}
void phase
console.log('hurts', hurts)
