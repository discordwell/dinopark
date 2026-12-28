import { describe, expect, it } from 'vitest'
import { ROUNDS } from '../data/frontBack.ts'
import { LACKS, NEED_KINDS, REFUSAL_CODES } from '../frontback/view.ts'
import { newFbPark } from '../frontback/park.ts'
import { LACK_FIRST, LETTER, NEED_LINE, ticketOf } from './fbWords.ts'

describe('the words table (R118 (1))', () => {
  it('has a line for every need and every lack, a letter for every party', () => {
    for (const kind of NEED_KINDS) expect(NEED_LINE[kind], kind).toBeTypeOf('function')
    for (const lack of LACKS) expect(LACK_FIRST[lack]('Bramble'), lack).toContain('Bramble')
    for (const r of ROUNDS) expect(LETTER[r.partyId], r.partyId).toBeTruthy()
  })

  // 2026-12-28: the line at the pointer has the reason, and what is in the way is red; the ticket is a red cross, and has words only for money.
  it('writes on the red ticket the sum that is missing, and nothing else', () => {
    for (const code of REFUSAL_CODES.filter((c) => c !== 'cash')) expect(ticketOf({ code } as Parameters<typeof ticketOf>[0]), code).toBe('')
    expect(ticketOf({ code: 'cash', priceM: 123.4, cashM: 1 })).toBe('NEED $123.4M')
  })

  it("names the scene an animal would make when the advisor's need carries one", () => {
    const need = { kind: 'animal', species: 'velociraptor', scene: { tag: 'hunter', have: 2, need: 3 } } as const
    expect(NEED_LINE.animal(need, () => '')).toContain('by the predators makes three, for a viewing tower')
    expect(NEED_LINE.animal({ kind: 'animal', species: 'velociraptor' }, () => '')).toContain('would bring more guests')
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
  it('lets the investors’ letter say what a clear view is worth, not a word nothing has explained (item 3)', () => {
    expect(LETTER.investors.says.toLowerCase()).not.toContain('unspoilt')
    expect(LETTER.investors.says.toLowerCase()).toContain('staff areas in view')
  })
})
