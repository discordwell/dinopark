/**
 * Letters that remember him (R395). day-4 put the game away for good on the island's day 32, over "the cruise line ... wants 485 guests for $55M. The television people had wanted
 * 485 the week before, the airline 440, the investors 345": the same letter, four times.
 */
import { describe, expect, it } from 'vitest'
import { AGAIN, GREAT, LETTERS, LETTER_ONCE, PARTY, type AgainKey, type GreatKey } from '../data/areas.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { SPOT } from '../data/scenery.ts'
import { penEnds, xOf, yOf } from '../frontback/park.ts'
import { spotAt } from '../frontback/pieces.ts'
import { CAME_TO_SEE, DUSK_FILM, PARTY_ASKS, PARTY_COSTS, PARTY_ENDS, PARTY_FROM, PARTY_SHORT, PARTY_STATUE } from '../view/partyWords.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { areaAct, landIsle } from './acts.ts'
import { letterComes, lettersMet, recordComes } from './day.ts'
import { missingOf, partySees, seenSo, standing, statueFor, statueShort, wroteAs } from './parties.ts'
import { partyComes, partyNoon, wayTo } from './partyAsks.ts'
import { playIsle } from './play.ts'
import { createRng } from '../rng.ts'
import { MONTH_TICKS } from '../running/clock.ts'
import { goodLine } from '../running/lineBuilders.ts'
import { actOn, startIsle, tickIsle, type IsleRun } from './run.ts'
import { ridePast, setBy } from './setBy.ts'
import { lent } from './site.ts'
import { letterNow, type Isle, type Party, type Said } from './state.ts'
import { landingZoo } from './zoo.ts'

/** An island of five months with a purse, on whose animals the letters are tried. */
let built: Isle | null = null
const isle5 = (): Isle => (built ??= { ...playIsle(3, landingZoo(3), 'sensible', 5).isle, cashM: 900, party: undefined as never })
const bare = (i: Isle): Isle => { const { party: _, ...rest } = i; return rest }

describe('letters that count guests', () => {
  /** The months, from 1, in which a letter that counts guests is opened, where each is met in the month it comes and so many more are here every month. */
  const opened = (aDay: number): { readonly day: number; readonly id: string }[] => {
    let isle: Isle = landIsle(3, landingZoo(3))
    const out: { day: number; id: string }[] = [{ day: 1, id: letterNow(isle)!.id }]
    for (let day = 1; day < 40; day++) {
      isle = { ...isle, guests: 9999 }
      if (letterNow(isle)) isle = lettersMet(isle, day * MONTH_TICKS - 500).isle
      isle = { ...isle, day, guests: aDay * day }
      isle = recordComes(letterComes(isle, day * MONTH_TICKS), day * MONTH_TICKS)
      if (letterNow(isle) && isle.letter.from === day) out.push({ day: day + 1, id: letterNow(isle)!.id })
    }
    return out
  }
  it('come at most once after the first months, and that is the Book of Records, when its number could be had', () => {
    for (const aDay of [10, 22, 40]) {
      const late = opened(aDay).filter((x) => x.day >= LETTER_ONCE.from), record = LETTERS.at(-1)!
      expect(late.map((x) => x.id)).toEqual(['record'])
      expect(aDay * (late[0]!.day - 1)).toBeGreaterThanOrEqual(record.ask * LETTER_ONCE.share)
    }
    // Who never has so many is never asked.
    expect(opened(5).filter((x) => x.day >= LETTER_ONCE.from)).toEqual([])
  })
  it('come one after the other in the first months, as they did', () => {
    expect(opened(22).filter((x) => x.day < LETTER_ONCE.from).map((x) => x.id)).toEqual(LETTERS.slice(0, 7).map((l) => l.id).slice(0, opened(22).filter((x) => x.day < LETTER_ONCE.from).length))
  })
})

