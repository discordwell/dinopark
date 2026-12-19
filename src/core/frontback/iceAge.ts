/**
 * 04 8: the Ice Age project and the cut inside it. In the IPO round, once the park has six pens, the
 * project opens on the last parcel and asks for parts, each a plot the player stakes. The animals wait
 * N parts, N = ICE_AGE.wait plus one for each kind of security done well; the click that would place
 * the Nth part is the cut, and the part stays staked. A player not yet cut is cut at the first part
 * picked up on the round's last day, and failing that at the bell. Nothing counts down:
 * the screen shows the parts asked and staked, never N.
 */
import { FB_SPECIES, ICE_AGE, ROUNDS, STARS } from '../data/frontBack.ts'
import type { Refusal } from './actions.ts'
import { H, KIND, W, buildingsOf, cellOf, cheb, doorOf, draftOf, groundTakes, inParcel, isLane, isPath, isSolid, squareCells, xOf, yOf, type Attack, type FbPark, type ParcelOf, type Security } from './park.ts'
import { readPark } from './rules.ts'
import { fieldOf, layRoute, routeTo, stepsFrom } from './ways.ts'

/** The last parcel: the columns the project's round opens beyond the round before. */
export const ICE_AGE_FROM = ROUNDS[ICE_AGE.round - 1]!.maxX + 1
/** Where a part may be staked: the last parcel, or (ICE_AGE.lastParcelOnly off) the whole open site. */
export const onProjectGround = (park: ParcelOf, c: number): boolean => c >= 0 && inParcel(park, c) && (!ICE_AGE.lastParcelOnly || xOf(c) >= ICE_AGE_FROM)

/**
 * R128 (1), one zone: true when a square of `side` at `corner` shares an edge with a part already
 * staked (a cell of it beside a plot's cell, north, south, east or west).
 */
export function touchesZone(park: FbPark, corner: number, side: number): boolean {
  const x0 = xOf(corner), y0 = yOf(corner)
  const plot = (x: number, y: number): boolean => { const c = cellOf(x, y); return c >= 0 && park.kind[c] === KIND.plot }
  for (let i = 0; i < side; i++) {
    if (plot(x0 + i, y0 - 1) || plot(x0 + i, y0 + side) || plot(x0 - 1, y0 + i) || plot(x0 + side, y0 + i)) return true
  }
  return false
}

/** Why a part of `side` cannot stand at `corner` at all: off the project's ground, not open or forest, not free, or (R128 (1)) apart from the zone. */
export function standFault(park: FbPark, corner: number, side: number): Refusal | null {
  const cells = corner < 0 ? null : squareCells(corner, side)
  if (!cells) return { code: 'off-site' }
  for (const c of cells) {
    if (!onProjectGround(park, c)) return { code: 'parcel-closed', cell: c }
    if (!groundTakes(park.terrain[c]!, true)) return { code: 'ground', cell: c }
    if (park.kind[c] !== KIND.free) return { code: 'occupied', cell: c }
  }
  if (ICE_AGE.oneZone && park.plots.length && !touchesZone(park, corner, side)) return { code: 'off-site' }
  return null
}

/**
 * R142 (1): whether the ground can still be finished once the next part is staked at `corner`: every part
 * after it finds a place, each beside the zone (true when it is the last). A search over the places left,
 * each set of corners tried once; past ICE_AGE.finishTries tries it answers yes, so a slow search never
 * refuses a part.
 */
function finishes(park: FbPark, corner: number, side: number): boolean {
  const kind = park.kind.slice()
  const plots = [...park.plots]
  const then: FbPark = { ...park, kind, plots }
  const mark = (c: number, s: number, k: number): void => { for (const z of squareCells(c, s)!) kind[z] = k }
  const placed: number[] = []
  const seen = new Set<string>()
  let tries = ICE_AGE.finishTries
  const go = (bx0: number, by0: number, bx1: number, by1: number): boolean => {
    const s = ICE_AGE.parts[plots.length]
    if (s === undefined) return true
    const key = [...placed].sort((a, b) => a - b).join()
    if (seen.has(key)) return false
    seen.add(key)
    const x0 = ICE_AGE.oneZone ? Math.max(0, bx0 - s) : 0, x1 = ICE_AGE.oneZone ? Math.min(W - s, bx1) : W - s
    const y0 = ICE_AGE.oneZone ? Math.max(0, by0 - s) : 0, y1 = ICE_AGE.oneZone ? Math.min(H - s, by1) : H - s
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (--tries < 0) return true
        const c = cellOf(x, y)
        if (standFault(then, c, s) !== null) continue
        mark(c, s, KIND.plot)
        plots.push({ id: -1, part: plots.length, corner: c, side: s, day: park.day + 1 })
        placed.push(c)
        const ok = go(Math.min(bx0, x), Math.min(by0, y), Math.max(bx1, x + s), Math.max(by1, y + s))
        placed.pop()
        plots.pop()
        mark(c, s, KIND.free)
        if (ok) return true
      }
    }
    return false
  }
  mark(corner, side, KIND.plot)
  plots.push({ id: -1, part: plots.length, corner, side, day: park.day + 1 })
  placed.push(corner)
  let bx0: number = W, by0: number = H, bx1 = 0, by1 = 0
  for (const p of plots) {
    bx0 = Math.min(bx0, xOf(p.corner)); by0 = Math.min(by0, yOf(p.corner))
    bx1 = Math.max(bx1, xOf(p.corner) + p.side); by1 = Math.max(by1, yOf(p.corner) + p.side)
  }
  return go(bx0, by0, bx1, by1)
}

