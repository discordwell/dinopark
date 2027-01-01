import { describe, expect, it } from 'vitest'
import { playIsle } from '../areas/play.ts'
import { lent } from '../areas/site.ts'
import { landingZoo } from '../areas/zoo.ts'
import { firstWith, untilSeen } from '../testing/isleWith.ts'
import { act } from '../frontback/actions.ts'
import { drawingsLeft, setDown, stationCells, stood } from '../frontback/coasterAct.ts'
import type { CoasterAction } from '../frontback/coasterAct.ts'
import { readCoaster, readCoasters } from '../frontback/coasterRead.ts'
import { comesHome, goalOf, homeward, wayHome, wholeOf } from '../frontback/coasterWay.ts'
import { stationSpots } from '../frontback/lineAct.ts'
import { W, plotOnOffer, type FbPark, xOf, yOf, type CoasterStation, type TrackNode, type LinePost } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { playRunning } from '../running/play.ts'
import { NO_COASTER, aimCoaster, asksHome, cheapestHome, coasterSays, coasterSentence, groundOf, halfOf, headsFor, laidPriceM, litForCoaster, misfitsOf, rideNotes, type CoasterHold } from './coasterView.ts'
import { goodCoaster } from '../running/coasterBuilders.ts'
import { stretchesOf } from '../frontback/coaster.ts'

/** A zoo a scripted player has made, played once however many ask of it: eight of these tests ask for five of them. */
const zoos = new Map<string, FbPark>()
function zooOf(seed: number, options: NonNullable<Parameters<typeof playRunning>[2]>): FbPark {
  const key = JSON.stringify([seed, options])
  if (!zoos.has(key)) zoos.set(key, playRunning(seed, 'careful', options).run.park)
  return zoos.get(key)!
}

/** The park of a zoo with a drawing of its coaster that is to be set down again, the coaster itself gone; null for one that has none. */
function withDrawing(seed: number, lines = false): { readonly park: FbPark; readonly drawing: NonNullable<ReturnType<typeof drawingsLeft>[number]> } | null {
  const zoo = zooOf(seed, { days: 9, coasters: 'good', ...(lines ? { lines: 'good' as const } : {}), leaves: true, answers: 'closed' }), [drawing] = drawingsLeft(zoo)
  return drawing ? { park: { ...zoo, cashM: 1000, coasters: [], drawings: [drawing] }, drawing } : null
}
const middle = (n: Pick<TrackNode, 'cell'>): { x: number; y: number } => ({ x: xOf(n.cell) + 0.5, y: yOf(n.cell) + 0.5 })

/** The first fresh player of the coaster stood twice before "No piece fits from here", at every height, for forty steps, and was not told why (docs/play/coaster-1). */
describe('laying a coaster never ends in a silence', () => {
  it('whoever clicks rings always has a ring to click, and a place where nothing could follow says why', () => {
    // From one station of zoo 5 no piece went on and nothing said so, when others had been asked before it: the next test (2027-01-01).
    const park = { ...zooOf(5, { days: 8, leaves: true, answers: 'closed' }), cashM: 1000 }, rng = createRng(3)
    const stations = stationSpots(park).flatMap((s): CoasterStation[] => (s.post.what === 'station' && s.wayM < 0.5 ? [{ corner: s.post.corner, turn: s.post.turn, door: s.post.door, flip: rng.next() < 0.5 }] : [])).filter((s) => comesHome(park, s))
    let ends = 0
    for (let k = 0; k < 25; k++) {
      let hold: CoasterHold = { ...NO_COASTER, station: stations[rng.int(stations.length)]!, wish: 2 + rng.int(6) }
      for (let i = 0; i < 10; i++) {
        const on = groundOf(park, hold)!, lit = litForCoaster(park, hold)
        expect(lit.length, `track ${k}, piece ${i}`).toBeGreaterThan(0)
        const aim = aimCoaster(park, hold, middle({ cell: lit[rng.int(lit.length)]! }))!
        if (aim.fault) {
          // Two pieces may end in one square, one of them for good.
          ends++
          expect(coasterSays(park, hold, aim, on, null, null, { guests: 0, loses: [] }, 1000)[0]!.text).toMatch(/^Dead end|^Cannot finish the track/)
          break
        }
        if (aim.closes) break
        hold = { ...hold, before: [...(aim.back?.before ?? hold.before), ...aim.add], wish: 1 + rng.int(9) }
      }
    }
    expect(ends).toBeLessThan(5)
  }, 60_000)
})

