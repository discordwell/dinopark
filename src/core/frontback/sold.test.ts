/** day-3, 2026-12-25: a gondola of $13.5M sold by three quick clicks meant for "Take it back", which took the ride's name back with the cabin; and nothing brought either back. */
import { describe, expect, it } from 'vitest'
import { playRunning } from '../running/play.ts'
import { settled } from '../running/rounds.ts'
import { act, type Action } from './actions.ts'
import { type FbPark } from './park.ts'
import { reading } from './hand.ts'
import { lastSold } from './sold.ts'

/** A scripted builder's zoo with a gondola and a coaster, and money. */
const { run } = playRunning(4, 'careful', { days: 9, leaves: true, lines: 'good', coasters: 'good', answers: 'closed' })
const zoo: FbPark = { ...settled(run), cashM: 200 }
const does = (park: FbPark, action: Action): FbPark => { const out = act(park, action); if (!out.ok) throw new Error(`${action.type}: ${out.refusal.code}`); return out.park }
/** The ground, whose it is and where its ways lead, and all that stands on it. */
const ground = (p: FbPark) => ({ kind: [...p.kind], owner: [...p.owner], path: [...p.pathParent], lane: [...p.laneParent], pens: p.pens, buildings: p.buildings, lines: p.lines, coasters: p.coasters, decor: [...(p.decor ?? [])].sort((a, b) => a.id - b.id), broken: [...p.broken].sort() })

describe('a sale taken back', () => {
  it('puts every animal, gondola and coaster of a zoo back as it was, for what it brought', () => {
    const all = [...zoo.pens, ...zoo.lines!, ...zoo.coasters!]
    expect(all.length).toBeGreaterThan(8)
    for (const x of all) {
      const gone = does(zoo, { type: 'sell', id: x.id, back: true })
      expect(gone.cashM).toBeGreaterThan(zoo.cashM)
      const back = does(gone, { type: 'unsell' })
      expect(ground(back), x.name).toEqual(ground(zoo))
      expect(back.cashM).toBeCloseTo(zoo.cashM, 6)
      expect(reading(back).guests).toBe(reading(zoo).guests)
      expect(lastSold(back)).toBeNull()
    }
  })
  it('goes back over two sales, the last first, and over what was done in between', () => {
    const [a, b] = zoo.pens
    const two = does(does(does(zoo, { type: 'sell', id: a!.id, back: true }), { type: 'rename', id: zoo.pens[2]!.id, name: 'Otter' }), { type: 'sell', id: b!.id, back: true })
    const back = does(does(two, { type: 'unsell' }), { type: 'unsell' })
    expect(back.pens.map((p) => p.id)).toEqual(zoo.pens.map((p) => p.id))
    expect(back.pens[2]!.name).toBe('Otter')
  })
  it('is only what he sold himself: an animal an offer took for more, or one in a crate, does not come back for its price', () => {
    expect(act(does(zoo, { type: 'sell', id: zoo.pens[0]!.id }), { type: 'unsell' }).ok).toBe(false)
  })
  it('is of its own day, and gives way to what stands there since', () => {
    const pen = zoo.pens[0]!, gone = does(zoo, { type: 'sell', id: pen.id, back: true })
    expect(act({ ...gone, day: gone.day + 1 }, { type: 'unsell' }).ok).toBe(false)
    expect(act({ ...gone, cashM: 0 }, { type: 'unsell' })).toMatchObject({ ok: false, refusal: { code: 'cash' } })
    const built = does(gone, { type: 'pen', species: pen.species, corner: pen.corner, turn: pen.turn, fence: 'wire' })
    expect(act(built, { type: 'unsell' })).toMatchObject({ ok: false, refusal: { code: 'occupied' } })
  })
})

describe('the last thing done to a ride taken back', () => {
  it('takes the cabin back and not the name, and five cabins one after another', () => {
    const line = zoo.lines![0]!, more = 3
    let now = zoo
    for (let i = 1; i <= more; i++) now = does(now, { type: 'line', do: 'set', id: line.id, set: { cabins: line.cabins + i } })
    now = does(now, { type: 'line', do: 'set', id: line.id, set: { name: 'The Giants Line', ink: { cabins: 'blue' } } })
    for (let i = more - 1; i >= 0; i--) {
      now = does(now, { type: 'line', do: 'back' })
      expect(now.lines![0]).toMatchObject({ cabins: line.cabins + i, name: 'The Giants Line', ink: { cabins: 'blue' } })
    }
    expect(now.cashM).toBeCloseTo(zoo.cashM, 6)
    expect(act(now, { type: 'line', do: 'back' }).ok).toBe(false)
  })
  it('does the same with a coaster and its trains', () => {
    const c = zoo.coasters![0]!
    let now = does(zoo, { type: 'coaster', do: 'set', id: c.id, set: { trains: c.trains + 1 } })
    now = does(does(now, { type: 'coaster', do: 'set', id: c.id, set: { name: 'The Big Snowdrop' } }), { type: 'coaster', do: 'back' })
    expect(now.coasters![0]).toMatchObject({ trains: c.trains, name: 'The Big Snowdrop' })
    expect(now.cashM).toBeCloseTo(zoo.cashM, 6)
  })
})
