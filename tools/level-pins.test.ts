/**
 * Round twenty-one, step 5 (07's step 6 begun: the night past one site): each unit leaves every existing night exactly
 * as it is. The three test parks, at the test door's seed 1, generate these levels to
 * the last field (a hash of the level as JSON), pinned at 3f300c0f before the unit (ii) heap. (The three prebuilt islands,
 * thin, rich and fenced, went with the older island on 2026-12-27: its rules, its doors on the test page and its nights.) A change that means to
 * change a level re-pins here and says so in its commit.
 * Re-pinned at the merge of 2026-12-19: rich, because R170's riding and dearer eggs (ISLAND_RIDING, ISLAND_EGGS)
 * change what the rich island holds at its cut; with both undone the old pin 725b22bd02 holds.
 * Re-pinned by lane/pack, 2026-12-19 (R169 (3)): all six, because BAND_05.woundRoundsPerFight 1.06 -> 1.3 changes each
 * station's `woundRounds` (the second fight's racks); at 1.06 the old pins (377674ef33, 70586d8cee, ee1bbbe4c8,
 * c377cfe284, 3953e790fd, 510ccf86e8) hold.
 */
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { doorNight } from './night-lead.ts'

const PINNED = {
  // Re-pinned by lane/gameplay at its merge of main b7ecd13b (2026-12-20, round twenty-three), on the coordinator's
  // pins for pack's and core's merged parks: five, because round twenty-two's R172 (2) racks (BAND_05.closeRoundsPerRaptor,
  // roundsMost) and R172 (1)'s walk as long as its fights change them; rich holds (the walk leaves it as it was). With
  // those undone main's pins (e0d5da7650, a05ab3e6b8, 73f8d9abf9, 67ef52ab80, a8f315cdde) hold.
  // Re-pinned by the bodies lane (2026-12-21, R212, ruling S): all six, because every night now lays bodies where it draws
  // a kiosk, a parasol's table, flags, a signpost, a station's walls, a sign, a lamp's or a banner's post or a palm, and a
  // job's pad keeps clear of them. With NIGHT_BODIES.on false the pins before (03779478e8, 0a60b5a6bf, abc161b88b,
  // 0ccfc28eed, 22cd45b7ff, de31dec793) hold.
  // Re-pinned at the bodies' rejoin (2026-12-21, R212): all six, because a deck's exhibit sign stands off the walk's line
  // (level/geometry.ts exhibitSignSpot: its board's body had closed a step of the walk) and a piece of the walk's life
  // with a body keeps clear of the board. With NIGHT_BODIES.on false the pins before R212 above still hold (checked);
  // the bodies' own pins were 64b3c8d221, 7c2042d395, 392b3fd1dd, 44f3b074c7, fe667bdc73, 9f3a84d268.
  // Re-pinned 2026-12-21 (R217): all six, because each station's counter has its body. With NIGHT_BODIES.counter null the
  // pins before (9b386494b4, 0b1e6e9af6, b13ab22838, b7afc95bf0, bf927dc7e2, 45b079fdef) hold (checked).
  // Re-pinned 2026-12-27 (494): all six, because each station's desk has its body. With the `#desk` bodies taken out of the
  // level the pins before (a370bf67b4, 88ae627f83, 545090535b, 557b4759f1, 0ec39e8d10, 5a501bd2d9) hold (checked).
  // Re-pinned 2026-12-28 (R445): all three, because a pen's big gate stands at its front, where the day has it, and no longer on the square nearest a walk or a lane. With `front` left out of the pens
  // (frontback/night.ts parkStateOf) the pins before (19c8ee694b, 132cf63d83, bd913df6ae) hold (checked).
  compact: '3133cff7f9',
  sprawling: 'cc8fede482',
  exposed: 'c4759f5375',
} as const

describe('the three places generate the same level (round twenty-one, step 5)', () => {
  for (const [place, pin] of Object.entries(PINNED) as [keyof typeof PINNED, string][]) {
    it(`${place} at seed 1`, () => {
      const level = doorNight(place, 1).level
      expect(createHash('sha1').update(JSON.stringify(level)).digest('hex').slice(0, 10)).toBe(pin)
    })
  }
})
