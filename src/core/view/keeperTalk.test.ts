/** R417. day-7, 2026-12-27, on the keepers: "Stardew: there a friendship grows. Here I do not know yet whether the keepers will ever say a second thing." */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ROSTER } from '../data/risk.ts'
import { W, cellOf, penEnds, type FbPark, type FbPen } from '../frontback/park.ts'
import { spotAt } from '../frontback/pieces.ts'
import { keepZoo, openZoo } from '../keep/zooKeep.ts'
import { carriedOver, hears, isUsual, type Heard } from '../running/keeperTalk.ts'
import { HURRIED, playRunning } from '../running/play.ts'
import { cashOf } from '../running/state.ts'
import { enter, runs, tickRun } from '../running/step.ts'
import { plateOf, saysToday, visitNow, visitOn, zooTalk, type Stands, type Talk } from './keeperTalk.ts'
import { carerTakes, looselyOf } from './carerWords.ts'
import { SPOILERS } from './spoilers.ts'
import { AFTER, ANSWERS, THREADS, VISIT, afterId, type Deed } from './talkWords.ts'

const [OKAFOR, REYES, DANA, MARSH, ABARA, LINDQVIST] = [0, 1, 2, 3, 4, 5] as const
const pen = (id: number, name: string): FbPen => ({ id, name, species: 'stegosaurus', corner: 10 * id, turn: 'south', fence: 'wire' }) as unknown as FbPen
/** What the player did for it, with the words it needs, so many nights ago. */
const did = (of: Partial<Record<Deed, string>>, nights = 9): Stands['did'] => Object.fromEntries(Object.entries(of).map(([k, w]) => [k, { w, nights }]))
const stands = (id: number, name: string, of: Partial<Record<Deed, string>> = {}, nights = 9, ago = 9): Stands => ({ on: 'zoo', pen: pen(id, name), nights, about: [{ what: 'none', when: '' }], did: did(of, ago) })
const MOSS = { on: 'zoo', pen: 1 }

/** He goes to one each day in the afternoon, and hears him out; what was said, day by day, and what of it is kept for good. */
function goes(who: number, days: number, of: (day: number) => readonly Stands[], more: Partial<Talk> = {}, heard: readonly Heard[] = [], at: typeof MOSS | null = MOSS): { readonly said: readonly (string | null)[]; readonly heard: readonly Heard[] } {
  const said: (string | null)[] = []
  for (let day = 1; day <= days; day++) {
    const t: Talk = { heard, day, hour: 15, of: (w) => (w === who ? of(day) : []), ...more }, says = saysToday(t, who, at)
    said.push(says?.text ?? null)
    if (says?.told) heard = hears(heard, says.told, day)!
  }
  return { said, heard: heard.filter((h) => !isUsual(h.line)) }
}

