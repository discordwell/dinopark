/** What is read at night is so (the four nights of 2027-01-02). Each on the first island that has what it is about; tools/play/saysTrue.ts asks the same of every board, letter, mark, arrow and tag of an island. */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { PenNight } from '../../contract/room.ts'
import { MARK_NAMES, type LampedMark } from '../data/journey.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { penGround } from '../breach/roomPlace.ts'
import { goneAgain } from '../breach/tide.ts'
import { oneNight } from '../testing/oneNight.ts'
import { zoneWith } from '../testing/zonesLaid.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { roomEntities } from '../view/roomView.ts'
import { roadNight } from './road.ts'

/** A pen whose fence stands, from whose hatch the straight way to the gate goes through that, and where it leaves. */
function drawsThrough({ level }: BreachAct, h: PenNight): Vec2 | null {
  if (h.stall !== undefined || h.fence !== 'whole') return null
  const from = h.gate.inside, { min, max } = penGround(level, h), gate = level.way!.town.gate.at, d = { x: gate.x - from.x, z: gate.z - from.z }
  const t = Math.min(d.x === 0 ? Infinity : ((d.x > 0 ? max.x : min.x) - from.x) / d.x, d.z === 0 ? Infinity : ((d.z > 0 ? max.z : min.z) - from.z) / d.z)
  return t < 1 ? add(from, scale(d, t)) : null
}
/** What the board of a zone's hall says of each of its pens, in their order. */
const tags = (act: BreachAct, zone: number): readonly string[] => {
  const room = act.level.rooms![zone]!, seen = roomEntities(act.level, { ...act.breach, player: { ...act.breach.player, underground: room.ways[0]!.id, at: room.room.at } }).filter((e) => e.key.includes(':tag:'))
  return room.pens.filter((h) => h.vacant !== true).map((_, i) => { const e = seen.find((x) => x.key.endsWith(`:tag:${i}`)); return e === undefined ? 'none' : e.clip === 'dead' ? 'IN' : 'OUT' })
}

describe('what is read is so', () => {
  it('the name that draws him out of a pen from far off has its stile there, where the straight way meets the fence', () => {
    // From farther than a stile was laid for, and no farther than the letters are seen.
    const { act, it: far } = zoneWith(6, (a) => { const its = a.level.onward === true ? a.level.rooms!.flatMap((r) => r.pens).filter((h) => { const d = distance(h.gate.inside, a.level.way!.town.gate.at), at = drawsThrough(a, h); return d > 190 && d < 380 && at !== null }) : []; return its.length > 2 ? its : null })
    const near = far.filter((h) => { const at = drawsThrough(act, h)!; return [...(act.level.stiles ?? []).map((s) => s.at), h.gate.at].some((p) => distance(p, at) < 25) })
    // A tree or a deck may stand where it would.
    expect(near.length / far.length).toBeGreaterThan(0.6)
  }, 120_000)

  it('the board of the pens says who stands in them: a stall that is nobody’s has no tag while nobody is in it', () => {
    const empty = (act: BreachAct, h: PenNight): boolean => h.stall !== undefined && h.whose === undefined && h.keeps === undefined && !act.level.animals.some((a) => a.pen === h.pen)
    const { act, it: zone } = zoneWith(1264, (a) => { const z = (a.level.rooms ?? []).findIndex((r) => r.pens.some((h) => empty(a, h))); return z < 0 ? null : z }), pens = act.level.rooms![zone]!.pens.filter((h) => h.vacant !== true), said = tags(act, zone)
    pens.forEach((h, i) => { if (empty(act, h)) expect(said[i], `stall ${h.pen}`).toBe('none'); else if (h.hold === 'kept' || h.hold === 'held') expect(said[i], `pen ${h.pen}`).toBe(h.whose?.out === true ? 'OUT' : 'IN') })
  }, 120_000)

  it('and as the last wires come out no pen that is whole and shut is empty, nor is anybody IN who is gone', () => {
    const shut = ({ level }: BreachAct): readonly PenNight[] => level.rooms?.flatMap((r) => r.pens).filter((h) => h.hold === 'kept' && h.fence === 'whole' && h.stall === undefined && h.vacant !== true) ?? []
    const { act, it: zone } = zoneWith(1266, (a) => { const z = a.level.rooms?.findIndex((r) => r.silence === 'nobody') ?? -1; return a.level.tide !== undefined && z >= 0 && shut(a).length > 0 ? z : null }), { level, breach: b } = act
    const after: BreachAct = { ...act, breach: goneAgain(level, { ...b, rooms: { ...b.rooms!, zones: b.rooms!.zones.map((n, i) => (i === zone ? { ...n, thrownAt: b.tick } : n)) } }, undefined) }
    expect(after.breach.tide, 'the wires are out').toBeDefined()
    const stands = (h: PenNight): boolean => { const { min, max } = penGround(level, h); return after.breach.actors.some((a) => a.pen === h.pen && a.at.x > min.x && a.at.x < max.x && a.at.z > min.z && a.at.z < max.z) }
    for (const h of shut(act)) expect(stands(h), `pen ${h.pen}`).toBe(true)
    const said = tags(after, zone)
    level.rooms![zone]!.pens.filter((h) => h.vacant !== true).forEach((h, i) => { if (said[i] === 'IN' && h.stall === undefined && h.keeps === undefined) expect(stands(h), `pen ${h.pen} is IN`).toBe(true) })
  }, 120_000)

  // The fault was a board in a sunken pen, into which whoever went up to it fell. A slope he walks up is none: one stood 1.3 m up a bank of half a metre to the metre.
  it('before a board of an area’s own way there is no drop on the last six metres to it', () => {
    const { act } = zoneWith(1264, (a) => (a.level.waySigns?.length && a.level.rooms!.some((r) => r.ways.some((w) => w.own === 'nest')) ? true : null)), { level } = act
    for (const s of level.waySigns!) for (let m = 0; m < 6; m += 0.5) {
      const high = (off: number): number => groundAt(level, { x: s.at.x + Math.sin(s.facing) * off, z: s.at.z + Math.cos(s.facing) * off })
      expect(Math.abs(high(m) - high(m + 0.5)), `the board at ${s.at.x.toFixed(0)}, ${s.at.z.toFixed(0)}, ${m} m before it`).toBeLessThan(0.5)
    }
  }, 120_000)

  it('and a pointer at the foot of a tall thing points at it', () => {
    const { road, land } = [2, 34, 50].map((seed) => roadNight({ seed, zones: ZONES, from: AT.stables, to: [AT.high, AT.hatchery], late: 1, bad: [1, 1], hunters: ['velociraptor'], wild: 'triceratops', strays: [], crossed: true }, oneNight('compact')).level).find((l) => (l.road!.labels?.length ?? 0) > 1)!
    for (const l of road!.labels!) {
      const its = land!.stands.filter((s) => s.kind === 'mark' && MARK_NAMES[(s.look?.of ?? s.of) as LampedMark] === l.text).sort((a, b) => distance(a.at, l.at) - distance(b.at, l.at))[0]!, to = Math.atan2(its.at.x - l.at.x, its.at.z - l.at.z)
      expect(Math.cos(to - l.to), l.text).toBeGreaterThan(Math.cos(Math.PI / 9))
    }
  }, 120_000)
})
