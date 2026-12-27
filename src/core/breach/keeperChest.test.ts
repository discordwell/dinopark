/**
 * 2026-12-26, playtests day-3 and far-7 (240, 272, 301, 302): "a room this full of cupboards and not one is real"; "bandages and syringes under a red cross that cannot be touched while I bleed". The
 * cupboard in every hall of the island's night: it stands in each, its three open to his hand once, there is something of use in one, and the roll in the tin is his.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import { advanceBreach } from '../acts/breach.ts'
import { CHEST } from '../data/keeperChest.ts'
import { HALL_IDS } from '../data/halls.ts'
import { oneNight } from '../testing/oneNight.ts'
import { tickOf } from '../ids.ts'
import { chestOf, chestUses, holdsOf, inChests, onChest } from './keeperChest.ts'
import { furnitureOf } from './roomFurniture.ts'
import { usableOf } from './usable.ts'
import { clearBelow } from './roomPlace.ts'

/** The one night's own room, as if it were this area's hall. */
const night = oneNight('compact')
const asHall = (hall: ZoneRoom['hall']): BreachAct => ({ ...night, level: { ...night.level, rooms: night.level.rooms!.map((r, z) => (z === 0 ? { ...r, hall } : r)) } }) as BreachAct
/** Him before it, `x` along it, looking at it. */
function before(act: BreachAct, x: number, more: Partial<BreachState> = {}): BreachAct {
  const room = act.level.rooms![0]! as ZoneRoom, chest = chestOf(room)!, b = act.breach
  return { ...act, breach: { ...b, opening: null, phase: 'crossing', armed: true, tick: tickOf(900), ...more, player: { ...b.player, at: onChest(chest, x, CHEST.deep + 0.75), yaw: Math.atan2(chest.front.x, chest.front.z), pitch: 0, underground: room.hatches[0]!.pen, inside: null } } as BreachState }
}
/** E pressed and let go. */
function press(act: BreachAct): { readonly act: BreachAct; readonly events: readonly { readonly kind: string }[] } {
  const down = advanceBreach(act, { ...IDLE_INPUT, use: true })
  if (!down.ok || down.state.act !== 'breach') throw new Error('the night is over')
  let next = down.state
  const events = [...down.events]
  for (let i = 0; i < 20; i++) { const n = advanceBreach(next, IDLE_INPUT); if (!n.ok || n.state.act !== 'breach') throw new Error('the night is over'); next = n.state; events.push(...n.events) }
  return { act: next, events }
}

