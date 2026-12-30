/**
 * home/paper-map, 2026-12-22 (R240): where the night's own ground has what the printed map names (src/contract/paper.ts): each pen with its
 * gates, its front and its hatch, the houses of an area's heart, the places; and with them the names the player gave, from the builder's park.
 * The boards, the doors and the signposts of the night say what is here. The picture on the sheet is not from here but from the day itself (R445).
 */
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { MapSource, PaperDay, PaperFence, PaperHouse, PaperPen, PaperPlace, ParkPaper } from '../../contract/paper.ts'
import type { FenceTier, PublicPark } from '../../contract/park.ts'
import { gateInside } from '../../level/geometry.ts'
import type { FbPark } from '../frontback/park.ts'
import { SITE } from '../data/scale.ts'
import { add, forward, normalize, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { cellAt, cellCentreWorld, cellX, cellY } from '../ids.ts'
import { penCells } from '../park/footprint.ts'
import { HEART_NAMES } from './heartNames.ts'
import { HEART_PIECES } from '../view/firstPersonView.ts'

const FENCE: Readonly<Record<FenceTier, PaperFence>> = { 1: 'wire', 2: 'electric', 3: 'moat' }

/** The survey of the night's park as built. `built`: the builder's park it was cut from, where there is one. */
export function surveyOf(level: BreachLevel, park: PublicPark, built?: MapSource): ParkPaper {
  const m = level.cellWorldMetres
  const centre = (c: SiteCell): Vec2 => cellCentreWorld(c, m)
  const corner = (c: SiteCell): Vec2 => ({ x: cellX(c) * m, z: cellY(c) * m })

  const nights = (level.rooms ?? []).flatMap((r) => r.pens)
  const cleared = new Set(level.way?.cleared ?? [])
  const fronts = park.views.filter((v) => v.kind !== 'glass' && !cleared.has(v.id as number))

  const pens: PaperPen[] = park.pens.map((pen) => {
    const cells = penCells(pen)
    const own = built?.pens.find((p) => p.id === (pen.id as number))
    // An animal brought into a house for the night has its door there, which is the house's (buildingsOf).
    const its = nights.find((h) => h.pen === pen.id && h.stall === undefined)
    const door = gateInside(park, pen)
    const gate = { at: scale(add(centre(door.inside), centre(door.outside)), 0.5), out: normalize(sub(centre(door.outside), centre(door.inside))) }
    const view = fronts.find((v) => v.pen === pen.id)
    return {
      id: pen.id,
      kind: 'pen',
      outline: outlineOf(cells, m),
      cells: cells.map(corner),
      species: pen.species,
      name: own?.name ?? null,
      ...(pen.coat === undefined ? {} : { coat: pen.coat }),
      ...(pen.genes === undefined ? {} : { genes: pen.genes }),
      ...(own?.breed === undefined ? {} : { breed: own.breed }),
      fence: FENCE[pen.tier],
      front: view === undefined ? null : { at: centre(view.cells[0]!), to: towardCells(view.cells[0]!, cells), tower: own?.tower !== undefined },
      // Where the keepers have a gate of their own in its fence the pen's big gate is for its animal; one they come to from below is gone into by a small door in the big one.
      gates: its === undefined ? [{ ...gate, for: level.rooms === undefined ? 'keepers' : 'animals' }] : its.comesUp === true ? [{ ...gate, for: 'keepers' }] : [{ at: its.gate.at, out: normalize(sub(its.gate.outside, its.gate.inside)), for: 'keepers' }, { ...gate, for: 'animals' }],
      hatch: its?.comesUp === true ? its.gate.at : null,
    }
  })
  for (const g of park.grounds ?? []) {
    // Whoever has a name on it is on the map by that (R425).
    const his = (park.roamers ?? []).filter((r) => r.ground === g.id).map(({ name, species }) => ({ name, species })), first = his.slice(0, his.length > 4 ? 3 : 4).map((r) => r.name)
    const species = built?.grounds.find((b) => b.id === g.id)?.species ?? (g.species === undefined || g.species === 'compy' ? 'velociraptor' : g.species), drawn = park.roamers?.find((r) => r.ground === g.id && r.species === species)
    pens.push({
      id: g.id,
      kind: 'ground',
      outline: outlineOf(g.cells, m),
      cells: g.cells.map(corner),
      species,
      // The picture on it is of the first of them, as it is.
      ...(drawn?.coat === undefined ? {} : { coat: drawn.coat }),
      ...(drawn?.genes === undefined ? {} : { genes: drawn.genes }),
      name: his.length > first.length ? `${first.join(', ')} and ${his.length - first.length} more` : first.length ? [first.slice(0, -1).join(', '), first.at(-1)!].filter((w) => w).join(' and ') : g.name,
      head: g.head,
      ...(his.length ? { named: his } : {}),
      fence: built?.grounds.find((b) => b.id === g.id)?.fence ?? 'electric',
      front: null,
      gates: groundGates(level, g),
      hatch: null,
    })
  }

  const asLeft = dayOf(built)
  return { ...(asLeft === undefined ? {} : { asLeft }), site: { width: SITE.width * m, height: SITE.height * m, cell: m }, pens, houses: housesOn(level, park), places: placesOf(level) }
}

/** What the sheet is a picture of: the area the night was cut from, or the whole of a zoo. */
const dayOf = (built: MapSource | undefined): PaperDay | undefined => built?.asLeft ?? (built !== undefined && 'buildings' in built ? { zoo: built as FbPark } : undefined)

/** The step from a cell to the nearest cell of a pen. */
function towardCells(from: SiteCell, cells: readonly SiteCell[]): Vec2 {
  const x = cellX(from)
  const y = cellY(from)
  const near = [...cells].sort((a, b) => Math.abs(cellX(a) - x) + Math.abs(cellY(a) - y) - Math.abs(cellX(b) - x) - Math.abs(cellY(b) - y) || a - b)[0]!
  const [dx, dy] = [cellX(near) - x, cellY(near) - y]
  return Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), z: 0 } : { x: 0, z: Math.sign(dy) }
}