/** stakeCorners per park, with the table it was worked out under (a test may move the table). */
const cornersOf = new WeakMap<FbPark, { table: string; out: readonly number[] }>()
/**
 * The corners where the project's next part may be staked, money aside: what the hand shows before the
 * click (R128 (1)). R142 (1): only those after which the ground can still be finished, while any is;
 * when none is, every corner it stands at, so the rule never closes the project itself (R142 (2) closes
 * it once no corner is left).
 */
export function stakeCorners(park: FbPark): readonly number[] {
  const table = `${ICE_AGE.oneZone}:${ICE_AGE.lastParcelOnly}:${ICE_AGE.finishTries}:${ICE_AGE.parts.join()}`
  const kept = cornersOf.get(park)
  if (kept?.table === table) return kept.out
  const side = nextPart(park)
  const stands: number[] = []
  if (side !== null) for (let c = 0; c < park.kind.length; c++) if (standFault(park, c, side) === null) stands.push(c)
  const roomy = side === null ? [] : stands.filter((c) => finishes(park, c, side))
  const out = roomy.length ? roomy : stands
  cornersOf.set(park, { table, out })
  return out
}

/**
 * Why the project's next part (of `side`) cannot be staked at `corner`, or null when it can, money
 * aside: on the project's ground, open or forest, free, and (R128 (1), one zone) after the first part
 * sharing an edge with a part already staked. A part apart from the zone is refused as off the site:
 * the zone is the mammoths' site (the builder words 'off-site' already; no new code). R142 (1): one after
 * which the ground could not be finished, while another corner would leave it so, is refused as 'walls-in'.
 */
export function stakeFault(park: FbPark, corner: number, side: number): Refusal | null {
  const fault = standFault(park, corner, side)
  if (fault || side !== nextPart(park) || stakeCorners(park).includes(corner)) return fault
  return { code: 'walls-in' }
}

/**
 * R142 (2): the project closes with the parts it has: after the cut, parts are left to stake and none
 * stands anywhere beside the ground (an old save, or a park built into a corner). The herd then comes
 * at one animal a part and lands on its day.
 */
export const projectClosed = (park: FbPark): boolean =>
  park.project && park.attack !== null && park.plots.length > 0 && nextPart(park) !== null && stakeCorners(park).length === 0

/** 04 8.1: the project opens in its round once the park has ICE_AGE.pens pens, and stays open. */
export const projectOpens = (park: FbPark): boolean => park.project || (park.round === ICE_AGE.round && park.pens.length >= ICE_AGE.pens)

/** The project as it stands after a click or a round's opening: open, and the build day its letter is read on (the day being built). */
export const projectOf = (park: FbPark): Pick<FbPark, 'project' | 'letter'> =>
  park.project ? { project: true, letter: park.letter } : projectOpens(park) ? { project: true, letter: park.day + 1 } : { project: false, letter: null }

/**
 * R138 (2): the day at whose end the mammoths land: once every part is staked (or, R142 (2), the project
 * has closed with the parts it has), the later of the end of the build day now and the letter's
 * ICE_AGE.landDays-th day (the letter's own day the first). Null while parts are left to stake, before
 * the letter, and once they have landed.
 */
export function landsOn(park: FbPark): number | null {
  if (park.herd || park.letter === null) return null
  if ((nextPart(park) !== null || park.plots.length < ICE_AGE.parts.length) && !projectClosed(park)) return null
  return Math.max(park.day + 1, park.letter + ICE_AGE.landDays - 1)
}