describe('a second thing, and a third', () => {
  it('is another each day he goes to him, first of the animal and then his thread in its order, and none twice', () => {
    ROSTER.forEach((_, who) => {
      const { said, heard } = goes(who, 10, () => [stands(1, 'Moss')]), own = THREADS[who]!
      expect(heard.map((h) => h.line)).toEqual(['none', ...own.map((l) => l.id)].slice(0, 10))
      expect(new Set(said.slice(0, own.length + 1)).size).toBe(own.length + 1)
    })
  })
  it('is one a day: gone to again he says the same, and it is kept once', () => {
    const t: Talk = { heard: [{ who: REYES, line: 'none', day: 1 }], day: 2, hour: 9, of: () => [stands(1, 'Moss')] }, first = saysToday(t, REYES, MOSS)!
    const after = { ...t, heard: hears(t.heard, first.told!, 2)! }
    for (const at of [MOSS, null]) expect(saysToday(after, REYES, at)).toEqual({ ...first, told: null })
    expect(hears(after.heard, { who: REYES, line: '5', ...MOSS }, 2)).toBeNull()
    expect(hears(after.heard, first.told!, 3)).toBeNull()
  })
  it('answers what the player did once, turn about with his thread', () => {
    const { heard } = goes(OKAFOR, 8, () => [stands(1, 'Moss', { dress: '', walk: '', plate: 'She saw the other side, and walked home.' })])
    expect(heard.map((h) => h.line)).toEqual(['none', 'plate', '1', 'dress', '2', 'walk', '3', '4'])
    // day-7's own case.
    expect(goes(OKAFOR, 2, () => [stands(1, 'Bramble', { plate: 'She saw the other side, and walked home.' })]).said[1])
      .toBe('“She saw the other side, and walked home.” I read that out in the kitchen. Nobody said anything, and then Marsh asked for the salt.')
  })
  it('of an animal is said on that one\'s card and on no other of his', () => {
    const both = [stands(1, 'Moss', { dress: '' }), stands(2, 'Juniper')], heard: readonly Heard[] = [{ who: ABARA, line: 'none', day: 1 }], t: Talk = { heard, day: 2, hour: 9, of: () => both }
    expect(saysToday(t, ABARA, MOSS)!.told).toMatchObject({ line: 'dress', pen: 1 })
    const after = { ...t, heard: hears(heard, saysToday(t, ABARA, MOSS)!.told!, 2)! }
    expect(saysToday(after, ABARA, { on: 'zoo', pen: 2 })!.text).toBe('Juniper knows my step by now. It looks up before I am there.')
    expect(saysToday(after, ABARA, null)!.text).toBe(saysToday(t, ABARA, MOSS)!.text)
  })
  // day-7, 2026-12-27 (D391), on the card of Puddle, a tyrannosaur: "I am not afraid of HAZEL. I am a little afraid of HAZEL."
  it('of himself names the one he stands at if it hunts, and nobody at one that eats grass', () => {
    const hunter = { ...stands(1, 'Puddle', {}, 0), pen: { ...pen(1, 'Puddle'), species: 'tyrannosaurus' as const } }, his = [hunter, stands(2, 'Pippin', {}, 0), { ...hunter, pen: { ...hunter.pen, id: 3, name: 'Hazel' } }]
    const at = (id: number): string => {
      const t: Talk = { heard: [], day: 1, hour: 9, of: () => his }, first = saysToday(t, LINDQVIST, { on: 'zoo', pen: id === 2 ? 3 : 2 })!
      return saysToday({ ...t, heard: hears(t.heard, first.told!, 1)! }, LINDQVIST, { on: 'zoo', pen: id })!.text
    }
    expect([at(1), at(2), at(3)]).toEqual(['I am not afraid of Puddle. I am a little afraid of Puddle.', 'I wanted to be a vet. I faint when I see a needle.', 'I am not afraid of Hazel. I am a little afraid of Hazel.'])
  })
  it('of a plate is said at the rail it is by, and where it names somebody, at that one', () => {
    // Two rails three squares apart, and a plate of his nearer to the first.
    const rails = [{ ...pen(1, 'Moss'), corner: cellOf(4, 4) }, { ...pen(2, 'Juniper'), corner: cellOf(8, 4) }], { front } = penEnds(rails[0]!), at = spotAt((front % W) * 4 + 4, Math.floor(front / W) * 4)
    const by = (plate: string): readonly boolean[] => { const decor = [{ id: 9, kind: 'bench', spot: at, turn: 'south', look: 0, ink: 0, day: 0, plate }] as unknown as NonNullable<FbPark['decor']>; return rails.map((p) => plateOf({ pens: rails, decor }, p) !== undefined) }
    expect([by('She saw the other side.'), by('For Juniper, who waited.'), by('Moss was here')]).toEqual([[true, false], [false, true], [true, false]])
  })
  // A player on 221, 2026-12-27, who gave keepers to seven in one sitting "for no reason but to hear them": "After a while Reyes and Marsh began to say the same thing about different animals."
  it('is never the same of two animals on one day, whether he was given them a minute ago or long since', () => {
    for (const who of ROSTER.keys()) for (const nights of [0, 1, 2, 9]) {
      const names = ['Marrow', 'Olive', 'Wren', 'Tiger'], his = names.map((n, i) => stands(i + 1, n, {}, nights))
      let heard: readonly Heard[] = []
      for (let day = 1; day <= 4; day++) {
        const said: string[] = []
        // All four one after another, as they were given to him; and once more round.
        for (let k = 0; k < 8; k++) {
          const i = k % 4, s = saysToday({ heard, day, hour: 9, of: () => his.slice(0, k + 1) }, who, { on: 'zoo', pen: i + 1 })!
          if (s.told) heard = hears(heard, s.told, day)!
          // Whatever the name in it.
          if (k < 4) said.push(s.text.replaceAll(names[i]!, '*'))
          else expect(s.text.replaceAll(names[i]!, '*'), 'the second time he says the same as the first').toBe(said[i])
        }
        // When he has told all he has he is quiet at the last of them, and that takes days.
        const spoken = said.filter((s) => s !== ''), what = `${ROSTER[who]}, ${nights} nights, day ${day}: ${said.join(' | ')}`
        expect(new Set(spoken).size, what).toBe(spoken.length)
        expect(spoken.length, what).toBeGreaterThanOrEqual(day === 1 ? 4 : 2)
        if (nights < 2) expect(said[0]).toBe(carerTakes(who, pen(1, 'Marrow')).replaceAll('Marrow', '*'))
      }
    }
  })
  it('names no animal while he has none, and does not stand still for it', () => {
    const { said, heard } = goes(REYES, 6, () => [], {}, [], null)
    // His hm, and what comes of it, wait till there is somebody who could have said it.
    expect(heard.map((h) => h.line)).toEqual(['3', '5', '6'])
    expect(said.slice(3)).toEqual([null, null, null])
  })
  it('of one that has only just come to him is what he said as it was given to him, for two nights (day-7: "she had been here ONE MINUTE")', () => {
    for (const who of ROSTER.keys()) {
      const { said, heard } = goes(who, 5, (day) => [stands(1, 'Nettle', { dress: '', calls: 'Bramble' }, day - 1)])
      expect(said.slice(0, 2)).toEqual([carerTakes(who, pen(1, 'Nettle')), carerTakes(who, pen(1, 'Nettle'))])
      expect(heard[0]).toMatchObject({ line: 'none', day: 3 })
    }
    // Met on his way he speaks of what does not need it.
    expect(goes(REYES, 1, () => [stands(1, 'Nettle', {}, 0)], {}, [], null).heard.map((h) => h.line)).toEqual(['3'])
    // After the night, where it was till then with one who did not come back: nothing is said of it at all. Any other he is given he takes as ever.
    expect(goes(REYES, 1, () => [stands(1, 'Nettle', {}, 0)], { after: { speaks: true, lost: [DANA], theirs: () => 'Nettle' } }).said).toEqual([''])
    expect(goes(REYES, 1, () => [stands(1, 'Nettle', {}, 0)], { after: { speaks: true, lost: [DANA], theirs: () => 'Juniper' } }).said).toEqual([carerTakes(REYES, pen(1, 'Nettle'))])
  })
  it('that it has been out everybody saw: he says so the moment it is given to him, before the night and after it (day-7: "It KNOWS"; day-3b: "gave Bramble to Reyes: best so far")', () => {
    const wasOut = { ...stands(1, 'Bramble', {}, 0), about: [{ what: 'out' as const, when: 'day 4' }] }
    for (const after of [{}, { after: { speaks: true, lost: [DANA], theirs: () => 'Juniper' } }]) for (const who of [OKAFOR, REYES]) expect(goes(who, 1, () => [wasOut], after).said[0]).toContain(who === OKAFOR ? 'Bramble has been out' : 'Bramble got out')
  })
  it('has the glasses found the day after they were lost, at the soonest, and never without', () => {
    const { heard } = goes(MARSH, 10, () => [stands(1, 'Moss')]), day = (line: string) => heard.find((h) => h.line === line)!.day
    expect(day('4')).toBeGreaterThan(day('3'))
    for (const [who, own] of THREADS.entries()) for (const l of own) if (l.after) expect(own.findIndex((x) => x.id === l.after), `${ROSTER[who]} ${l.id}`).toBeLessThan(own.indexOf(l))
  })
})