// "Dead end: something is in the way." was said right after the click that had set the station (tools/areas/hands.ts in the stables, 2026-12-30).
// A station set, taken back and set again beside it was asked with the track of the first one, for both have none yet: of 32 in zoo 2 one had no ring then, and 7 by itself (2027-01-01).
it('has the same rings from a station whichever was in the hand before it', () => {
  const park = { ...zooOf(5, { days: 8, leaves: true, answers: 'closed' }), cashM: 1000 }, all = stationSpots(park).flatMap((s): CoasterStation[] => (s.post.what === 'station' ? [{ corner: s.post.corner, turn: s.post.turn, door: s.post.door, flip: false }] : []))
  const from = all.filter((_, i) => i % 7 === 0).filter((s) => comesHome(park, s)).flatMap((s) => [s, { ...s, flip: true }]), rings = (hold: CoasterHold): string => JSON.stringify(headsFor(park, hold))
  expect(from.length).toBeGreaterThan(20)
  for (const station of from) expect(rings({ ...NO_COASTER, station }), JSON.stringify(station)).toBe(rings({ ...NO_COASTER, before: [], after: [], station }))
})

it('offers no station from which no track goes on', () => {
  const park = lent(firstWith(6, (n) => playIsle(n, landingZoo(n), 'sensible', 6, { keepers: 'tunnel' }).isle.areas.find((a) => a.id.startsWith('stables')) ?? null, 24, 'stables by its sixth month'))
  let offered = 0
  for (const { post } of stationSpots(park)) for (const flip of [false, true]) {
    const at = post.what === 'station' ? aimCoaster(park, { ...NO_COASTER, flip }, { x: xOf(post.corner) + 1, y: yOf(post.corner) + 1 }) : null
    if (!at?.station || at.fault) continue
    offered++
    expect(litForCoaster(park, { ...NO_COASTER, station: at.station, before: [] }).length, JSON.stringify(at.station)).toBeGreaterThan(0)
  }
  expect(offered).toBeGreaterThan(50)
}, 300_000)

/** day-1, step 719: "Nothing spoils it" stood under a strip with the keepers' lane crossed out on it, for a dull stretch was worse. */
// day-7, 2026-12-27 (D333): it wanted its track home through the strip beside its own, which was for sale: no ring there and no word why.
it('says over land that is not ours that it is not, before anything else, and whether it can be bought', () => {
  // One from which there is a way on, so that his own land beside the edge says nothing of the land beyond.
  const holdOf = (post: LinePost): CoasterHold => { const { corner, turn, door } = post as Extract<LinePost, { what: 'station' }>; return { ...NO_COASTER, station: { corner, turn, door, flip: false } } }
  const { park, sale, hold } = firstWith(5, (n) => {
    const whole = zooOf(n, { days: 8, leaves: true, answers: 'closed' }), park = { ...whole, round: 2, bought: 0, cashM: 1000 }, sale = plotOnOffer(park), post = sale && stationSpots(park).find((s) => s.post.what === 'station' && s.wayM < 0.5 && headsFor(park, holdOf(s.post)).length > 4)?.post
    return sale && post ? { park, sale, hold: holdOf(post) } : null
  }, 24, 'land for sale beside it, and a station from which a coaster has five ways on')
  const says = (h: CoasterHold, x: number): string[] => { const at = { x: x + 0.5, y: 9.5 }, aim = aimCoaster(park, h, at)!; return coasterSays(park, h, aim, groundOf(park, h), null, null, { guests: 0, loses: [] }, 1000).map((r) => r.text) }
  for (const h of [NO_COASTER, hold]) {
    expect(says(h, sale.x)[0]).toBe('Not your land. Click its sign to buy it.')
    if (sale.x + sale.columns < W) expect(says(h, sale.x + sale.columns)[0]).toBe('This land is not for sale yet.')
    // Some squares from the edge: a piece that ends at it may lean out over it.
    expect(says(h, sale.x - 4).join(' ')).not.toMatch(/[Nn]ot your land/)
  }
}, 60_000)
it('names the works its riders look at, though a dull stretch be worse', () => {
  // A stretch with nothing to see is the worst of it by the count, and is said only where it is long.
  const says = firstWith(11, (n) => {
    const park = zooOf(n, { days: 9, coasters: 'good', leaves: true, answers: 'closed' }), r = [...readCoasters(park).values()].find((x) => x.worst?.mark === 'dull' && x.marks.some((m) => m.mark === 'works')), sentence = r && coasterSentence(park, r)
    return sentence && !/\d squares|Worst: a curve/.test(sentence) ? sentence : null
  }, 24, 'a coaster with a dull stretch that looks at staff areas as well')
  expect(says).toMatch(/Worst: .+ in view\.$/)
}, 300_000)