/** The gates in an open ground's fence: the gap between the two leaves the rules stand there (`groundFence:<id>:gate:<outside>:a|b`). */
function groundGates(level: BreachLevel, ground: NonNullable<PublicPark['grounds']>[number]): PaperPen['gates'] {
  const m = level.cellWorldMetres
  const own = new Set<number>(ground.cells)
  const out: { at: Vec2; out: Vec2; for: 'keepers' | 'guests' }[] = []
  const put = (outside: SiteCell): void => {
    const inside = [cellAt(cellX(outside) - 1, cellY(outside)), cellAt(cellX(outside) + 1, cellY(outside)), cellAt(cellX(outside), cellY(outside) - 1), cellAt(cellX(outside), cellY(outside) + 1)].find((c) => c !== null && own.has(c))
    if (inside === undefined || inside === null) return
    const [a, b] = [cellCentreWorld(inside, m), cellCentreWorld(outside, m)]
    const at = scale(add(a, b), 0.5)
    if (out.some((g) => g.at.x === at.x && g.at.z === at.z)) return
    out.push({ at, out: normalize(sub(b, a)), for: outside === ground.front ? 'guests' : 'keepers' })
  }
  put(ground.front)
  if (ground.back !== null) put(ground.back)
  const leaf = new RegExp(`^groundFence:${ground.id}:gate:(\\d+):a$`)
  for (const c of level.geometry.colliders) {
    const gate = leaf.exec(c.id)
    if (gate) put(Number(gate[1]) as SiteCell)
  }
  return out
}

