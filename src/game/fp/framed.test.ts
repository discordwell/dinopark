// Lane/actors round seventeen, step 1 (R160: "a face crosses only when its man dies in the player's frame"; stranger W, night
// 612: "I fired at the screaming raptor in front of me and it went white and dropped dead, and at the same instant the third
// portrait got a red X; I never saw a guard run in or fall"): over the scripted player's first saves on each test park, the
// man's scene posed as the screen poses it (framed-run.ts play), a face never crosses in the row for a man the frame has not
// held: by the tick his face crosses he has stood SEEN_ROWS rows or more on the print, clear of the hands and the HUD, for
// HELD_SECONDS. Played with the look still, and as W played it: a round fired where you look the tick after the save lands,
// which meets the striker the scene has just taken (R135 (2): where it stood the quarter second before).
import { describe, expect, it } from 'vitest'
import { REFERENCE_PARK_NAMES } from '../../core/testing/referenceParks.ts'
import { findSaves, play } from '../../../tools/actors/framed-run.ts'

/** The test's measure: a second on the print (stranger K's rule for what kills you, R154), held before his face crosses. */
const HELD_SECONDS = 1

describe('a face crosses only for a man the frame held (R160, stranger W n612)', () => {
  for (const park of REFERENCE_PARK_NAMES) {
    it(`${park}: each of the first saves, still and with W's round into the striker`, () => {
      const found = findSaves(park, ['backTurner'], 15, 2)
      expect(found.length).toBeGreaterThan(0)
      for (const f of found) {
        for (const fireAfter of [undefined, 1]) {
          const row = play(f, 'rules', 'still', fireAfter)
          expect(row, `${park} ${f.profile} at ${f.before.breach.tick}`).not.toBeNull()
          const where = `${park} ${row!.scene} at ${row!.at.toFixed(0)} s${fireAfter === undefined ? '' : ', fired on it'}`
          expect(row!.heldAtCross, `${where}: his face crossed by his down`).not.toBeNull()
          expect(row!.heldAtCross!, `${where}: held when his face crossed`).toBeGreaterThanOrEqual(HELD_SECONDS)
        }
      }
    }, 120_000)
  }
})
