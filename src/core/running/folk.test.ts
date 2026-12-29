import { beforeAll, describe, expect, test } from 'vitest'
import { FOLK, FOLK_ABOUT, FOLK_THINGS, FOLK_WANTS } from '../data/folk.ts'
import { SCENERY } from '../data/scenery.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { act } from '../frontback/actions.ts'
import { KIND, cellOf, inParcel, type FbPark } from '../frontback/park.ts'
import { hasCome, refusedAt, spotUnder } from '../frontback/pieces.ts'
import { seenCells } from '../frontback/rules.ts'
import { folkOut, folkTurns, type FolkGround, type FolkOut } from './folk.ts'
import { playRunning } from './play.ts'

let zoo: FbPark
beforeAll(() => { zoo = { ...playRunning(5, 'optimiser', { keepers: 'back', days: 6, endsAt: null }).run.park, cashM: 100 } }, 60_000)
const ground = (site: FbPark, on = 'zoo'): FolkGround => { const home = seenCells(site); return { on, site, reached: (c) => home[c]! >= 0 } }
const cellUnder = (p: { readonly x: number; readonly z: number }): number => cellOf(Math.floor(p.x / M), Math.floor(p.z / M))
/** The first turn on which somebody is about in this zoo. */
const turnOf = (who: FolkOut['who'], site: FbPark): number => { for (let t = 0; t < 60; t++) if (folkOut([ground(site)], 5, t).some((o) => o.who === who)) return t; throw new Error(who) }

test('never more than three are about, nobody twice, and each of the ten has come within ten changes', () => {
  for (let seed = 1; seed < 40; seed++) {
    const met = new Set<string>()
    for (let turn = 0; turn < 40; turn++) {
      const now = folkTurns(seed, turn).map((f) => f.who)
      expect(now.length).toBeLessThanOrEqual(3)
      expect(new Set(now).size).toBe(now.length)
      if (turn < 10 * FOLK_ABOUT.stays / FOLK_ABOUT.most + FOLK_ABOUT.stays) now.forEach((w) => met.add(w))
    }
    expect([...met].sort()).toEqual([...FOLK].sort())
  }
})

describe('in a zoo', () => {
  test('whoever has nothing yet stands on open grass of his, and is there on every turn', () => {
    for (let turn = 0; turn < 30; turn++) {
      const out = folkOut([ground(zoo)], 5, turn)
      expect(out.length).toBe(3)
      for (const o of out.filter((x) => !x.piece)) { const c = cellUnder(o.at); expect([zoo.kind[c], zoo.terrain[c], inParcel(zoo, c)]).toEqual([KIND.free, 'open', true]) }
    }
  })
  test('building somewhere else leaves everybody where he is; building on his place moves him alone', () => {
    const turn = turnOf('gazer', zoo), was = folkOut([ground(zoo)], 5, turn), gazer = was.find((o) => o.who === 'gazer')!
    const lay = (at: FolkOut['at']): FbPark => { const out = act(zoo, { type: 'decor', take: [], put: [{ kind: 'flowers', spot: spotUnder(at.x, at.z), turn: 'south', look: 0, ink: 0 }] }); if (!out.ok) throw new Error(out.refusal.code); return out.park }
    const other = lay(was.find((o) => o.who !== 'gazer' && !o.piece)!.at)
    expect(folkOut([ground(other)], 5, turn).find((o) => o.who === 'gazer')!.at).toEqual(gazer.at)
    const after = folkOut([ground(lay(gazer.at))], 5, turn)
    expect(after.find((o) => o.who === 'gazer')!.at).not.toEqual(gazer.at)
    expect(after.filter((o) => o.who !== 'gazer').map((o) => o.at)).toEqual(was.filter((o) => o.who !== 'gazer').map((o) => o.at))
  })
  test('what he builds for one is paid once, stands as any piece, stays in the tray when it is taken up, and that one comes to it again', () => {
    for (const who of FOLK) {
      const kind = FOLK_WANTS[who]
      if (kind === 'swing') continue
      expect(hasCome(zoo, kind)).toBe(false)
      const spot = Array.from({ length: 80 * 120 }, (_, s) => s).find((s) => refusedAt(zoo, { kind, spot: s, turn: 'south' }) === null)!
      const out = act(zoo, { type: 'decor', take: [], put: [{ kind, spot, turn: 'south', look: 0, ink: 1 }] })
      if (!out.ok) throw new Error(out.refusal.code)
      expect(out.park.cashM).toBeCloseTo(zoo.cashM - SCENERY[kind].priceM, 6)
      expect(hasCome(out.park, kind)).toBe(true)
      const piece = out.park.decor!.at(-1)!, times = Array.from({ length: 60 }, (_, t) => folkOut([ground(out.park)], 5, t).find((o) => o.who === who)).filter((o) => o !== undefined)
      expect(times.length).toBeGreaterThan(5)
      for (const o of times) expect(o.piece?.id).toBe(piece.id)
      const up = act(out.park, { type: 'decor', take: [piece.id], put: [] })
      if (!up.ok) throw new Error(up.refusal.code)
      expect(up.park.decor!.some((p) => p.kind === kind)).toBe(false)
      expect(hasCome(up.park, kind)).toBe(true)
      expect(folkOut([ground(up.park)], 5, turnOf(who, zoo)).find((o) => o.who === who)!.piece).toBeNull()
    }
    expect(FOLK_THINGS.length).toBe(9)
  })
})

test('on the island all of its areas together have three', () => {
  const grounds = [ground(zoo, 'a'), ground({ ...zoo, mapSeed: 9 }, 'b'), ground(zoo, 'c')], on = new Set<string>()
  for (let turn = 0; turn < 30; turn++) { const out = folkOut(grounds, 5, turn); expect(out.length).toBe(3); out.forEach((o) => on.add(o.on)) }
  expect(on.size).toBe(3)
})
