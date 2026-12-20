/**
 * The island's words (07 section 15, the brief: "add none without a row in docs/design/words.md"): every string the
 * island's first screen can show is made of judged words, the owner's line is his to the letter, and "scene" is shown
 * nowhere. The browser check (tools/island-screen-check.ts) reads the live page's words against the same lists.
 */
import { describe, expect, it } from 'vitest'
import { ISLAND_WORDS_JUDGED, WORDS_JUDGED } from '../../core/data/words.ts'
import { ANIMAL_BAR, SETTINGS } from '../../core/data/island.ts'
import { CAN_BE_HUNTED, COVER_TITLE, penName, FEEDS_TITLE, MORNING_BAR, HUNTER_LINE, ICE_WORD, iceParts, VIEW_LABEL } from './islandWords.ts'
import { islandGameAtTheCut } from '../../core/testing/islands.ts'
import { islandView } from '../../core/island/view.ts'
import { ASSISTANT, BUILD_WORD, BUY_AGAIN, HOVER, guestsAgainstBeds, ISLAND_LINES, LAND_WORD, LETTER_SHORT, REFUSAL, SETTING_WORD, builds, islandMoney, letterLine, lotName, monthWord, pieceName, switchPay, switchPrice } from './islandWords.ts'
import { THREAT_NAME } from '../../core/view/fbWords.ts'
import * as islandWordsModule from './islandWords.ts'
import { BROKEN, HOLD_WORD, TIP_WORD, UNREACHED } from './islandWords.ts'
import type { IslandRefusal } from '../../core/island/state.ts'

/** words.test.ts's tokens: lower case, possessives and numbers off. */
export const islandTokens = (text: string): string[] =>
  text.toLowerCase().replace(/[’‘]/g, "'").replace(/'s\b/g, '').split(/[^a-z']+/).map((t) => t.replace(/^'+|'+$/g, '')).filter((t) => t.length > 0)

const SHOWN = [
  ...Object.values(ISLAND_LINES),
  LETTER_SHORT.bridge(4, 22, 30),
  LETTER_SHORT.missed(6, 22, 30),
  letterLine('council', 0, 30, 4),
  letterLine('tourism', 34, 100, 12),
  monthWord(3),
  ...Object.keys(LAND_WORD).map((t) => HOVER.wild(t as keyof typeof LAND_WORD, 4)),
  HOVER.ours, HOVER.town, HOVER.airstrip,
  REFUSAL({ code: 'not-next-to-ours' })!, REFUSAL({ code: 'not-ours' })!, REFUSAL({ code: 'cash', priceM: 604, cashM: 50 })!, REFUSAL({ code: 'other-kind', kind: 'stegosaurus' })!,
  ASSISTANT, THREAT_NAME,
  LETTER_SHORT.met(2, 34, 30),
  letterLine('investors', 117, 200, 20),
  `${HOVER.wild('grass', 4)} ${BUY_AGAIN}`, guestsAgainstBeds(45, 40),
  ...SETTINGS.map((k) => `${SETTING_WORD[k]} ${switchPrice(4)} ${switchPay(3.24)}`),
  builds(['track'])!, builds(['track', 'resort'])!, builds(['resort'])!,
  ...Object.values(BUILD_WORD).map((w) => `${pieceName(w, 3)} ${islandMoney(8)}`),
  ...ANIMAL_BAR.map((a) => `${lotName(a.kind, a.heads)} ${islandMoney(12)}`),
  // Art's own words in its prints: the chip's and the keep's (src/assets/looks/brochure/island/sign.ts).
  'Security 4', 'Keep off',
  // Round three, step 10's arrivals.
  // Round five: what holds the guests under the letter, the tip's scale names, a broken pen's tag.
  `73 ${HOLD_WORD.wanted}, 200 ${HOLD_WORD.beds}, 150 ${HOLD_WORD.seats}`, ...Object.values(TIP_WORD), BROKEN(16),
  HUNTER_LINE, `${CAN_BE_HUNTED} ${islandMoney(5)}`, FEEDS_TITLE, COVER_TITLE, VIEW_LABEL, MORNING_BAR.mammoths(9, 3, 7), MORNING_BAR.town(120), `${ICE_WORD} ${iceParts(2, 7)} ${islandMoney(0.5)}`,
]

