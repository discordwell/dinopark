/** notes/design/13, "From zone to zone": a gondola from a station in one zone of his, over land that is not his, to a station in another: where it may go, what it does, and that it is kept, undone and sold whole. */
import { describe, expect, it } from 'vitest'
import { ROAD, type HeartId } from '../data/areas.ts'
import { LINE } from '../data/gondola.ts'
import { squareAt } from '../data/squares.ts'
import { STORM } from '../data/storm.ts'
import type { Action } from '../frontback/actions.ts'
import { postAt, ropeOf } from '../frontback/line.ts'
import { postCells, reaches, soldM } from '../frontback/lineAct.ts'
import { lineUpkeepM } from '../frontback/rides.ts'
import { KIND, N, TURNS, W, cellOf, inParcel, isPath, xOf, yOf, type FbLine } from '../frontback/park.ts'
import { apart } from '../frontback/rideSight.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { cameOver } from '../running/cameOver.ts'
import { MONTH_TICKS } from '../running/clock.ts'
import type { Party } from '../running/state.ts'
import { together } from '../running/books.ts'
import { areaAct, landIsle, tryAct, type AreaAct, type AreaRefusal } from './acts.ts'
import { closedFor } from './escapes.ts'
import { ISLAND, frameOf, lineBy, overHis, postBy, postsBy } from './farGround.ts'
import { farBetween } from './farPlayers.ts'
import { readFar } from './farRead.ts'
import { outward } from './farWay.ts'
import { readIsle } from './reading.ts'
import { booksOf, startIsle, tickIsle, walkOf } from './run.ts'
import { LENT_M } from './site.ts'
import { areaOf, waysOn, type FarLine, type FarPost, type Isle } from './state.ts'

const does = (isle: Isle, a: AreaAct): Isle => { const out = areaAct(isle, a); if (!out.ok) throw new Error(`${JSON.stringify(a).slice(0, 300)}: ${JSON.stringify(out.refusal)}`); return out.isle }
const refused = (isle: Isle, a: AreaAct): AreaRefusal['code'] | null => { const out = areaAct(isle, a); return out.ok ? null : out.refusal.code }
const bare: Isle = { ...landIsle(4, { cashM: 0, crates: [] }), cashM: LENT_M }
const zoo = (isle: Isle, ...at: readonly (readonly [number, number])[]): Isle => does(isle, { do: 'zone', use: 'zoo', squares: at.map(([x, y]) => squareAt(x, y)) })
/** The best place for some pens of a zone. */
function pens(isle: Isle, id: HeartId, n: number): Isle {
  let now = isle
  for (const species of (['gallimimus', 'dilophosaurus', 'stegosaurus', 'triceratops'] as const).slice(0, n)) {
    let best: { readonly act: AreaAct; readonly wanted: number } | null = null
    for (let c = 0; c < N; c += 3) for (const turn of TURNS) {
      const act: AreaAct = { do: 'site', area: id, action: { type: 'pen', species, corner: c, turn, fence: 'electric' } }, t = tryAct(now, act)
      if (t.ok && (best === null || t.wanted > best.wanted)) best = { act, wanted: t.wanted }
    }
    if (best) now = does(now, best.act)
  }
  return now
}
/** Two zoos with two squares of the island between them that nobody has, some animals in each. */
const two = ((): { readonly isle: Isle; readonly west: HeartId; readonly east: HeartId } => {
  const isle = zoo(zoo(bare, [3, 2], [4, 2]), [7, 2], [8, 2]), [, a, b] = isle.areas
  return { isle: pens(pens(isle, a!.id, 2), b!.id, 3), west: a!.id, east: b!.id }
})()
const { west, east } = two
const posts = farBetween(two.isle, west, east)!
const lay = (over: Partial<Extract<AreaAct, { do: 'far'; what: 'lay' }>> = {}): AreaAct => ({ do: 'far', what: 'lay', id: null, posts, ring: false, set: { open: true }, ...over })
const hung = does(two.isle, lay()), line = hung.far![0]!
const spans = (isle: Isle, l: Pick<FarLine, 'posts'>) => postsBy(isle, l.posts, ISLAND).flatMap((p, i, all) => (all[i + 1] ? [{ a: postAt(p), b: postAt(all[i + 1]!), long: apart(postAt(p), postAt(all[i + 1]!)) }] : []))

