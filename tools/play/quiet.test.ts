// R215: the lost player's misreads are the night's own, and the measure hears what the engine plays.
import { describe, expect, it } from 'vitest'
import { FRESH_MIND } from '../../src/core/scripted/breachBot.ts'
import { freshWayMind } from '../../src/core/scripted/mapReader.ts'
import { LOST, lostPolicy, misread, unitOf } from './lost.ts'
import { quietNight } from './quiet.ts'
import { nightAtTheDoor } from './night.ts'

describe('the lost player (tools/play/lost.ts)', () => {
  const way = freshWayMind(nightAtTheDoor('compact', 1, { way: 'map' }).act.breach)
  const mind = { ...FRESH_MIND, way }

  it('misreads the fan after about LOST.misreadShare of its readings, the same for the same seed and count', () => {
    const turned = Array.from({ length: 400 }, (_, k) => misread(mind, 7, k).way!.yawOff !== 0)
    expect(turned.filter(Boolean).length / turned.length).toBeGreaterThan(LOST.misreadShare - 0.1)
    expect(turned.filter(Boolean).length / turned.length).toBeLessThan(LOST.misreadShare + 0.1)
    expect(Array.from({ length: 400 }, (_, k) => misread(mind, 7, k).way!.yawOff !== 0)).toEqual(turned)
    expect(unitOf('7:3')).toBe(unitOf('7:3'))
  })

  it('a misread turns only its belief of where it faces, a quarter or half turn', () => {
    for (let k = 0; k < 50; k++) {
      const after = misread(mind, 3, k).way!
      expect(after.offset).toEqual(way.offset)
      expect([0, Math.PI / 2, -Math.PI / 2, Math.PI, -Math.PI].some((a) => Math.abs(after.yawOff - a) < 1e-9)).toBe(true)
    }
  })
})

describe('the measure (tools/play/quiet.ts)', () => {
  it("hears the pair that feeds by compact's door in a lost player's first two minutes, and counts the night", () => {
    const row = quietNight(lostPolicy(1), 'compact', 1, 2)!
    expect(row.minutes).toBeCloseTo(2, 1)
    expect(row.spans[0]!.heard).toBeGreaterThan(0)
    expect(row.silent.minutes).toBeLessThanOrEqual(2)
    expect(row.metres).toBeGreaterThan(50)
  }, 120_000)
})
