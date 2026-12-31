import { Group } from 'three'
import { describe, expect, it } from 'vitest'
import type { Terrain } from '../../contract/park.ts'
import { readGate } from '../../assets/looks/brochure/signs.ts'
import { towerVariant } from '../../assets/looks/brochure/tower.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { act, type Action } from '../../core/frontback/actions.ts'
import { N, W, newFbPark, penEnds, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { zonePlan } from '../../core/frontback/players.ts'
import { firstWith } from '../../core/testing/isleWith.ts'
import { referencePark } from '../../core/testing/referenceParks.ts'
import { checkpointsOf } from '../../core/frontback/checkpoint.ts'
import { FB_SPECIES, ICE_AGE, LAND } from '../../core/data/frontBack.ts'
import { runDay } from '../../core/frontback/day.ts'
import { nextPart, stakeCorners } from '../../core/frontback/iceAge.ts'
import { morningAfter } from '../../core/frontback/morning.ts'
import { gateSigns } from '../../core/frontback/view.ts'
import { parkAtRound } from '../../core/frontback/play.ts'
import { STAR_ROUND, readPark } from '../../core/frontback/rules.ts'
import { builtEntities, fbEntities, fbGuests, fbMeadow, fbPenEnds, fbPenPlans, forSale, groundEntities, pathRuns, pathTo, plotEntity, penEntities, towerLook } from './fbScene.ts'
import { createEntityLayer } from '../render/entities.ts'
import { fbFrame, FB_IDLE } from '../../core/view/fbView.ts'

const M = CELL_WORLD_METRES
const flat = (): Terrain[] => Array.from({ length: N }, () => 'open' as Terrain)
const ok = (p: FbPark, a: Action): FbPark => {
  const out = act(p, a)
  if (!out.ok) throw new Error(`refused ${JSON.stringify(out.refusal)}`)
  return out.park
}
const centre = (c: number) => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M })

// Seen on the page, 2026-12-26: the fence stood, and its floor, its trees and its pond were gone in one frame, which is what day-5 had wept over (R391).
it('draws the place one he made something of has left as it was, all but the animal and its sign, and that too once he hangs it up again (D341)', () => {
  const park = parkAtRound(9, 'follower', STAR_ROUND.scenes + 1), pen = { ...park.pens[0]!, named: true as const }, had = { ...park, pens: park.pens.map((p) => (p.id === pen.id ? pen : p)) }
  const out = act(had, { type: 'sell', id: pen.id, to: { kind: 'park', nth: 0 } })
  if (!out.ok) throw new Error(out.refusal.code)
  const keys = (p: typeof park): string[] => fbEntities(p).map((e) => e.key).filter((k) => k !== `pen:${pen.id}:animal`).sort()
  expect(keys(out.park)).toEqual(keys(had).filter((k) => k !== `pen:${pen.id}:sign`))
  const signed = act(out.park, { type: 'placeSign', id: pen.id, up: true })
  if (!signed.ok) throw new Error(signed.refusal.code)
  expect(keys(signed.park)).toEqual(keys(had))
  expect(fbEntities(out.park).some((e) => e.key === `pen:${pen.id}:animal`)).toBe(false)
  const floor = (p: typeof park) => fbPenPlans(p).map(({ pen: id, species, x, z, span }) => [id, species, x, z, span])
  expect(floor(out.park)).toEqual(floor(had))
})