it('has two that run loose on a range each their own sentence, and those are of the range (R425)', () => {
  const loose = [2, 4].map((id): Stands => ({ on: 'savanna', pen: pen(id, `N${id}`), nights: 9, about: looselyOf(id), did: {} })), t: Talk = { heard: [{ who: DANA, line: 'none', day: 1 }, { who: DANA, line: '1', day: 3, pen: 9, on: 'zoo' }], day: 3, hour: 9, of: () => loose }
  const first = saysToday(t, DANA, { on: 'savanna', pen: 2 })!, second = saysToday({ ...t, heard: hears(t.heard, first.told!, 3)! }, DANA, { on: 'savanna', pen: 4 })!
  expect([first.text, second.text]).toEqual(['N2 ran the whole length of it this morning, for nothing at all. That is how you know.', 'Put a horse out on grass and it tells you what it thought of the stable. So does N4.'])
})

describe('what a sentence says of time is so', () => {
  /** Nights an animal has to have been with him, or the thing to have stood there, before he says each of these: every sentence of an animal that speaks of time, by whose it is. */
  const TIMES: Readonly<Record<string, number>> = {
    '0.4': 2, '1.1': 2, '1.2': 2, '1.4': 4, '1.7': 2, '2.8': 2, '3.2': 2, '4.1': 2, '4.4': 5, '4.7': 5, '5.7': 2,
    '0.dress': 1, '0.walk': 1, '0.moved': 1, '1.painted': 1, '1.plate': 1, '1.calls': 1, '1.moved': 1, '2.dress': 1, '2.walk': 1, '2.moved': 1, '3.walk': 1, '3.calls': 1, '3.moved': 1,
    '4.dress': 1, '4.walk': 3, '4.painted': 1, '4.plate': 4, '4.egg': 1, '4.moved': 1, '5.painted': 1, '5.plate': 4, '5.walk': 1, '5.moved': 1, '2.painted': 2,
  }
  const x = { a: 'Moss', b: 'Juniper', w: 'Come and see' }, OF_TIME = /\b(now|today|morning|days?|again|twice|always|every|since|week|minute|by heart|often|never|once|before|old|dark|just|new|then|at \d)\b/i
  it('and none of them is without its nights', () => {
    THREADS.forEach((own, who) => own.forEach((l) => { if (l.a && OF_TIME.test(l.says('Moss'))) expect(TIMES[`${who}.${l.id}`], l.says('Moss')).toBeGreaterThanOrEqual(2) }))
    // "I took one", "I go round by her walk now": what is new to them has stood there for a night at the least, whatever it says.
    for (const who of ROSTER.keys()) for (const d of Object.keys(ANSWERS[0]!) as Deed[]) expect(goes(who, 1, () => [stands(1, 'Moss', { [d]: 'x' }, 9, 0)], {}, [{ who, line: 'none', day: 0 }]).heard.at(-1)!.line, ANSWERS[who]![d](x)).not.toBe(d)
  })
  for (const [key, nights] of Object.entries(TIMES)) {
    const [w, line] = key.split('.') as [string, string], who = Number(w), l = THREADS[who]!.find((t) => t.id === line)
    it(`${ROSTER[who]}: ${l ? l.says('Moss') : ANSWERS[who]![line as Deed](x)}`, () => {
      // Everything else he has to say has been said.
      const heard: readonly Heard[] = [{ who, line: 'none', day: 0 }, ...THREADS[who]!.filter((t) => t.id !== line).map((t) => ({ who, line: t.id, day: 0 }))]
      const on = (n: number) => goes(who, 1, () => [l ? stands(1, 'Moss', {}, n) : stands(1, 'Moss', { [line]: 'Juniper' }, 9, n)], {}, heard).heard.at(-1)!.line
      expect(on(nights - 1)).not.toBe(line)
      expect(on(nights)).toBe(line)
    })
  }
})

