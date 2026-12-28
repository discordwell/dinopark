/**
 * Unit `level`. 05 rule 12 in the night (05 section 11 step 8): the night's own walk graph read as
 * core's `BandSite`, so `bandOf` (src/core/frontback/band.ts) places the night's jobs, raptors and
 * racks on the ground the player walks. It reads the night as `siteOf` reads the cut (core round six,
 * its seven differences, asks/gameplay.md 2026-12-18T21:25Z): a step costs the cut's seconds at a walk
 * on firm, meadow or forest ground (6); a refuge, the control room and the shelter are entered only by
 * their own door (5, 7); a pen is crossed only through its one gate, the keeper's, when its animal is
 * held (4), and across its fence when it is out (3); ties are the night's roll (1). What the old park
 * does not carry the night cannot read: no yards, no armouries, and the keeper lane is walked as path.
 */
import type { PenId, SiteCell } from '../contract/ids.ts'
import type { CellKind, LevelAnimal } from '../contract/level.ts'
import type { PenState, PublicPark } from '../contract/park.ts'
import { GROUND, PLAYER } from '../core/data/breach.ts'
import { BAND_05, FB_SPECIES } from '../core/data/frontBack.ts'
import { SPECIES } from '../core/data/species.ts'
import { ownsItsNight, type BandPen, type BandSite, type StepKind } from '../core/frontback/band.ts'
import { neighbours, penCells } from '../core/park/footprint.ts'
import { cellX, cellY } from '../core/ids.ts'
import { relayCellOf, type Door } from './geometry.ts'

export interface NightSiteInput {
  readonly park: PublicPark
  readonly grid: readonly CellKind[]
  /** The night's steps (generate.ts's adjacency): which cells join, before the band's own seconds. */
  readonly adj: readonly (readonly { readonly to: SiteCell }[])[]
  readonly doors: { readonly bunker: Door; readonly strongpoint: Door; readonly lab: Door }
  readonly pens: readonly PenState[]
  readonly animals: readonly LevelAnimal[]
  /** Each refuge the night has (the park's stations and those it supplied) and the cell its door opens on. */
  readonly stations: readonly { readonly cell: SiteCell; readonly door: SiteCell; readonly built: boolean }[]
  /** The cells where use takes you underground (an open keeper tunnel's hatch and lab door, r73): no job stands there. */
  readonly mouths: ReadonlySet<SiteCell>
  /** The pen's keeper gate (geometry.ts `gateInside`), the pen's back. */
  readonly gateOf: (pen: PenState) => Door
  readonly culled: number
  readonly inRoom: boolean
}

const cheb = (a: number, b: number): number => Math.max(Math.abs(cellX(a as SiteCell) - cellX(b as SiteCell)), Math.abs(cellY(a as SiteCell) - cellY(b as SiteCell)))

