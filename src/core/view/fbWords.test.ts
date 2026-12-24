import { describe, expect, it } from 'vitest'
import { ROUNDS } from '../data/frontBack.ts'
import { LACKS, NEED_KINDS, REFUSAL_CODES } from '../frontback/view.ts'
import { KIND, newFbPark } from '../frontback/park.ts'
import { LACK_FIRST, LETTER, NEED_LINE, REFUSAL_TICKET, TAKEN_BY, APART_TICKET, ticketOf } from './fbWords.ts'

describe('the words table (R118 (1))', () => {
  it('has a ticket for every refusal, a line for every need and every lack, a letter for every party', () => {
    for (const code of REFUSAL_CODES) expect(REFUSAL_TICKET[code], code).toBeTypeOf('function')
    for (const kind of NEED_KINDS) expect(NEED_LINE[kind], kind).toBeTypeOf('function')
    for (const lack of LACKS) expect(LACK_FIRST[lack]('Bramble'), lack).toContain('Bramble')
    for (const r of ROUNDS) expect(LETTER[r.partyId], r.partyId).toBeTruthy()
  })

  it('keeps every refusal ticket short enough for art/signs\' red ticket', () => {
    for (const code of REFUSAL_CODES) {
      const text = REFUSAL_TICKET[code]({ code: 'cash', priceM: 123.4, cashM: 1 })
      expect(text.length, code).toBeLessThanOrEqual(16)
    }
  })

  it('says whose a taken cell is, never a bare TAKEN on what is drawn as open grass', () => {
    const park = newFbPark(1)
    const pen = park.kind.indexOf(KIND.free)
    park.kind[pen] = KIND.pen
    expect(ticketOf({ code: 'occupied', cell: pen }, park)).toBe('PEN HERE')
    for (const k of Object.values(KIND).filter((k) => k !== KIND.free)) {
      expect(TAKEN_BY[k], `kind ${k}`).not.toBe('TAKEN')
      expect(TAKEN_BY[k].length).toBeLessThanOrEqual(16)
    }
  })

  // The coordinator's play on 80d13720: a part of the Ice Age staked apart from the others read OFF THE SITE
  // on open ground inside the site (R128 (1): the zone is one place).
  it('says a part of the Ice Age staked apart must stand beside a stake, and keeps OFF THE SITE for the map\'s edge', () => {
    const park = { ...newFbPark(1), plots: [{ id: 99, part: 0, corner: 0, side: 3, day: 1 }] }
    expect(ticketOf({ code: 'off-site' }, park, true)).toBe(APART_TICKET)
    expect(APART_TICKET.length).toBeLessThanOrEqual(16)
    expect(ticketOf({ code: 'off-site' }, park, false)).toBe('OFF THE SITE')
    expect(ticketOf({ code: 'off-site' }, newFbPark(1), true)).toBe('OFF THE SITE')
  })

  it("names the scene an animal would make when the advisor's need carries one", () => {
    const need = { kind: 'animal', species: 'velociraptor', scene: { tag: 'hunter', have: 2, need: 3 } } as const
    expect(NEED_LINE.animal(need, () => '')).toContain('by the hunters makes three of a kind to be seen at once: a viewing tower can go up there')
    expect(NEED_LINE.animal({ kind: 'animal', species: 'velociraptor' }, () => '')).toContain('pull them in')
  })
})

// R144 (the owner, 2026-12-19): scenes stay, and the player is never shown the word "scene". Every word table the
// first half draws from, every function in it called with the values the screen gives it.
describe('the words the first half shows', () => {
  it('never say "scene"', async () => {
    const tables = [await import('./fbWords.ts'), await import('../data/advisor.ts'), { SECTIONS: (await import('../data/frontBack.ts')).SECTIONS }]
    const park = newFbPark(1)
    const args: unknown[][] = [[], ['Bramble'], [{ code: 'cash', priceM: 1, cashM: 0 }, park], [3], [{ kind: 'animal', species: 'gallimimus', scene: { tag: 'hunter' } }, () => 'Bramble']]
    const said: string[] = []
    const walk = (v: unknown, depth: number): void => {
      if (depth > 4) return
      if (typeof v === 'string') said.push(v)
      else if (typeof v === 'function') for (const a of args) { try { walk((v as (...x: unknown[]) => unknown)(...a), depth + 1) } catch { /* a function this argument does not suit */ } }
      else if (v && typeof v === 'object') for (const x of Object.values(v)) walk(x, depth + 1)
    }
    for (const t of tables) walk(t, 0)
    expect(said.length).toBeGreaterThan(100)
    expect(said.filter((w) => /\bscenes?\b/i.test(w))).toEqual([])
  })
})

describe('the words lane’s list, as far as round eighteen took it', () => {
  it('tickets the lab’s lane in Seed as taken ground, not a lane, before the keepers’ round names lanes (item 12)', () => {
    const park = newFbPark(1)
    const lane = park.kind.indexOf(KIND.free)
    park.kind[lane] = KIND.lane
    expect(ticketOf({ code: 'occupied', cell: lane }, park)).toBe('TAKEN')
    expect(ticketOf({ code: 'occupied', cell: lane }, { ...park, round: 1 })).toBe('LANE HERE')
  })
  it('lets the investors’ letter say what a clear view is worth, not a word nothing has explained (item 3)', () => {
    expect(LETTER.investors.says.toLowerCase()).not.toContain('unspoilt')
    expect(LETTER.investors.says.toLowerCase()).toContain('clear view')
  })
})
