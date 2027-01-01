/** What the hand says of a piece of the garden is so, and what it marks does it (three fresh players of the finished zoo, 2026-12-23). */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Terrain } from '../../contract/park.ts'
import { TUNNELS } from '../data/frontBack.ts'
import type { SceneryKind } from '../data/scenery.ts'
import { act, type Action, type Put } from '../frontback/actions.ts'
import { reading } from '../frontback/hand.ts'
import { N, cellOf, isLane, isPath, newFbPark, type FbPark } from '../frontback/park.ts'
import { cellOfSpot, cornerSpot, spotAt } from '../frontback/pieces.ts'
import { readingOf } from '../frontback/rides.ts'
import { screenFor, screenWanted } from '../frontback/screen.ts'
import { hiddenBy, seenFrom } from '../frontback/scenery.ts'
import { playRunning } from '../running/play.ts'
import { settled } from '../running/rounds.ts'
import { darkWalk, gardenList, goldRow, plantSays, type Decor } from './gardenView.ts'
import { GARDEN_SAYS, HEDGE_FIRST, HEDGE_NEED } from './gardenWords.ts'
import { firstWith, untilSeen } from '../testing/isleWith.ts'

const put = (kind: SceneryKind, spot: number): Put => ({ kind, spot, turn: 'south', look: 0, ink: 0 })
const lay = (...pieces: Put[]): Decor => ({ type: 'decor', put: pieces, take: [] })
const done = (park: FbPark, a: Action): FbPark => { const out = act(park, a); if (!out.ok) throw new Error(JSON.stringify(out.refusal)); return out.park }
const said = (park: FbPark, kind: SceneryKind, a: Decor): string[] => plantSays(park, kind, a, act(park, a)).map((l) => l.text)
/** A zoo with one pen and its walk; `ground` changes what lies about it. */
const zoo = (ground: (c: number) => Terrain = () => 'open'): FbPark =>
  done({ ...newFbPark(1, Array.from({ length: N }, (_, c) => ground(c))), round: 2, cashM: 200, sightlines: true }, { type: 'pen', species: 'triceratops', corner: cellOf(10, 4), turn: 'south', fence: 'wire' })

describe('a thing worth seeing', () => {
  // zoo-1, step 374: "No walk goes by here", of a fountain one step from the path, behind a wood.
  it('says that trees hide it, where they do', () => {
    const bare = zoo(), walk = [...bare.kind.keys()].filter((c) => isPath(bare.kind[c]!))
    let hidden = 0
    const wood = zoo((c) => (walk.includes(c) ? 'open' : 'forest'))
    for (let y = 0; y < 80; y += 2) for (let x = 0; x < 120; x += 2) {
      const a = lay(put('fountain', spotAt(x, y))), out = act(wood, a)
      if (!out.ok || seenFrom(out.park, a.put[0]!).length || hiddenBy(out.park, a.put[0]!) !== 'trees') continue
      hidden++
      expect(said(wood, 'fountain', a)).toContain(GARDEN_SAYS.behind.trees)
    }
    expect(hidden).toBeGreaterThan(0)
  })
})

describe('lamps', () => {
  // zoo-3, steps 419 to 439: "10 more lamps would light the walk to Bluebell", and it said ten after six.
  it('on the squares that are marked bring the count on each time, till the walk is lit', () => {
    let park = zoo()
    const at = { x: 0, z: 0 }, first = darkWalk(park, at)!
    expect(first.dark.length).toBeGreaterThan(4)
    let was = first.lit
    for (let i = 0; i < 60; i++) {
      const way = darkWalk(park, at)
      if (!way) break
      // Beside the first dark square, wherever a lamp may stand.
      const x = (way.dark[0]! % 30) * 4, y = Math.floor(way.dark[0]! / 30) * 4
      const spots = Array.from({ length: 64 }, (_, k) => spotAt(x - 2 + (k % 8), y - 2 + Math.floor(k / 8))).filter((s) => s >= 0)
      const next = spots.map((s) => act(park, lay(put('lamp', s)))).find((o) => o.ok && (darkWalk(o.park, at)?.dark[0] ?? -1) !== way.dark[0])
      if (!next?.ok) throw new Error('no lamp lights it')
      park = next.park
      const now = darkWalk(park, at)
      if (now) { expect(now.lit).toBeGreaterThan(was); was = now.lit }
    }
    expect(darkWalk(park, at)).toBeNull()
    expect(reading(park).pens[0]!.walk.lit).toBe(true)
  })
})