describe('Lindqvist\'s daughter', () => {
  const heard: readonly Heard[] = [{ who: LINDQVIST, line: 'none', day: -1 }, ...THREADS[LINDQVIST]!.slice(0, 8).map((l, i) => ({ who: LINDQVIST, line: l.id, day: i }))], t: Talk = { heard, day: 8, hour: 9, of: () => [stands(1, 'Moss')] }
  it('is there for one forenoon, the day after he has said so, and he says that she came once she has been', () => {
    expect(visitOn(heard)).toBe(8)
    expect([7, 8, 11.9, 12].map((hour) => visitNow({ ...t, hour }))).toEqual([false, true, true, false])
    expect(visitNow({ ...t, day: 9 })).toBe(false)
    expect(saysToday(t, LINDQVIST, MOSS)!.told!.line).toBe('~none')
    expect(saysToday({ ...t, hour: 12 }, LINDQVIST, MOSS)!.told!.line).toBe(VISIT.came)
    expect(saysToday({ ...t, day: 12, hour: 9 }, LINDQVIST, MOSS)!.told!.line).toBe(VISIT.came)
  })
  it('comes on the island too, where it was in the zoo that he said it', () => {
    expect(visitOn(carriedOver(heard))).toBe(1)
  })
})

describe('after the night', () => {
  const all: readonly Heard[] = THREADS.flatMap((own, who) => [{ who, line: 'none', day: 0 }, ...own.map((l) => ({ who, line: l.id, day: 0 }))])
  const night = (lost: readonly number[]): Partial<Talk> => ({ after: { speaks: true, lost, theirs: (who) => (lost.includes(who) ? 'Fennel' : null) } })
  it('has no second half without the first', () => {
    for (const l of AFTER) {
      const who = l.by ?? (l.of === MARSH ? REYES : MARSH), lost = l.of !== undefined ? [l.of] : l.lost ? [(who + 1) % 6] : [], last = { who, line: 'x', day: 0 }
      const said = (heard: readonly Heard[]): readonly string[] => goes(who, 12, () => [stands(1, l.of !== undefined && l.a ? 'Fennel' : 'Moss')], night(lost), [...heard, last]).heard.map((h) => h.line)
      expect(said(all), l.id).toContain(afterId(l))
      const without = all.filter((h) => !l.answers.some(([by, line]) => h.who === by && h.line === line))
      expect(said(without), l.id).not.toContain(afterId(l))
      expect(l.answers.every(([by, line]) => line in ANSWERS[0]! || THREADS[by]!.some((x) => x.id === line)), l.id).toBe(true)
    }
    // To whoever never went to them nobody says anything of it.
    expect(goes(REYES, 5, () => [stands(1, 'Moss')], night([MARSH]), [{ who: REYES, line: 'none', day: 0 }]).heard).toHaveLength(1)
  })
  it('is said by those who live, of each who does not once, and nothing of the day before goes on', () => {
    let heard: readonly Heard[] = all.filter((h) => h.line !== '9')
    const lost = [MARSH, DANA], said: string[] = []
    for (let day = 5; day < 15; day++) for (const who of [OKAFOR, REYES, ABARA, LINDQVIST]) {
      const says = saysToday({ heard, day, hour: 9, of: (w) => [stands(w, `N${w}`)], ...night(lost) }, who, null)
      if (says?.told) { heard = hears(heard, says.told, day)!; said.push(says.told.line) }
    }
    expect(said.every((l) => l.startsWith('after.'))).toBe(true)
    expect(said.filter((l) => l === 'after.glasses')).toEqual(['after.glasses'])
    expect(said).not.toContain('after.cheat')
    expect(said).not.toContain('after.plates')
    expect(said).toContain('after.slices')
  })
  it('comes before what the player has built since, and turn about with it', () => {
    const { heard } = goes(LINDQVIST, 4, () => [stands(1, 'Moss', { dress: '', egg: '' })], night([MARSH]), all)
    expect(heard.slice(all.length).map((h) => h.line.startsWith('after.'))).toEqual([true, false, true, false])
  })
  // D391: "It is quiet at Fennel's" is said at Fennel's fence, or by whoever is met on his way, and not on Moss's card.
  it('names the one that was a dead man\'s at its own rail and at no other', () => {
    for (const at of [MOSS, null]) for (const who of [OKAFOR, DANA, ABARA, LINDQVIST]) {
      const { said } = goes(who, 14, () => [stands(1, 'Moss')], night([REYES]), all, at)
      expect(said.some((s) => s?.includes('Fennel')), `${ROSTER[who]}, ${at ? 'at Moss' : 'on his way'}`).toBe(at === null)
    }
  })
  it('waits some days with it', () => {
    expect(goes(REYES, 3, () => [stands(1, 'Moss')], { after: { speaks: false, lost: [], theirs: () => null } }, all).heard).toHaveLength(all.length)
  })
})

