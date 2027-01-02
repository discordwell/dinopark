/**
 * Every line the bar can say stands whole in its two rows at 1280, with the longest names in it, in both looks. "Guests at Charlie's pen see staff ..." was all that could be read of one, in the
 * pictures of the plain words (the coordinator, 2026-12-29). A longer line is read a page at a time and then rests on "its first page ...", which is right for the owner's own lines alone.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MORE_NAMES, LATE_NAMES } from '../../core/data/areas.ts'
import { ANIMAL_NAMES, FB_SPECIES } from '../../core/data/frontBack.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { THREAT_WARNS } from '../areas/areasWords.ts'
import type { Cause } from '../../core/data/breaks.ts'
import { BREAKS_OUT, CAUSE_IS, CLICK, IS_OUT } from '../../core/view/outWords.ts'
import { linesOf } from './bar.ts'
import { LOOK_A } from './lookA.ts'
import { LOOK_B } from './lookB.ts'
import { NEWS_ACT, newsField, newsText } from './style.ts'
import { wideIn } from './typeWidths.ts'
import { newsLines } from './newsLines.ts'

const LOOKS = {
  A: { news: wideIn('A', 'news', parseFloat(LOOK_A.values.size)), alarm: wideIn('A', 'alarm', parseFloat(LOOK_A.values.size)), edges: 0 },
  // Its news, its inbox and its menu lie in the bar with a gap at either side.
  B: { news: wideIn('B', 'news', parseFloat(LOOK_B.values.size)), alarm: wideIn('B', 'alarm', parseFloat(LOOK_B.values.size)), edges: 2 * 7 + 2 * 2 + 2 * 1 },
} as const
const rows = (look: 'A' | 'B', what: 'news' | 'alarm', text: string, page = 1280): number => linesOf(text, newsText(newsField(page) - LOOKS[look].edges, what === 'news'), LOOKS[look][what])

const widest = (of: readonly string[]): readonly string[] => [...of].sort((a, b) => LOOKS.B.news(b) - LOOKS.B.news(a))
const [NAME, SECOND] = widest([...ANIMAL_NAMES, ...MORE_NAMES, ...LATE_NAMES]) as [string, string], MAN = widest(ROSTER)[0]!
const KIND = widest((Object.keys(FB_SPECIES) as SpeciesId[]).map((s) => animalName(s).toLowerCase()))[0]!, SPECIES = (Object.keys(FB_SPECIES) as SpeciesId[]).sort((a, b) => animalName(b).length - animalName(a).length)[0]!
const LINES = newsLines({ NAME, SECOND, MAN, KIND, SPECIES })

describe('the news in the bar at 1280', () => {
  it.each(Object.entries(LINES))('%s: each of its lines stands whole in two rows', (_, lines) => {
    const over = lines.filter((l): l is string => !!l).flatMap((l) => (['A', 'B'] as const).filter((look) => rows(look, 'news', l) > 2).map((look) => `${look}, ${rows(look, 'news', l)} rows: ${l}`))
    expect(over).toEqual([])
  })
  it('and the one that has a button beside it, in what that leaves', () => {
    for (const look of ['A', 'B'] as const) for (const l of [THREAT_WARNS([NAME], 'fence'), THREAT_WARNS([NAME, SECOND], 'fence')]) expect(linesOf(l, newsText(newsField(1280) - LOOKS[look].edges, false) - NEWS_ACT, LOOKS[look].news), `${look}: ${l}`).toBeLessThanOrEqual(2)
  })
  it('the alarm as well, over two of them', () => {
    for (const look of ['A', 'B'] as const) for (const why of Object.keys(CAUSE_IS) as Cause[]) for (const who of why === 'first' ? [[NAME]] : [[NAME], [NAME, SECOND]]) for (const l of [`${BREAKS_OUT(who, 14, why)} ${CLICK}.`, `${BREAKS_OUT(who, null, why)} ${CLICK}.`, IS_OUT(who, why)]) expect(rows(look, 'alarm', l), `${look}: ${l}`).toBeLessThanOrEqual(2)
  })
  // 2027-01-02: "Click here: guards in 25 s", and six of ten pressed it to send them.
  it('the red one says who, why and that a press leads on, and promises nobody', () => {
    for (const why of Object.keys(CAUSE_IS) as Cause[]) expect(IS_OUT(['Ruby'], why)).toBe(`Ruby is out: ${CAUSE_IS[why]}. ${CLICK}.`)
  })
  it('has the field that was measured on the page', () => { expect([newsField(1400), newsField(1280)]).toEqual([370, 326]) })

  // The owner's own words, which stay as he wrote them; and names that are no table of lines.
  const NOT = /^(FB_VIEW|CHAT_SECONDS|LETTER|ROUNDS|HOLD|ANIMAL_PLURAL|PARTY_FROM|ROSTER|MOST|NOTHING_BACK|BACK_STUCK|RODE|HEARD_IT_GO|MOVE_LINES)\b/
  it.each(['running/runGame.ts', 'builder/fbScreen.ts', 'areas/areasGame.ts'])('and all that %s says to it is asked for here', (file) => {
    const src = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), here = readFileSync(new URL('./newsLines.ts', import.meta.url), 'utf8'), missing = new Set<string>()
    for (const call of src.matchAll(/(?<!no\.)\b(?:voice\.say|advisor\.react|chat\.(?:push|unshift)|sums\.push|once|speak|say)\(/g)) {
      let depth = 1, end = call.index + call[0].length
      for (; depth > 0 && end < src.length; end++) depth += src[end] === '(' ? 1 : src[end] === ')' ? -1 : 0
      for (const [name] of src.slice(call.index + call[0].length, end - 1).replace(/\/\/.*$/gm, '').matchAll(/\b[A-Z][A-Z0-9_]{2,}\b(?:\.\w+)?/g)) if (!NOT.test(name) && !here.includes(name)) missing.add(name)
    }
    expect([...missing]).toEqual([])
  })
})
