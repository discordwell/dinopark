/**
 * 04 8: the Ice Age project and the cut inside it. In the IPO round, once the park has six pens, the
 * project opens on the last parcel and asks for parts, each a plot the player stakes. The animals wait
 * N parts, N = ICE_AGE.wait plus one for each kind of security done well; the click that would place
 * the Nth part is the cut, and the part stays staked. A player not yet cut is cut at the first part
 * picked up on the round's last day, and failing that at the bell. Nothing counts down:
 * the screen shows the parts asked and staked, never N.
 */
import { FB_SPECIES, ICE_AGE, ROUNDS, STARS } from '../data/frontBack.ts'
import { KIND, W, buildingsOf, cellOf, cheb, doorOf, draftOf, inParcel, isLane, isPath, isSolid, squareCells, xOf, yOf, type Attack, type FbPark, type ParcelOf, type Security } from './park.ts'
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

/** 04 8.1: the project opens in its round once the park has ICE_AGE.pens pens, and stays open. */
export const projectOpens = (park: FbPark): boolean => park.project || (park.round === ICE_AGE.round && park.pens.length >= ICE_AGE.pens)

/** The project as it stands after a click or a round's opening: open, and the build day its letter is read on (the day being built). */
export const projectOf = (park: FbPark): Pick<FbPark, 'project' | 'letter'> =>
  park.project ? { project: true, letter: park.letter } : projectOpens(park) ? { project: true, letter: park.day + 1 } : { project: false, letter: null }

/**
 * R138 (2): the day at whose end the mammoths land: once every part is staked, the later of the end of
 * the build day now and the letter's ICE_AGE.landDays-th day (the letter's own day the first). Null while
 * parts are left to stake, before the letter, and once they have landed.
 */
export function landsOn(park: FbPark): number | null {
  if (park.herd || park.letter === null || nextPart(park) !== null || park.plots.length < ICE_AGE.parts.length) return null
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
