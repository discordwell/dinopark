// Moments of the night of rooms as saved states, for tools/proof/hand.ts in step mode to open with
// `op=goto&u=?state=look-states/rooms-<place>-<name>.json` on a built dist/ served by `vite preview`: what a player sees of each zone's
// pens, hatches and room, without walking there. home/rooms, 2026-12-22.
//
//   node tools/rooms/states.ts PLACE        writes dist/look-states/rooms-PLACE-*.json and lists them
//     map        the lockdown's rings on the paper          gate-Z.H   12 m outside hatch H of zone Z's keeper's gate, looking in
//     at-Z.H     at it, looking at the pen's bed             pen-Z.H    just inside it              wheel-Z.H  at the wheel
//     ladder-Z.H at the ladder's foot                        room-Z     in the room, looking at the machine;  machine-Z at it
//     lid-Z.H    under the lid, with what the night has there
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { tunnelLegs, onFoot } from '../../src/core/breach/roomPlace.ts'
import type { Vec2 } from '../../src/core/geom/vec2.ts'
import { fromCheckpoint } from '../../src/core/scripted/roomBot.ts'
import { nightAtTheDoor } from '../play/night.ts'
import { root } from '../drive.ts'

const place = process.argv[2] ?? 'compact'
const served = join(root, 'dist', 'look-states')
await mkdir(served, { recursive: true })
let act: BreachAct = fromCheckpoint(nightAtTheDoor(place, undefined, { way: 'map', night: 'one' }).act).act
const step = (a: BreachAct, ticks: number): BreachAct => {
  let s = a
  for (let i = 0; i < ticks; i++) {
    const n = advanceBreach(s, IDLE_INPUT)
    if (n.ok && n.state.act === 'breach') s = n.state
  }
  return s
}
const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
const put = (a: BreachAct, at: Vec2, look: Vec2, under: number | null = null, pitch = 0): BreachAct => ({ ...a, breach: { ...a.breach, player: { ...a.breach.player, at, yaw: yawTo(at, look), pitch, underground: under as never, inside: null } } })
const keep = async (name: string, a: BreachAct): Promise<void> => {
  await writeFile(join(served, `rooms-${place}-${name}.json`), JSON.stringify(a))
  console.log(`rooms-${place}-${name}`)
}
act = step(act, 20 * 30)
const rooms = act.level.rooms!
const town = act.level.way!.town
await keep('map', step(put(act, town.at, town.gate.at), 60))
for (const [z, room] of rooms.entries()) {
  for (const [i, h] of room.pens.entries()) {
    const out = { x: onFoot(h).outside.x - h.gate.at.x, z: onFoot(h).outside.z - h.gate.at.z }
    const k = 12 / Math.hypot(out.x, out.z)
    await keep(`gate-${z}.${i}`, step(put(act, { x: h.gate.at.x + out.x * k, z: h.gate.at.z + out.z * k }, h.gate.inside), 3))
    await keep(`at-${z}.${i}`, step(put(act, { x: h.gate.at.x + out.x * 1.8, z: h.gate.at.z + out.z * 1.8 }, h.bed ?? h.gate.inside), 3))
    await keep(`pen-${z}.${i}`, step(put(act, h.gate.inside, h.gate.inside), 2))
    await keep(`wheel-${z}.${i}`, step(put(act, { x: h.gate.inside.x + (h.gate.at.x - h.gate.inside.x) * 0.3, z: h.gate.inside.z + (h.gate.at.z - h.gate.inside.z) * 0.3 }, h.gate.inside, null, -0.5), 2))
    const last = tunnelLegs(h)[tunnelLegs(h).length - 1]!
    const l = Math.max(1e-6, Math.hypot(last[0].x - last[1].x, last[0].z - last[1].z))
    await keep(`ladder-${z}.${i}`, put(act, { x: h.gate.inside.x + ((last[0].x - h.gate.inside.x) * Math.min(3, l)) / l, z: h.gate.inside.z + ((last[0].z - h.gate.inside.z) * Math.min(3, l)) / l }, h.gate.inside, h.pen))
    await keep(`tunnel-${z}.${i}`, put(act, last[1], last[0], h.pen))
    const under = put(act, h.gate.inside, h.gate.at, h.pen)
    await keep(`lid-${z}.${i}`, { ...under, breach: { ...under.breach, rooms: { ...under.breach.rooms!, peek: { zone: z, hatch: i, since: under.breach.tick } } } })
  }
  const wall = { x: room.lever.at.x - Math.sin(room.lever.facing) * 3, z: room.lever.at.z - Math.cos(room.lever.facing) * 3 }
  await keep(`room-${z}`, put(act, { x: room.room.at.x * 1.4 - room.lever.at.x * 0.4, z: room.room.at.z * 1.4 - room.lever.at.z * 0.4 }, wall, room.pens[0]!.pen))
  await keep(`machine-${z}`, put(act, room.lever.at, wall, room.pens[0]!.pen))
}
