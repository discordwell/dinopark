/**
 * "There's still too much slop text" (the owner, 2026-12-27; R442). He had said it on the 17th as well, and in the ten days between the words by day had grown from some 2,500 to 33,000, a
 * few at a time, each with a reason of its own. So there is a ceiling, which somebody has to lift on purpose, and a rule for one line (docs/design/words.md, "What a line may be").
 */
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { OWNER_LINES } from '../src/core/data/advisor.ts'
import { MOVE_LINES } from '../src/core/data/theMove.ts'
import { HEARD_IT_GO } from '../src/core/view/deedWords.ts'
import { WISH_SAYS } from '../src/game/areas/areasWords.ts'
import { MOST, dayLines, linesOf, sentencesOf, tooLong } from './dayWords.ts'

/** Words a person can read by day, all of them together. Whoever adds some takes others out; whoever has to lift this says in the commit what for. */
const CEILING = 18_000
/** The owner's own lines, which stay as he wrote them, however long; and the one sentence of R438, word for word as it was asked for. */
const HIS = new Set<string>([...Object.values(OWNER_LINES), ...Object.values(MOVE_LINES).map((l) => l.text), ...Object.values(WISH_SAYS), HEARD_IT_GO])
/** Files another lane was writing as this rule came (2026-12-27), and how many lines of each are still too long. Each number only goes down; at nought its row goes. */
const STILL: Readonly<Record<string, number>> = { 'src/core/view/coasterWords.ts': 25, 'src/core/view/controlWords.ts': 16 }

const lines = dayLines(join(import.meta.dirname, '..'))

describe('the words by day', () => {
  it('are no more than there may be', () => {
    const all = lines.reduce((n, l) => n + l.words, 0)
    expect(all, 'node tools/dayWords.ts says where they are. Say it once and shorter, or take something else out.').toBeLessThanOrEqual(CEILING)
    // And the count does count: a scan that has lost its way would find room for anything.
    expect(all).toBeGreaterThan(CEILING * 0.6)
  })

  it(`are in lines of one sentence and ${MOST} words at the most`, () => {
    const long = lines.filter((l) => tooLong(l) && !HIS.has(l.text)), of = (file: string): number => long.filter((l) => l.file === file).length
    expect(long.filter((l) => !(l.file in STILL)).map((l) => `${l.file}:${l.line} (${l.words}) ${l.text}`)).toEqual([])
    for (const [file, n] of Object.entries(STILL)) expect(of(file), `${file}: fewer now, so its number in STILL goes down; or more, and then they are too long`).toBe(n)
  })

  it('are counted as a person reads them', () => {
    const read = (source: string): (readonly [number, string])[] => linesOf('x.ts', source).map((l) => [l.words, l.text])
    expect(read('const T = { a: `${name}’s pen is ${m > 0 ? `worth $${m}M more` : \'free now\'}.`, cls: \'run-card party\' }')).toEqual([[4, '{}’s pen is {}.'], [3, 'worth ${}M more'], [2, 'free now']])
    expect(read('const html = `<div class="a">Two of them here</div><div>and one more there</div>`')).toEqual([[4, 'Two of them here'], [4, 'and one more there']])
    expect(read("console.log('nobody reads this one'); throw new Error('nor this one here')")).toEqual([])
    expect([sentencesOf('It’s out! Run!'), sentencesOf('It has eaten. Now it wants to know more.'), sentencesOf('Next to try the fence: {}.')]).toEqual([0, 2, 1])
  })
})