describe('where it may go', () => {
  it('from one zone over two squares of nobody\'s to the other, its posts on his land and nowhere else', () => {
    const [far] = spans(hung, line).filter((s) => s.long > LINE.overHerd)
    expect(far!.long).toBeLessThanOrEqual(LINE.beyond)
    expect(overHis(hung, far!.a, far!.b)).toBeLessThanOrEqual(LINE.reach)
    for (const { zone, post } of line.posts) { const { site } = areaOf(hung, zone)!; for (const c of postCells(post)) { expect(inParcel(site, c)).toBe(true); expect(site.owner[c]).toBe(line.id); expect(site.kind[c]).toBe(KIND.building) } }
    // Its middle hangs no lower than that of the longest cable over a herd.
    const by = ropeOf(areaOf(hung, west)!.site, lineBy(hung, line, frameOf(west)))
    for (const s of by.spans) expect(s.sag).toBeLessThanOrEqual((LINE.sagM * LINE.overHerd * LINE.overHerd) / (LINE.reach * LINE.reach) + 1e-9)
  })

  it('not with a post on land that is not his, nor so far from a low tower, nor farther than that', () => {
    const at = line.posts.findIndex((p, i) => p.zone === west && line.posts[i + 1]?.zone === east), edge = line.posts[at]!.post
    if (edge.what !== 'mast') throw new Error('the long cable begins at a tower')
    const swap = (i: number, p: FarPost): AreaAct => lay({ posts: posts.map((q, k) => (k === i ? p : q)) })
    expect(refused(two.isle, swap(at, { zone: west, post: { ...edge, high: false } }))).toBe('span')
    // Of the next square nobody has, by the numbers of this zone's block.
    const beyond = Array.from({ length: W * 10 }, (_, c) => c).find((c) => yOf(c) === yOf(edge.cell) && xOf(c) > xOf(edge.cell) && !inParcel(areaOf(two.isle, west)!.site, c))
    if (beyond !== undefined) expect(refused(two.isle, swap(at, { zone: west, post: { what: 'mast', cell: beyond, high: true } }))).toBe('parcel-closed')
    // A tower a square farther back at a time: up to so far it reaches, and with no more than so much of it over his own land.
    const ground = outward(two.isle, west), over = postBy(two.isle, line.posts[at + 1]!.post, east, frameOf(west))
    for (let x = xOf(edge.cell); x >= 0; x--) {
      const p = { what: 'mast', cell: cellOf(x, yOf(edge.cell)), high: true } as const, [a, b] = [p, over].map((q) => postAt(postBy(two.isle, q, west, ISLAND))) as [ReturnType<typeof postAt>, ReturnType<typeof postAt>]
      expect(reaches(p, over, ground)).toBe(apart(a, b) <= LINE.beyond + 1e-9 && overHis(two.isle, a, b) <= LINE.reach + 1e-9)
    }
  })

  it('strikes nothing on the way either: no house goes up under it, and it is not hung over one', () => {
    // Two zones with nothing on them yet.
    const land = zoo(zoo(bare, [3, 2], [4, 2]), [7, 2], [8, 2]), [, a, b] = land.areas, act = lay({ posts: farBetween(land, a!.id, b!.id)! }), stands = does(land, act)
    const asks = Array.from({ length: N }, (_, corner) => TURNS.map((turn): AreaAct => ({ do: 'resort', area: a!.id, corner, turn }))).flat().filter((r) => refused(stands, r) === 'under-line' && refused(land, r) === null)
    expect(asks.length).toBeGreaterThan(0)
    // The other way about: the same resort first, then the cable.
    for (const r of asks) expect(['tall', 'occupied', 'door-blocked', 'no-path']).toContain(refused(does(land, r), act))
  })
})

