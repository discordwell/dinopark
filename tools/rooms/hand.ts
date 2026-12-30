// An autopilot for a night of rooms being played in the page (tools/proof/hand.ts --step): it reads the page's own record
// (op=played) to turn and walk, so whoever plays the zones through the screen need not walk a park by hand to reach one. An
// instrument, not a player: nothing about time, reaction or finding the way comes from what it does.
//
//   node tools/rooms/hand.ts PORT PLACE 'walk X,Z' 'line X,Z' 'face X,Z' 'gate Z.H' 'hatch Z.H' 'below Z.H' 'room Z' 'step QUERY' ...
//     walk: by the walking net, bent double where it must; creep: the same, crouched all the way; line: straight; face: turns toward; gate, hatch: to that hatch's gate outside, to the
//     hatch itself; below: along its tunnel to the room's middle; out: from the room to that ladder; room: to the machine;
//     quietly: from here on, bent double wherever a hunter is within 26 m and not asleep; step: one op=step as given; say: where it stands and what each animal within 60 m is doing
import { readFileSync } from 'node:fs'
import { tunnelLegs, onFoot } from '../../src/core/breach/roomPlace.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { HEIGHTS } from '../../src/core/data/ground.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { onwardTo } from '../../src/core/ground/ways.ts'
import { fitsAt, floorAt, groundAt, worldOf } from '../../src/core/ground/world.ts'
import { nightAtTheDoor } from '../play/night.ts'

const [port, place, ...verbs] = process.argv.slice(2) as [string, string, ...string[]]
const { level } = nightAtTheDoor(place, undefined, { way: 'map', night: 'one' }).act
const rooms = level.rooms!
const op = async (q: string): Promise<string> => (await fetch(`http://127.0.0.1:${port}/?${q}`)).text()
type Row = { t: number; p: number[]; a: unknown[][]; hits: number; lost: number; rounds: number }
const read = async (): Promise<Row> => {
  const said = await op('op=played&name=drive')
  const d = JSON.parse(readFileSync(said.trim().split('\n').find((l) => l.endsWith('.json'))!, 'utf8')) as { rows: Row[] }
  return d.rows[d.rows.length - 1]!
}
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const PX = 0.0025
const turnTo = (yaw: number, want: number): number => Math.round(-wrap(want - yaw) / PX)
const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))

/** Its feet: the record has none, so they are followed from the ground it was first seen on. */
let feet: number | null = null
let was: Vec2 | null = null
function onFeet(at: Vec2): number {
  const w = worldOf(level)
  if (feet === null || was === null || distance(was, at) > 6) feet = groundAt(level, at)
  else for (let k = 1; k <= 8; k++) feet = floorAt(w, { x: was.x + ((at.x - was.x) * k) / 8, z: was.z + ((at.z - was.z) * k) / 8 }, feet)
  was = at
  return feet
}

/** `quietly`: how near a hunter bends you double. */
let hush = 0