/** day-6, 2026-12-26 (D294): nine tries to set its own ride down over his pen, told "4 / 16 / 17 pieces do not fit" and never why. */
it('says of every piece of a drawing that does not fit what is in its way, on that piece, and it is so', () => {
  const seen = new Set<string>()
  let edges = 0, sold = 0, less = 0
  untilSeen(10, (seed) => {
    const at = withDrawing(seed)
    if (!at) return
    const { park, drawing } = at, rng = createRng(11), spots = stationSpots(park)
    for (let k = 0; k < 160; k++) {
      const { post } = spots[rng.int(spots.length)]!, station = { corner: post.corner, turn: post.turn, door: post.door, flip: drawing.flip }
      if ('code' in stood(park, station)) continue
      const laid = setDown(park, drawing, station), all = misfitsOf(park, station, laid), drawn = new Set(stretchesOf({ station, track: laid.track }).flatMap((s) => s.pieces.map((p) => p.i)))
      // Each red piece once, and each group with a word that says more than that it does not fit.
      expect([...all.flatMap((m) => m.pieces)].sort((a, b) => a - b), `spot ${k}`).toEqual(laid.wrong)
      for (const m of all) {
        seen.add(m.says)
        expect(m.says, `spot ${k}`).toMatch(/^[A-Z“].+[a-z0-9]$/)
        expect(m.at.x >= 0 && m.at.y >= 0 && m.at.x <= 30 && m.at.y <= 20, `spot ${k}: ${m.says}`).toBe(true)
      }
      // Whatever of it has both ends on the land is drawn, though the rest runs off it.
      laid.track.forEach((t, i) => expect(drawn.has(i), `spot ${k}, piece ${i}`).toBe(t.cell >= 0 && (i === 0 || laid.track[i - 1]!.cell >= 0)))
      if (all.some((m) => /^Not your land/.test(m.says))) edges++
      // With a pen gone that was in the way, less of it does not fit, if nothing else is in the way there.
      const why = [...laid.why.values()], pen = park.pens.find((p) => why.some((f) => 'cell' in f && f.code !== 'glass' && f.cell >= 0 && park.owner[f.cell] === p.id)), gone = pen && sold < 6 ? act(park, { type: 'sell', id: pen.id }) : null
      if (pen && gone?.ok) { sold++; const now = setDown(gone.park, drawing, station).wrong.length; expect(now, pen.name).toBeLessThanOrEqual(laid.wrong.length); if (now < laid.wrong.length) less++ }
    }
  }, () => edges > 5 && less > sold / 2 && sold > 2 && seen.size > 2, 'a drawing that runs off the land, and one that pens are in the way of')
}, 300_000)

/** 2026-12-28: where a gondola's cabins were in the way it said "its own track is in the way", of a coaster that had none there. */
it('names the ride a piece would touch, a gondola as well as a coaster, and its own track only where that is it', () => {
  let hung = 0
  untilSeen(7, (seed) => {
    const at = withDrawing(seed, true)
    if (!at) return
    const { park, drawing } = at, rng = createRng(3), spots = stationSpots(park)
    for (let k = 0; k < 400 && hung < 4; k++) {
      const { post } = spots[rng.int(spots.length)]!, station = { corner: post.corner, turn: post.turn, door: post.door, flip: rng.next() < 0.5 }
      if ('code' in stood(park, station)) continue
      const laid = setDown(park, drawing, station), all = misfitsOf(park, station, laid)
      for (const [i, fault] of laid.why) {
        const ride = fault.code === 'low' && fault.by !== undefined ? park.lines!.find((l) => l.id === fault.by) : undefined
        if (!ride || stationCells(station).includes((fault as { cell: number }).cell)) continue
        hung++
        expect(all.find((m) => m.pieces.includes(i))!.says).toBe(`Too close to ${ride.name}`)
      }
    }
  }, () => hung > 0, 'a gondola in the way of a coaster that is drawn')
}, 300_000)

/** day-2, 2026-12-24: his own coaster set down on the island, joined up as the button offered, read "$12.9M in all, +0 guests" wherever he tried it: the track offered was one the click refuses. */
it('offers no way home that cannot be built', () => {
  let joined = 0
  untilSeen(7, (seed) => {
    const at = withDrawing(seed)
    if (!at) return
    const { park, drawing } = at, rng = createRng(7), spots = stationSpots(park)
    for (let k = 0; k < 160; k++) {
      const { post } = spots[rng.int(spots.length)]!, station = { corner: post.corner, turn: post.turn, door: post.door, flip: rng.next() < 0.5 }, on = stood(park, station)
      if ('code' in on) continue
      const { before, after, wrong } = setDown(park, drawing, station), half = { station, before, after, of: on.id }, way = wrong.length ? homeward(on.park, half) : null
      if (!way) continue
      const now = { ...half, before: way.before, after: way.after }, out = act(park, { type: 'coaster', do: 'lay', id: null, station, track: wholeOf(now, wayHome(on.park, now)!)!, paper: drawing.id })
      expect(out.ok ? 'built' : out.refusal, `spot ${k}`).toBe('built')
      joined++
    }
  }, () => joined > 10, 'eleven drawings with a piece in the way that come home another way')
}, 300_000)

