/**
 * The handbook tells no number of its own. Each is taken from the table the rules read (handbook.ts), so none is wrong after the next change of balance; what is said in words ("half as many",
 * "twice as fast") and not worked out is held against its table here. And the first part, which everybody finds, knows nothing of the second.
 */
import { readFileSync } from 'node:fs'
import { parseAst } from 'vite'
import { describe, expect, it } from 'vitest'
import { BIG_ONE, RATING } from '../data/areas.ts'
import { MONTH_TICKS, TOLD, UNREST } from '../data/breaks.ts'
import { ZOO_ENDS_AT } from '../data/running.ts'
import { STORM } from '../data/storm.ts'
import { LAB } from '../data/breeding.ts'
import { COASTER_ANSWERS, COASTER_CLEAR } from '../data/coaster.ts'
import { WILD } from '../data/control.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { TRAIT_DOES, eggsMay, statsOf } from '../data/genes.ts'
import { LINE_DRAW } from '../data/gondola.ts'
import { lineUpkeepM } from '../frontback/rides.ts'
import { HATCHERY } from '../data/hatchery.ts'
import { PREY } from '../data/island.ts'
import { GLASS_ANSWERS } from '../data/tunnel.ts'
import { fills } from '../areas/orders.ts'
import { herdNight } from '../areas/range.ts'
import { fareShare } from '../frontback/line.ts'
import { HANDBOOK } from './handbook.ts'
import { CLOSING_STAGE } from './handbookClosing.ts'
import { FOUND_STAGE } from './handbookFound.ts'
import { ISLAND_STAGE } from './handbookIsland.ts'
import { NIGHT_STAGE } from './handbookNight.ts'
import { ANIMALS, bound, type Article } from './handbookSays.ts'

/** The handbook as it is at each of its stages, in their order, and the file whose text comes with each. */
const STAGES = [['the first day', []], ['the notice', [CLOSING_STAGE]], ['the island found', [CLOSING_STAGE, FOUND_STAGE]], ['the island', [CLOSING_STAGE, FOUND_STAGE, ISLAND_STAGE]], ['the night', [CLOSING_STAGE, FOUND_STAGE, ISLAND_STAGE, NIGHT_STAGE]]] as const
const FILES = ['handbook.ts', 'handbookClosing.ts', 'handbookFound.ts', 'handbookIsland.ts', 'handbookNight.ts'] as const
const at = (n: number): readonly Article[] => bound(HANDBOOK, STAGES[n]![1]).flatMap((p) => p.articles)
const all = at(STAGES.length - 1), textOf = (id: string): string => all.find((a) => a.id === id)!.text

type Node = { readonly type: string } & Readonly<Record<string, unknown>>
const isNode = (n: unknown): n is Node => typeof n === 'object' && n !== null && typeof (n as { type?: unknown }).type === 'string'
/** Every piece of the text that is written down in the code and not worked out: what stands in `article(...)` and `lines(...)`, a gap for each number that is put in. */
function written(file: string): string[] {
  const out: string[] = []
  const see = (n: unknown, inside: boolean): void => {
    if (Array.isArray(n)) { for (const x of n) see(x, inside); return }
    if (!isNode(n)) return
    const now = inside || (n.type === 'CallExpression' && ['article', 'lines'].includes((n.callee as { name?: string }).name ?? ''))
    if (now && n.type === 'Literal' && typeof n.value === 'string') out.push(n.value)
    else if (now && n.type === 'TemplateLiteral') out.push((n.quasis as readonly { readonly value: { readonly cooked: string } }[]).map((q) => q.value.cooked).join('{}'))
    // What picks a number out of its table is no text: `ANSWERS['velociraptor']`, `heldRow('gallimimus')`.
    for (const [k, v] of Object.entries(n)) if (k !== 'type') see(v, now && !(n.type === 'MemberExpression'))
  }
  see(parseAst(readFileSync(new URL(file, import.meta.url), 'utf8'), { lang: 'ts' }).body, false)
  return out
}

/** Digits that are no number of the game's: a measure, the two of a chance, or how plots are counted into steps (squares/ways.ts `steps`: one for every two that lie between). */
const PLAIN = [/of 100 guests/, /for every 10 (m|km\/h)\b/g, /^1 egg in 4 for each of two traits makes 1 in 16 for both\.$/, /\b1 egg in \{\}/, /^1 for every \{\} plots$/, /^Up to 1 plot away$/, /^2 or 3 plots away$/, /^4 or 5 plots away$/]

