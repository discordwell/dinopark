import { beforeAll, describe, expect, test } from 'vitest'
import { FOLK, FOLK_WANTS, type Folk } from '../../core/data/folk.ts'
import { SCENERY } from '../../core/data/scenery.ts'
import { act } from '../../core/frontback/actions.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { middleOf, refusedAt } from '../../core/frontback/pieces.ts'
import { folkHere, folkTurns } from '../../core/running/folk.ts'
import { playRunning } from '../../core/running/play.ts'
import { gateOf } from '../../core/running/sights.ts'
import { FOLK_SAYS } from '../../core/view/folkWords.ts'
import { cellCentre } from '../builder/fbScene.ts'
import { createFolkShow, type FolkNow, type FolkShow } from './folk.ts'
import { folkHtml } from './folkCard.ts'

let zoo: FbPark
beforeAll(() => { zoo = { ...playRunning(5, 'optimiser', { days: 6, endsAt: null }).run.park, cashM: 100 } }, 60_000)
const HALF = 40, seen = (): boolean => true
/** The zoo on a turn when somebody is about. */
const when = (who: Folk): FbPark => { for (let day = 0; day < 40; day++) if (folkTurns(5, day).some((f) => f.who === who)) return { ...zoo, day }; throw new Error(who) }
const now = (park: FbPark, run = false): FolkNow => ({ on: 'zoo', site: park, out: folkHere({ park, seed: 5 }), run, gate: cellCentre(gateOf(park)) })
const go = (show: FolkShow, park: FbPark, seconds: number, run = false): void => { for (let t = 0; t < seconds; t += 0.1) show.frame(now(park, run), 0.1, 0.1, HALF, seen) }
const built = (park: FbPark, who: Folk): FbPark => {
  const kind = FOLK_WANTS[who], spot = Array.from({ length: 80 * 120 }, (_, s) => s).find((s) => refusedAt(park, { kind, spot: s, turn: 'south' }) === null)!
  const out = act(park, { type: 'decor', take: [], put: [{ kind, spot, turn: 'south', look: 0, ink: 1 }] })
  if (!out.ok) throw new Error(out.refusal.code)
  return out.park
}

describe('one with something of his own to do', () => {
  test('is found where the rule has him, and pressed there; far off nobody can be pressed', () => {
    for (const who of FOLK) {
      const park = when(who), show = createFolkShow(), page = (k: number) => (x: number, z: number, y: number) => ({ x: x * k, y: (z - y) * k })
      go(show, park, 1)
      const him = show.find(who)!
      expect(show.under({ x: him.x * 10, y: (him.z - 1) * 10 }, page(10))).toBe(who)
      expect(show.under({ x: him.x, y: him.z - 1 }, page(1))).toBeNull()
    }
  })
  test('walks to what is built for him before the player’s eyes, stands on it, and goes back to the grass when it is taken up', () => {
    const park = when('gazer'), show = createFolkShow(), y = (): number => show.views().find((v) => v.key === 'folk:gazer')!.at.y
    go(show, park, 1)
    const was = show.find('gazer')!, there = built(park, 'gazer'), deck = middleOf(there.decor!.at(-1)!)
    go(show, there, 0.3)
    expect(show.where().find((w) => w.who === 'gazer')!.walks).toBe(true)
    expect(Math.hypot(show.find('gazer')!.x - was.x, show.find('gazer')!.z - was.z)).toBeLessThan(8)
    go(show, there, 90)
    const at = show.find('gazer')!
    expect(show.where().find((w) => w.who === 'gazer')!.at).toBe('telescope')
    expect(Math.hypot(at.x - deck.x, at.z - deck.z)).toBeLessThan(4)
    expect(y()).toBeGreaterThan(0.8)
    expect(show.has().has(there.decor!.at(-1)!.id)).toBe(true)
    go(show, park, 90)
    expect(show.where().find((w) => w.who === 'gazer')!.at).toBeNull()
    expect(y()).toBeLessThan(0.3)
  })
  test('the small girl swings where no family’s child has the seat, and waits before it while both are taken', () => {
    const park = when('small'), there = built(park, 'small'), show = createFolkShow(), piece = there.decor!.find((p) => p.kind === 'swing')!, still = { sways: new Map(), coats: [] }
    const at = (seats: readonly boolean[]): { y: number; sways: readonly (readonly number[])[] } => {
      let high = 0, most: readonly (readonly number[])[] = []
      for (let t = 0; t < 4; t += 0.1) { show.frame({ ...now(there), seats: () => seats }, 0.1, 0.1, HALF, seen); high = Math.max(high, show.views().find((v) => v.key === 'folk:small:small')!.at.y); const s = [...show.swings(still).sways.values()]; if (s.length) most = s }
      return { y: high, sways: most }
    }
    go(show, there, 90)
    expect(show.find('small')!.out.piece!.id).toBe(piece.id)
    const alone = at([])
    expect(alone.y).toBeGreaterThan(0.3)
    expect(alone.sways[0]![1]).not.toBe(0)
    expect(at([true, true]).sways).toEqual([])
    expect(show.views().find((v) => v.key === 'folk:small:small')!.at.y).toBeLessThan(0.2)
  })
  test('runs when an animal is out, is gone, and is there again after it', () => {
    const park = when('painter'), show = createFolkShow()
    go(show, park, 1)
    go(show, park, 1, true)
    expect(show.views().filter((v) => v.key.startsWith('folk:')).every((v) => v.clip === 'run')).toBe(true)
    go(show, park, 90, true)
    expect(show.where()).toEqual([])
    go(show, park, 90)
    expect(show.find('painter')).not.toBeNull()
  })
  test('has a window with one line and one button that says what it costs; without the money it cannot be pressed', () => {
    for (const who of FOLK) {
      const html = folkHtml(who, 50, 'data-action="build"', ''), price = SCENERY[FOLK_WANTS[who]].priceM * 1000
      expect(html.match(/<button/g)!.length).toBe(1)
      expect(html).toContain(`$${Math.round(price)}K`)
      expect(FOLK_SAYS[who].line.split(' ').length).toBeLessThanOrEqual(12)
      expect(folkHtml(who, 0, 'data-action="build"', '')).toContain('disabled')
    }
  })
})
