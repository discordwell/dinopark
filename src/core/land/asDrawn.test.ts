/** 494, 506, 466 (playtest far-10, 2026-12-27): what looks solid is, and as high and as wide as it is drawn. tools/play/walls.ts counts it over the pictures themselves; here is what each of its causes was. */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { RoadSpec } from '../../contract/journey.ts'
import { inHut } from '../../level/hutTurn.ts'
import { AID } from '../data/breach.ts'
import { LAND_ENDS } from '../data/wild.ts'
import { collidersIn } from '../geom/colliders.ts'
import { moveCircle } from '../geom/move.ts'
import { signedDistance } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { groundAt, worldOf } from '../ground/world.ts'
import { roadNight } from '../journey/road.ts'
import { oneNight } from '../testing/oneNight.ts'
import { atHead, treesOf } from './forms.ts'
import { hedgeTop } from './lay.ts'

/** How high over the ground at `p` something of these stands there, whatever is under a man's knee left out. */
function high({ level }: BreachAct, p: Vec2, of: RegExp): number {
  const y = groundAt(level, p)
  return collidersIn(worldOf(level).set, { min: p, max: p }, (c) => c.blocksMove && of.test(c.id)).filter((c) => signedDistance(c.shape, p).distance <= 0 && (c.band?.from ?? -Infinity) <= y + 0.5).reduce((top, c) => Math.max(top, (c.band?.to ?? Infinity) - y), 0)
}

describe('a tree', () => {
  it('on a bank has no crown at the head of whoever stands over its foot (642): there is a palm there', () => {
    const { level } = oneNight('sprawling'), land = level.land!, forms = treesOf(land), broad = land.stands.filter((s) => forms.get(s.id)?.asset === 'plant.sea-almond')
    expect(broad.length).toBeGreaterThan(20)
    expect(land.stands.filter((s) => s.kind === 'tree' && atHead(land, s.at, forms.get(s.id)!.scale)).length, 'some of them where a crown would').toBeGreaterThan(0)
    for (const s of broad) for (const r of [1, 1.5, 2, 2.4]) for (let k = 0; k < 16; k++) {
      const scale = forms.get(s.id)!.scale, p = { x: s.at.x + r * scale * Math.sin((k * Math.PI) / 8), z: s.at.z + r * scale * Math.cos((k * Math.PI) / 8) }
      expect(groundAt(level, s.at) + 2.8 * scale - groundAt(level, p), `${s.id}, ${r} m from it`).toBeGreaterThan(1.65)
    }
  })
})

describe('a clipped hedge', () => {
  it('stands as high over the ground as its leaves all along it, on a slope too, and no higher where they sink into a bank', () => {
    const act = oneNight('sprawling'), hedges = act.level.land!.runs.filter((r) => r.kind === 'hedge')
    expect(hedges.length).toBeGreaterThan(10)
    let slopes = 0, sunk = 0
    for (const h of hedges) {
      const ys = [0.12, 0.5, 0.88].map((t) => groundAt(act.level, { x: h.a.x + (h.b.x - h.a.x) * t, z: h.a.z + (h.b.z - h.a.z) * t }))
      if (Math.max(...ys) - Math.min(...ys) > 0.4) slopes++
      const drawn = hedgeTop(h, (p) => groundAt(act.level, p))
      for (const t of [0.12, 0.3, 0.5, 0.7, 0.88]) {
        const p = { x: h.a.x + (h.b.x - h.a.x) * t, z: h.a.z + (h.b.z - h.a.z) * t }, leaves = Math.min(h.top, drawn(p) - groundAt(act.level, p)), body = high(act, p, /^land:hedge/)
        if (leaves < h.top - 0.45) sunk++
        // What is lower than a knee stops nobody either way.
        if (leaves > 0.6) expect(body, `${h.id} at ${t}`).toBeGreaterThan(leaves - 0.45)
        expect(body, `${h.id} at ${t}`).toBeLessThan(Math.max(leaves, 0) + 0.45)
      }
    }
    expect(slopes, 'some of them on a slope').toBeGreaterThan(0)
    expect(sunk, 'and some with an end in a bank').toBeGreaterThan(0)
  }, 60_000)
})

