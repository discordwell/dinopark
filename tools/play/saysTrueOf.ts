/**
 * What saysTrue.ts finds on one leg of a night. Reached through Vite's loader, for the letters over the gates are asked of the page's own picture of them (src/game/horror/skyNames.ts). Nothing here knows how a name, a board or an arrow is laid: each is
 * taken as it is shown, and held against where its thing stands and where he can walk.
 */
import * as T from 'three'
import type { BreachAct } from '../../src/contract/game.ts'
import type { PenNight, ZoneRoom } from '../../src/contract/room.ts'
import { gateName, LEG_GATE, MARK_NAMES, type LampedMark } from '../../src/core/data/journey.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { add, distance, forward, scale, type Spot, type Vec2 } from '../../src/core/geom/vec2.ts'
import { clear } from '../../src/core/ground/sight.ts'
import { netOf, nodeCentre, openNear, PERSON, reached, wayBetween } from '../../src/core/ground/ways.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { wayMouth } from '../../src/core/breach/wayPlaces.ts'
import { goneAgain } from '../../src/core/breach/tide.ts'
import { waysDown } from '../../src/core/breach/waysDown.ts'
import { onFoot, penGround } from '../../src/core/breach/roomPlace.ts'
import { readsFrom } from '../../src/core/journey/waySigns.ts'
import { metresOf, offLine, pointAlong } from '../../src/core/journey/roadLine.ts'
import { wayBetween as printedWay } from '../../src/core/journey/place.ts'
import { armsOnIsle, looksOnIsle, placeOnIsle } from '../../src/core/paper/onIsle.ts'
import { hallMarks } from '../../src/core/paper/hallMarks.ts'
import { breachScenery } from '../../src/core/view/firstPersonView.ts'
import { roomEntities } from '../../src/core/view/roomView.ts'
import { PLATES } from '../../src/core/view/roomPieces.ts'
import { lettered, skyNames } from '../../src/game/horror/skyNames.ts'
import { lie, onSheet } from '../../src/game/paper/sheet.ts'
import { AREA_SHAPE } from '../../src/game/paper/areaSheet.ts'
import { guessOf } from '../../src/game/paper/ink.ts'

/** What is read. `letters`: over a gate, or at a fork; `board`: of an area's own way, at a tall thing's foot, or on a signpost; `mark`: of his pen on the area's sheet; `arrow`: his own, on any sheet; `tag`: on a hall's board. */
export type Read = 'letters' | 'board' | 'mark' | 'arrow' | 'tag'
/** What is asked of it: does it name what is there, does it point to it, is it seen from where it is to be read, and does the way it shows lead there on foot. */
export type Ask = 'names' | 'points' | 'seen' | 'leads'
/** `by`: degrees for `points`, metres for the rest, as the line says. */
export interface Lie { readonly read: Read; readonly ask: Ask; readonly what: string; readonly at: Vec2; readonly to?: Vec2; readonly by: number; readonly places: number }

export const SAYS = {
  /** He is stood every so many metres over the ground he can walk, and along a road. */
  apart: 7, road: 9,
  /** So far aside it may point, degrees; and the arrow beside the road, where the paper has the land bent. */
  aside: 20, offRoad: 35,
  /** His arrow is held against where that lies which he looks at, so far before him. */
  looks: 35, gate: 80, ring: 12,
  /** A name over a gate draws him out of a pen where a gate or a stile is no farther from where the straight way leaves it. */
  out: 25,
  /** A board stands no higher or lower than so much than the way beside it, and nobody drops so far who walks up to it. */
  stands: 1, drops: 0.9,
  /** From so far before it one reads a board of a way. */
  reads: [24, 16, 9],
  /** A mark lies no farther from its thing. */
  mark: 3,
} as const

const deg = (a: number): number => (a * 180) / Math.PI
const turned = (a: number, b: number): number => Math.abs(deg(Math.atan2(Math.sin(b - a), Math.cos(b - a))))
const headed = (a: Vec2, b: Vec2): number => Math.atan2(b.z - a.z, b.x - a.x)
/** As an entity's facing. */
const facing = (a: Vec2, b: Vec2): number => Math.atan2(b.x - a.x, b.z - a.z)