describe("the cupboard in a keepers' hall", () => {
  it('stands in the landing\'s own room, where he can come up to it', () => {
    const { level } = asHall('landing'), room = level.rooms![0]! as ZoneRoom, chest = chestOf(room)
    expect(chest).toBeDefined()
    expect(clearBelow(room, onChest(chest!, 0, CHEST.deep + 0.6))).toBe(true)
  })
  it('holds cartridges in one of its three and what somebody left in the two others, no two alike', () => {
    for (let seed = 1; seed < 40; seed++) {
      const holds = holdsOf({ seed: seed as never }, { hall: 'stables' })
      expect(holds.filter((h) => h === 'rounds')).toHaveLength(1)
      expect(new Set(holds).size).toBe(3)
    }
  })
  // R417: whoever knows by day whose they are finds them where their animals live; nobody says so.
  it('holds what belongs to the keepers of this area\'s animals before anything else, and moves no cartridge for it', () => {
    const kept = (...who: number[]) => who.map((carer, i) => ({ pen: i as never, species: 'stegosaurus' as const, name: 'x', carer })), theirs = { theirs: { said: [], until: 0 as never } }
    for (let seed = 1; seed < 40; seed++) {
      const level = { seed: seed as never }, room = { hall: 'stables' as const }, was = holdsOf(level, room)
      const things = (...who: number[]) => { const now = holdsOf({ ...level, kept: kept(...who) }, room, theirs); expect(now.indexOf('rounds')).toBe(was.indexOf('rounds')); expect(new Set(now).size).toBe(3); return now.filter((h) => h !== 'rounds') }
      // Marsh and Abara: the glasses on the book, and the cards. Okafor twice: his tin, and something of somebody's.
      expect(things(3, 4).sort()).toEqual([4, 5])
      expect(things(0, 0)).toContain(2)
      expect(things(0, 1, 2, 3, 4, 5).length).toBe(2)
      // With nobody's animals there, and in a night that began before it knew them, as it always was.
      expect(holdsOf({ ...level, kept: [] }, room, theirs)).toEqual(was)
      expect(holdsOf({ ...level, kept: kept(3, 4) }, room)).toEqual(was)
    }
  })
  it('opens to his hand, each once, and gives what is in it', () => {
    const at = asHall('landing'), which = holdsOf(at.level, at.level.rooms![0]! as ZoneRoom).indexOf('rounds'), had = at.breach.hands!.loose
    let { act } = { act: before(at, CHEST.opens[which]!.x) }
    expect(usableOf(act.level, act.breach)?.kind).toBe('chest')
    let r = press(act)
    expect(r.events.filter((e) => e.kind === 'chest')).toHaveLength(1)
    act = r.act
    expect(chestUses(act.level, act.breach, 0).some((u) => u.which === which)).toBe(false)
    // The same hand to what lies in it.
    expect(usableOf(act.level, act.breach)?.kind).toBe('rounds')
    r = press(act)
    expect(r.act.breach.hands!.loose).toBe(had + CHEST.rounds.each)
    expect(inChests(r.act.level, r.act.breach).some((x) => x.what === 'rounds' && !r.act.breach.hands!.taken.includes(x.id))).toBe(false)
  })
  it('has a roll of dressing in the tin on it, for one who carries none', () => {
    const act = before(asHall('landing'), CHEST.tin.x, { hands: { ...night.breach.hands!, roll: undefined } as never })
    const open = { ...act, breach: { ...act.breach, rooms: { ...act.breach.rooms!, zones: act.breach.rooms!.zones.map((n) => ({ ...n, opened: [0, 1, 2].map((which) => ({ which, at: tickOf(1) })) })) } } } as BreachAct
    expect(usableOf(open.level, open.breach)).toMatchObject({ kind: 'rounds', rounds: { what: 'roll' } })
    expect(press(open).act.breach.hands!.roll).toBe(true)
  })
  // 501 (playtest far-10, 2026-12-27, 3345 to 3362): "20 s until the hand took the right thing: too far, too near, wrong thing (a drawer). MINDED."
  it('hurt and with none on him, his hand goes to the dressing before any drawer, wherever he stands before it and a good way round; whole, to what he looks at', () => {
    const at = asHall('landing'), hurt = { at: tickOf(800), by: 'fall' as const }, { roll: _r, ...hands } = at.breach.hands!
    for (const x of [-0.8, -0.4, 0, 0.4, 0.8]) for (const turn of [-0.6, -0.3, 0, 0.3, 0.6]) {
      const act = before(at, x, { hurt, hands }), chest = chestOf(act.level.rooms![0]! as ZoneRoom)!, tin = onChest(chest, CHEST.tin.x, CHEST.tin.z), p = act.breach.player
      const now: BreachAct = { ...act, breach: { ...act.breach, player: { ...p, yaw: Math.atan2(p.at.x - tin.x, p.at.z - tin.z) + turn } } }, u = usableOf(now.level, now.breach)
      expect(u?.kind === 'rounds' ? u.rounds.what : u?.kind, `${x} ${turn}`).toBe('roll')
    }
    const whole = before(at, CHEST.opens[0]!.x, { hands })
    expect(usableOf(whole.level, whole.breach)?.kind).toBe('chest')
  })
  it('finds its place in every kind of hall there is, among what is that hall\'s own', () => {
    for (const hall of HALL_IDS) {
      const room = asHall(hall).level.rooms![0]! as ZoneRoom, chest = chestOf(room)
      expect(chest, hall).toBeDefined()
      expect(clearBelow(room, onChest(chest!, 0, CHEST.deep + 0.6)), hall).toBe(true)
    }
  })
  it('gives the roll on the medicine rack\'s bench to one who bleeds: there it lay for the eye alone', () => {
    const from = asHall('landing'), rack = furnitureOf(from.level.rooms![0]!).find((f) => f.kind === 'rack')!, b = from.breach
    const act = { ...from, breach: { ...b, opening: null, phase: 'crossing', armed: true, tick: tickOf(900), hurt: { at: tickOf(890), by: 'fall' }, hands: { ...b.hands!, roll: undefined } as never,
      player: { ...b.player, at: onChest(rack, CHEST.rack.x, 1.5), yaw: Math.atan2(rack.front.x, rack.front.z), pitch: 0, underground: from.level.rooms![0]!.hatches[0]!.pen, inside: null } } as BreachState } as BreachAct
    expect(usableOf(act.level, act.breach)).toMatchObject({ kind: 'rounds', rounds: { what: 'roll' } })
    expect(press(act).act.breach.hands!.roll).toBe(true)
  })
})