describe('the front-and-back plan', () => {
  // A park with a pen of each side, every turn, on open ground.
  const site = flat()
  let park: FbPark = { ...newFbPark(1, site), round: 1, cashM: 500 }
  // One pen of each side, each turned another way, at the first corner (from the north-west) where it stands.
  const wanted = [['diplodocus', 'east', 'wire'], ['gallimimus', 'north', 'wire'], ['stegosaurus', 'west', 'electric'], ['triceratops', 'south', 'moat']] as const
  for (const [species, turn, fence] of wanted) {
    let placed = false
    for (let c = 0; c < N && !placed; c++) {
      const out = act(park, { type: 'pen', species, corner: c, turn, fence })
      if (out.ok) { park = out.park; placed = true }
    }
    if (!placed) throw new Error(`no room for ${species}`)
  }
  const entities = fbEntities(park)

  it('stands each pen\'s gates on the cells the rules lay its path and lane to', () => {
    for (const pen of park.pens) {
      const ends = penEnds(pen)
      const art = fbPenEnds(pen)
      expect(art.front.cell, `${pen.species} front`).toEqual(centre(ends.front))
      expect(art.back.cell, `${pen.species} back`).toEqual(centre(ends.back))
      const gate = entities.find((e) => e.key === `pen:${pen.id}:gate`)!
      const keeper = entities.find((e) => e.key === `pen:${pen.id}:back`)!
      expect(Math.hypot(gate.at.x - art.front.gate.x, gate.at.z - art.front.gate.z)).toBeLessThan(1e-6)
      expect(Math.hypot(keeper.at.x - art.back.gate.x, keeper.at.z - art.back.gate.z)).toBeLessThan(1e-6)
    }
  })

  // Seen at eye height, 2026-12-27: in every pen of four squares a side the fence ran across both gates, and stood open a square further along.
  it('leaves each gate its gap in the fence, and no other gap', () => {
    for (const p of park.pens) for (const end of ['gate', 'back']) {
      const gate = entities.find((e) => e.key === `pen:${p.id}:${end}`)!, along = Math.abs(Math.sin(gate.facing)) > 0.5 ? 'z' as const : 'x' as const, across = along === 'z' ? 'x' as const : 'z' as const
      const runs = entities.filter((e) => e.key.startsWith(`pen:${p.id}:fence:`) && Math.abs(e.at[across] - gate.at[across]) < 0.1 && Math.abs(Math.sin(e.facing) - Math.sin(gate.facing)) % 2 < 0.1)
      const ends = runs.map((e) => [e.at[along] - e.length! / 2, e.at[along] + e.length! / 2] as const).sort((a, b) => a[0] - b[0])
      expect(ends, `${p.species} ${p.turn} ${end}`).toHaveLength(2)
      expect((ends[0]![1] + ends[1]![0]) / 2, `${p.species} ${p.turn} ${end}`).toBeCloseTo(gate.at[along], 3)
    }
  })

  it('hangs over each front gate the gate sign with the core\'s name and stars', () => {
    for (const sign of gateSigns(park)) {
      const board = entities.find((e) => e.key === `pen:${sign.pen}:sign`)!
      expect(board.asset).toBe('prop.sign.gate')
      const read = readGate(board.variant!)
      expect(read.stars).toBe(sign.stars)
      expect(read.name).toBe(sign.name.toUpperCase())
      expect(read.animal).toBe(sign.species)
      expect(read.pennant).toBe(sign.lack !== null)
    }
  })

  it('hangs no pennant on a Seed pen that is seen, since nothing more is asked of it (a stranger read the bowl as unfed)', () => {
    let seed: FbPark = { ...newFbPark(1, flat()), cashM: 500 }
    for (let c = 0; c < N && seed.pens.length === 0; c++) {
      const out = act(seed, { type: 'pen', species: 'triceratops', corner: c, turn: 'south', fence: 'wire' })
      if (out.ok) seed = out.park
    }
    const [sign] = gateSigns(seed)
    expect(sign!.stars).toBe(1)
    expect(sign!.lack).toBeNull()
    expect(readGate(fbEntities(seed).find((e) => e.key === `pen:${sign!.pen}:sign`)!.variant!).pennant).toBe(false)
  })

  it('lays a path tile, or the boards of a bridge, on every path cell and a lane piece on every lane cell', () => {
    for (let c = 0; c < N; c++) {
      const k = park.kind[c]!
      const at = centre(c)
      if (k === 1 || k === 3) expect(entities.some((e) => (e.asset === 'ground.path' || e.asset === 'walk.bridge') && e.at.x === at.x && e.at.z === at.z), `path ${c}`).toBe(true)
      if (k === 2 || k === 3) expect(entities.some((e) => e.asset === 'ground.service-road' && e.at.x === at.x && e.at.z === at.z), `lane ${c}`).toBe(true)
    }
  })

  it('walks guests from the visitor center\'s door along the path to each seen pen\'s front', () => {
    for (const pen of park.pens) {
      const route = pathTo(park, penEnds(pen).front)
      expect(park.pathParent[route[0]!]).toBe(-1)
      expect(route[route.length - 1]).toBe(penEnds(pen).front)
    }
    const end = fbGuests(park, 1e4)
    expect(end.length).toBeGreaterThan(0)
    expect(end.every((g) => g.clip === 'idle')).toBe(true)
    expect(pathRuns(park).length).toBeGreaterThan(0)
  })
})