async function go(goal: Vec2, within: number, net: boolean, crouched = false, most = 400): Promise<void> {
  let still = 0
  let last = -1
  let stood: { at: Vec2; since: number } | null = null
  for (let i = 0; i < most; i++) {
    const r = await read()
    still = r.t === last ? still + 1 : 0
    last = r.t
    if (still > 3) return console.log('the night stands still')
    const at = { x: r.p[0]!, z: r.p[1]! }
    const d = distance(at, goal)
    if (d <= within) return
    // Going nowhere, it is not on the floor it took itself to be on: begin again from the ground.
    if (stood === null || distance(stood.at, at) > 1.5) stood = { at, since: i }
    else if (i - stood.since > 12) [feet, stood] = [null, null]
    const y = onFeet(at)
    const aim = net ? (onwardTo(level, { ...at, y }, { ...goal, y: groundAt(level, goal) })?.aim ?? goal) : goal
    const gap = Math.max(0.01, distance(at, aim))
    const next = { x: at.x + ((aim.x - at.x) * Math.min(0.8, gap)) / gap, z: at.z + ((aim.z - at.z) * Math.min(0.8, gap)) / gap }
    const by = hush > 0 && r.p[3] === 0 && r.a.some((a) => (a[1] as number) >= 0 && a[4] !== 'dead' && distance({ x: a[2] as number, z: a[3] as number }, at) < hush)
    const low = crouched || by || (r.p[3] === 0 && !fitsAt(worldOf(level), next, floorAt(worldOf(level), next, y), PLAYER.radius, HEIGHTS.you.stand))
    await op(`op=step&ms=${Math.round(Math.min(700, Math.max(280, (Math.min(d, distance(at, aim) + 1) / (low ? 1.6 : 3)) * 1000)))}&k=w${low ? ',c' : ''}&dx=${turnTo(r.p[2]!, yawTo(at, aim))}`)
  }
  console.log('gave up')
}
async function face(to: Vec2): Promise<void> {
  for (let i = 0; i < 4; i++) {
    const r = await read()
    const dx = turnTo(r.p[2]!, yawTo({ x: r.p[0]!, z: r.p[1]! }, to))
    if (Math.abs(dx) < 4) return
    await op(`op=step&ticks=10&dx=${dx}`)
  }
}
const point = (s: string): Vec2 => {
  const [x, z] = s.split(',').map(Number)
  return { x: x!, z: z! }
}
const hatchOf = (s: string) => {
  const [z, h] = s.split('.').map(Number)
  return { room: rooms[z!]!, h: rooms[z!]!.pens[h!]!, w: rooms[z!]!.ways[h!] ?? rooms[z!]!.ways[0]! }
}
/** Which way something lies, in degrees off straight ahead: right is plus. */
const side = (at: Vec2, yaw: number, to: Vec2): string => `${Math.round((-wrap(yawTo(at, to) - yaw) * 180) / Math.PI)}deg`
async function say(): Promise<void> {
  const r = await read()
  const at = { x: r.p[0]!, z: r.p[1]! }
  const near = r.a.map((a) => ({ id: a[0], kind: a[1], at: { x: a[2] as number, z: a[3] as number }, mode: a[4], minds: a[5] })).filter((a) => distance(a.at, at) < 60 && a.mode !== 'dead')
  console.log(`t ${r.t} at ${at.x.toFixed(1)},${at.z.toFixed(1)} yaw ${r.p[2]!.toFixed(2)} hits ${r.hits} lost ${r.lost} rounds ${r.rounds}; ${near.map((a) => `${a.id}:${a.kind} ${distance(a.at, at).toFixed(0)}m ${side(at, r.p[2]!, a.at)} ${a.mode} ${a.minds}`).join(', ')}`)
}
for (const v of verbs) {
  const [verb, arg = ''] = [v.split(' ')[0], v.split(' ').slice(1).join(' ')]
  if (verb === 'walk') await go(point(arg), 1, true)
  else if (verb === 'creep') await go(point(arg), 1, true, true)
  else if (verb === 'line') await go(point(arg), 0.5, false)
  else if (verb === 'quietly') hush = 26
  else if (verb === 'face') await face(point(arg))
  else if (verb === 'gate') { const { h } = hatchOf(arg); const out = { x: h.gate.at.x + (onFoot(h).outside.x - h.gate.at.x) * 1.6, z: h.gate.at.z + (onFoot(h).outside.z - h.gate.at.z) * 1.6 }; await go(h.fence === 'broken' ? h.gate.inside : out, h.fence === 'broken' ? 2.6 : 0.8, true); await face(h.gate.at) }
  else if (verb === 'door') { const { w } = hatchOf(arg); await go(w.door.before, 0.6, false); await face(w.door.at) }
  else if (verb === 'below') { const { w, room } = hatchOf(arg); for (const [a] of [...tunnelLegs(w)].reverse()) await go(a, 0.5, false); await go(room.room.at, 1, false) }
  else if (verb === 'out') { const { w, room } = hatchOf(arg); await go(room.room.at, 1, false); for (const [a, b] of tunnelLegs(w)) { await go(a, 0.6, false); await go(b, 0.6, false) } }
  else if (verb === 'room') { const room = rooms[Number(arg)]!; await go(room.lever.at, 0.8, false); await face({ x: room.lever.at.x - Math.sin(room.lever.facing) * 4, z: room.lever.at.z - Math.cos(room.lever.facing) * 4 }) }
  else if (verb === 'step') console.log((await op(`op=step&${arg}`)).trim())
  else if (verb === 'say') await say()
  else throw new Error(`no verb ${verb}`)
}
await say()