// Two in five of the squares lit for a station were refused at the click, "no way home" (7,428 of 19,482 on 24 islands, 2026-12-31): the light had not asked that.
it('lights for a station what takes one, and nothing before it is known', () => {
  const park = zooOf(2, { days: 7 }), hold = NO_COASTER
  expect(litForCoaster(park, hold)).toEqual([])
  while (asksHome(park, hold));
  const lit = litForCoaster(park, hold)
  expect(lit.length).toBeGreaterThan(20)
  expect(lit.filter((c) => { const aim = aimCoaster(park, hold, { x: xOf(c) + 0.5, y: yOf(c) + 0.5 }); return !aim?.station || aim.fault !== null })).toEqual([])
}, 300_000)

// Player d, 2026-12-30: "+0.4", "+0.3" and "+0.5" stood on the track, and "View 0.0/10" on its card; and with the pointer on the station $25.6M became $32.3M, by a second chain lift.
describe('one thing has one number', () => {
  const park = { ...zooOf(2, { days: 7 }), cashM: 1e6 }
  // The first three that are built for it, and on till one has a dull stretch: of 7 on this zoo 5 have one (2026-12-31).
  const lays: Extract<CoasterAction, { do: 'lay' }>[] = [], dullOf = ({ station, track }: (typeof lays)[number]): number => rideNotes(park, readCoaster(park, { station, track })!).filter((n) => !n.thrill && n.kind === 'dull').length
  for (let k = 20; k < 44 && !(lays.length > 2 && lays.some((l) => dullOf(l) > 0)); k++) { const a = goodCoaster(park, createRng(k), 25); if (a?.type === 'coaster' && a.do === 'lay') lays.push(a) }
  it('the signs on the track come to the View on the card, those of a dull stretch among them', () => {
    let dull = 0
    for (const { station, track } of lays) {
      const r = readCoaster(park, { station, track })!, notes = rideNotes(park, r).filter((n) => !n.thrill)
      dull += notes.filter((n) => n.kind === 'dull').length
      for (const n of notes) expect(n.kind === 'sight' || n.pops !== '', n.kind).toBe(true)
      expect(Math.min(10, Math.max(0, notes.reduce((n, m) => n + m.worth, 0)))).toBeCloseTo(r.view, 1)
    }
    expect(dull).toBeGreaterThan(0)
  })
  it('no way home at any height costs less than the one the hand draws', () => {
    let cheaper = 0
    for (const { station, track } of lays) for (let cut = 1; cut <= 4; cut++) {
      const hold: CoasterHold = { ...NO_COASTER, station, before: track.slice(0, -cut - 1) }, on = groundOf(park, hold)
      if (!on || hold.before.length < 2) continue
      const half = halfOf(hold, on), price = (w: readonly TrackNode[] | null): number => (w ? laidPriceM(park, hold, on, wholeOf(half, w) ?? w) : Infinity), its = price(cheapestHome(park, hold, on))
      for (const at of [1, 2, 3, 4, 5, 6, 8]) expect(price(wayHome(on.park, half, [at], undefined, false))).toBeGreaterThanOrEqual(its - 1e-6)
      if (its < price(wayHome(on.park, half)) - 0.05) cheaper++
      // With the pointer on the station or beside it, at whatever height is in the hand, it is that one.
      // Nor does it cost much more than it would from a piece before, which it takes up for that and says so: the last one of player d's ran past the station, and home from there was a loop more.
      const less = { ...hold, before: hold.before.slice(0, -1) }, before = less.before.length < 2 ? null : cheapestHome(park, less, on), m = before ? laidPriceM(park, less, on, wholeOf(halfOf(less, on), before) ?? before) : Infinity
      for (const wish of [2, 8]) for (const cell of [stationCells(station)[0]!, goalOf(half).cell]) {
        const aim = aimCoaster(park, { ...hold, wish }, middle({ cell }))
        if (!aim?.closes) continue
        const from = aim.back ? { ...hold, before: aim.back.before } : hold, costs = laidPriceM(park, from, on, wholeOf(halfOf(from, on), aim.add) ?? aim.add)
        expect(costs).toBeLessThanOrEqual(its + 1e-6)
        expect(costs).toBeLessThanOrEqual(m + 1.001)
      }
    }
    expect(cheaper).toBeGreaterThan(0)
  })
})
