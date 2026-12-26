/**
 * Regression (2026-12-26, playtest far-7, who plays by ear, bitten twice in one night "with no snap in the second before"): the warning of a crouch
 * lasted eight tenths of a second from its beginning, however long the crouch, and one animal's silenced the next of its pack. Of 55 bites in six
 * scripted nights 3 had no snap and 18 had it more than a second early (tools/play/warned.ts).
 */
import { describe, expect, it } from 'vitest'
import { createTells } from './tells.ts'

/** The snaps heard, by who, of animals crouched from `from` for `seconds`, looked at every fiftieth of a second as a frame does. */
function snaps(crouches: readonly { readonly key: string; readonly from: number; readonly seconds: number }[]): { key: string; at: number }[] {
  const tells = createTells<string>(), out: { key: string; at: number }[] = []
  for (let now = 0; now < 8; now += 0.02)
    for (const t of tells.heard(crouches.filter((c) => now >= c.from && now < c.from + c.seconds).map((c) => ({ key: c.key, left: c.from + c.seconds - now })), now)) out.push({ key: t.key, at: now + t.seconds })
  return out
}

describe('a crouch is heard to its end', () => {
  it('its snap falls as it springs, however long it crouches', () => {
    for (const seconds of [0.4, 0.8, 1.6, 2.6]) {
      const heard = snaps([{ key: 'a', from: 1, seconds }])
      expect(heard).toHaveLength(1)
      expect(Math.abs(heard[0]!.at - (1 + seconds))).toBeLessThan(0.05)
    }
  })
  it('the second of a pair has its own, right after the first', () => {
    expect(snaps([{ key: 'a', from: 1, seconds: 0.5 }, { key: 'b', from: 1.4, seconds: 0.7 }]).map((s) => s.key)).toEqual(['a', 'b'])
  })
  it('one that has to gather itself again is heard again', () => {
    expect(snaps([{ key: 'a', from: 1, seconds: 0.6 }, { key: 'a', from: 3, seconds: 0.6 }])).toHaveLength(2)
  })
})