/**
 * R138 (2): the mammoths land on the staked ground, at the end of day `day`: its cells become one pen's,
 * and its front and back are the cells beside the ground the path and the lane reach cheapest (the back
 * kept more than STARS.unspoiltCells from the front where it can be, so its own lane spoils no view),
 * each laid at its price as any pen's ends are (04 3.2).
 */
export function land(park: FbPark, day: number): FbPark {
  const draft = draftOf(park)
  const cells = park.plots.flatMap((p) => squareCells(p.corner, p.side)!)
  const ground = new Set(cells)
  const id = park.nextId
  for (const c of cells) { draft.kind[c] = KIND.pen; draft.owner[c] = id }
  draft.nextId++
  const edge: number[] = []
  for (const c of cells) {
    const x = xOf(c)
    for (const n of [c - W, c + 1, c + W, c - 1]) {
      if (n < 0 || n >= draft.kind.length || Math.abs(xOf(n) - x) > 1 || ground.has(n) || edge.includes(n)) continue
      if (!inParcel(draft, n) || draft.terrain[n] === 'ridge' || isSolid(draft.kind[n]!)) continue
      edge.push(n)
    }
  }
  edge.sort((a, b) => a - b)
  const end = (mode: 'path' | 'lane', avoid: number): number => {
    const field = fieldOf(draft, mode)
    const far = (c: number): boolean => avoid < 0 || cheb(c, avoid) > STARS.unspoiltCells
    let top = -1
    for (const c of edge) {
      if (c === avoid || field.dist[c] === Infinity) continue
      if (top < 0 || (far(c) && !far(top)) || (far(c) === far(top) && field.dist[c]! < field.dist[top]! - 1e-9)) top = c
    }
    if (top < 0) return -1
    const route = routeTo(draft, mode, field, top)!
    layRoute(draft, mode, field, route.cells)
    draft.cashM -= route.priceM
    return top
  }
  const front = end('path', -1)
  const back = end('lane', front)
  draft.herd = { id, day, cells, front, back }
  return draft
}

/** The side of the next part the project asks for, or null when it is not open or every part is staked. */
export function nextPart(park: FbPark): number | null {
  if (!park.project) return null
  return ICE_AGE.parts[park.plots.length] ?? null
}

/**
 * 04 8.2's four kinds of security done well, as the park stands: a station within a short walk of
 * every path cell, two armouries, every hunter behind a moat (none is a park with no hunter), every
 * pen kept.
 */
export function securityOf(park: FbPark): Security[] {
  const out: Security[] = []
  const doors = buildingsOf(park, 'station').map(doorOf)
  if (doors.length) {
    const steps = stepsFrom(park, doors, (k) => isPath(k) || isLane(k))
    let near = true
    for (let c = 0; c < park.kind.length && near; c++) if (isPath(park.kind[c]!) && (steps[c]! < 0 || steps[c]! > ICE_AGE.shortWalkSteps)) near = false
    if (near) out.push('stations')
  }
  if (buildingsOf(park, 'station').filter((b) => b.armoury).length >= ICE_AGE.armouries) out.push('armouries')
  if (park.pens.every((p) => !FB_SPECIES[p.species].tags.includes('hunter') || p.fence === 'moat')) out.push('moats')
  const r = readPark(park)
  if (r.pens.length && r.pens.every((p) => p.kept)) out.push('kept')
  return out
}

/** N (04 8.2): how many parts the animals wait, as the park stands now. */
export const waitOf = (park: FbPark): number => ICE_AGE.wait + securityOf(park).length

/** The build phase of the project round's last day: the day about to run is its deadline. */
export const onLastDay = (park: FbPark): boolean => park.round === ICE_AGE.round && park.day + 1 >= park.deadline

/**
 * 04 8.4: picking up a part now brings the cut: the project is open and the round's last day has come
 * with the cut not yet come. 04 says it of a player who never built on the project; of one who staked
 * fewer than N parts it is silent, and I read it the same (core-account.md's rule list), so the cut
 * comes before the bell whenever the player still builds on the last day.
 */
export const pickUpCuts = (park: FbPark): boolean =>
  !park.over && park.attack === null && park.project && onLastDay(park)

/** True while the night is ahead: the cut has come and the morning has not. */
export const nightAhead = (park: FbPark): boolean => park.attack !== null && park.attack.ending === null

/** The attack, as it comes on `park` (the park as it stood at that click, the staked part included). */
export function attackOn(park: FbPark, by: Attack['by'], day: number): Attack {
  const security = securityOf(park)
  return { by, round: park.round, day, parts: park.plots.length, wait: ICE_AGE.wait + security.length, security, pens: park.pens.length, ending: null }
}
