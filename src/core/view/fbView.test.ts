import { describe, expect, it } from 'vitest'
import { FB_SPECIES, SECTIONS } from '../data/frontBack.ts'
import { act } from '../frontback/actions.ts'
import { H, KIND, W, newFbPark, penEnds, squareCells } from '../frontback/park.ts'
import { morningAfter } from '../frontback/morning.ts'
import { readPark } from '../frontback/rules.ts'
import { LETTER, MEND_PATH } from './fbWords.ts'
import { placing } from '../frontback/view.ts'
import { parkAtRound, playGame } from '../frontback/play.ts'
import { FB_IDLE, fbFrame, fitsOf, ownerMoment, shownPalette } from './fbView.ts'

describe("the owner's three lines (R118 (5))", () => {
  it('the cloning line belongs to the first look at the animals, before the first pen', () => {
    expect(ownerMoment(newFbPark(4))).toBe('clone')
  })

  it('"Personally I recommend..." comes with the first hunters on sale, and not before', () => {
    const park = newFbPark(4)
    expect(ownerMoment({ ...park, round: 1, pens: [] })).toBeNull()
    const huntersRound = Math.min(...Object.values(FB_SPECIES).filter((s) => s.tags.includes('hunter')).map((s) => s.round))
    expect(ownerMoment({ ...park, round: huntersRound, cashM: 100 })).toBe('expect')
  })

  it('"Underwhelmed?" comes once a large predator stands', () => {
    const end = [1, 2, 3, 4, 5, 6].map((s) => playGame(s, 'optimiser').park).find((p) => p.pens.some((x) => FB_SPECIES[x.species].large))
    expect(end).toBeDefined()
    expect(ownerMoment(end!)).toBe('underwhelmed')
  })
})

describe('the ground a held part fits on', () => {
  it('is every cell of every square the part may be placed on, and no other', () => {
    const park = newFbPark(16)
    const part = { type: 'pen', species: 'triceratops', fence: 'wire' } as const
    const lit = new Set(fitsOf(park, { kind: 'part', part }, 'south'))
    const covered = new Set<number>()
    for (let corner = 0; corner < W * H; corner++) {
      if (act(park, placing(part, corner, 'south')).ok) for (const c of squareCells(corner, 4) ?? []) covered.add(c)
    }
    expect(covered.size).toBeGreaterThan(0)
    expect(lit).toEqual(covered)
  })
})

describe('the palette at the licence and the headline', () => {
  it("offers the Act's buildings when the Ministry's round opens, and lights the one the section read out wants", () => {
    const park = parkAtRound(16, 'follower', SECTIONS.s7.round)
    const tiles = shownPalette(park, { kind: 'section', section: 's7' })
    expect(tiles.map((t) => t.id)).toEqual(expect.arrayContaining(['building.control', 'building.station', 'building.shelter']))
    expect(tiles.filter((t) => t.hinted).map((t) => t.id)).toEqual(['building.station'])
  })

  it('offers a large predator behind the electric fence once s.9 is in force, and every other animal behind wire', () => {
    const park = parkAtRound(16, 'follower', SECTIONS.s9.round)
    const pens = shownPalette(park, { kind: 'open' }).flatMap((t) => (t.part.type === 'pen' ? [t.part] : []))
    expect(pens.some((p) => p.species === 'tyrannosaurus' && p.fence === 'electric')).toBe(true)
    for (const p of pens) expect(p.fence).toBe(FB_SPECIES[p.species].large ? 'electric' : 'wire')
  })
})

// R128 (3), round fifteen: the advisor names a broken pen's missing path as well as its keeper, and rings it.
describe('the morning after', () => {
  it('rings a broken pen no guest reaches, as the need the advisor names', () => {
    const cut = playGame(1, 'follower').park
    const m = morningAfter(cut, { ending: 'contain', broken: cut.pens.map((p) => p.id), fallen: [] })
    const pen = readPark(m).pens.find((p) => p.broken && p.seen)!.pen
    const kind = m.kind.slice()
    kind[penEnds(pen).front] = KIND.free
    const f = fbFrame({ ...m, kind, cashM: 200 }, FB_IDLE)
    expect(f.need).toEqual({ kind: 'path', pen: pen.id })
    expect(f.needPen).toBe(pen.id)
    expect(MEND_PATH(pen.name)).toContain('no guest reaches')
  })
})

// Stranger I (docs/play/first-half-i, 176 to 255): "A scene draws 25% more guests." and nothing said what a
// scene is; the round was missed. The letter that asks for one says what one is: three kinds, one family, side by side.
describe("the Tourist Board's letter", () => {
  it('says what a scene is, in the advisor’s own family names', () => {
    const says = LETTER.tourism.says.toLowerCase()
    expect(says).toMatch(/three kinds/)
    expect(['hunter', 'grazer', 'giant'].every((w) => says.includes(w))).toBe(true)
    expect(says).toContain('scene')
  })
})