describe('what is asked for instead', () => {
  const party = (isle: Isle, said: Said, sets: Party['sets'], who: number): Party => ({ kind: 'sets', nth: 0, on: isle.day + 1, by: isle.day + 5, paysM: 20, costM: 1, said, sets: sets!, who: [who] })
  it('is a thing he sets by an animal of his: it can be had as it is asked, moves nothing of his, and is paid as it stands', () => {
    const isle = bare(isle5()), who = isle.areas[0]!.site.pens.filter((p) => p.who !== undefined).slice(0, 3)
    expect(who.length).toBe(3)
    for (const key of Object.keys(AGAIN) as AgainKey[]) {
      let had = 0
      for (const pen of who) {
        const p = party(isle, `again:${key}`, { ...AGAIN[key], at: 'pen' }, pen.who!)
        if (seenSo(isle, p)) { had++; continue }
        const way = wayTo(isle, p, 1)
        if (!way) continue
        const out = areaAct(isle, way.act)
        if (!out.ok) throw new Error(out.refusal.code)
        expect(out.isle.areas.map((a) => a.site.pens.map((x) => x.corner))).toEqual(isle.areas.map((a) => a.site.pens.map((x) => x.corner)))
        expect(missingOf(isle, p)).toEqual({ what: 'sets', has: setBy(isle, standing(isle, pen.who!)!, p.sets!), n: AGAIN[key].n, who: pen.who })
        const met = partySees({ ...out.isle, party: p })
        expect(met.isle.party).toBeUndefined()
        expect(met.isle.cashM - out.isle.cashM).toBeCloseTo(20, 6)
        expect(met.isle.parties!.at(-1)).toMatchObject({ how: 'met', said: `again:${key}` })
        had++
      }
      expect(had, key).toBeGreaterThan(0)
    }
  })
  it('is a statue where people come off the plane, for the airline', () => {
    const isle = bare(isle5()), pen = isle.areas.flatMap((a) => a.site.pens).find((p) => p.who !== undefined)!, p = party(isle, 'great:airline', { piece: 'statue', n: 1, at: 'landing' }, pen.who!)
    const way = wayTo(isle, p, 1)!, out = areaAct(isle, way.act)
    expect(out.ok && seenSo(out.isle, p)).toBe(true)
    // One of somebody else is not it.
    const other = isle.areas.flatMap((a) => a.site.pens).find((x) => x.who !== undefined && x.who !== pen.who && x.name !== pen.name)!
    expect(out.ok && seenSo(out.isle, { ...p, who: [other.who!] })).toBe(false)
  })
  it('knows him: whoever had what he wanted writes again about the same animal, once, and the great houses once each', () => {
    let isle: Isle = { ...bare(isle5()), day: 8, letter: { ...isle5().letter, open: LETTERS.length, from: 0 }, parties: [] }
    const wrote: Party[] = []
    for (let day = 8; day < 44; day++) {
      isle = partyComes({ ...isle, day }).isle
      if (!isle.party) isle = partyNoon(isle).isle
      const p = isle.party
      if (!p) continue
      wrote.push(p)
      const { party: _, ...rest } = isle, said = wroteAs(p)
      isle = { ...rest, parties: [...(isle.parties ?? []), { kind: p.kind, day: day + 1, how: 'met', who: p.who, ...(p.friend ? { friend: p.friend } : {}), ...(said ? { said } : {}) }] }
    }
    // No letter comes twice, and none that counts guests.
    const texts = wrote.map((p) => `${PARTY_FROM(p)}: ${PARTY_ASKS({ ...p, by: 0 }, ['A', 'B'], 1)}`)
    expect(new Set(texts).size).toBe(texts.length)
    expect(texts.length).toBeGreaterThan(15)
    const sets = wrote.filter((p) => p.kind === 'sets'), names = (p: Party): string[] => p.who.map((w) => standing(isle, w)!.pen.name)
    expect(new Set(sets.map((p) => p.said)).size).toBe(sets.length)
    expect(sets.filter((p) => p.said!.startsWith('great:')).length).toBeGreaterThanOrEqual(2)
    const again = sets.filter((p) => p.said!.startsWith('again:'))
    expect(again.length).toBeGreaterThanOrEqual(3)
    for (const p of again) {
      // The same man, about the same animal.
      const first = wrote.find((q) => wroteAs(q) === p.said!.slice(6))!
      expect(PARTY_FROM(p)).toBe(PARTY_FROM(first))
      if (first.who.length) expect(p.who[0]).toBe(first.who[0])
    }
    for (const p of sets) for (const text of [PARTY_ASKS(p, names(p), 16), PARTY_SHORT(p, names(p), p.on, 16)]) expect(text, p.said).toContain(names(p)[0]!)
  }, 240_000)

  it('has an ask and a cost for each, in a sentence', () => {
    const isle = isle5(), says = (s: Said, sets: Party['sets']): void => {
      const p = { ...party(isle, s, sets, 1), ride: 'STEP ASIDE' }, costs = PARTY_COSTS(p, null), texts = [PARTY_ASKS(p, ['LAMPY'], 16), PARTY_SHORT(p, ['LAMPY'], 9, 16), ...(costs ? [costs] : [])]
      // What stands on a tile with its price is not priced again.
      expect(costs === '', s).toBe(sets!.piece !== 'ride')
      for (const t of texts) { expect(t.length, `${s}: ${t}`).toBeGreaterThan(10); expect(t.length, `${s}: ${t}`).toBeLessThan(80); expect(t).not.toMatch(/undefined|  |guests at once/) }
      expect(texts[0]).toContain('LAMPY')
    }
    for (const k of Object.keys(AGAIN) as AgainKey[]) says(`again:${k}`, { ...AGAIN[k], at: 'pen' })
    for (const k of Object.keys(GREAT) as GreatKey[]) says(`great:${k}`, GREAT[k])
    expect(CAME_TO_SEE('again:rail:1')).toEqual({ all: 41, small: 40 })
    expect(CAME_TO_SEE('rail:1')).toBeNull()
  })

  // day-3b, 2026-12-27 (D328): what is only seen later was spoken of too early, with the clock standing still.
  it('shows the film once the month it was made in is over, and nothing of another month', () => {
    const on = (day: number, said: Said, how: 'met' | 'missed' = 'met') => ({ kind: 'sets' as const, day, how, who: [7], said })
    expect(DUSK_FILM([on(8, 'great:television'), on(9, 'great:airline')], 9, () => 'WREN')).toEqual([])
    expect(DUSK_FILM([on(9, 'great:television', 'missed')], 9, () => 'WREN')).toEqual([])
    expect(DUSK_FILM([on(9, 'great:airline'), on(9, 'great:television')], 9, () => 'WREN')).toEqual([{ who: 7, text: 'WREN is on TV: click to watch.' }])
  })
})