describe('the sentences', () => {
  const x = { a: 'Moss', b: 'Juniper', w: 'Come and see for yourself' }, days = [...THREADS.flatMap((own) => own.map((l) => l.says(x.a))), ...ANSWERS.flatMap((o) => (Object.keys(o) as Deed[]).map((d) => o[d](x)))], after = AFTER.map((l) => l.says('Moss'))
  it('are none of them there twice, in all six voices', () => {
    expect(new Set([...days, ...after]).size).toBe(days.length + after.length)
    expect([days.length, after.length]).toEqual([53 + 66, 23])
  })
  // The coordinating session, 2026-12-27: "not a word is to be changed".
  it('are word for word as they were approved (docs/design/round-15/second.md)', () => {
    const approved = readFileSync(new URL('../../../docs/design/round-15/second.md', import.meta.url), 'utf8'), y = { a: '{a}', b: '{b}', w: '{w}' }
    for (const text of [...THREADS.flatMap((own) => own.map((l) => l.says(y.a))), ...ANSWERS.flatMap((o) => (Object.keys(o) as Deed[]).map((d) => o[d](y))), ...AFTER.map((l) => l.says(y.a))]) expect(approved.includes(`"${text}"`), text).toBe(true)
  })
  it('point nowhere by day', () => {
    for (const text of days) for (const word of [...SPOILERS, 'gun', 'radio', 'danger', 'one day', 'night shift', 'die', 'dead', 'alive', 'station', 'guard', 'goodbye']) expect(text.toLowerCase(), text).not.toMatch(new RegExp(`\\b${word}\\b`))
  })
})

