/**
 * Sound fifteen: the map's night's sounds (the way lane's events, src/contract/way.ts WayEvent), heard as each event's.
 */
import { describe, expect, it } from 'vitest'
import type { GameEvent } from '../../contract/game.ts'
import { soundsFor, type BreachHearing } from '../../core/view/sounds.ts'

const hearing = (rounds: number): BreachHearing => ({ actorAt: () => null, packAt: () => null, armed: true, rounds })
const heard = (e: object, rounds = 5): string[] => soundsFor([e] as unknown as GameEvent[], hearing(rounds)).map((c) => c.sound)

describe("the map's night by ear", () => {
  it("fires the pistol as the pistol, its last round with the slide locked back, and today's rifle as the rifle", () => {
    const shot = { kind: 'shot', from: { x: 0, z: 0 }, to: { x: 0, z: -20 }, hit: null }
    expect(heard({ ...shot, gun: 'pistol' }, 3)).toEqual(['pistol.shot'])
    expect(heard({ ...shot, gun: 'pistol' }, 0)).toEqual(['pistol.lock'])
    expect(heard({ ...shot, gun: 'rifle' }, 0)).toEqual(['rifle.shot'])
    expect(heard(shot, 0)).toEqual(['rifle.shot'])
  })

  // Addendum 32 (4): a cold player in step mode heard their own rifle `ahead near`, not `at you`.
  it('fires your own gun at you, with no place', () => {
    const shot = { kind: 'shot', from: { x: 30, z: -8 }, to: { x: 30, z: -28 }, hit: null }
    for (const gun of ['pistol', 'rifle', undefined]) for (const rounds of [0, 3]) {
      const cues = soundsFor([{ ...shot, ...(gun ? { gun } : {}) }] as unknown as GameEvent[], hearing(rounds))
      expect(cues.map((c) => c.at)).toEqual([null])
    }
  })

  it('hears the paper, the pencil, your hands and what you find, each from where it is', () => {
    expect(heard({ kind: 'mapUp' })).toEqual(['map.up'])
    expect(heard({ kind: 'mapDown' })).toEqual(['map.down'])
    expect(heard({ kind: 'checkpoint', beat: 'pistol' })).toEqual(['pistol.take'])
    expect(heard({ kind: 'checkpoint', beat: 'map' })).toEqual(['map.up'])
    expect(heard({ kind: 'rings', why: 'crossed' })).toEqual(['map.pencil'])
    expect(heard({ kind: 'drawn', gun: 'rifle', rounds: 4 })).toEqual(['gun.draw'])
    expect(heard({ kind: 'rifleTaken', rounds: 6 })).toEqual(['rack.take'])
    expect(heard({ kind: 'points', shown: true })).toEqual(['ui.click'])
    for (const [kind, sound] of [['wrecksFound', 'wreck.creak'], ['gateShut', 'door.barred'], ['gateUnlocks', 'door.open']] as const) {
      const cues = soundsFor([{ kind, at: { x: 40, z: -12 } }] as unknown as GameEvent[], hearing(5))
      expect(cues.map((c) => [c.sound, c.at?.x, c.at?.z])).toEqual([[sound, 40, -12]])
    }
    // R335: it opens on its rails and is home in its piers as he comes to it.
    expect(soundsFor([{ kind: 'gateOpens', at: { x: 40, z: -12 } }] as unknown as GameEvent[], hearing(5)).map((c) => [c.sound, c.at?.x, c.at?.z])).toEqual([['gate.roll', 40, -12], ['gate.slam', 40, -12]])
    expect(soundsFor([{ kind: 'radio', at: { x: 3, z: 4 }, why: 'storm' }] as unknown as GameEvent[], hearing(5)).map((c) => [c.sound, c.at?.x])).toEqual([['radio.chatter', 3]])
    // The lockdown is the character's wordless moment; nothing in the night sounds for it.
    expect(heard({ kind: 'lockdown', at: 'town' })).toEqual([])
  })
})