describe('the frame', () => {
  it('shows only animals in Seed, and the keeper yard joins in Series A', () => {
    const seed = newFbPark(1, flat())
    expect(fbFrame(seed, FB_IDLE).palette.every((t) => t.part.type === 'pen')).toBe(true)
    const a = fbFrame({ ...seed, round: 1 }, FB_IDLE).palette
    expect(a.some((t) => t.part.type === 'building' && t.part.kind === 'yard')).toBe(true)
    expect(a.filter((t) => t.part.type === 'building').length).toBe(1)
  })

  it('words the advisor\'s one need from the core\'s advice', () => {
    const f = fbFrame(newFbPark(1, flat()), FB_IDLE)
    expect(f.need.kind).toBe('animal')
    expect(f.line.length).toBeGreaterThan(0)
  })
})

describe('towers on the plan (R148)', () => {
  it("stands each tower the park has in place of its pen's platform, from the towers' round, and no scene banner", () => {
    // R148: a tower's round on (core round eleven: the follower's seed 9 stands a tower in Series B).
    const park = parkAtRound(9, 'follower', STAR_ROUND.scenes + 1)
    const towers = readPark(park).towers
    expect(towers.length).toBeGreaterThan(0)
    const drawn = fbEntities(park).filter((e) => e.asset === 'platform.tower')
    expect(drawn).toHaveLength(towers.length)
    expect(fbEntities(park).some((e) => e.asset === 'prop.sign.scene')).toBe(false)
    const before = parkAtRound(9, 'follower', STAR_ROUND.scenes - 1)
    expect(fbEntities(before).some((e) => e.asset === 'platform.tower')).toBe(false)
  })
})

describe('the morning after on the plan (round fourteen)', () => {
  // A park with four pens, every turn, one station: the night broke two pens and one of the detail fell at the station.
  const site = flat()
  let park: FbPark = { ...newFbPark(1, site), round: 4, cashM: 500 }
  const wanted = [['diplodocus', 'east', 'wire'], ['gallimimus', 'north', 'wire'], ['stegosaurus', 'west', 'electric'], ['triceratops', 'south', 'moat']] as const
  for (const [species, turn, fence] of wanted) {
    let placed = false
    for (let c = 0; c < N && !placed; c++) {
      const out = act(park, { type: 'pen', species, corner: c, turn, fence })
      if (out.ok) { park = out.park; placed = true }
    }
    if (!placed) throw new Error(`no room for ${species}`)
  }
  for (let c = 0; c < N; c++) {
    const out = act(park, { type: 'building', kind: 'station', corner: c, turn: 'south' })
    if (out.ok) { park = out.park; break }
  }
  const station = park.buildings.find((b) => b.kind === 'station')!
  const broken = [park.pens[0]!.id, park.pens[3]!.id]
  const morning: FbPark = { ...park, broken, fallen: [{ name: 'Reyes', building: station.id }] }
  const entities = fbEntities(morning)

  it('hangs the broken board on a broken pen and the plain one on the rest', () => {
    for (const s of gateSigns(morning)) {
      const sign = entities.find((e) => e.key === `pen:${s.pen}:sign`)!
      const read = readGate(sign.variant!)
      expect('need' in read, `pen ${s.pen}`).toBe(broken.includes(s.pen))
      if (broken.includes(s.pen)) expect(read.stars).toBe(0)
      // art/morning2: every board at scale 1 (the broken board's red strip and disc read at the opening zoom).
      expect(sign.scale, `pen ${s.pen}`).toBe(1)
    }
  })

  it('tears one gateless side of a broken pen, and no other', () => {
    for (const p of morning.pens) {
      const repairs = entities.filter((e) => e.asset === 'prop.repair' && e.key.startsWith(`pen:${p.id}:`))
      expect(repairs.length, `pen ${p.id}`).toBe(broken.includes(p.id) ? 1 : 0)
    }
  })

  it('names the lost at the station they waited in, and nowhere else', () => {
    const wreaths = entities.filter((e) => e.asset === 'prop.wreath')
    expect(wreaths).toHaveLength(1)
    expect(wreaths[0]!.key.startsWith(`building:${station.id}:`)).toBe(true)
    expect(fbEntities(park).some((e) => e.asset === 'prop.wreath' || e.asset === 'prop.repair')).toBe(false)
  })
})