/** The night's graph as the band reads a cut (`siteOf`). */
export function nightSiteOf(input: NightSiteInput): BandSite {
  const { park, grid, adj, doors } = input
  const penAt = new Map<SiteCell, PenId>()
  for (const pen of input.pens) for (const c of penCells(pen)) penAt.set(c, pen.id)
  // A refuge, the control room and the shelter: one cell, entered only from its door (core's (5) and (7)).
  const doorOf = new Map<SiteCell, SiteCell>([
    ...input.stations.map((s) => [s.cell, s.door] as const),
    [doors.bunker.inside, doors.bunker.outside],
    [doors.strongpoint.inside, doors.strongpoint.outside],
  ])
  // The pen's front: where guests saw it (a glass tunnel's mouth, where the walk leaves it: R29), else the
  // cell beside it nearest the walk's paving.
  const decks = new Map<PenId, SiteCell>()
  for (const v of park.views) {
    const at = relayCellOf(v, park.walk)
    if (!decks.has(v.pen) && !penAt.has(at)) decks.set(v.pen, at)
  }
  const frontOf = (pen: PenState): SiteCell => {
    const deck = decks.get(pen.id)
    if (deck !== undefined) return deck
    const beside = [...new Set(penCells(pen).flatMap((c) => neighbours(c)))].filter((c) => !penAt.has(c) && grid[c] !== 'blocked')
    return beside.sort((a, b) => Number(grid[b] === 'path') - Number(grid[a] === 'path') || a - b)[0] ?? penCells(pen)[0]!
  }
  // The cut's ground: firm on the ways, a seen pen's front and a refuge's doorstep; forest outside pens; meadow elsewhere.
  const firm = new Set<SiteCell>()
  grid.forEach((k, i) => {
    if (k === 'path' || k === 'glass') firm.add(i as SiteCell)
  })
  for (const d of decks.values()) firm.add(d)
  for (const room of doorOf.keys()) for (const c of [room, ...neighbours(room)]) firm.add(c)
  const speed = (c: SiteCell): number => (firm.has(c) ? GROUND.firm : grid[c] === 'forest' && !penAt.has(c) ? GROUND.forest : GROUND.meadow)
  const half = BAND_05.cellM / 2
  const seconds = (a: SiteCell, b: SiteCell): number => Math.round((half / (PLAYER.walk * speed(a)) + half / (PLAYER.walk * speed(b))) * 10) / 10
  // 06 rule 2 (core round nine, its ask 5): a ground is fenced open ground, walked inside, entered at its gates (the
  // front on the path, the keeper's at the back), crossed at its fence only when its animals are out, as `siteOf` reads it.
  const groundAt = new Map<SiteCell, number>()
  for (const g of park.grounds ?? []) for (const c of g.cells) groundAt.set(c, g.id)
  const groundGates = new Map<number, { readonly inside: SiteCell; readonly outside: SiteCell }[]>(
    (park.grounds ?? []).map((g) => [g.id, [g.front, g.back].flatMap((c) => (c === null ? [] : [{ inside: [...g.cells].sort((x, y) => cheb(x, c) - cheb(y, c) || x - y)[0]!, outside: c }]))]),
  )
  // R149: on a night the park owns, a hunters' ground's fence holds for the walk (the band's packs leave it by a gap no way needs).
  const owned = ownsItsNight({ grounds: park.grounds?.map((g) => ({ ...g, back: g.back ?? -1 })) })
  const groundOpen = new Set((park.grounds ?? []).filter((g) => g.out && !(owned && g.hunter)).map((g) => g.id))
  /** Across a ground's edge: 'gate' at one of its gates, 'fence' where its animals are out, else no step. */
  const groundStep = (a: SiteCell, b: SiteCell): StepKind | null | undefined => {
    const ga = groundAt.get(a), gb = groundAt.get(b)
    if (ga === undefined && gb === undefined) return undefined
    if (ga === gb) return 'pen'
    // Two that lie side by side have both their fences between them: one walked in by the open one and never out again (a night on two ranges could not be cut, 2026-12-28).
    if (ga !== undefined && gb !== undefined) return groundOpen.has(ga) && groundOpen.has(gb) ? 'fence' : null
    const g = (ga ?? gb)!
    const inner = ga !== undefined ? a : b, outer = ga !== undefined ? b : a
    if (groundGates.get(g)!.some((x) => x.inside === inner && x.outside === outer)) return 'gate'
    return groundOpen.has(g) ? 'fence' : null
  }
  const kindOf = (a: SiteCell, b: SiteCell): StepKind => {
    const across = groundStep(a, b)
    if (across) return across
    if (doorOf.has(a) || doorOf.has(b)) return 'door'
    const pa = penAt.get(a), pb = penAt.get(b)
    if (pa !== undefined && pa === pb) return 'pen'
    if (pa !== undefined || pb !== undefined) return grid[a] === 'gate' || grid[b] === 'gate' ? 'gate' : 'fence'
    return grid[a] === 'path' && grid[b] === 'path' ? 'path' : 'ground'
  }
  const ok = (a: SiteCell, b: SiteCell): boolean => {
    if (cheb(a, b) !== 1) return false // a keeper tunnel is not a step the cut has
    const da = doorOf.get(a), db = doorOf.get(b)
    return (da === undefined || da === b) && (db === undefined || db === a) && groundStep(a, b) !== null
  }
  const nodes: number[] = []
  const next = new Map<number, (readonly [number, number, StepKind])[]>()
  grid.forEach((k, i) => {
    if (k !== 'blocked') {
      nodes.push(i)
      next.set(i, [])
    }
  })
  for (const a of nodes) {
    for (const { to: b } of adj[a] ?? []) {
      if (!next.has(b) || !ok(a as SiteCell, b)) continue
      next.get(a)!.push([b, seconds(a as SiteCell, b), kindOf(a as SiteCell, b)])
    }
  }
  // A job is never pulled from inside a refuge: a place on a refuge's cell (the old park may stand a station on
  // the lab's doorstep) is that refuge's door (found on followerLinear 7, the lab job held from inside station 522).
  // Nor where use takes you underground: a place on an open tunnel's mouth is no place (-1, off the graph; found on
  // twistAware 2, whose skilled night never ended: each pull at the lab's door went down the tunnel instead).
  const place = (c: SiteCell): number => {
    const at = doorOf.get(c) ?? c
    return input.mouths.has(at) ? -1 : at
  }
  const stateOf = (pen: PenState): BandPen['state'] => {
    const a = input.animals.find((x) => x.pen === pen.id)
    return a?.state === 'headline' ? 'headline' : a?.state === 'loose' ? 'loose' : 'held'
  }
  const lit = new Set<number>()
  grid.forEach((k, i) => {
    if (k === 'path' || k === 'glass') lit.add(i)
  })
  return {
    nodes,
    next,
    lit,
    start: doors.bunker.outside,
    controlRoom: doors.bunker.inside,
    wayOut: doors.strongpoint.inside,
    exit: doors.strongpoint.outside,
    labDoor: place(doors.lab.outside),
    pens: input.pens.map((pen) => {
      const sp = SPECIES[pen.species].breach
      return {
        id: pen.id as number,
        name: SPECIES[pen.species].name,
        species: pen.species,
        front: place(frontOf(pen)),
        back: place(input.gateOf(pen).outside),
        state: stateOf(pen),
        moat: pen.tier === 3,
        hunter: FB_SPECIES[pen.species].tags.includes('hunter'),
        large: FB_SPECIES[pen.species].large,
        packs: sp.role.kind === 'fodder' ? sp.role.packsWhenLoose : 0,
        strength: sp.strength,
        // Round twenty-one (07 rule 17's den, seen from the walk): a pen broken from outside, its animal dead in it.
        ...(park.penNights?.some((n) => n.pen === pen.id && n.state === 'den') ? { den: true as const } : {}),
      }
    }),
    grounds: (park.grounds ?? []).map((g) => ({ id: g.id, name: g.name, cells: g.cells, front: place(g.front), back: g.back === null ? -1 : place(g.back), head: g.head, hunter: g.hunter, out: g.out })),
    yards: [],
    stations: input.stations.map((s) => ({ node: s.cell, door: s.door, built: s.built, armoury: false })),
    culled: input.culled,
    inRoom: input.inRoom,
    // Round twenty-one (07 section 20's minutes): an island's night, whose walk is an island's, not a test park's.
    ...(park.penNights !== undefined ? { island: true as const } : {}),
  }
}
