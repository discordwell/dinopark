/** R417. day-7, 2026-12-27, on the keepers: "Stardew: there a friendship grows. Here I do not know yet whether the keepers will ever say a second thing." */
import { describe, expect, it } from 'vitest'
import { ROSTER } from '../data/risk.ts'
import type { FbPen } from '../frontback/park.ts'
import { keepZoo, openZoo } from '../keep/zooKeep.ts'
import { carriedOver, hears, type Heard } from '../running/keeperTalk.ts'
import { HURRIED, playRunning } from '../running/play.ts'
import { cashOf } from '../running/state.ts'
import { enter, runs, tickRun } from '../running/step.ts'
import { saysToday, visitNow, visitOn, zooTalk, type Stands, type Talk } from './keeperTalk.ts'
import { SPOILERS } from './spoilers.ts'
import { AFTER, ANSWERS, THREADS, VISIT, afterId, type Deed } from './talkWords.ts'

const [OKAFOR, REYES, DANA, MARSH, ABARA, LINDQVIST] = [0, 1, 2, 3, 4, 5] as const
const pen = (id: number, name: string): FbPen => ({ id, name, species: 'stegosaurus', corner: 10 * id, turn: 'south', fence: 'wire' }) as unknown as FbPen
const stands = (id: number, name: string, did: Stands['did'] = {}, about: Stands['about'] = [{ what: 'none', when: '' }]): Stands => ({ on: 'zoo', pen: pen(id, name), about, did })
const MOSS = { on: 'zoo', pen: 1 }

/** He goes to one each day at `hour`, and hears him out; what was said, day by day. */
function goes(who: number, days: number, of: (day: number) => readonly Stands[], more: Partial<Talk> = {}, heard: readonly Heard[] = [], at: typeof MOSS | null = MOSS): { readonly said: readonly (string | null)[]; readonly heard: readonly Heard[] } {
  const said: (string | null)[] = []
  for (let day = 1; day <= days; day++) {
    const t: Talk = { heard, day, hour: 15, of: (w) => (w === who ? of(day) : []), ...more }, says = saysToday(t, who, at)
    said.push(says?.text ?? null)
    if (says?.told) heard = hears(heard, says.told, day)!
  }
  return { said, heard }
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
    expect(hears(after.heard, { who: REYES, line: '5' }, 2)).toBeNull()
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
    expect(saysToday(after, ABARA, { on: 'zoo', pen: 2 })).toBeNull()
    expect(saysToday(after, ABARA, null)!.text).toBe(saysToday(t, ABARA, MOSS)!.text)
  })
  it('names no animal while he has none, and does not stand still for it', () => {
    const { said, heard } = goes(REYES, 6, () => [], {}, [], null)
    // His hm, and what comes of it, wait till there is somebody who could have said it.
    expect(heard.map((h) => h.line)).toEqual(['3', '5', '6'])
    expect(said.slice(3)).toEqual([null, null, null])
  })
  it('has the glasses found the day after they were lost, at the soonest, and never without', () => {
    const { heard } = goes(MARSH, 10, () => [stands(1, 'Moss')]), day = (line: string) => heard.find((h) => h.line === line)!.day
    expect(day('4')).toBeGreaterThan(day('3'))
    for (const [who, own] of THREADS.entries()) for (const l of own) if (l.after) expect(own.findIndex((x) => x.id === l.after), `${ROSTER[who]} ${l.id}`).toBeLessThan(own.indexOf(l))
  })
})

describe('Lindqvist\'s daughter', () => {
  const heard: readonly Heard[] = THREADS[LINDQVIST]!.slice(0, 8).map((l, i) => ({ who: LINDQVIST, line: l.id, day: i })), t: Talk = { heard, day: 8, hour: 9, of: () => [stands(1, 'Moss')] }
  it('is there for one forenoon, the day after he has said so, and he says that she came once she has been', () => {
    expect(visitOn(heard)).toBe(8)
    expect([7, 8, 11.9, 12].map((hour) => visitNow({ ...t, hour }))).toEqual([false, true, true, false])
    expect(visitNow({ ...t, day: 9 })).toBe(false)
    expect(saysToday(t, LINDQVIST, MOSS)).toBeNull()
    expect(saysToday({ ...t, hour: 12 }, LINDQVIST, MOSS)!.told!.line).toBe(VISIT.came)
    expect(saysToday({ ...t, day: 12, hour: 9 }, LINDQVIST, MOSS)!.told!.line).toBe(VISIT.came)
  })
  it('comes on the island too, where it was in the zoo that he said it', () => {
    expect(visitOn(carriedOver(heard))).toBe(1)
  })
})

