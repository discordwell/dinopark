/**
 * Every thing an area draws by day against what its night draws and stands (tools/areas/nightGround.ts --things; loaded as Vite loads it, for the art gathers its assets with import.meta.glob).
 *
 * src/core/areas/matches.ts reads the night's houses, garden and rides from what was handed over (`ParkState.laid`, `stands`, `own`), and so finds each where it was handed over whether it stands or not. This reads the
 * day from its own drawing (game/areas/areaEntities.ts) and the night from its scenery, its frame and its land.
 */
import type { BreachAct } from '../../src/contract/game.ts'
import type { EntityView } from '../../src/contract/view.ts'
import { matchesOf } from '../../src/core/areas/matches.ts'
import { dayHouses, standsOf } from '../../src/core/areas/night.ts'
import { groundOf as rangeOf } from '../../src/core/areas/site.ts'
import { withEmpty } from '../../src/core/areas/empty.ts'
import type { Area, Isle } from '../../src/core/areas/state.ts'
import { CELL_WORLD_METRES as M } from '../../src/core/data/scale.ts'
import { LAND } from '../../src/core/data/land.ts'
import { SCENERY } from '../../src/core/data/scenery.ts'
import { checkpointOf } from '../../src/core/frontback/checkpoint.ts'
import { readCoasters } from '../../src/core/frontback/coasterRead.ts'
import { postsOf } from '../../src/core/frontback/coasterAct.ts'
import { growthOf } from '../../src/core/frontback/growth.ts'
import { postAt } from '../../src/core/frontback/line.ts'
import { laidByDay, rideLine } from '../../src/core/frontback/meadow.ts'
import { TURNS, doorSide, linesHere, penEnds, sideOf, xOf, yOf } from '../../src/core/frontback/park.ts'
import { middleOf } from '../../src/core/frontback/pieces.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { alongWay, groundOf, surfaceAt } from '../../src/core/land/ground.ts'
import { breachScenery, frameOf } from '../../src/core/view/firstPersonView.ts'
import { areaEntities, crateStands, rangeFence } from '../../src/game/areas/areaEntities.ts'
import { fbPenEnds } from '../../src/game/builder/fbScene.ts'

/**
 * `same`: it stands where it stood and is what it was. `anew`: something stands at its place that is not it (another shape, another depth, its look gone). `block`: a house one could go into, stood as a solid.
 * `moved`: so many metres off. `changed`: broken, torn down or lying, and the night says why (the escape, the lateness of the hour). `missing`: nothing of it is there. `added`: the night has it and the day has not.
 */
export type How = 'same' | 'anew' | 'block' | 'moved' | 'changed' | 'missing' | 'added'
export interface Row { readonly kind: string; readonly how: How; readonly by?: number; readonly why?: string }

const SAME = 1.5
const centre = (c: number): Vec2 => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M })
const middle = (corner: number, side: number): Vec2 => ({ x: (xOf(corner) + side / 2) * M, z: (yOf(corner) + side / 2) * M })
const turned = (a: number, b: number): boolean => Math.cos(a - b) < 0.99