describe('the desk in a security hut', () => {
  it('stops him, and what he comes in for is still in his reach', () => {
    const { level } = oneNight('sprawling'), huts = level.stations.filter((s) => s.cell !== level.strongpoint)
    expect(huts.length).toBeGreaterThan(0)
    for (const h of huts) {
      const from = inHut(level, h.cell, 1.2, 0.8), to = inHut(level, h.cell, 1.2, -1.2), set = worldOf(level).set
      const walk = moveCircle(set, from, { x: to.x - from.x, z: to.z - from.z }, 0.3, (c) => c.blocksMove && c.id.startsWith(`stationBody:${h.cell}#`)).position
      expect(Math.hypot(walk.x - from.x, walk.z - from.z)).toBeLessThan(1.4)
      // In at the door and up to the box with the bandages nothing of it is in the way.
      const box = inHut(level, h.cell, AID.box.x, -1), desk = level.geometry.colliders.find((c) => c.id === `stationBody:${h.cell}#desk`)!
      expect(signedDistance(desk.shape, box).distance).toBeGreaterThan(1)
    }
  }, 60_000)
})

describe('beside a road of the night', () => {
  const night = roadNight({ seed: 5, from: 'landing', to: ['stables', 'hatchery'], late: 1, bad: [1, 1], hunters: ['velociraptor'], wild: 'stegosaurus', strays: [], crossed: true } satisfies RoadSpec, oneNight('compact')), land = night.level.land!
  const set = worldOf(night.level).set, off = (p: Vec2, of: RegExp): number => Math.min(...collidersIn(set, { min: { x: p.x - 3, z: p.z - 3 }, max: { x: p.x + 3, z: p.z + 3 } }, (c) => c.blocksMove && of.test(c.id)).map((c) => signedDistance(c.shape, p).distance))
  it('the rock the land ends at stops him at its ledges, and past the end of its length', () => {
    const crags = land.runs.filter((r) => r.kind === 'crag')
    expect(crags.length).toBeGreaterThan(20)
    for (const r of crags) {
      const l = Math.hypot(r.b.x - r.a.x, r.b.z - r.a.z), n = { x: -(r.b.z - r.a.z) / l, z: (r.b.x - r.a.x) / l }, mid = { x: (r.a.x + r.b.x) / 2, z: (r.a.z + r.b.z) / 2 }
      expect(off({ x: mid.x + n.x * (r.half + 0.16), z: mid.z + n.z * (r.half + 0.16) }, /^land:end:/)).toBeLessThanOrEqual(0)
      expect(off({ x: r.b.x + ((r.b.x - r.a.x) / l) * 0.3, z: r.b.z + ((r.b.z - r.a.z) / l) * 0.3 }, /^land:end:/)).toBeLessThanOrEqual(0)
    }
    expect(LAND_ENDS.stand('crag', 'x', { x: 0, z: 0 }, { x: 4, z: 0 }, 0).half).toBeLessThan(1.31)
  })
  it('a heap of what an area stacks there is as long and as deep as it is drawn, turned as it is', () => {
    const heaps = land.stands.filter((s) => s.kind === 'rock' && s.look?.piece === 'block' && s.half === undefined)
    expect(heaps.length).toBeGreaterThan(2)
    // Drawn 1.37 to either end; the body's two halves are round there. The boulder's circle ended at 0.92.
    for (const s of heaps) for (const e of [-1, 1]) expect(off({ x: s.at.x + Math.cos(s.yaw) * 1.12 * e, z: s.at.z - Math.sin(s.yaw) * 1.12 * e }, /^land:/), s.id).toBeLessThanOrEqual(0)
  })
})
