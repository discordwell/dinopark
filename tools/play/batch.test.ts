// The batch runner (tools/play/batch.ts): many nights through the native tool, one row each, the same rows every time.
import { PISTOL } from '../../src/core/data/mapNight.ts'
import { describe, expect, it } from 'vitest'
import { playNight } from '../night-measure.ts'
import { batchTable, byLooks, parseSeeds, playOne, policyNamed, type BatchOptions } from './batch.ts'
import { nightAtTheDoor } from './night.ts'

const OPTIONS: BatchOptions = { reactionMs: 250, switches: {}, racks: 'full', minutes: 45, out: null }

describe('the batch runner', () => {
  it("plays a scripted player's night as it plays driving the core, and the table counts it", async () => {
    const firstTimer = await policyNamed('firstTimer')
    const row = playOne(firstTimer, 'compact', undefined, OPTIONS)
    const direct = playNight(nightAtTheDoor('compact').act, 'firstTimer')
    expect(direct.final.act).toBe('ending')
    expect(row.summary.ended).toBe(direct.final.act === 'ending' ? direct.final.card.ending : null)
    expect(row.summary.endedBy).toBe('the night')
    const table = batchTable(firstTimer, [row], OPTIONS)
    expect(table).toContain('it sees the whole state: no row is what a person would do')
    expect(table).toMatch(new RegExp(`compact\\s+${row.seed}\\s+${row.summary.ended}\\s+${row.summary.minutes.toFixed(2)}\\s+${row.summary.rounds.fired}\\s`))
  }, 240_000)

  it('stops a night a policy never ends at the minutes given, and gives the same row twice', () => {
    const turner = byLooks('turner', (look) => (look.tick < 30 * 40 ? 'do=turn&deg=30&ms=2000' : 'do=walk&dir=12&ms=3000'))
    const o = { ...OPTIONS, minutes: 2 }
    const first = playOne(turner, 'thin', 7, o)
    expect(first.summary.minutes).toBe(2)
    expect(first.summary.endedBy).toBe('op=end')
    expect(playOne(turner, 'thin', 7, o)).toEqual(first)
    expect(batchTable(turner, [first], o)).toContain('none (stopped at 2 min)')
  }, 120_000)

  // R191 (4), (6): a player who runs dry and walks on, on the map's night, can be asked for.
  it('plays a night with every rack empty on the rounds the player starts with, and counts the minutes dry', async () => {
    const firstTimer = await policyNamed('firstTimer')
    const o: BatchOptions = { ...OPTIONS, switches: { way: 'map' }, racks: 'empty' }
    const empty = playOne(firstTimer, 'compact', 1, o).summary
    const full = playOne(firstTimer, 'compact', 1, { ...o, racks: 'full' }).summary
    expect(empty.ended).not.toBeNull()
    // With the racks full this first-timer was once dry 20.4 minutes (Addendum 33, item 5), and this line asked for
    // more than 5. Gameplay's R191 (4) (a pack that hurt you goes back to its food) took that to none on this night, so
    // the count is held the other way: empty racks leave him dry longer than full ones (the coordinator, candidate 78).
    expect(empty.dryMinutes).toBeGreaterThan(full.dryMinutes)
    // With every rack empty he can fire no more than the pistol's rounds. (Until 2026-12-20 this also asked for fewer shots
    // than with full racks; one night's count moves with every change to the walk: the map's night's bodies (R199) and the
    // lie's order (R196) left this first-timer firing 7 and 4 with full racks, never dry, and the empty night its 7.)
    expect(empty.rounds.fired).toBeLessThanOrEqual(PISTOL.rounds)
    expect(empty.longestDryMinutes).toBeGreaterThan(1)
    expect(empty.jobsDone).toBeGreaterThan(0)
    expect(batchTable(firstTimer, [{ place: 'compact', seed: 1, summary: empty }], o)).toContain('every rack empty')
  }, 240_000)

  it('reads seeds as ranges and lists', () => {
    expect(parseSeeds('1-3,9')).toEqual([1, 2, 3, 9])
    expect(parseSeeds('-')).toEqual([undefined])
    expect(() => parseSeeds('a')).toThrow(/--seeds/)
  })
})
