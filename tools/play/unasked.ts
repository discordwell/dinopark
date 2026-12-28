/**
 * R389: whether every leg of a night has the one thing he can do for an animal unasked, and whether he can come to it: it is there, one can stand before it, his hand goes to it from there, he can walk to it (above
 * ground from the leg's gate, below it from the nearest ladder's foot), it is done when it is held, and how long that takes from a stand.
 *
 *   node tools/play/unasked.ts <seed>... [--rows]     ISLES: a folder with islands ways.ts has kept (SEED-16.v8)
 */
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import { IDLE_INPUT, type BreachState } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { clearBelow } from '../../src/core/breach/roomPlace.ts'
import { ahead } from '../../src/core/breach/unaskedAt.ts'
import { usableOf } from '../../src/core/breach/usable.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { HEIGHTS } from '../../src/core/data/ground.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { add, distance, forward, scale, type Vec2 } from '../../src/core/geom/vec2.ts'
import { openNear, PERSON, wayBetween } from '../../src/core/ground/ways.ts'
import { fitsAt, groundAt, worldOf } from '../../src/core/ground/world.ts'
import { tickOf } from '../../src/core/ids.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, legAfter } from '../../src/core/journey/legs.ts'

const args = process.argv.slice(2), rows = args.includes('--rows'), table = new Map<string, { legs: number; there: number; stands: number; takes: number; walks: number; done: number }>()

function asked(act: BreachAct): { readonly there: boolean; readonly stands: boolean; readonly takes: boolean; readonly walks: boolean; readonly seconds: number | null; readonly far: number | null } {
  const { level, breach: b } = act, u = level.unasked, none = { there: false, stands: false, takes: false, walks: false, seconds: null, far: null }
  if (u === undefined) return none
  const front = ahead(u.facing), room = u.zone === undefined ? undefined : level.rooms![u.zone]!, side = { x: front.z, z: -front.x }
  const him = (p: Vec2): BreachAct => ({ ...act, breach: { ...b, actors: b.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const })), opening: null, phase: 'crossing', armed: true, tick: tickOf(900), player: { ...b.player, at: p, ...(room === undefined ? { feet: groundAt(level, p) } : {}), yaw: Math.atan2(-(u.at.x - p.x), -(u.at.z - p.z)), underground: room?.hatches[0]!.pen ?? null, inside: null, stance: 'walk' } } as BreachState })
  const fits = (p: Vec2): boolean => (room !== undefined ? clearBelow(room, p) : fitsAt(worldOf(level), p, groundAt(level, p), PLAYER.radius, HEIGHTS.you.stand))
  const by = [0.6, 0.8, 1, 1.2].flatMap((d) => [0, 0.35, -0.35, 0.7, -0.7].map((s) => ({ x: u.at.x + front.x * d + side.x * s, z: u.at.z + front.z * d + side.z * s }))).filter(fits)
  if (by.length === 0) return { ...none, there: true }
  const p = by.find((q) => usableOf(level, him(q).breach)?.kind === 'unasked')
  if (p === undefined) return { ...none, there: true, stands: true }
  let s = him(p), seconds: number | null = null
  for (let t = 0; t < 20 * TICK_HZ && seconds === null; t++) { const n = advanceBreach(s, { ...IDLE_INPUT, use: true }); if (n.state.act !== 'breach') break; s = n.state; if (s.breach.unasked?.done !== undefined) seconds = t / TICK_HZ }
  const gate = level.road?.ends[0] ?? level.way!.town.gate, from = add(gate.at, scale(forward(gate.yaw), 5)), start = openNear(level, 'person', { ...from, y: groundAt(level, from) }, 14), goal = room === undefined ? openNear(level, 'person', { ...p, y: groundAt(level, p) }, 2) : null
  const walks = room !== undefined || (start !== null && goal !== null && wayBetween(level, PERSON, start, goal, 400_000)?.there === true)
  return { there: true, stands: true, takes: true, walks, seconds, far: room === undefined ? Math.round(distance(from, p)) : null }
}

for (const seed of args.filter((a) => !a.startsWith('--'))) {
  const isle = deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, j = startJourney(isle)
  j.areas.forEach((area, k) => {
    const at = { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } } as typeof j, road = legAfter(isle, { ...at, done: j.areas.slice(0, k + 1) }, 'road')
    for (const [name, act] of [[area, layLeg(isle, at)], [road.leg.kind === 'road' && road.leg.road.to[0] === 'town' ? 'the town road' : 'a road', layLeg(isle, road)]] as const) {
      const r = asked(act), t = table.get(name) ?? { legs: 0, there: 0, stands: 0, takes: 0, walks: 0, done: 0 }
      table.set(name, { legs: t.legs + 1, there: t.there + Number(r.there), stands: t.stands + Number(r.stands), takes: t.takes + Number(r.takes), walks: t.walks + Number(r.walks), done: t.done + Number(r.seconds !== null) })
      if (rows) console.log(JSON.stringify({ seed, name, what: act.level.unasked?.what, ...r }))
    }
  })
}
for (const [name, t] of table) console.log(`${name}: ${t.legs} legs, ${t.there} have one of these, one stands before it on ${t.stands}, his hand goes to it on ${t.takes}, he can walk to it on ${t.walks}, held it is done on ${t.done}`)