describe('the themed tower on the plan (R148, art/zoo)', () => {
  const pen = { id: 1 as never, corner: 30, species: 'gallimimus' as const, turn: 'north' as const, fence: 'wire' as const }
  it('stands in place of the platform, its variant by mark, tier and a shared bonus, as its own instance', () => {
    const plain = penEntities(pen)
    const towered = penEntities(pen, 'none', false, false, { tag: 'hunter', tier: 5, shared: true })
    const platform = plain.find((e) => e.asset === 'platform.viewing')!
    const tower = towered.find((e) => e.asset === 'platform.tower')!
    expect(towered.some((e) => e.asset === 'platform.viewing')).toBe(false)
    expect(tower.variant).toBe(towerVariant('hunter', 5, true))
    expect({ key: tower.key, at: tower.at, facing: tower.facing, scale: tower.scale }).toEqual({ key: platform.key, at: platform.at, facing: platform.facing, scale: platform.scale })
    const parent = new Group()
    const layer = createEntityLayer(parent, { shareStill: true })
    layer.sync([tower])
    const drawn = parent.children.filter((o) => o.name === 'platform.tower')
    expect(drawn).toHaveLength(1)
    // Its roof badge keeps the hook spaceSigns turns to the camera.
    let hooked = false
    drawn[0]!.traverse((o) => { hooked ||= Object.hasOwn(o, 'onBeforeRender') })
    expect(hooked).toBe(true)
    layer.dispose()
  })
  it('with no pack in view, earns less under its own animal’s mark', () => {
    expect(towerLook('velociraptor', { tag: null, tier: 3, shared: false })).toBe(towerVariant(FB_SPECIES.velociraptor.tags[0]!, 3, true))
  })
})

describe('the land for sale on the plan (R148, art/zoo)', () => {
  const seriesA = parkAtRound(1, 'follower', LAND.plots[0]!.round)
  it('is a hay field with its SALE board while it is offered, and nothing once bought or before its round', () => {
    const sale = fbEntities(seriesA).filter((e) => e.asset === 'ground.field' || e.asset === 'prop.sign.sale')
    expect(sale.map((e) => e.asset).sort()).toEqual(['ground.field', 'prop.sign.sale'])
    expect(sale.find((e) => e.asset === 'prop.sign.sale')!.variant).toBe(0)
    const out = act({ ...seriesA, cashM: 100 }, { type: 'land' })
    if (!out.ok) throw new Error(out.refusal.code)
    for (const p of [out.park, parkAtRound(1, 'follower', 0)]) expect(fbEntities(p).some((e) => e.asset === 'ground.field' || e.asset === 'prop.sign.sale')).toBe(false)
  })
  it('keeps the water, ridges and woods it holds drawn on the field, and no meadow on it', () => {
    let seen = 0
    for (const seed of [1, 2, 3]) {
      const park = parkAtRound(seed, 'follower', LAND.plots[0]!.round)
      const onIt = park.terrain.flatMap((t, c) => (t !== 'open' && forSale(park, c) ? [c] : []))
      const all = fbEntities(park), of = new Map(all.map((e) => [e.key, e]))
      for (const c of onIt) expect(of.has(`terrain:${c}`)).toBe(true)
      // The river stopped dead at the field's edge and went on behind it (looked at, 2026-12-31): its hay lies up to so high over the plot.
      const hay = 0.05
      for (const c of onIt) if (park.terrain[c] === 'water') expect(of.get(`terrain:${c}`)!.at.y).toBeGreaterThan(hay)
      seen += onIt.length
      expect(fbMeadow(park).clear.some((c) => forSale(park, c))).toBe(false)
    }
    expect(seen).toBeGreaterThan(0)
  })
})

describe('the stake on the plan', () => {
  it("and the Ice Age's stake keeps the hook on its board too", () => {
    const parent = new Group()
    const layer = createEntityLayer(parent, { shareStill: true })
    layer.sync([plotEntity({ id: 1 as never, corner: 30, side: 3, part: 0 })])
    const drawn = parent.children.filter((o) => o.name === 'prop.plot')
    expect(drawn).toHaveLength(1)
    let hooked = false
    drawn[0]!.traverse((o) => (hooked ||= Object.hasOwn(o, 'onBeforeRender')))
    expect(hooked).toBe(true)
    layer.dispose()
  })
})