describe('after the night', () => {
  const all: readonly Heard[] = THREADS.flatMap((own, who) => own.map((l) => ({ who, line: l.id, day: 0 })))
  const night = (lost: readonly number[]): Partial<Talk> => ({ after: { speaks: true, lost, theirs: (who) => (lost.includes(who) ? 'Fennel' : null) } })
  it('has no second half without the first', () => {
    for (const l of AFTER) {
      const who = l.by ?? (l.of === MARSH ? REYES : MARSH), lost = l.of !== undefined ? [l.of] : l.lost ? [(who + 1) % 6] : [], last = { who, line: 'x', day: 0 }
      const said = (heard: readonly Heard[]): readonly string[] => goes(who, 12, () => [stands(1, 'Moss')], night(lost), [...heard, last]).heard.map((h) => h.line)
      expect(said(all), l.id).toContain(afterId(l))
      const without = all.filter((h) => !l.answers.some(([by, line]) => h.who === by && h.line === line))
      expect(said(without), l.id).not.toContain(afterId(l))
      expect(l.answers.every(([by, line]) => line in ANSWERS[0]! || THREADS[by]!.some((x) => x.id === line)), l.id).toBe(true)
    }
    // To whoever never went to them nobody says anything of it.
    expect(goes(REYES, 5, () => [stands(1, 'Moss')], night([MARSH]), [{ who: REYES, line: 'none', day: 0 }]).said).toEqual([null, null, null, null, null])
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
  it('waits some days with it', () => {
    expect(goes(REYES, 3, () => [stands(1, 'Moss')], { after: { speaks: false, lost: [], theirs: () => null } }, all).said).toEqual([null, null, null])
  })
})

describe('the sentences', () => {
  const x = { a: 'Moss', b: 'Juniper', w: 'Come and see for yourself' }, days = [...THREADS.flatMap((own) => own.map((l) => l.says(x.a))), ...ANSWERS.flatMap((o) => (Object.keys(o) as Deed[]).map((d) => o[d](x)))], after = AFTER.map((l) => l.says('Moss'))
  it('are none of them there twice, in all six voices', () => {
    expect(new Set([...days, ...after]).size).toBe(days.length + after.length)
    expect([days.length, after.length]).toEqual([53 + 66, 23])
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
        if (says?.told) { expect(enter(goer, { tick: goer.tick, kind: 'heard', told: says.told })).toBe(true); said.add(says.text) }
      }
      tickRun(goer)
      tickRun(never)
    }
    expect(goer.heard!.length).toBeGreaterThan(6)
    expect(said.size).toBe(goer.heard!.length)
    expect(never.heard).toBeUndefined()
    expect(cashOf(goer)).toBe(cashOf(never))
    expect(goer.past.map((d) => d.guests)).toEqual(never.past.map((d) => d.guests))
    expect(openZoo(keepZoo({ run: goer, fight: undefined, entries: null }))!.run.heard).toEqual(goer.heard)
  }, 60_000)
  it('it was moved when it stands elsewhere than when he last spoke of it', () => {
    const { run } = playRunning(2, 'optimiser', { pace: HURRIED, days: 9 }), p = run.park.pens.find((q) => q.carer !== undefined)!
    const did = (at: number) => { run.heard = [{ who: p.carer!, line: 'none', day: 0, on: 'zoo', pen: p.id, at }]; return zooTalk(run).of(p.carer!).find((s) => s.pen.id === p.id)!.did }
    expect(did(p.corner)).not.toHaveProperty('moved')
    expect(did(p.corner + 1)).toHaveProperty('moved')
  }, 60_000)
})
