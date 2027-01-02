/** 2026-12-29: on the page of his design two of three clicks missed, for what he chose first had pushed the rest down; it said no first step before the second trait; and an egg he had paid $2M for did not count. */
import { describe, expect, it } from 'vitest'
import { hadBy, nextStep } from '../../core/areas/goal.ts'
import { areaOf, withArea, type Isle, type Want } from '../../core/areas/state.ts'
import { COPIES, DRAWN, copiesOf, type Copy, type Genes } from '../../core/data/genes.ts'
import { pairOn, stepped } from '../../core/testing/nursery.ts'
import { clicked, tinned, wantHtml } from './breedUi.ts'
import { leading, recipe } from './howTo.ts'

const want = (genes: Genes): Want => ({ species: 'triceratops', name: 'Domino', genes })
/** Every one thing he could draw first: each copy fully, and a color on either end. */
const FIRST: readonly Genes[] = [...DRAWN.filter((t) => t !== 'coat').flatMap((t) => (COPIES[t] as readonly Copy[]).map((c) => clicked({}, t, c))), ...COPIES.coat.flatMap((c) => [tinned({}, 0, c as string), tinned({}, 1, c as string)])]
const herd = pairOn('triceratops', { marking: ['spots', 'spots'], size: ['big', 'big'] }, { marking: ['spots', null], coat: ['slate', null] })
const page = (isle: Isle, d: Want): string => wantHtml(d, DRAWN, () => null, false, Object.keys(d.genes).length ? nextStep(isle, d) : null, ['triceratops'], null, () => true, { hall: true, cashM: 100, buyM: 21, egg: true }, hadBy(isle, d))
/** The page without what may change in place: the words in the rooms kept for them, the dots on a button, what is on, the foot. */
const rooms = (html: string): string => html.slice(0, html.indexOf('<div class="next"')).replace(/<div class="(under[^"]*)">.*?<\/div>/g, '<$1>').replace(/<span class="dots".*?<\/span>/g, '').replace(/ style="visibility:hidden"/g, '').replace(/class="([^"]*)"/g, (_, c: string) => `class="${c.replace(/\bon\b/, '').trim()}"`).replace(/<div class="figs">.*?<\/div><\/div>/, '').replace(/value="[^"]*"/, '')

describe('the page of his design', () => {
  it('keeps every button where it is, whatever he chooses', () => {
    const bare = rooms(page(herd, want({})))
    expect(bare).toContain('<under two>')
    for (const g of FIRST) expect(rooms(page(herd, want(g))), JSON.stringify(g)).toBe(bare)
    // Two copies of one thing have a name each in the one line there is.
    expect(rooms(page(herd, want({ marking: ['spots', 'stripes'], size: ['big', 'small'] })))).toBe(bare)
  })
  it('has a first step from the first thing he chooses on', () => {
    for (const g of FIRST) { const lead = leading(); expect(recipe(nextStep(herd, want(g)), 'triceratops', true, hadBy(herd, want(g)), lead.named).now, JSON.stringify(g)).not.toBe('') }
  })
  it('names for each thing he drew whom or what it comes from, once, and the pair to breed first of all', () => {
    const both = pairOn('triceratops', { marking: ['spots', null], size: ['big', null] }, { marking: ['spots', null], size: ['big', null], coat: ['slate', null] })
    const d = want({ size: ['big', 'big'], marking: ['spots', 'spots'], coat: ['slate', 'ochre'] }), { now, then } = recipe(nextStep(both, d), 'triceratops', true, hadBy(both, d), (o) => o.name), all = [now, ...then].join(' ')
    expect(now).toMatch(/^(First b|B)reed Ada with Bea \(/)
    for (const thing of ['big', 'violet', 'spots', 'yellow']) expect(all.split(thing).length - 1, `${thing} in: ${all}`).toBe(1)
    expect(all).toMatch(/Then the lab \([^)]*yellow\)\.$/)
  })
})

it('an egg he has had written in counts for his design before he has said which he keeps', () => {
  const isle = stepped(herd, 40), area = areaOf(isle, 'landing')!, c = area.brood!.clutches.find((x) => !x.settled)!
  const wrote = withArea(isle, { ...area, brood: { ...area.brood!, clutches: area.brood!.clutches.map((x) => (x === c ? { ...c, eggs: c.eggs.map((e, i) => (i === 1 ? { genes: { ...e.genes, coat: [null, 'ochre'] as const }, wrote: 'coat' as const } : e)) } : x)) } })
  const yellow = (i: Isle) => hadBy(i, want({ coat: [null, 'ochre'] })).find((h) => h.trait === 'coat')!
  expect(yellow(isle).who).toEqual([])
  expect(yellow(wrote).who.map((o) => o.at)).toEqual([{ kind: 'egg', area: 'landing', key: c.key }])
  expect(copiesOf(yellow(wrote).who[0]!.gives, 'coat')).toContain('ochre')
})
