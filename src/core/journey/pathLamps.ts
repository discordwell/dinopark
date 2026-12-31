/**
 * R377 (playtests far-5 and far-6 each lost minutes on black ground): since R374 two kiosks of three stand dark, and with them went the only light some stretches of an area's walks had. There a path lamp that
 * stands dead near such a kiosk burns: the few of an area that end most of the dark on his ways between the gate and the lids, never more than PATH_LAMPS.most. The kiosk stays dark: a lit window keeps its promise.
 * Nothing is set down, so the ground is as it was. Pure, from the level alone.
 */
import { onFoot } from '../breach/roomPlace.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { darkKiosks } from '../breach/kiosks.ts'
import { LAND } from '../data/land.ts'
import { PATH_LAMPS } from '../data/journey.ts'
import { ROOM_LOOK } from '../data/room.ts'
import { distance, type Spot, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { PLAYER } from '../data/breach.ts'
import { clear } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'
import { cellCentreWorld } from '../ids.ts'
import { groundMade, groundPart } from '../land/ground.ts'
import type { Gait } from '../ground/ways.ts'
import { walked } from './tide.ts'
import { metresOf, pointAlong } from './roadLine.ts'

export function withPathLamps(level: BreachLevel, by?: Gait): BreachLevel {
  const { land, rooms, way } = level, shut = darkKiosks(level), P = PATH_LAMPS
  if (land === undefined || rooms === undefined || way === undefined || shut.size === 0) return level
  const over = (p: Vec2, high: number): Spot => ({ x: p.x, z: p.z, y: groundAt(level, p) + high }), kiosks = land.things.filter((t) => t.asset === 'prop.ices')
  const dead = land.lamps.flatMap((l, i) => (!l.on && kiosks.some((t) => shut.has(t.id) && distance(t.at, l.at) <= P.near) ? [{ i, at: over(l.at, LAND.lamp.head) }] : []))
  if (dead.length === 0) return level
  const lights: Spot[] = [
    ...land.lamps.filter((l) => l.on).map((l) => over(l.at, LAND.lamp.head)), ...rooms.flatMap((r) => r.pens.map((h) => over(h.gate.inside, ROOM_LOOK.hatchLampMetres))),
    ...kiosks.filter((t) => !shut.has(t.id)).map((t) => over({ x: t.at.x + 1.6 * exact.sin(t.facing), z: t.at.z + 1.6 * exact.cos(t.facing) }, 2)), ...level.stations.filter((s) => !s.dark).map((s) => { const c = cellCentreWorld(s.cell, level.cellWorldMetres); return over({ x: c.x, z: c.z + P.hutFront }, 2.4) }),
  ]
  const sees = (from: Spot, l: Spot): boolean => distance(from, l) <= P.seen && clear(level, from, l)
  // The places on his ways from which none is seen, each once.
  let dark: Spot[] = []
  for (const h of rooms.flatMap((r) => r.pens)) {
    const line = walked(level, onFoot(h).outside, way.town.at, by), long = metresOf(line)
    for (let s = 0; s < long; s += P.every) {
      const p = pointAlong(line, s).at
      if (dark.some((q) => distance(p, q) < P.every * 0.6)) continue
      const eye = over(p, PLAYER.eyeHeight)
      if (!lights.some((l) => sees(eye, l))) dark.push(eye)
    }
  }
  const burn = new Set<number>()
  while (burn.size < P.most) {
    const best = dead.filter((d) => !burn.has(d.i)).map((d) => ({ d, ends: dark.filter((p) => sees(p, d.at)) })).sort((a, b) => b.ends.length - a.ends.length || a.d.i - b.d.i)[0]
    if (best === undefined || best.ends.length * P.every < P.least) break
    burn.add(best.d.i)
    dark = dark.filter((p) => !best.ends.includes(p))
  }
  if (burn.size === 0) return level
  const lit = { ...land, lamps: land.lamps.map((l, i) => (burn.has(i) ? { ...l, on: true } : l)) }
  // The same ground: what was worked out of it stays.
  groundMade(lit, groundPart(land))
  return { ...level, land: lit }
}
