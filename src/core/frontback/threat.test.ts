import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Terrain } from '../../contract/park.ts'
import { THREAT } from '../data/frontBack.ts'
import { act, type Action } from './actions.ts'
import { N, cellOf, newFbPark, type FbPark } from './park.ts'
import { playGame } from './play.ts'
import { PLAYERS } from './players.ts'
import { threatOf } from './threat.ts'

const flat = (): Terrain[] => Array.from({ length: N }, () => 'open' as Terrain)
const ok = (p: FbPark, a: Action): FbPark => {
  const out = act(p, a)
  if (!out.ok) throw new Error(`refused ${JSON.stringify(out.refusal)}`)
  return out.park
}

describe('R148, the threat meter ("The game will lie to you and give you a threat meter")', () => {
  it('reads 0 with no pen, and from the first pen moves with what is built: hunters and big animals up, fences, keepers and stations down', () => {
    let p: FbPark = { ...newFbPark(1, flat()), round: 3, cashM: 500 }
    expect(threatOf(p)).toBe(0)
    p = ok(p, { type: 'pen', species: 'gallimimus', corner: cellOf(2, 8), turn: 'east', fence: 'wire' })
    const one = threatOf(p)
    expect(one).toBeGreaterThan(0)
    const hunter = ok(p, { type: 'pen', species: 'velociraptor', corner: cellOf(8, 8), turn: 'west', fence: 'wire' })
    expect(threatOf(hunter)).toBeGreaterThan(one)
    const grazer = ok(p, { type: 'pen', species: 'stegosaurus', corner: cellOf(8, 8), turn: 'west', fence: 'wire' })
    expect(threatOf(grazer)).toBeLessThan(threatOf(hunter))
    expect(threatOf(ok(hunter, { type: 'fence', id: 3, fence: 'moat' }))).toBeLessThan(threatOf(hunter))
    const station = ok(hunter, { type: 'building', kind: 'station', corner: cellOf(12, 12), turn: 'south' })
    expect(threatOf(station)).toBeLessThan(threatOf(hunter))
    expect(threatOf(station)).toBeLessThanOrEqual(1)
  })

  it('nothing that decides the cut, the bell or a day reads it', () => {
    const dir = new URL('.', import.meta.url)
    const readers = readdirSync(dir).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts') && f !== 'threat.ts')
      .filter((f) => /from '\.\/threat\.ts'/.test(readFileSync(new URL(f, dir), 'utf8')))
    expect(readers).toEqual([])
  })

  it("never warns of the attack: over the scripted players' runs, the days before the cut read no higher than the days before another round's end", () => {
    for (const player of PLAYERS) {
      for (let seed = 1; seed <= 4; seed++) {
        const byRound = new Map<number, number[]>()
        let cur: FbPark | null = null
        const g = playGame(seed, player, (before, _a, after) => {
          if (cur && cur.day !== before.day) byRound.set(cur.round, [...(byRound.get(cur.round) ?? []), threatOf(cur)])
          cur = after
        })
        const cut = g.cut!.attack!.round
        if (cur) byRound.set(cut, [...(byRound.get(cut) ?? []), threatOf(g.cut!)])
        const atCut = Math.max(...byRound.get(cut)!)
        const elsewhere = Math.max(...[...byRound].filter(([r]) => r !== cut).flatMap(([, xs]) => xs))
        expect(atCut, `${player} ${seed}`).toBeLessThanOrEqual(elsewhere)
      }
    }
    expect(THREAT.most).toBeGreaterThan(0)
  })
})