describe("the island screen's words", () => {
  it('are each judged (src/core/data/words.ts WORDS_JUDGED or ISLAND_WORDS_JUDGED)', () => {
    const judged = new Set([...WORDS_JUDGED, ...ISLAND_WORDS_JUDGED])
    const unjudged = [...new Set(SHOWN.flatMap(islandTokens))].filter((w) => !judged.has(w))
    expect(unjudged.map((w) => `"${w}" is not judged: add it to ISLAND_WORDS_JUDGED (src/core/data/words.ts) with its line in docs/design/words.md, or take it off the island's screen`)).toEqual([])
  })

  // R185 and the owner's older rule: nothing by day may say what the game becomes. Every string above, and every string
  // islandWords.ts holds (a line added later is caught without being listed here), is read for the night.
  it('never name the night, nor say what follows the day (R185)', () => {
    const held = (x: unknown): string[] => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(held) : [])
    const all = [...SHOWN, ...held(Object.values(islandWordsModule))]
    expect(all.length).toBeGreaterThan(SHOWN.length)
    expect(all.filter((t) => /\bnights?\b|\bdark(ness)?\b|\bnext\b.*\bcomes?\b/i.test(t))).toEqual([])
  })

  it('never show the word "scene"', () => {
    expect(SHOWN.filter((t) => /\bscenes?\b/i.test(t))).toEqual([])
  })

  it("keep the owner's line as he wrote it (owner, 2026-12-19)", () => {
    expect(ISLAND_LINES.landing).toBe("See... now that you have a remote space, you can expand to the dinosaur megazoo of your dreams--unfortuantely, it simply isn't going to draw in the same crowd. So you're going to need to go upscale. And that means... resorts.")
  })

  it("say the letter in 07's thirteen words and the money as 07 prints it", () => {
    expect(letterLine('council', 0, 30, 3)).toBe('Island council: 0 of 30 guests in beds a month by month 4')
    expect(letterLine('council', 0, 30, 4).split(' ')).toHaveLength(13)
    expect([islandMoney(4), islandMoney(604), islandMoney(52.34), islandMoney(-4)]).toEqual(['$4M', '$604M', '$52.3M', '−$4M'])
    expect(HOVER.wild('grass', 4)).toBe('Grass $4M')
  })

  it("count months as a person does: the landing's month is Month 1, and the letter's date, the corner and the met line agree (round two: 'Month 0')", () => {
    expect(monthWord(0)).toBe('Month 1')
    // The rules' last month for a letter due at index 4 is the one the corner calls Month 5.
    expect(letterLine('council', 0, 30, 4)).toMatch(/by month 5$/)
    expect(LETTER_SHORT.met(4, 31, 30)).toBe('Month 5: 31 of 30. Done.')
    expect(LETTER_SHORT.missed(4, 22, 30).startsWith(`${monthWord(4)}:`)).toBe(true)
  })

  it("count guests whole as the rules give them, at every month's end and every setting's hover (round two, frame 04: 39.501 wanted)", () => {
    const g = islandGameAtTheCut(1, 'follower')
    const v = islandView(g.island)
    const said = [guestsAgainstBeds(v.wanted, v.beds), ...v.zones.flatMap((z) => z.open?.switch.map((s) => guestsAgainstBeds(s.wanted, s.beds)) ?? [])]
    expect(said.length).toBeGreaterThan(1)
    for (const s of said) expect(s).toMatch(/^\d+ wanted, \d+ beds$/)
  })
})

// Round five, step 3: every refusal a press on the screen can meet says why; the rest are listed with why none reaches them.
// The record is typed over every code the rules have, so a new code fails to compile here until it is placed.
const EVERY_REFUSAL: Readonly<Record<IslandRefusal['code'], IslandRefusal>> = {
  'not-next-to-ours': { code: 'not-next-to-ours' }, ours: { code: 'ours' }, town: { code: 'town' }, 'not-ours': { code: 'not-ours' },
  cash: { code: 'cash', priceM: 31, cashM: 4 }, same: { code: 'same' }, most: { code: 'most' }, 'this-month': { code: 'this-month' },
  'other-kind': { code: 'other-kind', kind: 'stegosaurus' }, night: { code: 'night' }, 'needs-roam': { code: 'needs-roam' },
  'needs-hunt': { code: 'needs-hunt' }, 'not-coast': { code: 'not-coast' }, locked: { code: 'locked' }, none: { code: 'none' },
  'not-asked': { code: 'not-asked' }, 'not-high': { code: 'not-high' }, 'not-allowed': { code: 'not-allowed' },
}

describe('a refusal', () => {
  it('says why in words wherever a press on the screen can meet it, and the rest are listed with why none can', () => {
    const silent = Object.values(EVERY_REFUSAL).filter((r) => REFUSAL(r) === null).map((r) => r.code)
    expect(silent.sort()).toEqual(Object.keys(UNREACHED).sort())
    for (const r of Object.values(EVERY_REFUSAL)) if (UNREACHED[r.code]) expect(REFUSAL(r)).toBeNull()
  })

  it("says the Ice Age's part past the month's three apart from a runway already built (the third cold player's fourth part)", () => {
    expect(REFUSAL({ code: 'this-month' }, { do: 'stake' })).toBe('NEXT MONTH')
    expect(REFUSAL({ code: 'most' }, { do: 'runway' })).not.toBe(REFUSAL({ code: 'this-month' }, { do: 'stake' }))
    expect(REFUSAL({ code: 'most' }, { do: 'build', zone: 3, what: 'station' })).toBe('TWO AT MOST')
    expect(REFUSAL({ code: 'most' }, { do: 'build', zone: 3, what: 'armoury' })).toBe('ONE A ZONE')
  })

  it('is made of judged words', () => {
    const judged = new Set([...WORDS_JUDGED, ...ISLAND_WORDS_JUDGED])
    const said = Object.values(EVERY_REFUSAL).flatMap((r) => [REFUSAL(r), REFUSAL(r, { do: 'plant', zone: 1 })]).filter((t): t is string => t !== null)
    expect([...new Set(said.flatMap(islandTokens))].filter((w) => !judged.has(w))).toEqual([])
  })
})

describe("a pen's tag", () => {
  // Round four: a T. rex bought on the island stood tagged "tyrannosaurus", the rules' species id, frame 3-broken-pen-close.
  it("names a pen bought on the island by the zoo's name for its kind, a crate's by its own name", () => {
    expect(penName({ name: 'tyrannosaurus', species: 'tyrannosaurus', fromZoo: false })).toBe('Tyrannosaurus')
    expect(penName({ name: 'Bramble', species: 'velociraptor', fromZoo: true })).toBe('Bramble')
  })
})