describe('the handbook takes its numbers from the tables', () => {
  it.each(FILES)('%s: no digit is written down in it', (file) => {
    const pieces = written(file)
    expect(pieces.length).toBeGreaterThan(file === 'handbookClosing.ts' || file === 'handbookFound.ts' ? 5 : 20)
    expect(pieces.map((p) => PLAIN.reduce((s, plain) => s.replace(plain, ''), p)).filter((p) => /[\d½]/.test(p))).toEqual([])
  })

  it('and a number put into it changes its text', () => {
    // The tables are read as the page is made: what stands there is what stands in the text.
    expect(textOf('why-guests-come')).toContain(`| Tyrannosaurus | ${FB_SPECIES.tyrannosaurus.crowd} |`)
    // The one that no zoo sells is named as that, and nobody else (2027-01-01).
    const never = ANIMALS.filter((s) => FB_SPECIES[s].round >= ZOO_ENDS_AT)
    expect(never).toEqual(['tyrannosaurus'])
    expect(textOf('why-guests-come')).toContain('In the zoo you can never buy a tyrannosaurus.')
    expect(textOf('safety-of-a-zone')).toContain(`A zone starts at ${RATING.base}.`)
    expect(textOf('when-it-comes')).toContain(`from the ${BIG_ONE.from}th month`)
  })

  /** What is said in words and not worked out, and whether it is so. */
  const weak = statsOf('triceratops', { size: ['big', null] }, false), full = statsOf('triceratops', { size: ['big', 'big'] }, false)
  const order = { whom: 'any', wants: [['marking', 'stripes']] } as const
  const SO: readonly (readonly [says: string, is: boolean])[] = [
    ['Half what the ride is worth', fareShare(0.5, 1) === LINE_DRAW.good && fareShare(0.51, 1) < LINE_DRAW.good],
    ['Twice what it is worth', fareShare(2, 1) === 0 && fareShare(1.99, 1) > 0],
    ['its cabins cost nothing to run', lineUpkeepM(20, true) === lineUpkeepM(4, true)],
    ['Half of the hungry predators starve', herdNight(null, { kind: 'velociraptor', n: 10 }, { feeds: 0, cover: 0, water: false, cells: 0 }).starved === 5],
    ['and half of the rest', Math.abs((weak.food - 1) / (full.food - 1) - 0.5) < 1e-9],
    ['and half of the babies get it', eggsMay({ marking: ['stripes', null] }, {}, 'marking').filter((p) => p.includes('stripes')).length === 2],
    ['half a month before', STORM.told === 0.5],
    ['Weak traits pay half', fills(order, { species: 'triceratops', genes: { marking: ['stripes', null] } }) === 0.5 && fills(order, { species: 'triceratops', genes: { marking: ['stripes', 'stripes'] } }) === 1],
  ]
  /** Two and three that are no number of a table; nor is "Third" at the head of a row. */
  const PLAINLY = ['the third from the', ', the third {}', 'half of the guests', 'The smallest of three numbers counts', 'the last two named animals of its kind', 'Two towers cannot count the same', 'Two animals of a kind lay eggs', 'for each of two traits', 'has its two colors']
  const WORDS = /\b(half|halves|quarters?|thirds?|twice|double|two|three|four|five|six|seven|eight|nine|ten|dozen)\b/gi
  it.each(FILES)('%s: what it says in words is so', (file) => {
    const left = written(file).map((p) => [...SO.map(([s]) => s), ...PLAINLY].reduce((s, says) => s.replaceAll(says, ''), p.replace(/^Third$/, ''))).filter((p) => p.search(WORDS) >= 0)
    expect(left).toEqual([])
    expect(SO.filter(([, is]) => !is).map(([says]) => says)).toEqual([])
    expect(SO.map(([says]) => says).filter((says) => !FILES.some((f) => written(f).some((p) => p.includes(says))))).toEqual([])
  })

  it('what it says of several at once is so of each', () => {
    const { reach } = FB_SPECIES.gallimimus, shots = (s: keyof typeof WILD): string => `${WILD[s].darts} ${WILD[s].rounds}`
    expect((['stegosaurus', 'triceratops', 'diplodocus'] as const).map((s) => FB_SPECIES[s].reach)).toEqual([reach, reach, reach])
    expect(FB_SPECIES.dilophosaurus.reach).toBe(FB_SPECIES.velociraptor.reach)
    expect([shots('dilophosaurus'), shots('triceratops')]).toEqual([shots('velociraptor'), shots('stegosaurus')])
    expect(UNREST.temper.triceratops).toBe(UNREST.temper.gallimimus)
    expect([PREY.stegosaurus.weight, PREY.stegosaurus.draw]).toEqual([PREY.triceratops.weight, PREY.triceratops.draw])
    // "A month": of what is told after a clean escape, a new pair's wait, what the laboratory adds.
    expect([TOLD.clean.months, HATCHERY.seasonDays - HATCHERY.soonDays, LAB.writeDays, MONTH_TICKS > 0]).toEqual([1, 1, 1, true])
    // Triceratops and stegosaurus never reach as high as a track over their pen; most that react to a coaster are disturbed by it, and everybody by a tunnel (running/unrest.ts STIRRED).
    expect(Math.max(COASTER_ANSWERS.triceratops.to, COASTER_ANSWERS.stegosaurus.to)).toBeLessThan(COASTER_CLEAR.pen)
    expect(Object.values(COASTER_ANSWERS).filter((a) => a.stirs >= 0.4).length).toBeGreaterThan(Object.keys(COASTER_ANSWERS).length / 2)
    expect(Object.values(GLASS_ANSWERS).every((a) => a.stirs >= 0.4)).toBe(true)
    expect(TRAIT_DOES.temper.gentle.out).toBeLessThan(0)
  })
})