describe('what it does', () => {
  it('takes 95 of 100 on from one zone to the other, and counts its riders and its upkeep once', () => {
    const was = readIsle(two.isle), is = readIsle(hung), read = readFar(hung, line), row = (id: HeartId) => is.areas.find((a) => a.area.id === id)!
    expect(waysOn(hung).steps(west, east)).toBe(2)
    expect(row(east).road).toBeGreaterThan(was.areas.find((a) => a.area.id === east)!.road)
    expect(row(east).road).toBeLessThanOrEqual(Math.max(ROAD.line, 1))
    const rows = [west, east].map((id) => row(id).lines.find((l) => l.id === line.id)!)
    expect(rows[0]!.guests + rows[1]!.guests).toBeLessThanOrEqual(read.guests / 20 + 1e-9)
    expect(rows[0]!.guests + rows[1]!.guests).toBeGreaterThan(0)
    expect(is.costsM - was.costsM - (is.leaseM - was.leaseM)).toBeCloseTo(lineUpkeepM(line.cabins, true), 9)
    // What it goes low over in the one zone and in the other is one ride.
    expect(read.marks.some((m) => m.mark === 'sight' && m.thing.key.startsWith(west))).toBe(true)
    expect(read.marks.some((m) => m.mark === 'sight' && m.thing.key.startsWith(east))).toBe(true)
  })

  it('is ridden by those who go over, there and home again, and the money adds up', () => {
    const r = startIsle({ ...hung, guests: 40, cashM: 100 }), rode = new Set<Party>(), came = new Set<Party>(), home = new Set<Party>()
    let bookedM = 0
    for (let i = 0; i < 4 * MONTH_TICKS - 40; i++) {
      const was = r.isle.cashM, [inM, outM] = [r.inM, r.outM]
      tickIsle(r)
      // What the purse has more is what came in and went out.
      if (r.tick % MONTH_TICKS !== 0) expect(r.isle.cashM - was).toBeCloseTo(r.inM - inM - (r.outM - outM), 6)
      for (const id of [west, east]) for (const p of walkOf(r, id)!.parties) { if (p.doing === 'ride' && p.ride?.line === line.id) rode.add(p); const over = cameOver(p); if (over && rode.has(over.as)) (id === east ? came : home).add(p) }
      bookedM = Math.max(bookedM, together([booksOf(r)])?.rides ?? 0)
    }
    expect(rode.size).toBeGreaterThan(2)
    expect(came.size).toBeGreaterThan(0)
    expect(home.size).toBeGreaterThan(0)
    expect(bookedM).toBeGreaterThan(0)
  }, 60_000)

  // The coordinator, 2026-12-29, as storms and such lines came together.
  it('has nobody get on or off in a zone that is closed for a storm, and strands nobody there', () => {
    const r = startIsle({ ...hung, guests: 60, cashM: 100 }), pen = areaOf(hung, east)!.site.pens[0]!.id
    const on = (id: HeartId): Party[] => walkOf(r, id)!.parties.filter((p) => p.ride?.line === line.id && !p.ride.tour), doing = (id: HeartId, what: Party['doing']): Party[] => on(id).filter((p) => p.doing === what)
    let shutFor = 0, turned = 0, byRoad = 0, riders = 0
    for (let round = 0; round < 6; round++) {
      // At another moment each time: with some in the cabin on the way there, some there, some in the line for home.
      for (let i = 0; i < 700 + round * 90 || !(doing(west, 'ride').length || doing(east, 'wait').length); i++) { if (i > 4 * MONTH_TICKS) throw new Error('nobody rides over'); tickIsle(r) }
      riders += doing(east, 'wait').length
      r.isle = { ...r.isle, storms: { n: 0, since: 0, now: { pen, area: east, told: r.tick, on: r.tick + Math.round(MONTH_TICKS * STORM.empties), shut: true, went: true } } }
      // A cabin that stands at the station as it is closed has let out whoever was in it.
      tickIsle(r)
      const aboard = new Set([...doing(west, 'ride'), ...doing(east, 'ride')]), there = new Set(walkOf(r, east)!.parties)
      riders += aboard.size
      for (;;) {
        tickIsle(r)
        if (!closedFor(r.isle, east, r.tick)) break
        shutFor++
        expect(doing(east, 'wait'), 'in the line of the closed zone').toEqual([])
        for (const p of [...doing(east, 'ride'), ...doing(west, 'ride')]) expect(aboard.has(p), 'has got on since').toBe(true)
        for (const p of walkOf(r, east)!.parties) if (!there.has(p)) { there.add(p); const was = cameOver(p); expect(was, 'somebody new in the closed zone').toBeDefined(); expect(was!.dx).toBe(0); byRoad++ }
        for (const p of walkOf(r, west)!.parties) { const was = cameOver(p); if (was && was.dx === 0 && aboard.has(was.as)) { aboard.delete(was.as); turned++ } }
      }
      r.isle = { ...r.isle, storms: { n: 0, since: r.tick } }
    }
    expect(shutFor).toBeGreaterThan(6 * MONTH_TICKS * (STORM.empties + STORM.lasts) - 20)
    expect(riders).toBeGreaterThan(5)
    expect([turned > 0, byRoad > 0]).toEqual([true, true])
    // Open again it is ridden as before.
    for (let i = 0; !doing(west, 'ride').length; i++) { expect(i).toBeLessThan(3 * MONTH_TICKS); tickIsle(r) }
  }, 60_000)
})