export function thingsOf(isle: Isle, area: Area, act: BreachAct): Row[] {
  const { level, park } = act, { site } = area, land = level.land!, g = groundOf(land), out: Row[] = []
  const scenery = breachScenery(level, park), night: readonly EntityView[] = [...scenery.entities, ...frameOf(act, []).entities]
  const day = areaEntities(area)
  const say = (kind: string, how: How, by?: number, why?: string): void => void out.push({ kind, how, ...(by === undefined ? {} : { by }), ...(why === undefined ? {} : { why }) })
  /** By how far it is from where it stood. */
  const at = (kind: string, was: Vec2, is: Vec2 | undefined, gone = 'nothing of it is laid'): void => {
    if (is === undefined) return say(kind, 'missing', undefined, gone)
    const by = distance(was, is)
    say(kind, by <= SAME ? 'same' : 'moved', by <= SAME ? undefined : by)
  }
  const nearest = <T extends { readonly at: Vec2 }>(of: readonly T[], p: Vec2, within = 40): T | undefined => {
    let best: T | undefined, d = within
    for (const x of of) { const e = distance(x.at, p); if (e < d) [best, d] = [x, e] }
    return best
  }

  // ---------------------------------------------------------------- the pens, those nobody lives in too
  const hatches = (level.rooms ?? []).flatMap((r) => r.hatches).filter((h) => h.stall === undefined)
  for (const p of withEmpty(site).pens) {
    const lives = site.pens.some((q) => q.id === p.id), its = level.animals.find((a) => (a.pen as number) === p.id), name = lives ? 'pen' : 'pen nobody lives in'
    if (its === undefined || Math.min(...its.cells) !== p.corner || its.cells.length !== sideOf(p) ** 2) { say(name, 'missing', undefined, 'the handover leaves it out'); continue }
    say(name, 'same')
    const mine = night.filter((e) => e.key.startsWith(`pen:${p.id}:`)), haha = land.haha.find((h) => (h.pen as number) === p.id), ends = fbPenEnds(p)
    for (const side of TURNS) {
      const kind = 'pen fence, one side'
      if (mine.some((e) => e.key.startsWith(`pen:${p.id}:fence:${side}`))) say(kind, p.look?.fence && p.fence !== 'moat' ? 'anew' : 'same', undefined, p.look?.fence && p.fence !== 'moat' ? 'the look he chose is gone' : undefined)
      else if (mine.some((e) => e.key.startsWith(`pen:${p.id}:broken:${side}`))) say(kind, 'changed', undefined, 'escape')
      else if (haha?.looks.includes(side)) say(kind, 'anew', undefined, 'a drop with a low wall; so by day for one on his feet, a fence from above')
      else if (haha?.sides.includes(side)) say(kind, 'changed', undefined, 'escape')
      else say(kind, 'missing')
    }
    const hung = mine.find((e) => e.asset === 'gate.pen')
    // The land draws no gate where a pen's fence is down on every side (view/landView.ts `fenced`), though the rules have it hang open there.
    if (hung === undefined && haha?.sides.length === 4) say('pen: big gate', 'changed', undefined, 'escape: the pen broke, and its gate is not drawn')
    else at('pen: big gate', ends.front.gate, hung?.at)
    at('pen: keepers\' gate', ends.back.gate, hatches.find((h) => (h.pen as number) === p.id)?.gate.at, 'the night gives this pen no way below, and no gate')
    if (lives || day.some((e) => e.key === `pen:${p.id}:sign`)) say('pen: name board over the gate', (scenery.penSigns ?? []).some((s) => s.name === p.name) ? 'anew' : 'missing', undefined, 'boards along the fence in its place')
    const deck = nearest(day.filter((e) => /^platform\.(viewing|tower)$/.test(e.asset) && e.key.startsWith('pen:') === true || e.asset === 'platform.tower'), centre(Math.max(0, penEnds(p).front)), 14) ?? nearest(day.filter((e) => e.asset.startsWith('platform.')), centre(Math.max(0, penEnds(p).front)), 14)
    if (deck) {
      const kind = deck.asset === 'platform.tower' ? 'viewing tower' : 'viewing platform', is = nearest(night.filter((e) => e.asset.startsWith('platform.')), deck.at, 14)
      if (is === undefined) say(kind, 'missing', undefined, 'a pen without guests has none by night')
      else if (distance(is.at, deck.at) > SAME) say(kind, 'moved', distance(is.at, deck.at), `${is.asset}`)
      else say(kind, is.asset === deck.asset ? 'same' : 'anew', undefined, `a feeding deck (${is.asset})`)
    }
    const deep = -(land.pits.find((q) => (q.pen as number | undefined) === p.id)?.y ?? 0)
    say('pen: ground, trees and rocks in it', deep > 0 ? 'anew' : 'same', undefined, deep > 0 ? `the land plants a pit of its own, ${deep.toFixed(1)} m down` : undefined)
  }

  // ---------------------------------------------------------------- his buildings
  const byKey = (key: string): EntityView | undefined => night.find((e) => e.key === key)
  let rooms = 0
  for (const b of site.buildings) {
    const was = middle(b.corner, 2)
    if (b.kind === 'lab' || b.kind === 'yard') at('keepers\' yard', was, byKey(`building:yard:${b.id}`)?.at)
    else if (b.kind === 'station') {
      const is = night.find((e) => e.asset === 'station.security' && e.key.startsWith(`station:${doorSide(b)}`)), size = day.find((e) => e.key === `building:${b.id}`)?.scale ?? 1
      at(`guards' hut${b.armoury ? ' with an armoury' : ''}`, was, is?.at)
      if (is) say('guards\' hut: its size', is.scale === size ? 'same' : 'anew', undefined, `${size.toFixed(2)} by day, ${is.scale.toFixed(2)} by night`)
    } else if (b.kind === 'control') {
      const first = rooms++ === 0
      if (first) at('command center', was, level.byRoad === true ? undefined : centre(level.bunker), 'he comes to this zone by road, and its room is taken out (journey/byRoad.ts)')
      else at('command center, another', was, level.closedCenters?.find((c) => distance(centre(c.door), was) < 20) ? was : undefined, 'no body of it is laid')
      const post = checkpointOf(b).at, desk = level.way?.checkpoint.desk
      if (first) at('command center: guard\'s post', post, desk && level.byRoad !== true ? desk : undefined, 'as the room')
    } else if (b.kind === 'shelter') at('staff shelter', was, level.byRoad === true || level.noShelter === true ? undefined : centre(level.strongpoint), 'he comes to this zone by road, and it is taken out')
    else if (area.id === 'landing') at('visitor center', was, byKey('building:visitorCenter')?.at)
  }
  for (const h of dayHouses(area)) if (h.what !== 'yard') {
    const is = byKey(h.what === 'halt' ? 'building:visitorCenter' : `building:${h.key}`)
    at(h.what === 'halt' ? 'halt' : h.what === 'rideGate' ? 'arch of the trail' : 'arch of the jeeps', h.at, is?.at)
    if (is && turned(is.facing, h.facing)) say(`${h.what}: its turn`, 'anew')
  }
  for (const s of standsOf(area)) {
    const kind = s.key.startsWith('resort') ? 'resort' : s.key === 'ownNursery' ? 'nursery he built' : `heart: ${s.what}`
    const inside = level.houses?.houses.some((h) => h.key.startsWith(`${s.key}:`)) === true, stood = byKey(`stand:${s.key}`)
    if (inside) say(kind, 'same', undefined, 'with an inside')
    else if (stood) { const by = distance(stood.at, { x: (s.x + s.w / 2) * M, z: (s.y + s.d / 2) * M }); say(kind, by > SAME ? 'moved' : s.walls === 'rooms' ? 'block' : 'same', by > SAME ? by : undefined, s.walls === 'rooms' ? 'no inside is written' : undefined) }
    else say(kind, 'missing', undefined, 'neither a house nor a block of it')
  }
  for (const { x, z } of crateStands(area, isle.crates)) at('crate that waits by the road', { x, z }, nearest(night.filter((e) => e.asset === 'prop.crate'), { x, z }, 3)?.at)

  // ---------------------------------------------------------------- the ranges
  for (const r of area.ranges) {
    const mine = night.filter((e) => e.key.startsWith(`ground:${r.id}:`))
    const along = (e: EntityView, p: Vec2): number => { const h = (e.length ?? M) / 2, u = { x: Math.cos(e.facing), z: -Math.sin(e.facing) }, t = Math.max(-h, Math.min(h, (p.x - e.at.x) * u.x + (p.z - e.at.z) * u.z)); return distance(p, { x: e.at.x + u.x * t, z: e.at.z + u.z * t }) }
    const handed = (park.grounds ?? []).some((q) => (q.id as number) === r.id)
    for (const e of rangeFence(rangeOf(area, r.id)!, area)) {
      if (!handed && e.asset === 'fence.wire') { say('range fence, one length', 'missing', undefined, 'nobody lives on that range, and the handover leaves it out'); continue }
      if (e.asset === 'fence.wire') { const near = mine.filter((x) => x.asset.startsWith('fence.') && along(x, e.at) < SAME); say('range fence, one length', near.some((x) => x.asset === 'fence.wire') ? 'same' : near.length > 0 ? 'changed' : 'missing', undefined, near.length === 0 ? 'a length by its gate, its corner or a house, where the night draws none' : near.some((x) => x.asset === 'fence.wire') ? undefined : 'escape') }
      if (e.asset === 'gate.pen') at('range: gate', e.at, nearest(night.filter((x) => x.asset === 'gate.pen'), e.at, 3)?.at)
      if (e.asset === 'platform.viewing') at('range: viewing platform', e.at, nearest(night.filter((x) => x.asset.startsWith('platform.')), e.at, 14)?.at)
    }
  }

  // ---------------------------------------------------------------- his ways, by the middle of each square
  const laid = laidByDay(site, area.ride ?? [], dayHouses(area)), isLaneCell = new Set<number>(laid.lane), isWalkCell = new Set<number>(laid.walk)
  const off = (p: Vec2, of: (id: string, kind: string) => boolean): number => Math.min(Infinity, ...land.ways.filter((w) => of(w.id, w.kind)).map((w) => alongWay(w, p.x, p.z).d))
  const planks = (p: Vec2, id: RegExp): number => Math.min(Infinity, ...land.crossings.filter((x) => id.test(x.id)).map((x) => alongWay({ at: [[x.a.x, x.a.z, 0], [x.b.x, x.b.z, 0]] }, p.x, p.z).d))
  for (const c of laid.walk) {
    const p = centre(c), d = off(p, (_, k) => k === 'walk'), over = planks(p, /^walk/), both = isLaneCell.has(c)
    if (Math.min(d, over) > 12.5) say('guests\' walk, a square', 'missing', undefined, both && off(p, (_, k) => k === 'road') < 12.5 ? 'a lane alone lies there' : undefined)
    else if (over <= 4) say('guests\' walk, a square', 'anew', undefined, site.terrain[c] === 'water' ? 'a footbridge over the river' : 'a footbridge')
    // In place where its paving still lies over the middle of the square: a bend is rounded.
    else say('guests\' walk, a square', d <= LAND.half.walk ? 'same' : 'moved', d <= LAND.half.walk ? undefined : d, d <= LAND.half.walk ? undefined : 'drawn round something, or cut short')
    const y = surfaceAt(g, p.x, p.z)
    if (over > 4) say('guests\' walk: its height', Math.abs(y) < 0.15 ? 'same' : 'anew', Math.abs(y) < 0.15 ? undefined : Math.abs(y), 'it rolls')
  }
  for (const c of laid.lane) if (!isWalkCell.has(c)) {
    const p = centre(c), road = off(p, (_, k) => k === 'road'), flat = Math.min(off(p, (_, k) => k === 'drive'), planks(p, /^drive/))
    if (Math.min(road, flat) > 12.5) say('staff path, a square', 'missing')
    else if (road <= 12.5) say('staff path, a square', 'anew', undefined, 'an open trench')
    else say('staff path, a square', 'same', undefined, 'gravel on the level')
  }
  for (const [x, z] of (area.ride?.length ?? 0) > 1 ? rideLine(area.ride!, false).slice(1) : []) { const p = { x, z }, d = Math.min(off(p, (id) => id.startsWith('ride:')), planks(p, /^ride/)); say('riders\' trail, a square', d <= LAND.ride.half + 0.5 ? 'same' : d <= 12.5 ? 'moved' : 'missing', d <= LAND.ride.half + 0.5 || d > 12.5 ? undefined : d) }

  // ---------------------------------------------------------------- what the day sets beside them
  const lamps = land.lamps.filter((l) => l.own === undefined && l.bite !== true)
  for (const e of day) if (/^walk:\d+:lamp/.test(e.key)) at('lamp by the walk', e.at, nearest(lamps, e.at, 14)?.at)
  const plants = night.filter((e) => /^(plant|corner)\./.test(e.asset)), beds = new Set(plants.map((e) => `${Math.round(e.at.x / 4)},${Math.round(e.at.z / 4)}`))
  for (const e of day) if (/^walk:\d+:flower/.test(e.key)) { const [i, j] = [Math.round(e.at.x / 4), Math.round(e.at.z / 4)]; say('flowers at the paving\'s edge', [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => beds.has(`${i + a},${j + b}`))) ? 'same' : 'missing') }
  for (const b of laid.beside) at(`by the walk: ${b.asset.replace('prop.', '')}`, b.at, nearest(land.things.filter((t) => t.asset === b.asset), b.at, 14)?.at ?? (b.asset === 'prop.flowerbed' ? nearest(land.stands.filter((s) => s.id.startsWith('bed:')), b.at, 14)?.at : undefined))

  // ---------------------------------------------------------------- what he built for pleasure
  for (const p of site.decor ?? []) {
    const is = level.own?.pieces.find((q) => q.id === p.id), kind = `garden: ${p.kind}${SCENERY[p.kind].place === 'pen' ? ' (in a pen)' : ''}`
    if (is?.broken === true) say(kind, 'changed', undefined, p.kind === 'statue' && is.dug === true ? 'every statue lies where he comes late (journey/worse.ts)' : is.dug === true ? 'out of the way of what is dug' : 'torn open where it stood across the only way')
    else at(kind, middleOf(p), is)
    if (is && Math.abs(is.y) > 0.15) say('garden: height of a piece', 'anew', Math.abs(is.y), 'the ground under it lies higher or lower')
  }
  for (const l of linesHere(site)) {
    const own = [...(level.own?.lines ?? []), ...(level.own?.passing ?? [])].find((w) => w.line.id === l.id)
    for (const p of l.posts) if (p.what !== 'mouth' && p.at === undefined) { const q = postAt(p), was = { x: q.x * M, z: q.y * M }; at(p.what === 'station' ? 'gondola: station' : 'gondola: tower', was, own && nearest([...own.stations, ...own.masts], was)?.at) }
    say('gondola: cable and cabins', own ? 'same' : 'missing')
  }
  for (const c of site.coasters ?? []) {
    const own = level.own?.coasters?.find((w) => w.of.id === c.id), run = readCoasters(site).get(c.id)!.run
    // The night knows it by the middle of its rails, which run half a square off the middle of the house.
    at('coaster: station', middle(c.station.corner, 2), own && { x: own.station.at.x + own.station.front.x * (M / 2), z: own.station.at.z + own.station.front.z * (M / 2) })
    if (own === undefined) { say('coaster: rails', 'missing'); continue }
    const worst = run.points.filter((_, i) => i % 8 === 0).reduce((m, p) => Math.max(m, Math.min(...own.path.map((q) => Math.hypot(q.x - p.x * M, q.z - p.y * M)))), 0)
    say('coaster: rails', worst < 2 ? 'same' : 'moved', worst < 2 ? undefined : worst)
    const days = postsOf(site, c).length
    say('coaster: what holds the rails', own.bents.length === days ? 'same' : 'anew', undefined, `${days} posts by day, ${own.bents.length} trestles by night`)
  }

  // ---------------------------------------------------------------- what the land has
  for (const s of growthOf(site, area.ride ?? [])) { const is = land.stands.some((x) => x.id.startsWith(`grown:${s.cell}:`)); say('land: clump of rock, fern or wood', is ? 'same' : 'missing', undefined, is ? undefined : 'gives way to what is dug') }
  const trees = land.stands.filter((s) => s.id.startsWith('tree:day:'))
  let felled = (land.harm ?? []).filter((h) => h.what === 'tree').length
  for (const t of laid.trees) { const is = nearest(trees, t, 3); if (is) at('land: tree of the woods', t, is.at); else if (felled > 0) { felled--; say('land: tree of the woods', 'changed', undefined, 'escape') } else say('land: tree of the woods', 'missing', undefined, 'gives way to what is dug') }
  const his = (c: number): boolean => site.kind[c] === 0
  site.terrain.forEach((t, c) => {
    const p = centre(c)
    if (t === 'water') say('land: river, a square', off(p, (_, k) => k === 'stream') < 12.5 ? 'anew' : 'missing', undefined, 'a bed 5 m wide and 2.6 m deep; by day the whole square is water')
    if (t === 'ridge' && his(c) && area.sky === null) say('land: ridge, a square', land.mounds.some((q) => distance(q.at, p) < 14) || surfaceAt(g, p.x, p.z) > 1 ? 'anew' : 'missing', undefined, 'a hill of earth; by day rock')
  })

  // ---------------------------------------------------------------- and what the night has besides
  for (const m of matchesOf(area, { level, park })) if (m.how === 'added') say(m.kind, 'added', undefined, m.from)
  return out
}
