/**
 * lane/pack, 2026-12-19: a whole night under each fight to its ending (notes/design/round-6/pack.md): the first-timer on the
 * compact test park from the door, today's fight and the second (the test door's `&fight=wound`).
 */
import { describe, expect, it } from 'vitest'
import { withFight } from '../breach/animals/pack.ts'
import { playNight } from '../../../tools/night-measure.ts'
import { doorNight } from '../../../tools/night-lead.ts'

describe('a night under each fight ends', () => {
  for (const fight of ['today', 'wound'] as const) {
    it(`the first-timer escapes compact night 1 under ${fight === 'today' ? "today's fight" : 'the second fight'}`, () => {
      const door = doorNight('compact', 1)
      const pack = new Map<string, number>()
      const { final, ticks } = playNight(fight === 'today' ? door : withFight(door, fight), 'firstTimer', (t) => {
        for (const e of t.events) if (e.kind.startsWith('pack') && e.kind !== 'packAlerted') pack.set(e.kind, (pack.get(e.kind) ?? 0) + 1)
      })
      expect(final.act, `still in the night after ${(ticks / 1800).toFixed(1)} minutes`).toBe('ending')
      if (final.act === 'ending') expect(final.card.ending).toBe('escape')
      // The tick emits the second fight's events for the view and the sound, and none under today's.
      if (fight === 'today') expect([...pack.keys()]).toEqual([])
      else for (const kind of ['packWounded', 'packRuns', 'packFollows']) expect(pack.get(kind) ?? 0, kind).toBeGreaterThan(0)
    }, 300_000)
  }
})
