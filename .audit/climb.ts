// node .audit/climb.ts <seed> <area index> <deck index>: up one deck's stair, what stops him
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import { IDLE_INPUT } from '../src/contract/breach.ts'
import type { Isle } from '../src/core/areas/state.ts'
import { DECK } from '../src/core/breach/decks.ts'
import { movePlayer } from '../src/core/breach/player.ts'
import { collidersIn } from '../src/core/geom/colliders.ts'
import { signedDistance } from '../src/core/geom/shapes.ts'
import { groundAt, worldOf } from '../src/core/ground/world.ts'
import { startJourney } from '../src/core/journey/areas.ts'
import { layLeg } from '../src/core/journey/legs.ts'
import { breachScenery } from '../src/core/view/firstPersonView.ts'
const [seed, k = '0', n = '0'] = process.argv.slice(2)
const isle = deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, j = startJourney(isle), i = Number(k)
const { level, park, breach } = layLeg(isle, { ...j, seen: j.areas.slice(0, i + 1), done: j.areas.slice(0, i), leg: { kind: 'area', area: j.areas[i]! } })
const e = breachScenery(level, park).entities.filter((x) => x.asset === 'platform.deck')[Number(n)]!
console.log(e.key, 'facing', e.facing.toFixed(2), 'decks', level.decks?.length, 'ground', groundAt(level, e.at).toFixed(2))
const to = ([x, z]: readonly [number, number]): { x: number; z: number } => ({ x: e.at.x + x * Math.cos(e.facing) + z * Math.sin(e.facing), z: e.at.z - x * Math.sin(e.facing) + z * Math.cos(e.facing) })
const from = to([6.6, -1.56]), head = to([0, -1.56])
console.log('foot', groundAt(level, to(DECK.stair.foot)).toFixed(2), 'from', groundAt(level, from).toFixed(2))
let p = { ...breach.player, at: from, feet: groundAt(level, from), yaw: Math.atan2(-(head.x - from.x), -(head.z - from.z)), underground: null, inside: null, stance: 'walk' as const }
for (let t = 0; t < 150; t++) {
  const was = p
  p = movePlayer(level, p, { ...IDLE_INPUT, moveZ: 1 }, 1 / 30).player as typeof p
  if (t % 10 === 0) console.log(t, `${((p.at.x - from.x) ** 2 + (p.at.z - from.z) ** 2) ** 0.5}`.slice(0, 5), 'feet', p.feet?.toFixed(2), 'by', collidersIn(worldOf(level).set, { min: { x: p.at.x - 1, z: p.at.z - 1 }, max: { x: p.at.x + 1, z: p.at.z + 1 } }, (c) => c.blocksMove && signedDistance(c.shape, p.at).distance < 0.5).map((c) => `${c.id}[${c.band?.from.toFixed(1)},${c.band?.to.toFixed(1)}]`).join(' '))
  void was
}