describe('the gold spots', () => {
  // zoo-2, steps 583 to 636: 25 tries for the last line at Rook's.
  it('hide the works from the guests they name, all of them planted', () => {
    let rows = 0
    for (const seed of [2, 3, 5]) {
      const park: FbPark = { ...settled(playRunning(seed, 'follower', { days: 7, gardens: 'none', answers: 'closed' }).run), cashM: 50 }, row = goldRow(park, { x: 0, z: 0 })
      if (!row) continue
      rows++
      const after = done(park, { type: 'decor', put: row.put, take: [] })
      expect(reading(after).pens.find((p) => p.pen.name === row.name)!.spoiledBy).toEqual([])
      // The hand names everybody it would do it for (day-4, D159).
      const { kind } = row.put[0]!, told = [...park.kind.keys()].flatMap((c) => {
        const lay: Decor = { type: 'decor', put: [{ ...row.put[0]!, spot: cornerSpot(c) }], take: [] }, out = act(park, lay)
        return out.ok ? plantSays(park, kind, lay, out).flatMap((l) => (/^\d+ more .* staff areas from/.test(l.text) ? [l.text] : [])) : []
      })[0]
      expect(told).toContain(row.name)
      for (const p of reading(park).pens) if (p.spoiledBy.length && !reading(after).pens.find((q) => q.pen.id === p.pen.id)!.spoiledBy.length) expect(told).toContain(p.pen.name)
      expect(row.put.every((s) => cellOfSpot(s.spot) >= 0)).toBe(true)
    }
    expect(rows).toBeGreaterThan(0)
  }, 60_000)
  // Seen on the page (zoo 3, day 6): he asked for a hedge and ringed it, and with one in hand it was "Too low. The gold wants trees."
  it('are of what the assistant asked for', () => {
    let asked = 0, other = 0
    untilSeen(2, (seed) => {
      const park: FbPark = { ...settled(playRunning(seed, 'careful', { days: 5, gardens: 'none', answers: 'closed', leaves: true, lines: 'good' }).run), cashM: 50 }, want = screenWanted(park)
      if (!want) return
      asked++
      if (want.kind !== 'hedge') other++
      const row = screenFor(park, park.pens.find((p) => p.name === want.pen)!.id)!
      expect(row.put.every((p) => p.kind === want.kind)).toBe(true)
      const word = { hedge: 'hedge', wall: 'wall', trees: 'trees' }[want.kind]
      expect(HEDGE_FIRST(want.pen, want.kind, want.n)).toContain(word)
      expect(HEDGE_NEED(want.pen, want.kind, want.n)).toContain(word)
      expect(said(park, want.kind, { type: 'decor', put: row.put, take: [] }).join(' ')).toContain(`Hides staff areas from ${want.pen}`)
    }, () => asked > 1 && other > 0, 'two screens the assistant asks for, one of them no hedge')
  }, 240_000)
})

// day-6, 2026-12-27 (D308): with the first thing it stood up "Take up" came into the list and moved the rack on by one; it pressed where the rack had been, and took its own photograph away.
it('the Garden has "Take up" at its place from the first thing it offers, before what goes in a pen', () => {
  expect(gardenList([])).toEqual([])
  expect(gardenList(['flowers', 'bench'])).toEqual(['flowers', 'bench', 'take'])
  expect(gardenList(['flowers', 'bench', 'rack', 'post', 'stone'])).toEqual(['flowers', 'bench', 'take', 'rack', 'post', 'stone'])
})

// Offered only where tunnels are not, which hide the staff paths themselves (data/frontBack.ts TUNNELS).
describe('a roof in hand', () => {
  const offered = TUNNELS.offered
  beforeAll(() => { TUNNELS.offered = false })
  afterAll(() => { TUNNELS.offered = offered })
  it('says what it does for the riders over the works they see, and points there from anywhere else', () => {
    // A ride that looks down on staff areas.
    const { park, ride, seen } = firstWith(9, (n) => {
      const of: FbPark = { ...settled(playRunning(n, 'careful', { days: 5, gardens: 'none', answers: 'closed', leaves: true, lines: 'good' }).run), cashM: 50 }, line = of.lines?.find((l) => l.open)
      const works = new Set(line && readingOf(of, line.id)!.marks.flatMap((m) => (m.mark === 'works' ? m.cells : [])))
      return line && works.size ? { park: of, ride: line, seen: works } : null
    })
    const over = (cell: number): string => said(park, 'roof', { type: 'decor', put: [{ kind: 'roof', spot: cornerSpot(cell), turn: 'south', look: 0, ink: 0 }], take: [] }).join(' ')
    const lanes = [...park.kind.keys()].filter((c) => isLane(park.kind[c]!)), off = lanes.filter((c) => !seen.has(c)).map(over).filter((t) => !t.includes('View +') && !t.includes('Place it over') && !t.includes('on the gold squares'))
    expect([...seen].some((c) => over(c).includes(`${ride.name}: View +`))).toBe(true)
    expect(off.length).toBeGreaterThan(0)
    for (const t of off) expect(t).toContain(`Fill the gold squares to hide staff areas from ${ride.name}`)
  }, 60_000)
})
