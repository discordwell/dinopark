/**
 * Core round nine's ask 7 (the owner, 2026-12-19: "we need the hostile dinosaur pool to draw from the pool of dinosaurs
 * in your park"): on each test park, the late park whose grounds own its night, and night seeds 1 to 3, every hostile
 * pack in the night's level has a home the park owns (a ground of hunters that is out, or a pen whose animal is out or
 * is the headline) and no home sends more than it holds. With the grounds read, the band adds no raptor and no compy.
 */
import { describe, expect, it } from 'vitest'
import type { BuildAct } from '../contract/game.ts'
import type { Seed } from '../contract/ids.ts'
import type { ParkGround } from '../contract/park.ts'
import { BAND_05 } from '../core/data/frontBack.ts'
import { SITE } from '../core/data/scale.ts'
import { SPECIES } from '../core/data/species.ts'
import { groundsAtCut } from '../core/frontback/grounds.ts'
import { parkStateOf } from '../core/frontback/night.ts'
import type { FbPark } from '../core/frontback/park.ts'
import { newRisk } from '../core/park/newPark.ts'
import { cutAt } from '../core/testing/cut.ts'
import { endingCard } from '../core/breach/ending.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../core/testing/referenceParks.ts'

/** The night's grounds as the cut gives them (asked of core: `parkStateOf` to carry them, asks/core.md 2026-12-19T04:40Z). */
const groundsOf = (park: FbPark): ParkGround[] =>
  groundsAtCut(park).map((g) => ({ id: g.id, name: g.name, cells: g.cells as ParkGround['cells'], front: g.front as ParkGround['front'], back: (g.back >= 0 ? g.back : null) as ParkGround['back'], head: g.head, hunter: g.hunter, out: g.out === 'out' }))

describe('core round nine, ask 7: the night has only the park\'s own hostiles', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it.each([1, 2, 3])(`the ${name} night, seed %i`, (seed) => {
      const { park } = referencePark(name)
      const grounds = groundsOf(park)
      expect(grounds.some((g) => g.hunter && g.head > 0)).toBe(true)
      const act: BuildAct = { version: 1, act: 'build', seed: seed as Seed, park: { ...parkStateOf(park), grounds }, risk: newRisk(), round: 'seriesA' }
      const { act: night } = cutAt(act)
      const { level } = night
      const sent = new Map<string, number>()
      for (const p of level.packs) {
        const home = p.cause.kind === 'ground' ? `ground ${p.cause.ground}` : p.cause.kind === 'fence' || p.cause.kind === 'stun' ? `pen ${p.cause.pen}` : p.cause.kind === 'headline' ? `pen ${level.headline.pen}` : `none (${p.cause.kind})`
        sent.set(home, (sent.get(home) ?? 0) + p.count)
      }
      for (const [home, count] of sent) {
        expect(home.startsWith('none'), `${home}: ${count}`).toBe(false)
        const [kind, idText] = home.split(' ') as [string, string]
        const id = Number(idText)
        if (kind === 'ground') {
          const g = grounds.find((x) => x.id === id)
          expect(g?.hunter && g.out, home).toBe(true)
          expect(count, home).toBeLessThanOrEqual(g!.head)
        } else {
          const pen = night.park.pens.find((x) => x.id === id)
          const animal = level.animals.find((a) => a.pen === id)
          expect(animal !== undefined && animal.state !== 'held', home).toBe(true)
          const role = SPECIES[pen!.species].breach.role
          expect(count, home).toBeLessThanOrEqual((role.kind === 'fodder' ? role.packsWhenLoose : 0) * BAND_05.packMost)
        }
      }
    }, 120_000)
  }

  // R149 (the coordinator's, 2026-12-19): the park's own are loose along the way, and the fence they left by stands broken.
  it.each(REFERENCE_PARK_NAMES)('R149, the %s night: the packs out of a ground stand outside it, and its fence stands but for a gap', (name) => {
    const { park } = referencePark(name)
    const grounds = groundsOf(park)
    const act: BuildAct = { version: 1, act: 'build', seed: 1 as Seed, park: { ...parkStateOf(park), grounds }, risk: newRisk(), round: 'seriesA' }
    const { level } = cutAt(act).act
    const walls = new Set(level.geometry.colliders.map((c) => c.id))
    for (const g of grounds.filter((x) => x.hunter)) {
      const out = level.packs.filter((p) => p.cause.kind === 'ground' && p.cause.ground === g.id)
      expect(out.length, g.name).toBeGreaterThan(0)
      for (const p of out) expect(g.cells, `${g.name}: pack ${p.id}`).not.toContain(p.cell)
      const inside = new Set<number>(g.cells)
      const gates = new Set([g.front, g.back].filter((c) => c !== null))
      const edges = g.cells.flatMap((c) => [c - 1, c + 1, c - SITE.width, c + SITE.width]
        .filter((n) => !inside.has(n) && !gates.has(n as never) && Math.abs((n % SITE.width) - (c % SITE.width)) <= 1)
        .map((n) => `groundFence:${g.id}:${c}:${n}`))
      const standing = edges.filter((e) => walls.has(e)).length
      expect(standing, g.name).toBeGreaterThan(0)
      expect(standing, g.name).toBeLessThan(edges.length)
    }
  }, 120_000)

  it('core\'s ask 8: the ending card counts the dead of each pack by its home, for the morning', () => {
    const { park } = referencePark('compact')
    const act: BuildAct = { version: 1, act: 'build', seed: 1 as Seed, park: { ...parkStateOf(park), grounds: groundsOf(park) }, risk: newRisk(), round: 'seriesA' }
    const night = cutAt(act).act
    const pack = night.level.packs.find((p) => p.cause.kind === 'ground')!
    // Two raptors from the first ground's home, from one pack or two (core round eleven: compact as R148 left it
    // stands its ground's raptors one to a pack).
    const home = new Set(night.level.packs.filter((p) => JSON.stringify(p.cause) === JSON.stringify(pack.cause)).map((p) => p.id))
    const two = night.breach.actors.filter((a) => a.pack !== null && a.pack !== undefined && home.has(a.pack)).slice(0, 2).map((a) => a.id)
    const actors = night.breach.actors.map((a) => (two.includes(a.id) ? { ...a, mode: 'dead' as const } : a))
    const card = endingCard({ ...night, breach: { ...night.breach, actors } })
    expect(card.killed).toEqual([{ cause: pack.cause, count: 2 }])
  })
})