describe('in the zoo', () => {
  it('nobody is richer or poorer for it, to the last guest and the last dollar, and a kept game has it', () => {
    const play = () => playRunning(2, 'optimiser', { pace: HURRIED, days: 9 }).run, [goer, never] = [play(), play()], said = new Set<string>()
    for (let day = goer.park.day; runs(goer) && goer.park.day < day + 3;) {
      for (const p of goer.park.pens) if (p.carer !== undefined) {
        const says = saysToday(zooTalk(goer), p.carer, { on: 'zoo', pen: p.id })
        if (says?.told) { expect(enter(goer, { tick: goer.tick, kind: 'heard', told: says.told })).toBe(true); if (!isUsual(says.told.line)) said.add(says.text) }
      }
      tickRun(goer)
      tickRun(never)
    }
    expect(goer.heard!.length).toBeGreaterThan(6)
    expect(said.size).toBe(goer.heard!.filter((h) => !isUsual(h.line)).length)
    expect(never.heard).toBeUndefined()
    expect(cashOf(goer)).toBe(cashOf(never))
    expect(goer.past.map((d) => d.guests)).toEqual(never.past.map((d) => d.guests))
    expect(openZoo(keepZoo({ run: goer, fight: undefined, entries: null }))!.run.heard).toEqual(goer.heard)
  }, 60_000)
  it('it was moved when it stands elsewhere than when he last spoke of it', () => {
    const { run } = playRunning(2, 'optimiser', { pace: HURRIED, days: 9 }), p = run.park.pens.find((q) => q.carer !== undefined)!
    const from = (at: number) => { run.heard = [{ who: p.carer!, line: 'none', day: 0, on: 'zoo', pen: p.id, at }]; return zooTalk(run).of(p.carer!).find((s) => s.pen.id === p.id)!.did }
    expect(from(p.corner)).not.toHaveProperty('moved')
    expect(from(p.corner + 1)).toHaveProperty('moved')
  }, 60_000)
  it('counts the nights from the day it was given to him, and from the day of the coat, the look and the plate', () => {
    const { run } = playRunning(2, 'optimiser', { pace: HURRIED, days: 9 }), day = run.park.day, p = run.park.pens[0]!, who = (p.carer! + 1) % 6
    const of = (): Stands => zooTalk(run).of(who).find((s) => s.pen.id === p.id)!
    for (const action of [{ type: 'carer', id: p.id, who }, { type: 'paint', id: p.id, coat: 'gold' }, { type: 'dress', id: p.id, look: { fence: 0, ground: 5, plants: 0, sign: 0 } }] as const) expect(enter(run, { tick: run.tick, kind: 'act', action }), action.type).toBe(true)
    expect(of()).toMatchObject({ nights: 0, did: { painted: { nights: 0 }, dress: { nights: 0 } } })
    while (runs(run) && run.park.day < day + 2) tickRun(run)
    expect(of()).toMatchObject({ nights: 2, did: { painted: { nights: 2 }, dress: { nights: 2 } } })
    expect(openZoo(keepZoo({ run, fight: undefined, entries: null }))!.run.park.pens[0]!.lately).toEqual({ carer: day, look: day, coat: day })
  }, 60_000)
})