describe('the handbook as it is read', () => {
  it('has a way from every link to its article, and no two of one name', () => {
    const ids = all.map((a) => a.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (let n = 0; n < STAGES.length; n++) {
      // At no stage does one lead to an article that is not there yet: it would say that there is one.
      const of = at(n), own = new Set(of.map((a) => a.id)), links = of.flatMap((a) => [...a.text.matchAll(/\]\(#([^)]*)\)/g)].map((m) => m[1]!))
      expect(links.filter((to) => !own.has(to)), STAGES[n]![0]).toEqual([])
    }
    for (const a of all) expect(a.id).toBe(a.title.toLowerCase().replace(/[^a-z0-9 ]/g, '').replaceAll(' ', '-'))
  })

  it('has tables whose rows are as long as their heads, and no empty number', () => {
    for (const a of all) {
      for (const block of a.text.split('\n\n').filter((b) => b.startsWith('|'))) expect(new Set(block.split('\n').map((r) => r.split('|').length)).size, a.title).toBe(1)
      expect(a.text, a.title).not.toMatch(/undefined|NaN|Infinity|\[object|\d\.\d{4}/)
    }
  })

  it('tells of nothing that cannot be had', () => {
    // Nobody can build a moat; two kinds are colossal, and a tower needs three.
    for (const a of all) expect(`${a.title} ${a.text}`, a.title).not.toMatch(/\bmoat|\bcolossal|memorial/i)
  })

  it('has each article where it belongs, and every line that comes later at the end of one that is there', () => {
    expect(STAGES.map((_, n) => bound(HANDBOOK, STAGES[n]![1]).map((p) => `${p.title} ${p.articles.length}`).join(', '))).toEqual(
      ['The zoo 8, Animals 4', 'The zoo 9, Animals 4', 'The zoo 9, Animals 4', 'The zoo 9, Animals 7, The island 7', 'The zoo 9, Animals 7, The island 7, The night 7'])
    // What was there stands as it stood, and what comes is under it.
    for (let n = 1; n < STAGES.length; n++) for (const a of at(n - 1)) expect(at(n).find((b) => b.id === a.id)!.text.startsWith(a.text), a.id).toBe(true)
    for (let n = 1; n < STAGES.length; n++) { const here = new Set(at(n).map((a) => a.id)); expect(Object.keys(STAGES[n]![1].at(-1)!.more).filter((id) => !here.has(id))).toEqual([]) }
  })
})
