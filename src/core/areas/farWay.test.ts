/** notes/design/13, "From zone to zone": the gondola in the hand as the pointer goes over the line into the next zone of his, and over land that is nobody's: what the hand says is what the click then does. And what stands of it at night. */
import { describe, expect, it } from 'vitest'
import type { HeartId } from '../data/areas.ts'
import { squareAt } from '../data/squares.ts'
import { startCables } from '../breach/ride.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { elsewhere, postAt } from '../frontback/line.ts'
import { stationSpots } from '../frontback/lineAct.ts'
import { N, TURNS, type FbLine, type FbPark, type LinePost } from '../frontback/park.ts'
import { aimAt, drawnPriceM, lineSays, readDrawn, withAim, type Aim, type Hold } from '../view/lineView.ts'
import { areaAct, landIsle, tryAct, type AreaAct } from './acts.ts'
import { frameOf, postBy } from './farGround.ts'
import { farBetween } from './farPlayers.ts'
import { holdOver, outward, rideAct, rideGround } from './farWay.ts'
import { cutArea } from './night.ts'
import { tickOf } from '../ids.ts'
import { lent } from './site.ts'
import { areaOf, type Isle } from './state.ts'

const does = (isle: Isle, a: AreaAct): Isle => { const out = areaAct(isle, a); if (!out.ok) throw new Error(`${a.do}: ${JSON.stringify(out.refusal)}`); return out.isle }
const zoo = (isle: Isle, ...at: readonly (readonly [number, number])[]): Isle => does(isle, { do: 'zone', use: 'zoo', squares: at.map(([x, y]) => squareAt(x, y)) })
const pen = (isle: Isle, id: HeartId): Isle => { for (let corner = 0; corner < N; corner++) for (const turn of TURNS) { const a: AreaAct = { do: 'site', area: id, action: { type: 'pen', species: 'gallimimus', corner, turn, fence: 'wire' } }; if (areaAct(isle, a).ok) return does(isle, a) } throw new Error('no pen') }
const land = ((): Isle => { const isle = zoo(zoo({ ...landIsle(4, { cashM: 0, crates: [] }), cashM: 1e6 }, [3, 2], [4, 2]), [7, 2], [8, 2]); return isle.areas.slice(1).reduce((i, a) => pen(pen(i, a.id), a.id), isle) })()
const [west, east] = land.areas.slice(1).map((a) => a.id) as [HeartId, HeartId], posts = farBetween(land, west, east)!
const ground = (isle: Isle, id: HeartId): FbPark => rideGround(() => isle, id, lent(areaOf(isle, id)!, isle.day))

