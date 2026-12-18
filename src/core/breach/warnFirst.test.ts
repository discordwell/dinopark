/**
 * R81 (2026-12-17): nothing kills you without having warned you. For every species that can kill, and
 * for every way it is turned on you (its sight, a shot, the companion's break, you on its ground or in
 * its pen), no hit lands within `TRUCE.warnBeforeAttackSeconds` of that animal's first warning, and its
 * first change from ignoring is to `warning`, never straight to `hostile`.
 */
import { describe, expect, test } from 'vitest'
import type { ActorAttention, AnimalTickInput, AnimalTickResult, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { PackSpecies } from '../../contract/park.ts'
import { TRUCE } from '../data/animals.ts'
import { TICK_HZ } from '../data/scale.ts'
import { cellCentreWorld, penId, tickOf } from '../ids.ts'
import { corridorBreachState, corridorLevel, corridorWithAnimal } from '../../testing/levels.ts'
import { heldHome, spawnActors, startHeadline } from './animals/spawn.ts'
import { IGNORING, stepAnimals } from './animals/step.ts'

const corridor = corridorLevel()
const m = corridor.cellWorldMetres
const player = corridorBreachState(corridor).player
const penMiddle = { x: 22 * m, z: 14 * m }

function play(lvl: BreachLevel, over: Partial<AnimalTickInput>, seconds: number, each: (t: number) => Partial<AnimalTickInput> = () => ({})): AnimalTickResult[] {
  const actors = spawnActors(lvl)
  let i: AnimalTickInput = {
    tick: tickOf(0),
    player,
    shotFrom: null,
    shotHit: null,
    flareThrown: null,
    noises: [],
    actors,
    attention: actors.map(() => IGNORING),
    headline: startHeadline(lvl),
    activeFlares: [],
    walkedCells: 0,
    doorGrace: false,
    lit: false,
    companion: null,
    ...over,
  }
  const out: AnimalTickResult[] = []
  for (let t = 0; t < seconds * TICK_HZ; t++) {
    const r = stepAnimals(lvl, { ...i, tick: tickOf(t), ...(t === 0 ? {} : { shotHit: null, shotFrom: null, noises: [], companion: null }), ...each(t) })
    out.push(r)
    i = { ...i, actors: r.actors, attention: r.attention, headline: r.headline, activeFlares: r.activeFlares }
  }
  return out
}

/** Every hit came at least the warning time after its animal first warned, and nothing skipped the warning. */
function expectWarnedFirst(results: readonly AnimalTickResult[]): void {
  const firstTurn = new Map<number, { tick: number; state: ActorAttention['state'] }>()
  results.forEach((r, tick) =>
    r.attention.forEach((a, id) => {
      if (a.state !== 'ignoring' && !firstTurn.has(id)) firstTurn.set(id, { tick, state: a.state })
    }),
  )
  for (const turn of firstTurn.values()) expect(turn.state).toBe('warning')
  // The packs' chitter belongs to a pack that has turned.
  for (const r of results)
    for (const e of r.events) if (e.kind === 'packAlerted') expect(r.actors.some((a) => a.pack === e.pack && r.attention[a.id]?.state === 'hostile')).toBe(true)
  const hits = results.flatMap((r, tick) => r.hits.map((h) => ({ tick, by: h.by })))
  expect(hits.length, 'the scene must end in a hit, or it proves nothing').toBeGreaterThan(0)
  for (const hit of hits) {
    const by = typeof hit.by === 'number' ? firstTurn.get(hit.by) : undefined
    expect(by, `a hit by ${hit.by} that never warned`).toBeDefined()
    expect((hit.tick - (by?.tick ?? hit.tick)) / TICK_HZ).toBeGreaterThanOrEqual(TRUCE.warnBeforeAttackSeconds - 1 / TICK_HZ)
  }
}

const near = (p: { x: number; z: number }, metres: number): PlayerState => ({ ...player, at: { x: p.x, z: p.z - metres } })
const packAt = (lvl: BreachLevel) => cellCentreWorld(lvl.packs[0]!.cell, m)
const packOf = (species: PackSpecies): BreachLevel => ({ ...corridor, packs: corridor.packs.map((p) => ({ ...p, species })) })

describe('R81: nothing kills you without having warned you', () => {
  test.each(['velociraptor', 'dilophosaurus'] as const)('a %s pack that sees you standing by its food', (species) => {
    const lvl = packOf(species)
    expectWarnedFirst(play(lvl, { player: near(packAt(lvl), 8) }, 15))
  })

  test.each(['velociraptor', 'dilophosaurus'] as const)('a %s pack you shoot', (species) => {
    const lvl = packOf(species)
    const me = near(packAt(lvl), 8)
    const target = spawnActors(lvl)[0]!.id
    expectWarnedFirst(play(lvl, { player: me, shotFrom: me.at, shotHit: target, noises: [{ kind: 'shot', at: me.at, cells: TRUCE.noise.shot.cells }] }, 15))
  })

  test.each(['compy', 'velociraptor'] as const)('a %s pack turned by the companion\'s break without having seen its warning', (species) => {
    const lvl = packOf(species)
    const me = near(packAt(lvl), 4)
    expectWarnedFirst(play(lvl, { player: me, companion: { stage: 'break', at: me.at } }, 15))
  })

  test.each(['stegosaurus', 'triceratops', 'diplodocus', 'tyrannosaurus'] as const)('a loose %s you come up to on its ground', (species) => {
    expectWarnedFirst(play(corridorWithAnimal(species, 'loose'), { player: near(penMiddle, 4) }, 15))
  })

  test.each(['stegosaurus', 'triceratops', 'diplodocus', 'tyrannosaurus', 'velociraptor'] as const)('a held %s whose pen you walk into', (species) => {
    // R99: it keeps at home by its exhibit; you walk in beside it.
    const lvl = corridorWithAnimal(species, 'held')
    expectWarnedFirst(play(lvl, { player: near(heldHome(lvl, penId(7)), 4) }, 15))
  })

  test('leave its ground while it warns and it lets you go', () => {
    const lvl = corridorWithAnimal('triceratops', 'loose')
    const away = (t: number): Partial<AnimalTickInput> => (t >= TICK_HZ ? { player: near(penMiddle, 4 * m) } : {})
    const results = play(lvl, { player: near(penMiddle, 4) }, 15, away)
    expect(results[1]?.attention[0]).toMatchObject({ state: 'warning', by: 'ground' })
    expect(results.flatMap((r) => r.hits)).toEqual([])
    expect(results.at(-1)?.attention[0]?.state).toBe('ignoring')
  })
})