// day-5, D216: "Refused the photographer: I uproot nobody for a calendar."
it('takes a statue of the one beside the other, for half, where he moves neither of two that are to be seen together', () => {
  const isle = bare(isle5())
  let tried = 0
  for (const area of isle.areas) for (const a of area.site.pens) for (const b of area.site.pens) {
    if (tried >= 6 || a.id >= b.id || a.who === undefined || b.who === undefined || a.species === b.species) continue
    const p: Party = { kind: 'sees', nth: 0, on: 6, by: 9, paysM: 13, costM: 2, how: 'rail', who: [a.who, b.who] }
    if (seenSo(isle, p) || statueFor(isle, p)) continue
    // A statue of the second by the pen of the first, tried wherever there is room for one by its fence.
    const at = standing(isle, a.who)!, act = wayTo(isle, { who: [a.who], sets: { piece: 'statue', n: 1, at: 'pen' } }, 1)?.act
    if (act?.do !== 'site' || act.action.type !== 'decor') continue
    const { put } = act.action
    for (let spot = 0; spot < 120 * 80; spot += 1) {
      const out = areaAct(isle, { do: 'site', area: at.area.id, action: { type: 'decor', put: [{ ...put[0]!, spot, of: b.id }], take: [] } })
      if (!out.ok || !statueFor(out.isle, p)) continue
      tried++
      expect(seenSo(out.isle, p)).toBe(false)
      const met = partySees({ ...out.isle, party: p })
      expect(met.isle.cashM - out.isle.cashM).toBeCloseTo(13 * PARTY.statue, 6)
      break
    }
  }
  expect(tried).toBeGreaterThan(0)
}, 240_000)

/**
 * day-7 (D359, D370): the photographer wanted Bramble and Hazel; a golden Hazel stood at the corner of Bramble's garden from the third day on, on the line between the last square that
 * counted and the next. "His card says nothing about whether it does", and he "has gone home without it. Never told why not."
 */