describe('kept, undone and sold', () => {
  it('is opened again to the bit, and every zone knows of it', () => {
    const run = startIsle(hung), text = encodeIsle({ run }, 0), { run: again, gone } = openIsle(text)!
    expect(gone).toEqual([])
    expect(again.isle.far).toEqual(hung.far)
    expect(again.isle.areas.map((a) => a.site.farLines)).toEqual(hung.areas.map((a) => a.site.farLines))
    expect(encodeIsle({ run: again }, 0)).toBe(text)
  })

  // Its squares had been taken for the landing's own house, which was then laid anew at each opening and took the line down (found 2026-12-29 before it went out).
  it('is opened again to the bit with a tower of it on the landing', () => {
    const from = hung.areas.map((a) => a.id).filter((id) => id !== 'landing').find((id) => farBetween(hung, 'landing', id))!
    const over = does(hung, { do: 'far', what: 'lay', id: null, posts: farBetween(hung, 'landing', from)!, ring: false, set: { open: true } }), text = encodeIsle({ run: startIsle(over) }, 0), { run, gone } = openIsle(text)!
    expect(gone).toEqual([])
    expect(run.isle.far).toEqual(over.far)
    expect(encodeIsle({ run }, 0)).toBe(text)
  })

  it('is taken back whole, what was done to it one by one, and what it was before', () => {
    const [last] = line.posts.slice(-1), wider = does(hung, { do: 'far', what: 'set', id: line.id, set: { cabins: line.cabins + 1 } })
    expect(last!.zone).toBe(east)
    const back = does(wider, { do: 'far', what: 'back' }), gone = does(back, { do: 'far', what: 'back' })
    expect(back.far).toEqual(hung.far)
    expect(gone.far).toEqual([])
    expect(gone.cashM).toBeCloseTo(two.isle.cashM, 6)
    for (const id of [west, east]) { const { farLines: _f, ...is } = areaOf(gone, id)!.site, was = areaOf(two.isle, id)!.site; expect(is.kind).toEqual(was.kind); expect(is.owner).toEqual(was.owner); expect(is.pathParent).toEqual(was.pathParent); expect(_f).toBeUndefined() }
    // Anything else he does to the ground is done over it.
    const other = pens(hung, 'landing', 1)
    expect(refused(other, { do: 'far', what: 'back' })).toBe('same')
  })

  it('brings half back when it is taken down, and goes with a zone that is sold', () => {
    const down = areaAct(hung, { do: 'far', what: 'sell', id: line.id })
    if (!down.ok) throw new Error('it can be taken down')
    expect(down.priceM).toBeCloseTo(-soldM(line as unknown as FbLine), 9)
    expect(down.isle.areas.some((a) => a.site.farLines || [...a.site.owner].includes(line.id))).toBe(false)
    const empty = zoo(zoo(bare, [3, 2], [4, 2]), [7, 2], [8, 2]), [, a, b] = empty.areas, there = farBetween(empty, a!.id, b!.id)!, joined = does(empty, lay({ posts: there }))
    const without = areaAct(empty, { do: 'lessLand', area: b!.id, squares: b!.squares! }), withIt = areaAct(joined, { do: 'lessLand', area: b!.id, squares: b!.squares! })
    if (!without.ok || !withIt.ok) throw new Error('the zone can be sold')
    expect(Math.abs(withIt.priceM - without.priceM + soldM(joined.far![0]! as unknown as FbLine))).toBeLessThan(0.11)
    expect(withIt.isle.far).toEqual([])
    expect(areaOf(withIt.isle, a!.id)!.site.farLines).toBeUndefined()
  })

  it('stands as it stood where a zone grows under it, or a new one is bought there', () => {
    // With a zone to the west of it, the one it begins in is numbered in the block that goes on east, over the land between.
    const three = zoo(zoo(zoo(bare, [1, 2], [2, 2]), [3, 2], [4, 2]), [7, 2], [8, 2]), [, , a, b] = three.areas, stands = does(three, lay({ posts: farBetween(three, a!.id, b!.id)! })), more = does(stands, { do: 'moreLand', area: a!.id, squares: [squareAt(5, 2)] })
    expect(more.far).toEqual(stands.far)
    expect(readFar(more, more.far![0]!).long).toBeCloseTo(readFar(stands, stands.far![0]!).long, 9)
    expect(areaOf(more, a!.id)!.site.farLines![0]!.posts).toEqual(areaOf(stands, a!.id)!.site.farLines![0]!.posts)
    const between = does(hung, { do: 'zone', use: 'resort', squares: [squareAt(5, 2)] }), id = between.areas.at(-1)!.id
    expect(areaOf(between, id)!.site.farLines!.map((l) => l.id)).toEqual([line.id])
    expect(does(between, { do: 'far', what: 'set', id: line.id, set: { cabins: line.cabins + 1 } }).far![0]!.cabins).toBe(line.cabins + 1)
  })

  it('may be a line of one zone\'s own that is gone on with out of it, and is that again when it is taken back', () => {
    const inside = posts.filter((p) => p.zone === west).map((p) => p.post), out = two.isle, station = inside[0]!, mast = inside.at(-1)!
    if (station.what !== 'station' || mast.what !== 'mast') throw new Error('a station, and a tower at the edge')
    // One from that station to another in the same zone, then on.
    const own = Array.from({ length: N }, (_, corner) => TURNS.map((turn): Action => ({ type: 'line', do: 'lay', id: null, ring: false, set: { open: true }, posts: [station, { what: 'station', corner, turn, door: corner - W }] }))).flat().find((action) => areaAct(out, { do: 'site', area: west, action }).ok)
    if (!own) throw new Error('no line within the zone')
    const has = does(out, { do: 'site', area: west, action: own }), l = areaOf(has, west)!.site.lines![0]!
    const far: AreaAct = { do: 'far', what: 'lay', id: null, from: { area: west, line: l.id }, ring: false, posts: [{ zone: west, post: l.posts[1]! as FarPost['post'] }, ...posts] }
    const gone = areaAct(has, far)
    if (!gone.ok) return expect(['turn', 'under-line', 'low', 'occupied', 'span']).toContain(gone.refusal.code)
    expect(areaOf(gone.isle, west)!.site.lines).toEqual([])
    expect(gone.isle.far![0]!.open).toBe(true)
    const back = does(gone.isle, { do: 'far', what: 'back' })
    expect(areaOf(back, west)!.site.lines).toEqual([l])
    expect(back.cashM).toBeCloseTo(has.cashM, 6)
  })

  it('is called by where it goes, by the names of today, unless he gives it one', () => {
    expect(areaOf(hung, west)!.site.farLines![0]!.name).toBe('Zoo to Zoo 2')
    const named = does(hung, { do: 'nameZone', area: east, name: 'Cliffs' })
    expect(areaOf(named, west)!.site.farLines![0]!.name).toBe('Zoo to Cliffs')
    expect(areaOf(does(named, { do: 'far', what: 'set', id: line.id, set: { name: 'The Long One' } }), east)!.site.farLines![0]!.name).toBe('The Long One')
    expect(isPath(areaOf(hung, west)!.site.kind[(line.posts[0]!.post as { door: number }).door]!)).toBe(true)
    expect(postBy(hung, line.posts[0]!.post, west, frameOf(east))).toMatchObject({ corner: -1, door: -1, at: { zone: west } })
  })
})