/** The closed outline round a set of joined cells, clockwise, corners only. */
export function outlineOf(cells: readonly SiteCell[], m: number): Vec2[] {
  const own = new Set<number>(cells)
  const has = (x: number, y: number): boolean => {
    const c = cellAt(x, y)
    return c !== null && own.has(c)
  }
  // Each outer edge from its start, walked with the cells on its right hand.
  const next = new Map<string, (readonly [number, number])[]>()
  const edge = (ax: number, ay: number, bx: number, by: number): void => void next.set(`${ax},${ay}`, [...(next.get(`${ax},${ay}`) ?? []), [bx, by]])
  for (const c of cells) {
    const [x, y] = [cellX(c), cellY(c)]
    if (!has(x, y - 1)) edge(x, y, x + 1, y)
    if (!has(x + 1, y)) edge(x + 1, y, x + 1, y + 1)
    if (!has(x, y + 1)) edge(x + 1, y + 1, x, y + 1)
    if (!has(x - 1, y)) edge(x, y + 1, x, y)
  }
  const first = Math.min(...cells)
  const start: readonly [number, number] = [cellX(first as SiteCell), cellY(first as SiteCell)]
  const ring: (readonly [number, number])[] = []
  let at = start
  let from: readonly [number, number] = [0, 0]
  do {
    const ways = next.get(`${at[0]},${at[1]}`)!
    // Where two cells touch at a corner alone, the way that turns right stays round the same cell.
    const to = ways.length === 1 ? ways[0]! : (ways.find(([x, y]) => from[0] * (y - at[1]) - from[1] * (x - at[0]) > 0) ?? ways[0]!)
    const step: readonly [number, number] = [to[0] - at[0], to[1] - at[1]]
    if (step[0] !== from[0] || step[1] !== from[1]) ring.push(at)
    from = step
    at = to
  } while (at[0] !== start[0] || at[1] !== start[1])
  return ring.map(([x, y]) => ({ x: x * m, z: y * m }))
}

/** The area's own way down inside a piece of its heart: of pieces that lie over one another (the net over the gorge), the smallest round it has it. */
function hatchIn(level: BreachLevel, stands: NonNullable<PublicPark['stands']>, of: NonNullable<PublicPark['stands']>[number]): Pick<PaperHouse, 'hatch' | 'own'> {
  const m = level.cellWorldMetres, holds = (s: typeof of, p: Vec2): boolean => p.x > s.x * m && p.x < (s.x + s.w) * m && p.z > s.y * m && p.z < (s.y + s.d) * m
  const h = (level.rooms ?? []).flatMap((r) => r.ways).find((x) => x.own !== undefined && stands.filter((s) => holds(s, x.door.at)).sort((a, b) => a.w * a.d - b.w * b.d)[0] === of)
  return h === undefined ? {} : { hatch: h.door.at, own: h.own! }
}
function housesOn(level: BreachLevel, park: PublicPark): PaperHouse[] {
  const m = level.cellWorldMetres, stands = park.stands ?? []
  // What the night has no piece for is no house (the cliffs' net, R275).
  return level.road !== undefined ? [] : stands.filter((s) => HEART_PIECES.includes(s.what)).map((s): PaperHouse => ({
    key: `stand:${s.key}`, name: s.name ?? HEART_NAMES[s.what] ?? '', at: { x: (s.x + s.w / 2) * m, z: (s.y + s.d / 2) * m }, size: { x: s.w * m, z: s.d * m }, ...hatchIn(level, stands, s),
  }))
}

/** The town's gate, the airfield's apron and the guard post, where the map's night stands them; none on a night without one. */
function placesOf(level: BreachLevel): PaperPlace[] {
  const way = level.way
  // A road has none of them (R340).
  if (way === undefined || level.road !== undefined) return []
  const { wrecks, at } = way.airfield
  // The apron lies where the wrecks were found on it, before the shelter's door.
  const apron = wrecks.length === 0 ? at : scale(wrecks.reduce((t, w) => add(t, w.at), { x: 0, z: 0 }), 1 / wrecks.length)
  const gate: PaperPlace = { kind: 'townGate', at: way.town.gate.at, front: forward(way.town.gate.yaw), ...((name) => (name === undefined ? {} : { name }))(way.signs?.find((s) => s.place === 'town')?.name) }
  if (level.byRoad === true) return [gate]
  return [
    gate,
    { kind: 'airfield', at: apron, front: normalize(sub(apron, at)) },
    { kind: 'guardPost', at: way.checkpoint.desk, front: forward(way.checkpoint.facing) },
  ]
}

/**
 * The printed map put in the level for the hands to hold (`withFace`, src/core/breach/nightFace.ts); a night without the map's
 * night is left as it is. It changes no rule: nothing reads it but the view.
 */
export function withPaper(act: BreachAct, built?: MapSource): BreachAct {
  if (act.level.way === undefined) return act
  return { ...act, level: { ...act.level, paper: surveyOf(act.level, act.park, built) } }
}
