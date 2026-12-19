// 05 step 8 (rule 12): the night reads the band. Core round six's (2), asks/gameplay.md 2026-12-18T21:25Z: the old
// 04 section 7 (2) hold that kept six-round parks' hunter fences shut is deleted ("the band never moves a fence");
// who is out is as built, and the band keeps the park's own packs asleep instead, so the raptors in play are its count.
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../contract/game.ts'
import { seedOf } from '../core/ids.ts'
import { FENCES } from '../core/data/parts.ts'
import { SPECIES } from '../core/data/species.ts'
import { nightOf } from '../core/frontback/night.ts'
import { parkAtRound } from '../core/frontback/play.ts'
import { generateWithBand } from './generate.ts'
import { runToBreach } from '../core/scripted/run.ts'
import { spawnActors } from '../core/breach/animals/spawn.ts'

describe('05 rule 12: the band in the night', () => {
  it('six-round parks: every animal stronger than its fence is out, and the raptors in play are the band\'s count', () => {
    for (const seed of [1, 3, 30]) {
      const act = nightOf(parkAtRound(seed, 'follower', 6), seedOf(seed)).act as BreachAct
      const { level, band } = generateWithBand(act.park, act.risk, act.seed)
      for (const pen of act.park.pens) {
        if (SPECIES[pen.species].breach.strength <= FENCES[pen.tier].ties) continue
        expect(level.animals.find((a) => a.pen === pen.id)?.state, `follower ${seed}: pen ${pen.id}`).not.toBe('held')
      }
      // 05 rule 1: the door's pair is the last pack placed, beside the band's.
      const inPlay = level.packs.slice(0, -1).filter((p) => p.species !== 'compy').reduce((n, p) => n + p.count, 0)
      expect(inPlay, `follower ${seed}`).toBe(band.served)
    }
  }, 120_000)

  // Found on twistAware 2 (round fourteen): the band's job at the lab's door stood on the open keeper tunnel's
  // mouth, where use takes you underground, so the skilled night pulled at it for an hour and never ended.
  it('no job stands where use takes you underground', () => {
    const s = runToBreach({ seed: seedOf(2), persona: 'twistAware', maxInputs: 400_000 }).final
    if (s.act !== 'breach') throw new Error('no breach')
    const mouths = s.level.tunnels.filter((t) => t.open).flatMap((t) => [t.labDoor, t.hatch])
    expect(mouths.length).toBeGreaterThan(0)
    for (const r of s.level.relays) expect(mouths, `relay ${r.id}`).not.toContain(r.cell)
  }, 120_000)

  // 05 rule 8 (step 7): the big one is the band's: the headline when it is a large animal no moat holds, else the
  // strongest large animal out; it has no actor, the night's headline state is it.
  it('the big one is the band\'s, and no actor stands for it', () => {
    for (const seed of [1, 3, 30]) {
      const act = nightOf(parkAtRound(seed, 'follower', 6), seedOf(seed)).act as BreachAct
      const { level, band } = generateWithBand(act.park, act.risk, act.seed)
      expect(level.bigOne?.pen ?? null, `follower ${seed}`).toBe(band.bigOne)
      if (level.bigOne === undefined) continue
      expect(SPECIES[level.bigOne.species].breach.role.kind).toBe('large')
      expect(level.animals.find((a) => a.pen === level.bigOne?.pen)?.state).not.toBe('held')
      expect(spawnActors(level).some((a) => a.pen === level.bigOne?.pen)).toBe(false)
    }
  }, 120_000)
})
