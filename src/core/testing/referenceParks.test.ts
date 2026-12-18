import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { asOpenPark } from '../park/commands.ts'
import { walkCheck } from '../park/facts.ts'
import { decodeSave } from '../save.ts'
import { atTheDoor, cutAt } from './cut.ts'
import { nightLine, playNight } from './night.ts'
import { REFERENCE_PARK_NAMES, referenceParkFile } from './referenceParks.ts'

const REGENERATE = 'regenerate them with `node tools/reference-parks.ts`'
const load = (name: string) => decodeSave(readFileSync(join(import.meta.dirname, '..', '..', '..', 'public', referenceParkFile(name as never)), 'utf8'))

describe.each(REFERENCE_PARK_NAMES)('the reference park %s', (name) => {
  it('loads as a saved game does, a legal park at the moment the bell would ring', () => {
    const save = load(name)
    if (!save.ok) throw new Error(`public/${referenceParkFile(name)} does not load (${save.reason}): ${REGENERATE}`)
    const { game } = save
    expect(game.act).toBe('operations')
    if (game.act !== 'operations') return
    expect(game.ops.phase.phase).toBe('betweenDays')
    expect(game.ops.day).toBe(game.ops.lastDay)
    expect(asOpenPark(game.park)).not.toBeNull()
    expect(walkCheck(game.park).ok).toBe(true)
  })

  it('cuts to the breach with nothing supplied, and both scripted night players reach an ending, from the cut and from the door', () => {
    const save = load(name)
    if (!save.ok) throw new Error(`public/${referenceParkFile(name)} does not load: ${REGENERATE}`)
    const cut = cutAt(save.game)
    expect(cut.supplied).toEqual([])
    const door = atTheDoor(cut.act)
    expect(door.breach.opening?.beat).toBe('map')
    expect(door.breach.map).toBeNull()
    for (const profile of ['skilled', 'firstTimer'] as const) {
      const night = playNight(cut.act, profile)
      // The gameplay lane holds these against the difficulty band.
      console.log(`reference park ${name}, the ${profile} player: ${nightLine(night)}`)
      expect(night.ending).not.toBeNull()
    }
    expect(playNight(door, 'skilled').ending).not.toBeNull()
  }, 300_000)
})
