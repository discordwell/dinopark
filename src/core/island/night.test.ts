/**
 * Core round twelve, step 4: an island at the cut as today's night takes it (night.ts). On the twenty islands every
 * animal the night places is one the island owns; on the three reference islands both scripted night players reach an
 * ending. What the generator cannot take yet stands below as skipped tests that fail today, each naming its ask in
 * asks/gameplay.md (2026-12-19T10:38Z from core, round twelve); run them with ISLAND_GAPS=1.
 */
import { describe, expect, it } from 'vitest'
import type { BuildAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { BAND_05 } from '../data/frontBack.ts'
import { ISLAND_MAP, ISLAND_NIGHT, isHunterKind } from '../data/island.ts'
import { SPECIES } from '../data/species.ts'
import { newRisk } from '../park/newPark.ts'
import { cutAt, type Cut } from '../testing/cut.ts'
import { REFERENCE_ISLAND_NAMES, TWENTY_ISLANDS, islandGameAtTheCut, referenceIsland } from '../testing/islands.ts'
import { xOf, yOf } from '../frontback/park.ts'
import { playNight } from '../testing/night.ts'
import { penCentre } from '../breach/animals/spawn.ts'
import { cutReading } from './cut.ts'
import { ZONE_CELLS, dayStationCell, islandNight, type IslandNight, type StationSpot } from './night.ts'
import { ratingOf } from './rating.ts'
import type { Island, OurZone } from './state.ts'

const gap = process.env.ISLAND_GAPS ? it : it.skip

const memo = new Map<number, { island: Island; night: IslandNight; cut: Cut }>()
function at(seed: number): { island: Island; night: IslandNight; cut: Cut } {
  let m = memo.get(seed)
  if (!m) {
    const { player } = TWENTY_ISLANDS.find((t) => t.seed === seed)!
    const island = islandGameAtTheCut(seed, player).island
    const night = islandNight(island)
    const act: BuildAct = { version: 1, act: 'build', seed: 1 as Seed, park: night.state, risk: newRisk(), round: 'seriesA' }
    m = { island, night, cut: cutAt(act) }
    memo.set(seed, m)
  }
  return m
}
const SEEDS = TWENTY_ISLANDS.map((t) => t.seed)
/** The one island of the twenty whose landing has no pack of hunters in any 2 by 2 (its pack lives two zones away). */
const NO_PACK_NEAR = 12

/** The site cells of an island zone in the night's block. */
function zoneCells(n: IslandNight, island: Island, zone: number): Set<number> {
  const z = island.zones[zone]!
  const x0 = (z.x - n.block.x) * ZONE_CELLS.w, y0 = (z.y - n.block.y) * ZONE_CELLS.h
  return new Set(Array.from({ length: ZONE_CELLS.w * ZONE_CELLS.h }, (_, i) => (y0 + Math.floor(i / ZONE_CELLS.w)) * ZONE_CELLS.w * ISLAND_NIGHT.across + x0 + (i % ZONE_CELLS.w)))
}

/** Every hostile pack's home, as level/ownedNight.test reads it: a hunters' ground that is out, or a pen whose animal is out; none sends more than it holds. */
function unowned(c: Cut): string[] {
  const { level } = c.act
  const grounds = c.act.park.grounds ?? []
  const sent = new Map<string, number>()
  for (const p of level.packs) {
    const home = p.cause.kind === 'ground' ? `ground ${p.cause.ground}` : p.cause.kind === 'fence' || p.cause.kind === 'stun' ? `pen ${p.cause.pen}` : p.cause.kind === 'headline' ? `pen ${level.headline.pen}` : `none (${p.cause.kind})`
    sent.set(home, (sent.get(home) ?? 0) + p.count)
  }
  const bad: string[] = []
  for (const [home, count] of sent) {
    const [kind, idText] = home.split(' ') as [string, string]
    const id = Number(idText)
    if (kind === 'none') bad.push(`${home}: ${count}`)
    else if (kind === 'ground') {
      const g = grounds.find((x) => x.id === id)
      if (!g?.hunter || !g.out || count > g.head) bad.push(`${home}: ${count}`)
    } else {
      const pen = c.act.park.pens.find((x) => x.id === id)!
      const animal = level.animals.find((a) => a.pen === id)
      const role = SPECIES[pen.species].breach.role
      if (!animal || animal.state === 'held' || count > (role.kind === 'fodder' ? role.packsWhenLoose : 0) * BAND_05.packMost) bad.push(`${home}: ${count}`)
    }
  }
  return bad
}

describe('an island at the cut as the night', () => {
  it.each(SEEDS)('island %i: 2 by 2 zones with the landing, the control room and the way out in the landing zone, and every pen and ground the island\'s own', (seed) => {
    const { island, night, cut } = at(seed)
    expect(night.zones).toHaveLength(ISLAND_NIGHT.across * ISLAND_NIGHT.down)
    expect(night.zones).toContain(island.landing)
    const home = zoneCells(night, island, island.landing)
    for (const kind of ['visitorCenter', 'lab', 'control', 'shelter'] as const) {
      const b = night.park.buildings.filter((x) => x.kind === kind)
      expect(b, kind).toHaveLength(1)
      expect(home.has(b[0]!.corner), kind).toBe(true)
    }
    // Each pen and ground on the site is one placed, and each placed one is the island's: a pen of that species in
    // that zone, or that zone's herd or pack with its heads.
    expect(night.park.pens.map((p) => p.id).sort()).toEqual(night.placed.filter((p) => p.from === 'pen').map((p) => p.id).sort())
    expect(night.park.grounds.map((g) => g.id).sort()).toEqual(night.placed.filter((p) => p.from !== 'pen').map((p) => p.id).sort())
    const pensLeft = new Map<string, number>()
    for (const z of island.zones) if (z.land === 'ours') for (const p of z.pens) pensLeft.set(`${z.x},${z.y}:${p.species}`, (pensLeft.get(`${z.x},${z.y}:${p.species}`) ?? 0) + 1)
    for (const a of night.placed) {
      const z = island.zones[a.zone] as OurZone
      expect(z.land).toBe('ours')
      if (a.from === 'pen') {
        const key = `${z.x},${z.y}:${a.species}`
        expect(pensLeft.get(key) ?? 0, key).toBeGreaterThan(0)
        pensLeft.set(key, pensLeft.get(key)! - 1)
        expect(night.park.pens.find((p) => p.id === a.id)?.species).toBe(a.species)
      } else {
        // Its kind, and its heads with any the zone had no room for (left 'no-room') the island's.
        const own = a.from === 'herd' ? z.herd : z.pack
        const short = night.left.filter((l) => l.zone === a.zone && l.from === a.from && l.why === 'no-room').reduce((s, l) => s + l.heads, 0)
        expect([own?.kind, own?.n]).toEqual([a.species, a.heads + short])
        const g = night.park.grounds.find((x) => x.id === a.id)!
        expect([g.species, g.head]).toEqual([a.species, a.heads])
        // In its own zone.
        const cells = zoneCells(night, island, a.zone)
        expect(g.cells.every((c) => cells.has(c))).toBe(true)
      }
    }
    // The level's animals are the placed pens', and the leader's pen is the island's leader when it is a pen.
    for (const a of cut.act.level.animals) expect(night.placed.some((p) => p.from === 'pen' && p.id === a.pen)).toBe(true)
    if (night.leaderPen !== null) expect(night.state.leader).toBe(night.leaderPen)
    // Every hostile the night stands has a home the island owns, but where no pack of hunters is near the landing.
    if (seed !== NO_PACK_NEAR) expect(unowned(cut)).toEqual([])
  }, 60_000)

  it('leaves out only what lives outside the block, and what no zone of ours in it had room for; never seats a pen on land not ours', () => {
    for (const seed of SEEDS) {
      const { island, night } = at(seed)
      for (const l of night.left) expect(night.zones.includes(l.zone), `${seed}: ${JSON.stringify(l)}`).toBe(l.why === 'no-room')
      // Every pen stands on a zone of ours (core round thirteen: before, a pen with no room stood on wild land).
      for (const p of night.park.pens) {
        const x = night.block.x + Math.floor((p.corner % (ZONE_CELLS.w * ISLAND_NIGHT.across)) / ZONE_CELLS.w)
        const y = night.block.y + Math.floor(Math.floor(p.corner / (ZONE_CELLS.w * ISLAND_NIGHT.across)) / ZONE_CELLS.h)
        expect(island.zones[y * ISLAND_MAP.w + x]!.land, `${seed}: pen ${p.id}`).toBe('ours')
      }
    }
  }, 120_000)

  it.each(REFERENCE_ISLAND_NAMES)('the reference island %s: both scripted night players reach an ending', (name) => {
    // The island as saved (core twenty, 09 section 14 step 2).
    const night = islandNight(referenceIsland(name).island)
    const cut = cutAt({ version: 1, act: 'build', seed: referenceIsland(name).seed as Seed, park: night.state, risk: newRisk(), round: 'seriesA' } as BuildAct)
    for (const profile of ['skilled', 'firstTimer'] as const) expect(playNight(cut.act, profile).ending, profile).not.toBeNull()
  }, 300_000)

  it("the open zones' packs come two to a pair (07 rule 17; gameplay's BAND_05.pairs, was gap (8)): one single at most a night", () => {
    for (const seed of SEEDS) {
      const { cut } = at(seed)
      const ground = cut.act.level.packs.filter((p) => p.cause.kind === 'ground')
      expect(ground.filter((p) => p.count === 1).length, `island ${seed}`).toBeLessThanOrEqual(1)
    }
  }, 120_000)
})

describe("what the night cannot take yet (asks/gameplay.md, 2026-12-19T10:38Z from core, round twelve)", () => {
  gap('(1) the island\'s leader is the night\'s big one: ParkState.leader is not read (the headline is the most menacing pen seen)', () => {
    for (const seed of SEEDS) {
      const { night, cut } = at(seed)
      if (night.leaderPen !== null) expect(cut.act.level.headline.pen as number, `island ${seed}`).toBe(night.leaderPen)
    }
  }, 120_000)

  gap("(2) a herd's or a pack's eldest leads: ParkState.leader names a pen only", () => {
    for (const seed of SEEDS) {
      const { night } = at(seed)
      if (night.leader?.pen === null && night.zones.includes(night.leader.zone)) expect(night.state.leader, `island ${seed}`).not.toBeNull()
    }
  }, 120_000)

  gap('(3) each pen is out, a den or held as rule 17 says: the night decides by strength against the fence and a roll', () => {
    for (const seed of SEEDS) {
      const { island, night, cut } = at(seed)
      const states = cutReading(island).pens
      for (const { exhibit, state } of states) {
        const placed = night.placed.find((p) => p.from === 'pen' && p.zone === exhibit.zone && p.species === exhibit.species)
        if (!placed || placed.id === night.leaderPen) continue
        const animal = cut.act.level.animals.find((a) => a.pen === placed.id)!
        if (animal.state === 'headline') continue
        expect(animal.state as string, `island ${seed}, ${exhibit.species}`).toBe(state === 'out' ? 'loose' : state)
      }
    }
  }, 120_000)

  gap('(4) a zone rated 6 or more keeps its pairs home: they stand in their zone', () => {
    for (const seed of SEEDS) {
      const { island, night, cut } = at(seed)
      for (const a of night.placed.filter((p) => p.from === 'pack' && isHunterKind(p.species))) {
        if (ratingOf(island, island.zones[a.zone] as OurZone) < ISLAND_NIGHT.homeAt) continue
        const cells = zoneCells(night, island, a.zone)
        for (const p of cut.act.level.packs.filter((q) => q.cause.kind === 'ground' && q.cause.ground === a.id)) expect(cells.has(p.cell), `island ${seed}`).toBe(true)
      }
    }
  }, 120_000)

  gap("(5) the jobs are rule 16's repairs: each relay but the first stands in a zone the repairs offer", () => {
    for (const seed of SEEDS) {
      const { island, night, cut } = at(seed)
      const offered = cutReading(island).repairs.zones.filter((z) => night.zones.includes(z)).map((z) => zoneCells(night, island, z))
      for (const r of cut.act.level.relays.filter((x) => x.kind !== 'lead')) expect(offered.some((c) => c.has(r.cell)), `island ${seed}, relay ${r.id}`).toBe(true)
    }
  }, 120_000)

  gap('(6) a plant-eater that leads walks with two wild raptors, its posse', () => {
    for (const seed of SEEDS) {
      const { island, cut } = at(seed)
      if (cutReading(island).posse === 0) continue
      expect(cut.act.level.packs.some((p) => (p.cause.kind as string) === 'posse'), `island ${seed}`).toBe(true)
    }
  }, 120_000)


  gap(`(7) island ${NO_PACK_NEAR}: with no pack of hunters in the block the band adds 05's raptors, none the island's`, () => {
    expect(unowned(at(NO_PACK_NEAR).cut)).toEqual([])
  }, 60_000)
})

// Core eighteen (actors' 19:40Z, the owner: "if you spent forever painting a dinosaur, then that painted dinosaur
// should show up a lot."): the island's leaders as the night takes them, on the twenty islands.
describe("the island's leaders at night", () => {
  it('carries a painted pen\'s coat into the night (LevelAnimal.coat)', () => {
    let painted = 0
    for (const seed of SEEDS) {
      const { island, night, cut } = at(seed)
      for (const p of night.pens) {
        const coat = (island.zones[p.exhibit.zone] as OurZone).pens[p.exhibit.pen!]!.coat
        if (!coat) continue
        painted++
        expect(cut.act.level.animals.find((a) => a.pen === p.id)?.coat, `island ${seed}, pen ${p.id}`).toBe(coat)
      }
    }
    expect(painted).toBeGreaterThan(0)
  }, 120_000)

  it('names as the big one the leader out of its pen when it is a large or gentle one, with the headline\'s body at its pen', () => {
    let big = 0
    for (const seed of SEEDS) {
      const { night, cut } = at(seed)
      const lead = cut.act.level.animals.find((a) => a.pen === night.leaderPen)
      const role = lead && SPECIES[lead.species].breach.role.kind
      // A raptor that leads is one of the raptors; a herd's or pack's eldest has no pen at night: the band's big one stands.
      if (!lead || lead.state !== 'loose' || (role !== 'large' && role !== 'gentle')) continue
      const b = cut.act.level.bigOne!
      big++
      expect(b.pen, `island ${seed}`).toBe(night.leaderPen)
      expect(cut.act.level.animals.find((a) => a.pen === b.pen)?.state, `island ${seed}`).toBe('loose')
      expect(cut.act.breach.headline.at, `island ${seed}`).toEqual(penCentre(cut.act.level, b.pen))
    }
    expect(big).toBeGreaterThan(0)
  }, 120_000)

  it('names as patrollers only leaders the night gives a living actor and a beat', () => {
    let named = 0
    for (const seed of SEEDS) {
      const { night, cut } = at(seed)
      for (const id of night.state.patrollers ?? []) {
        named++
        const a = cut.act.level.animals.find((x) => x.pen === id)
        expect(a?.state, `island ${seed}, pen ${id}`).toBe('loose')
        expect(a?.patrol?.length ?? 0, `island ${seed}, pen ${id}`).toBeGreaterThan(0)
        expect(cut.act.breach.actors.some((x) => x.pen === id), `island ${seed}, pen ${id}`).toBe(true)
      }
    }
    expect(named).toBeGreaterThan(0)
  }, 120_000)
})

// Core twenty, step 3 (the builder's ask of 2026-12-20T00:11Z): the island's own stations stand on its night where its
// day draws them (ISLAND_LOOK.open.stations), and a block with none built gets R179 (2)'s one station on the landing.
describe("the island's own stations in its night (core twenty, step 3)", () => {
  const zoneOrigin = (night: IslandNight, island: Island, zone: number) => ({ x0: (island.zones[zone]!.x - night.block.x) * ZONE_CELLS.w, y0: (island.zones[zone]!.y - night.block.y) * ZONE_CELLS.h })
  /** How the night placed stations before core twenty: the nearest spot to the zone's anchor (its centre, the door's on the landing). */
  const atTheAnchor: StationSpot = (_o, _s, anchor) => anchor
  const levelOf = (n: IslandNight, seed: number) => cutAt({ version: 1, act: 'build', seed: seed as Seed, park: n.state, risk: newRisk(), round: 'seriesA' } as BuildAct).act.level

  it.each(REFERENCE_ISLAND_NAMES)("%s: each station the island built stands where its day draws it, manned as its budget says", (name) => {
    const { island } = referenceIsland(name)
    const night = islandNight(island)
    const built = night.zones.reduce((s, i) => s + ((island.zones[i] as OurZone).buildings?.stations ?? 0), 0)
    expect(built).toBeGreaterThan(0)
    expect(night.stations.length).toBe(built)
    for (const st of night.stations) {
      expect(st.supplied).toBe(false)
      expect(st.manning).toBe(cutReading(island).stations.find((c) => c.zone === st.zone && c.station === st.station)!.manning)
      const b = night.park.buildings.find((x) => x.id === st.id)!
      expect(b.kind).toBe('station')
      // Its square's corner within a cell of the day's place (the nearest spot the builder's rules allow).
      const day = dayStationCell(zoneOrigin(night, island, st.zone), st.station)
      expect(Math.max(Math.abs(xOf(b.corner) - xOf(day)), Math.abs(yOf(b.corner) - yOf(day))), `${name} station ${st.zone}:${st.station}`).toBeLessThanOrEqual(1)
    }
  }, 60_000)

  // What moving the stations changed, against the same night with them at the anchor as before: the island's animals
  // are all still on the night or counted as left, the pens keep their night states, the leader is the same, and the
  // level holds the same pens and the same packs. A station set where a herd's ground stood takes that room, so a
  // herd may stand elsewhere and fewer or more of its heads fit (rich: 12 gallimimus more; fenced: the pen left out
  // for want of room is another, and 9 gallimimus more); nothing else differs.
  it.each(REFERENCE_ISLAND_NAMES)("%s: the night differs from the one with stations at the anchor only by where the stations stand and the room they take", (name) => {
    const { island, seed } = referenceIsland(name)
    const now = islandNight(island), before = islandNight(island, atTheAnchor)
    const owned = (n: IslandNight) => [...n.placed, ...n.left].reduce((m, a) => m.set(`${a.zone}:${a.species}:${a.from}`, (m.get(`${a.zone}:${a.species}:${a.from}`) ?? 0) + a.heads), new Map<string, number>())
    expect(owned(now)).toEqual(owned(before))
    expect(now.leader).toEqual(before.leader)
    expect(now.stations.map((s) => [s.zone, s.station, s.manning])).toEqual(before.stations.map((s) => [s.zone, s.station, s.manning]))
    expect(now.pens.map((p) => p.state).sort()).toEqual(before.pens.map((p) => p.state).sort())
    const a = levelOf(now, seed), b = levelOf(before, seed)
    expect(a.packs.map((p) => `${p.species}:${p.count}`).sort()).toEqual(b.packs.map((p) => `${p.species}:${p.count}`).sort())
    expect(a.headline.species).toBe(b.headline.species)
    // Every station moved: none of the island's own stands where the anchor put it.
    const cells = (n: IslandNight) => n.stations.map((s) => n.park.buildings.find((x) => x.id === s.id)!.corner)
    for (const c of cells(now)) expect(cells(before)).not.toContain(c)
  }, 60_000)

  it("R179 (2): a block with no station built gets one, manned, in the landing's zone", () => {
    const { island } = referenceIsland('thin')
    const bare: Island = { ...island, zones: island.zones.map((z) => (z.land === 'ours' ? { ...z, buildings: { ...z.buildings, stations: 0 } } : z)) as Island['zones'] }
    const night = islandNight(bare)
    expect(night.stations).toEqual([{ id: night.stations[0]!.id, zone: bare.landing, station: 0, manning: 'manned', supplied: true }])
    // In the landing's zone, at the nearest spot to its first station place that the landing's pens left.
    const b = night.park.buildings.find((x) => x.id === night.stations[0]!.id)!
    const o = zoneOrigin(night, bare, bare.landing)
    expect([xOf(b.corner) >= o.x0 && xOf(b.corner) < o.x0 + ZONE_CELLS.w, yOf(b.corner) >= o.y0 && yOf(b.corner) < o.y0 + ZONE_CELLS.h]).toEqual([true, true])
    expect(night.park.buildings.filter((x) => x.kind === 'station').length).toBe(1)
  }, 60_000)
})