describe('a gondola in the hand', () => {
  /** Drawn click by click, the pointer over each post, the hand always that of the zone under it. */
  const drawn = ((): { readonly hold: Hold; readonly at: HeartId; readonly closed: boolean } => {
    let hold: Hold = { posts: [], next: 'low' }, at = west, closed = false
    for (const { zone, post } of posts) {
      if (zone !== at) { hold = holdOver(land, hold, at, zone)!; at = zone }
      const p = postAt(post), aim = aimAt(ground(land, zone), { ...hold, next: post.what === 'station' ? 'station' : post.high ? 'high' : 'low' }, { x: p.x, y: p.y })!
      expect(aim.fault).toBeNull()
      hold = { ...hold, posts: withAim(hold.posts, aim) }
      closed = aim.closes !== null
    }
    return { hold, at, closed }
  })()

  it('goes on over the line with all that is drawn, and is whole at a station of the other zone', () => {
    expect(drawn.at).toBe(east)
    expect(drawn.closed).toBe(true)
    expect(drawn.hold.posts.some((p) => elsewhere(p)?.zone === west)).toBe(true)
    // There and back it is what it was.
    const back = holdOver(land, holdOver(land, drawn.hold, east, west)!, west, east)!
    expect(back.posts).toEqual(drawn.hold.posts)
  })

  it('costs and shows what the hand said', () => {
    const park = ground(land, east), act = rideAct(land, east, { type: 'line', do: 'lay', id: null, posts: drawn.hold.posts, ring: false, set: { open: true } }), t = tryAct(land, act)
    expect(act.do).toBe('far')
    if (!t.ok) throw new Error(JSON.stringify(t.refusal))
    expect(drawnPriceM(park, drawn.hold.posts, false)).toBeCloseTo(t.priceM, 6)
    const said = readDrawn(park, drawn.hold.posts, false)!, id = t.isle.far![0]!.id, after = ground(t.isle, east), line = after.farLines!.find((l) => l.id === id)!, stands = readDrawn(after, line.posts, false, line)!
    expect(stands.view).toBeCloseTo(said.view, 9)
    expect(stands.thrill).toBeCloseTo(said.thrill, 9)
    // Where the hand of that zone looks for a thing it sees, there it is.
    for (const m of said.marks) if (m.mark === 'sight' && m.thing.key.startsWith(`${east}/pen:`)) { const p = areaOf(land, east)!.site.pens.find((q) => m.thing.key === `${east}/pen:${q.id}`)!; expect(m.thing.boxes[0]![0]).toBe(p.corner % 30); expect(m.thing.name).toBe(p.name) }
  })

  // The page stood still, for good: one station set and the hand over the land next door, and the rides' tray asked what so much of a line shows (seen by tools/areas/hands.ts in the woods, 2026-12-30).
  it('shows nothing yet, and stops nothing, while all that stands of it is one post and its end is held over land that is not his', () => {
    let held = 0
    for (const { id } of land.areas) {
      const park = ground(land, id)
      for (const { post } of stationSpots(park).slice(0, 40)) for (const [x, y] of [[-6, 10], [36, 10], [15, -6], [15, 26]] as const) {
        const hold: Hold = { posts: [post], next: 'low' }, aim = aimAt(park, hold, { x, y })
        if (!aim?.off || aim.fault || aim.add.length !== 1) continue
        held++
        expect(readDrawn(park, withAim(hold.posts, aim), false)).toBeNull()
        // The same with one end of a line that stands taken up and held out there.
        expect(readDrawn(park, [...aim.add, post], false)).toBeNull()
        expect(() => drawnPriceM(park, withAim(hold.posts, aim), false)).not.toThrow()
      }
    }
    expect(held).toBeGreaterThan(0)
  })

  // Red and "Not your land yet." had read as a refusal to one on his way to his next zone (the coordinator, 2026-12-29).
  it('goes on over land that is not his for as long as its cable reaches, with the next tower shown on his own', () => {
    const at = posts.findIndex((p, i) => p.zone === west && posts[i + 1]?.zone === east), hold: Hold = { posts: posts.slice(0, at + 1).map((p): LinePost => p.post), next: 'high' }, park = ground(land, west), [a, b] = [postAt(posts[at]!.post), postAt(postBy(land, posts[at + 1]!.post, east, frameOf(west)))]
    const over = (h: Hold, t: number): { readonly aim: Aim; readonly says: readonly string[] } => { const aim = aimAt(park, h, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })!; return { aim, says: lineSays(park, h, aim, null, null, { guests: 0, loses: [] }, 1e6).map((r) => r.text) } }
    for (const t of [0.4, 0.5, 0.6]) {
      const { aim, says } = over(hold, t), end = aim.add.at(-1)!
      expect([aim.off, aim.fault, says]).toEqual([true, null, ['Next pylon on your own land.']])
      // What is under the pointer is the cable's end and no tower.
      expect(elsewhere(end)?.hand).toBe(true)
      // The gold one is his, and takes that cable.
      expect(elsewhere(aim.would!)?.zone ?? west).toMatch(new RegExp(`^(${west}|${east})$`))
      expect(aimAt(ground(land, elsewhere(aim.would!)?.zone as HeartId ?? west), elsewhere(aim.would!) ? holdOver(land, hold, west, elsewhere(aim.would!)!.zone as HeartId)! : hold, postAt(elsewhere(aim.would!) ? postBy(land, aim.would!, west, frameOf(elsewhere(aim.would!)!.zone as HeartId)) : aim.would!))!.fault).toBeNull()
    }
    // Out of a station, by a high tower on his land that the click over there lays as well.
    const { aim } = over({ posts: hold.posts.slice(0, 1), next: 'low' }, 0.4)
    expect([aim.off, aim.fault]).toEqual([true, null])
    expect(aim.add.length).toBeGreaterThan(1)
  })
  it('and says how far where it reaches no more', () => {
    const hold: Hold = { posts: posts.filter((p) => p.zone === west).map((p): LinePost => p.post), next: 'high' }, park = ground(land, west), aim = aimAt(park, hold, { x: 15, y: 10 + 60 })!
    expect(aim.fault?.code).toBe('span')
    expect(lineSays(park, hold, aim, null, null, { guests: 0, loses: [] }, 1e6).map((r) => r.text)).toEqual(['Too far: 22 squares at most.'])
  })

  it('takes a line of the first zone\'s own along, and gives it back', () => {
    const line = { id: 7, posts: posts.filter((p) => p.zone === west).map((p) => p.post), ring: false } as unknown as FbLine, over = holdOver<Hold>(land, { posts: line.posts, next: 'low', of: line }, west, east)!
    expect(over.of).toMatchObject({ id: -1, home: { zone: west, line: 7 } })
    expect(rideAct(land, east, { type: 'line', do: 'lay', id: null, home: over.of!.home!, posts: over.posts, ring: false })).toMatchObject({ do: 'far', id: null, from: { area: west, line: 7 } })
  })

  it('stays where it is with glass in it', () => {
    expect(holdOver(land, { posts: [posts[0]!.post, { what: 'mouth', cell: 3 }], next: 'low' }, west, east)).toBeNull()
  })
})

describe('at night', () => {
  const hung = does(land, { do: 'far', what: 'lay', id: null, posts, ring: false, set: { open: true } })
  it.each([['where it begins', west], ['where it ends', east]] as const)('%s its stations and towers stand where they stood, still, with the cable as far as the zone goes', (_, id) => {
    const { act, park } = cutArea(hung, id)!, { level } = withOneNight(act, { built: park }), own = level.own!, line = own.passing![0]!, mine = posts.filter((p) => p.zone === id)
    expect(line.stations.length + line.masts.length).toBe(mine.length)
    const at = (p: LinePost): string => { const q = postAt(p); return `${Math.round(q.x * 24)},${Math.round(q.y * 24)}` }
    expect([...line.stations, ...line.masts].map((s) => `${Math.round(s.at.x)},${Math.round(s.at.z)}`).sort()).toEqual(mine.map((p) => at(p.post)).sort())
    // Nobody rides it: no line of the night's own, no cabin, no lever.
    expect(own.lines).toBeUndefined()
    expect(startCables(level, tickOf(0))).toBeUndefined()
    expect(level.geometry.colliders.some((c) => c.id.startsWith(`line:${line.line.id}:`) && c.id.endsWith(':lever'))).toBe(false)
    expect(level.geometry.colliders.some((c) => c.id.startsWith(`line:${line.line.id}:`) && c.id.endsWith(':deck'))).toBe(true)
    // It hangs over the ground all the way.
    for (const p of line.path) expect(p.y).toBeGreaterThan(2)
  }, 60_000)
  it('no other zone knows of it', () => { expect(cutArea(hung, 'landing')!.park.farLines).toBeUndefined(); expect(outward(hung, west).farLines).toHaveLength(1) })
})