it('a statue at the corner of the garden of the one counts for the other, and where one does not its row says how far off it is', () => {
  const isle = bare(isle5())
  let does = 0, not = 0
  for (const area of isle.areas) for (const a of area.site.pens) {
    const b = isle.areas.flatMap((x) => x.site.pens).find((x) => x !== a && x.who !== undefined && x.species !== a.species), front = penEnds(a).front
    if (!b || a.who === undefined || front < 0) continue
    const p: Party = { kind: 'sees', nth: 0, on: 6, by: 9, paysM: 13, costM: 2, how: 'rail', who: [a.who, b.who!] }
    if (seenSo(isle, p) || statueFor(isle, p) || statueShort(isle, p)) continue
    // By squares from the middle of the platform to the middle of the statue: his stood 2.5 to the side of it and 1.5 along the fence.
    for (const [dx, dy] of [[2.5, -1.5], [-2.5, -1.5], [2.5, 1.5], [6, 0], [0, 6], [-6, 3]] as const) {
      const spot = spotAt(Math.round((xOf(front) + 0.5 + dx) * (M / SPOT.metres)) - 1, Math.round((yOf(front) + 0.5 + dy) * (M / SPOT.metres)) - 1), { species, name, genes } = b
      const out = areaAct(isle, { do: 'site', area: area.id, action: { type: 'decor', take: [], put: [{ kind: 'statue', spot, turn: 'south', look: 0, ink: 0, model: { species, name, ...(genes ? { genes } : {}) } }] } })
      if (!out.ok) continue
      const near = Math.abs(dx) < 3 && Math.abs(dy) < 3, short = statueShort(out.isle, p)
      expect(statueFor(out.isle, p), `${dx} ${dy}`).toBe(near)
      if (near) { does++; expect(short).toBeNull(); expect(partySees({ ...out.isle, party: p }).isle.cashM - out.isle.cashM).toBeCloseTo(13 * PARTY.statue, 6); continue }
      not++
      expect(short).toMatchObject({ of: b.who, by: a.who, most: 3 })
      const text = PARTY_STATUE(short!, (who) => (who === a.who ? 'BRAMBLE' : 'HAZEL'))
      expect(text).toBe(`HAZEL’s statue is ${Math.max(Math.abs(dx), Math.abs(dy))} squares from BRAMBLE’s guest side: 3 at most`)
      expect(PARTY_ENDS.missed('A photographer', text)).toBe(`A photographer: goal missed. ${text}.`)
    }
  }
  expect(does).toBeGreaterThan(2)
  expect(not).toBeGreaterThan(2)
}, 60_000)

/** day-6 (D349): "The cruise line's 53M 'by the night of day 16': not seen arriving." It had come four days before, as the gondola opened. */
it('the cruise line pays once, in the moment a ride of his that goes past the animal is open, and nothing at the end of the month it would have waited for', () => {
  const start = bare(isle5()), area = start.areas[0]!
  // A gondola past somebody, open as it is hung.
  const opens = { do: 'site', area: area.id, action: goodLine(lent(area, start.day), createRng(3).fork('cruise:0'), 200, 0)! } as const, would = areaAct(start, opens)
  if (!would.ok) throw new Error(would.refusal.code)
  const line = would.isle.areas[0]!.site.lines!.at(-1)!, past = would.isle.areas[0]!.site.pens.find((p) => p.who !== undefined && ridePast(would.isle.areas[0]!, p.id, start.day))!
  const party: Party = { kind: 'sets', nth: 2, on: start.day + 1, by: start.day + 3, paysM: 53, costM: 1, said: 'great:cruise', sets: { piece: 'ride', n: 1, at: 'pen' }, who: [past.who!], ride: line.name, way: 'set' }
  const paidIn = (r: IsleRun): number => r.events.reduce((n, e) => n + (e.kind === 'party' && e.how === 'met' ? e.party.paysM : 0), 0)
  const r = startIsle({ ...start, party }), before = r.isle.cashM
  expect(actOn(r, opens).ok).toBe(true)
  // Somebody on the island may have wished for just such a ride, and pays for it in the same moment.
  const wishedM = r.events.reduce((n, e) => n + (e.kind === 'wish' ? e.paidM : 0), 0)
  expect(r.isle.cashM - before - wishedM).toBeCloseTo(53 - would.priceM, 6)
  expect(r.isle.party).toBeUndefined()
  for (let i = 0; i < 4 * MONTH_TICKS; i++) tickIsle(r)
  expect(paidIn(r)).toBe(53)
  // And one for whom nothing was built has paid nothing when his month is over.
  const none = startIsle({ ...start, party })
  for (let i = 0; i < 4 * MONTH_TICKS; i++) tickIsle(none)
  expect(paidIn(none)).toBe(0)
  expect(none.isle.parties!.at(-1)).toMatchObject({ how: 'missed', said: 'great:cruise', day: party.by })
}, 60_000)

it('is kept with the island, letter and answers', () => {
  const isle = isle5(), who = isle.areas[0]!.site.pens.find((p) => p.who !== undefined)!.who!
  const now: Isle = { ...bare(isle), letter: { ...isle.letter, open: LETTERS.length - 1, waits: true }, party: { kind: 'sets', nth: 2, on: 9, by: 13, paysM: 38, costM: 1, said: 'great:cruise', sets: { piece: 'ride', n: 1, at: 'pen' }, who: [who], ride: 'STEP ASIDE', way: 'set' }, parties: [{ kind: 'sees', day: 7, how: 'met', who: [who], said: 'loop:1' }, { kind: 'sets', day: 8, how: 'met', who: [who], said: 'again:loop:1' }] }
  const back = openIsle(encodeIsle({ run: startIsle(now) }, 0))!.run.isle
  expect([back.party, back.parties, back.letter]).toEqual([now.party, now.parties, now.letter])
  expect(letterNow(back)).toBeNull()
})