describe('an open ground on a test park (core round nine; coordinator 02:26Z)', () => {
  const { park } = referencePark('compact')
  const g = park.grounds[0]!
  const own = new Set(g.cells)

  it('lays its tiles, its fence on every outer edge, one gate at its front and its head of animals', () => {
    const drawn = fbEntities(park).filter((e) => e.key.startsWith(`ground:${g.id}:`))
    expect(drawn.filter((e) => e.asset === 'ground.pen')).toHaveLength(g.cells.length)
    const edges = g.cells.reduce((n, c) => n + [c - W, c + W, c - 1, c + 1].filter((d) => !own.has(d) || Math.abs(xOf(d) - xOf(c)) > 1).length, 0)
    // Every outer edge has its fence, the gate's edge in two runs either side of the gate.
    expect(drawn.filter((e) => e.asset === 'fence.electric')).toHaveLength(edges + 1)
    const gates = drawn.filter((e) => e.asset === 'gate.pen')
    expect(gates).toHaveLength(1)
    const front = centre(g.front)
    expect(Math.hypot(gates[0]!.at.x - front.x, gates[0]!.at.z - front.z)).toBeCloseTo(M / 2)
    const animals = drawn.filter((e) => e.key.includes(':animal:'))
    expect(animals).toHaveLength(g.head)
    for (const a of animals) expect(own.has(Math.floor(a.at.z / M) * W + Math.floor(a.at.x / M))).toBe(true)
  })

  it('tears one edge of its fence while it is broken, as a broken pen\'s', () => {
    const whole = groundEntities(g)
    const torn = groundEntities(g, true)
    expect(whole.some((e) => e.asset === 'prop.repair')).toBe(false)
    expect(torn.filter((e) => e.asset === 'prop.repair')).toHaveLength(1)
    expect(groundEntities({ ...g, head: g.head - 3 }).filter((e) => e.key.includes(':animal:'))).toHaveLength(g.head - 3)
  })
})

describe('the mammoths landed, as art/mammoth draws them', () => {
  // An open park with room for all of their ground (iceAge.test's R142 park), every part staked where it first fits, run to the landing.
  let p = firstWith(2, (n) => { const q = parkAtRound(n, 'optimiser', ICE_AGE.round); return zonePlan(q).length === ICE_AGE.parts.length ? q : null })
  for (let d = 0; d < 9 && !p.over; d++) p = runDay(p).park
  p = { ...morningAfter(p, { ending: 'contain', broken: [], fallen: [] }), cashM: 100 }
  while (nextPart(p) !== null) p = ok(p, { type: 'stake', corner: stakeCorners(p)[0]! })
  while (!p.herd) p = runDay(p).park
  const landed = p
  const drawn = fbEntities(landed).filter((e) => e.key.startsWith(`pen:${landed.herd!.id}:`))

  it('lays the steppe a patch a part, the survey plots gone, a mammoth a part and the gates at the herd\'s two ends', () => {
    expect(fbEntities(landed).some((e) => e.asset === 'prop.plot')).toBe(false)
    expect(drawn.filter((e) => e.asset === 'ground.steppe')).toHaveLength(landed.plots.length)
    expect(drawn.filter((e) => e.asset === 'animal.mammoth')).toHaveLength(landed.plots.length)
    expect(drawn.filter((e) => e.asset === 'gate.pen')).toHaveLength(1)
    expect(drawn.filter((e) => e.asset === 'gate.keeper')).toHaveLength(landed.herd!.back >= 0 ? 1 : 0)
    const sign = drawn.find((e) => e.asset === 'prop.sign.gate')!
    const gate = drawn.find((e) => e.asset === 'gate.pen')!
    expect([sign.at.x, sign.at.z]).toEqual([gate.at.x, gate.at.z])
    const front = centre(landed.herd!.front)
    expect(Math.hypot(gate.at.x - front.x, gate.at.z - front.z)).toBeCloseTo(M / 2)
  })
})

describe("the guard post by day (R179, 08 section 3.1, round twenty-five)", () => {
  it('draws one post at each control room, placed, and with the room when it is held or ghosted, and none without one', () => {
    const { park } = referencePark('compact')
    const posts = (p: FbPark) => fbEntities(p).filter((e) => e.asset === 'station.checkpoint')
    const rooms = park.buildings.filter((b) => b.kind === 'control')
    expect(posts(park).map((e) => e.key)).toEqual(rooms.map((b) => `checkpoint:${b.id}`))
    expect(posts({ ...park, buildings: park.buildings.filter((b) => b.kind !== 'control') })).toEqual([])
    // Held, it leaves with its room (fbEntities' skip), and the held room draws it.
    expect(fbEntities(park, rooms[0]!.id).some((e) => e.asset === 'station.checkpoint')).toBe(false)
    expect(builtEntities(rooms[0]!).map((e) => e.asset)).toEqual(['building.bunker', 'station.checkpoint'])
    expect(builtEntities({ ...rooms[0]!, kind: 'station' }).map((e) => e.asset)).toEqual(['station.security'])
    expect(posts(park)[0]!.at).toMatchObject({ x: checkpointsOf(park)[0]!.at.x, z: checkpointsOf(park)[0]!.at.z })
  })
})