export function saysTrue(act: BreachAct): { readonly lies: readonly Lie[]; readonly asked: number } {
  const { level } = act, { road, land } = level, lies: Lie[] = []
  let asked = 0
  const ground = (p: Vec2): number => groundAt(level, p), spot = (p: Vec2): Spot => ({ x: p.x, z: p.z, y: ground(p) })
  const gate = level.way?.town.gate
  // ---- the ground he walks in this leg: from where it begins, in at each pen's gate
  const net = netOf(level), pens = (level.rooms ?? []).flatMap((r) => r.pens), doors = pens.filter((h) => h.fence === 'whole').map((h) => [spot(onFoot(h).outside), spot(h.gate.inside)] as const)
  const begins = [...(act.breach.player.underground === null ? [spot(act.breach.player.at)] : []), ...(gate === undefined ? [] : [spot(add(gate.at, scale(forward(gate.yaw), LEG_GATE.inMetres)))])].flatMap((p) => openNear(level, 'person', p, 14) ?? [])
  const walks = begins.map((p) => reached(level, { ...PERSON, drops: true }, p, doors)).reduce((a, b) => (b.reduce((n, x) => n + x, 0) > a.reduce((n, x) => n + x, 0) ? b : a), new Uint8Array(0))
  const places: Spot[] = [], had = new Set<string>()
  for (let n = 0; n < walks.length; n++) if (walks[n] === 1) { const p = nodeCentre(net, n), k = `${Math.floor(p.x / SAYS.apart)},${Math.floor(p.z / SAYS.apart)}`; if (!had.has(k)) { had.add(k); places.push(p) } }
  const comesTo = (p: Vec2, within: number): boolean => { const c = openNear(level, 'person', spot(p), within, walks); return c !== null }
  /** Of many places one lie, with how many they are and the worst of them. */
  const gathered = (read: Read, ask: Ask, what: string, its: readonly { readonly at: Vec2; readonly to?: Vec2; readonly by: number }[]): void => {
    if (its.length === 0) return
    const worst = its.reduce((a, b) => (b.by > a.by ? b : a))
    lies.push({ read, ask, what, at: { x: worst.at.x, z: worst.at.z }, ...(worst.to === undefined ? {} : { to: { x: worst.to.x, z: worst.to.z } }), by: Math.round(worst.by * 10) / 10, places: its.length })
  }

  letters()
  if (road !== undefined) { arrowOnIsle(); pointers(); posts() } else { arrowOnArea(); ownWay(); marks() }
  tags()
  return { lies, asked }

  /** The tall letters over the gates and at the forks, as the page shows them from everywhere he can stand. */
  function letters(): void {
    const all = breachScenery(level, act.park).gateNames ?? []
    if (all.length === 0) return
    const height = (x: number, z: number): number => groundAt(level, { x, z }), names = skyNames(all, height), lit = all.map((n, i) => ({ n, i })).filter(({ n }) => n.dark !== true), alone = skyNames(lit.map(({ n }) => n), height)
    const count = (s: string): number => lettered(s).position.length / 3, shown = (of: ReturnType<typeof skyNames>, k: number): T.Mesh => of.object.children[k] as T.Mesh, eye = new T.Vector3()
    const wrong = all.map((): { at: Vec2; to: Vec2; by: number }[] => []), out = all.map((): { at: Vec2; to: Vec2; by: number }[] => [])
    let t = 0
    // One that was seen goes out over a moment: so many frames till it is as it stays.
    const look = (p: Spot): void => { eye.set(p.x, p.y + PLAYER.eyeHeight, p.z); for (let k = 0; k < 4; k++) { t += 0.2; names.frame(eye, t, false); alone.frame(eye, t, false) } }
    for (const p of places) {
      look(p)
      all.forEach((n, i) => {
        asked++
        const mesh = shown(names, i), beyond = -((p.x - n.at.x) * Math.sin(n.facing) + (p.z - n.at.z) * Math.cos(n.facing)), aside = Math.abs((p.x - n.at.x) * Math.cos(n.facing) - (p.z - n.at.z) * Math.sin(n.facing))
        // Whoever stands right behind a gate has gone through it.
        if (n.behind !== undefined && mesh.visible && !(beyond > 0 && aside < 8 && beyond < 32) && count(n.behind) !== count(n.text) && mesh.geometry.getAttribute('position').count === count(n.behind)) wrong[i]!.push({ at: p, to: n.at, by: distance(p, n.at) })
        const k = lit.findIndex((l) => l.i === i)
        if (k >= 0 && !mesh.visible && shown(alone, k).visible) out[i]!.push({ at: p, to: n.at, by: distance(p, n.at) })
      })
    }
    all.forEach((n, i) => {
      gathered('letters', 'names', `"${n.behind}" where ${n.text} lies ahead`, wrong[i]!)
      gathered('letters', 'seen', `"${n.text}" is out behind a dead board`, out[i]!)
    })
    // Out of each pen whose fence stands: the name he sees from there draws him straight to it.
    if (gate !== undefined && road === undefined) for (const h of pens) {
      if (h.stall !== undefined || h.fence !== 'whole') continue
      const from = h.gate.inside, box = penGround(level, h), d = { x: gate.at.x - from.x, z: gate.at.z - from.z }, tx = d.x > 0 ? (box.max.x - from.x) / d.x : d.x < 0 ? (box.min.x - from.x) / d.x : Infinity, tz = d.z > 0 ? (box.max.z - from.z) / d.z : d.z < 0 ? (box.min.z - from.z) / d.z : Infinity, at = Math.min(tx, tz)
      if (at >= 1) continue
      asked++
      // Where it hangs on the sky as the page has it, and nothing before it: from where he comes up, and on his way.
      if (![0, 0.35, 0.7].some((k) => { const p = spot(add(from, scale(d, at * k))); look(p); return all.some((_, i) => { const m = shown(names, i); return m.visible && clear(level, { ...p, y: p.y + PLAYER.eyeHeight }, { x: m.position.x, y: m.position.y + 1, z: m.position.z }) }) })) continue
      const leaves = add(from, scale(d, at)), ways = [...(level.stiles ?? []).map((s) => s.at), ...[h.gate, ...(h.front === undefined ? [] : [h.front])].map((g) => g.at)], off = Math.min(...ways.map((w) => distance(w, leaves)))
      if (off > SAYS.out) gathered('letters', 'leads', `"${all[0]!.text}" draws him to a pen's fence, the way out`, [{ at: from, to: leaves, by: off }])
    }
    names.dispose()
    alone.dispose()
  }

  /** His arrow on the island's sheet, along each arm of a road and thirty metres to either side of it, as he looks along the road. */
  function arrowOnIsle(): void {
    const arms = armsOnIsle(road!.lines, road!.fork, road!.spec.to.map((to) => printedWay(road!.spec, to)), road!.prints)
    const bad: Record<string, { at: Vec2; to: Vec2; by: number }[]> = {}
    road!.lines.forEach((line, i) => {
      const long = metresOf(line), parts = road!.fork === null ? -99 : offLine(line, road!.fork).along
      for (let s = 1; s < long - 2; s += SAYS.road) for (const o of [0, 30, -30]) {
        // The arms have their first metres in common.
        if (i > 0 && s < parts) continue
        const { at, along } = pointAlong(line, s), p = { x: at.x - along.z * o, z: at.z + along.x * o }
        if (o !== 0 && (Math.abs(s - parts) < 40 || road!.lines.some((l, k) => k !== i && offLine(l, p).d < 45))) continue
        asked++
        // Before the gate it is the gate he looks at, whose letters are large by then.
        const end = line.at(-1)!, sees = distance(p, end) < SAYS.gate ? end : pointAlong(line, Math.min(long, s + SAYS.looks)).at, far = distance(p, sees)
        // Nearer than his ring is wide the paper tells nothing.
        if (far < SAYS.ring) continue
        const off = turned(headed(placeOnIsle(arms, p).at, placeOnIsle(arms, sees).at), looksOnIsle(arms, p, { x: (sees.x - p.x) / far, z: (sees.z - p.z) / far }))
        if (off > (o === 0 ? SAYS.aside : SAYS.offRoad)) (bad[o !== 0 ? 'beside a road' : s < 30 ? 'at the beginning of a road' : long - s < 100 ? 'before the gate it goes to' : 'on a road'] ??= []).push({ at: p, to: sees, by: off })
      }
    })
    for (const [where, its] of Object.entries(bad)) gathered('arrow', 'points', `on the island's sheet, ${where}`, its)
  }

  /** And on the area's own sheet, which is that ground seen aslant. */
  function arrowOnArea(): void {
    const on = onSheet(AREA_SHAPE), m = level.cellWorldMetres, bad: { at: Vec2; to: Vec2; by: number }[] = []
    for (let k = 0; k < 24; k++) {
      asked++
      const p = { x: 240, z: 240 }, yaw = (k * Math.PI) / 12, look = forward(yaw), to = add(p, scale(look, 30)), g = guessOf(AREA_SHAPE, { circle: { radius: 1 }, way: { fan: { x: p.x / m, y: p.z / m, yaw, halfAngle: 0.5 } } } as never)
      if (g === null) continue
      const [x0, y0] = on(p), [x1, y1] = on(to), [x, y] = lie(Math.cos(g.facing), Math.sin(g.facing)), off = turned(Math.atan2(y1 - y0, x1 - x0), Math.atan2(y, x))
      if (off > SAYS.aside) bad.push({ at: p, to, by: off })
    }
    gathered('arrow', 'points', 'on the area’s sheet', bad)
  }

  /** The keepers' boards at the feet of the tall things by a road. */
  function pointers(): void {
    const named = (land?.stands ?? []).flatMap((s) => { const text = s.kind === 'mark' ? MARK_NAMES[(s.look?.of ?? s.of) as LampedMark] : undefined; return text === undefined ? [] : [{ at: s.at, text }] })
    for (const l of road!.labels ?? []) {
      asked++
      const thing = named.filter((n) => n.text === l.text).sort((a, b) => distance(a.at, l.at) - distance(b.at, l.at))[0], next = [...named].sort((a, b) => distance(a.at, l.at) - distance(b.at, l.at))[0]
      if (thing === undefined || distance(thing.at, l.at) > 15 || next!.text !== l.text) { gathered('board', 'names', `${l.text}, and none there`, [{ at: l.at, by: thing === undefined ? 99 : distance(thing.at, l.at) }]); continue }
      const off = turned(facing(l.at, thing.at), l.to)
      if (off > SAYS.aside) gathered('board', 'points', `${l.text}, away from it`, [{ at: l.at, to: thing.at, by: off }])
      // From the road, as he comes by, from either side of it.
      const line = road!.lines.reduce((a, b) => (offLine(b, l.at).d < offLine(a, l.at).d ? b : a)), { along } = offLine(line, l.at), eyes = [-16, -11, -7, 7, 11, 16].map((m) => pointAlong(line, Math.max(0, Math.min(metresOf(line), along + m))).at)
      if (!eyes.some((e) => clear(level, { ...e, y: ground(e) + PLAYER.eyeHeight }, { ...l.at, y: ground(l.at) + 2.6 }))) gathered('board', 'seen', `${l.text}, hidden from the road`, [{ at: l.at, by: Math.min(...eyes.map((e) => distance(e, l.at))) }])
    }
  }

  /** The signposts of a road: each board by the road that goes on to what it names. */
  function posts(): void {
    for (const post of breachScenery(level, act.park).signposts ?? []) for (const b of post.boards) {
      const arm = road!.spec.to.findIndex((to) => gateName(to, road!.spec.names) === b.text), back = gateName(road!.spec.from, road!.spec.names) === b.text
      // One for a tall thing (above) is not one of these, nor one for a road that leaves here and is shut, though another goes there as well.
      if ((arm < 0 && !back) || (road!.stubs ?? []).some((q) => gateName(q.to, road!.spec.names) === b.text && turned(Math.atan2(q.out.x, q.out.z), b.to) < SAYS.aside)) continue
      asked++
      // Back: along whichever of them it stands by.
      const ways = (arm < 0 ? road!.lines.filter((l) => offLine(l, post.at).d < 20) : [road!.lines[arm]!]).flatMap((line) => { const { along } = offLine(line, post.at); return [14, 24, 34, 50].map((m) => pointAlong(line, Math.max(0, Math.min(metresOf(line), along + (arm < 0 ? -m : m)))).at) })
      if (ways.length === 0) continue
      const on = ways[1]!, off = Math.min(...ways.map((p) => turned(facing(post.at, p), b.to)))
      if (off > SAYS.aside) gathered('board', 'points', 'a signpost, away from the road it names', [{ at: post.at, to: on, by: off }])
    }
  }

  /** The boards of an area's own way down: read along it, and standing by it. */
  function ownWay(): void {
    const own = wayMouth(level), signs = level.waySigns ?? []
    if (own === null || gate === undefined || signs.length === 0) return
    const from = openNear(level, 'person', spot(add(gate.at, scale(forward(gate.yaw), LEG_GATE.inMetres))), 14), to = openNear(level, 'person', spot(own.from), 6), way = from === null || to === null ? null : wayBetween(level, PERSON, from, to, 600_000)
    if (way === null || !way.there) { gathered('board', 'leads', 'boards of an own way, and nobody comes to it', [{ at: signs[0]!.at, by: distance(signs[0]!.at, own.from) }]); return }
    const at: Spot[] = []
    for (let i = 1; i < way.at.length; i++) { const a = way.at[i - 1]!, b = way.at[i]!, n = Math.max(1, Math.round(distance(a, b))); for (let k = 0; k < n; k++) at.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n, y: 0 }) }
    for (const [i, s] of signs.entries()) {
      asked++
      // By the stair itself stands one for whoever comes up to that.
      if ((s as { readonly here?: true }).here === true) continue
      const near = at.reduce((n, p, k) => (distance(p, s.at) < distance(at[n]!, s.at) ? k : n), 0), what = `of the ${own.way}, ${i === 0 ? 'the first' : 'one farther on'}`, foot = ground(s.at), off = Math.abs(foot - ground(at[near]!))
      if (off > SAYS.stands) gathered('board', 'leads', `${what}, stands ${foot < ground(at[near]!) ? 'below' : 'above'} its way`, [{ at: s.at, to: at[near]!, by: off }])
      const eyes = SAYS.reads.map((m) => at[Math.max(0, near - m)]!).filter((p) => distance(p, s.at) > 5), blind = eyes.filter((p) => !readsFrom(level, p, s))
      if (eyes.length > 0 && blind.length === eyes.length) gathered('board', 'seen', `${what}, read from nowhere on its way`, [{ at: s.at, to: eyes[0]!, by: distance(eyes[0]!, s.at) }])
      // He goes straight up to it.
      const walk = at[Math.max(0, near - 9)]!, n = Math.ceil(distance(walk, s.at) / 0.5), y = Array.from({ length: n }, (_, k) => ground({ x: walk.x + ((s.at.x - walk.x) * k) / n, z: walk.z + ((s.at.z - walk.z) * k) / n })), drop = Math.max(0, ...y.slice(1).map((v, k) => y[k]! - v), (y[0] ?? 0) - Math.min(...y, foot))
      if (off <= SAYS.stands && y.slice(1).some((v, k) => y[k]! - v > SAYS.drops)) gathered('board', 'leads', `${what}, a drop before it`, [{ at: s.at, to: walk, by: drop }])
    }
  }

  /** His pen's marks of the keepers' halls on the area's sheet: at a way down, and come to on foot. */
  function marks(): void {
    for (const room of level.rooms ?? []) {
      const m = hallMarks(level, room, act.breach), downs = waysDown(level)
      for (const [what, p] of [['the larger mark', m.stair], ...m.hatches.map((h) => ['a round door’s mark', h] as const)] as const) {
        asked++
        const off = Math.min(...downs.map((d) => distance(d.at, p)), ...room.pens.map((h) => distance(h.gate.at, p)))
        if (off > SAYS.mark) gathered('mark', 'names', `${what}, no way down there`, [{ at: p, by: off }])
        else if (!comesTo(p, 5)) gathered('mark', 'leads', `${what}, where nobody comes on foot`, [{ at: p, by: 5 }])
      }
    }
  }

  /** The tags on the board of each hall: as the night stands, and as the last wires leave it. */
  function tags(): void {
    for (const [z, room] of (level.rooms ?? []).entries()) {
      told(act, z, room, '')
      if (level.tide === undefined || room.silence !== 'nobody' || act.breach.rooms === undefined || act.breach.tide !== undefined) continue
      const b = act.breach, zones = b.rooms!.zones.map((n, i) => (i === z ? { ...n, thrownAt: b.tick } : n)), after = { ...act, breach: goneAgain(level, { ...b, rooms: { ...b.rooms!, zones } }, undefined) }
      told(after, z, room, ', the wires out')
      for (const h of room.pens) if (h.fence === 'whole' && h.hold !== 'out' && stands(act, h) !== undefined && stands(after, h) === undefined) gathered('tag', 'leads', 'a pen that is whole and shut is empty, the wires out', [{ at: h.gate.at, by: 0 }])
    }
  }
  /** Whether what a pen or a stall is for stands or lies in it. */
  function stands(night: BreachAct, h: PenNight): string | undefined {
    const own = ownOf(h)
    if (own === undefined && h.stall === undefined) return undefined
    const { min, max } = penGround(level, h)
    return night.breach.actors.find((a) => (a.pack === null ? a.pen === (h.whose?.pen ?? h.pen) : a.pack === h.keeps?.pack) && a.at.x > min.x - 2 && a.at.x < max.x + 2 && a.at.z > min.z - 2 && a.at.z < max.z + 2)?.kind
  }
  function ownOf(h: PenNight): string | undefined { return level.animals.find((a) => a.pen === (h.whose?.pen ?? h.pen))?.species }
  function told(night: BreachAct, z: number, room: ZoneRoom, when: string): void {
    const way = room.ways[0]
    if (way === undefined || night.breach.rooms === undefined) return
    const tags_ = roomEntities(level, { ...night.breach, player: { ...night.breach.player, at: room.room.at, underground: way.id } }).filter((e) => e.key.startsWith(`zone${z}:`) && e.key.includes(':tag:')), shown = room.pens.filter((h) => h.vacant !== true)
    shown.forEach((h, i) => {
      asked++
      const tag = tags_.find((e) => e.key.endsWith(`:tag:${i}`)), own = ownOf(h), is = stands(night, h), inside = h.hold !== 'out' && h.whose?.out !== true && is !== undefined
      if (tag === undefined) { if (own !== undefined || is !== undefined) gathered('tag', 'names', `none for a ${own ?? is}${when}`, [{ at: h.gate.at, by: 0 }]); return }
      const says = PLATES[Math.floor((tag.variant ?? 0) / 10) % 10], says_ = tag.clip === 'dead' ? 'IN' : 'OUT'
      if (own === undefined && is === undefined) gathered('tag', 'names', `${says_} for a stall where nothing stands${when}`, [{ at: h.gate.at, by: 0 }])
      else if (says !== (own ?? is)) gathered('tag', 'names', `a ${says} for a ${own ?? is}${when}`, [{ at: h.gate.at, by: 0 }])
      else if ((says_ === 'IN') !== inside) gathered('tag', 'names', `${says_} for a ${says} that is ${inside ? 'in' : 'not in'}${when}`, [{ at: h.gate.at, by: 0 }])
    })
  }
}
