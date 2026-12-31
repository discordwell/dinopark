/**
 * A zone's day against the night that was laid of it, id by id: what stands otherwise than by day, and what stands there that no day had. The night is read as it is drawn and walked (its scenery, its frame, its land), never from what
 * was handed over to it. `unnamed` is the test of the whole conversion: a difference that is neither in the list of changes (changes.ts) nor among what the table still owes (table.ts) is a fault.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { EntityView } from '../../contract/view.ts'
import { LAND } from '../data/land.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { W, penEnds, xOf, yOf } from '../frontback/park.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { alongWay, groundOf, surfaceAt } from '../land/ground.ts'
import { breachScenery, frameOf } from '../view/firstPersonView.ts'
import { changesOf } from './changes.ts'
import type { Change, ConvertedPark, DayId, Differs, Kind, NightThing, Owes } from './kinds.ts'

export interface Difference { readonly of: DayId; readonly part?: string; readonly how: Differs; /** Metres. */ readonly by?: number }
/** Nearer than this it stands where it stood, metres; and one square, over which a way may bend. */
const SAME = 1.5, SQUARE = 12.5
const SIDES = ['north', 'east', 'south', 'west'] as const
/** The bits of `LaidByDay.joins`, and the way each goes. */
const ARMS = [[1, 0, -1], [2, 1, 0], [4, 0, 1], [8, -1, 0]] as const

export function differencesOf({ things }: ConvertedPark, act: BreachAct): Difference[] {
  const { level, park } = act, land = level.land!, g = groundOf(land), out: Difference[] = []
  const night: readonly EntityView[] = [...breachScenery(level, park).entities, ...frameOf(act, []).entities], keyed = new Map(night.map((e) => [e.key, e]))
  const say = (t: NightThing, how: Differs, part?: string, by?: number): void => void out.push({ of: t.id, how, ...(part === undefined ? {} : { part }), ...(by === undefined ? {} : { by }) })
  /** Missing, or so far from where it stood. */
  const at = (t: NightThing, is: Vec2 | undefined, part?: string, was: Vec2 = t.at): void => {
    if (is === undefined) return say(t, 'missing', part)
    const by = distance(was, is)
    if (by > SAME) say(t, 'moved', part, by)
  }
  const nearest = <T extends { readonly at: Vec2 }>(of: readonly T[], p: Vec2, within: number): T | undefined => {
    let best: T | undefined, d = within
    for (const x of of) { const e = distance(x.at, p); if (e < d) [best, d] = [x, e] }
    return best
  }
  const off = (p: Vec2, of: (w: (typeof land.ways)[number]) => boolean): number => Math.min(Infinity, ...land.ways.filter(of).map((w) => alongWay(w, p.x, p.z).d))
  const planks = (p: Vec2, id: RegExp): number => Math.min(Infinity, ...land.crossings.filter((x) => id.test(x.id)).map((x) => alongWay({ at: [[x.a.x, x.a.z, 0], [x.b.x, x.b.z, 0]] }, p.x, p.z).d))
  const hatches = (level.rooms ?? []).flatMap((r) => r.pens).filter((h) => h.stall === undefined)
  const decks = night.filter((e) => e.asset.startsWith('platform.')), gates = night.filter((e) => e.asset === 'gate.pen'), lamps = land.lamps.filter((l) => l.own === undefined && l.bite !== true)
  const trees = land.stands.filter((s) => s.id.startsWith('tree:day:')), beds = land.stands.filter((s) => s.id.startsWith('bed:')), flowers = night.filter((e) => /^(plant|corner)\./.test(e.asset))
  const cableways = [...(level.own?.lines ?? []), ...(level.own?.passing ?? [])]

  /** A house: its rooms, or the body drawn for it. */
  const house = (t: NightThing<Kind>, key: string): void => { if (level.houses?.houses.some((h) => h.key.startsWith(`${key}:`)) !== true) at(t, keyed.get(`stand:${key}`)?.at) }
  for (const t of things.values()) {
    if (t.kind.startsWith('heart.')) { house(t, (t as NightThing<'resort'>).is.key); continue }
    if (t.kind.startsWith('garden.')) {
      const { id } = (t as NightThing<'garden.hedge'>).is, is = level.own?.pieces.find((p) => p.id === id)
      if (is?.broken === true) say(t, 'changed'); else at(t, is)
      if (is !== undefined && Math.abs(is.y) > 0.15) say(t, 'anew', 'height', Math.abs(is.y))
      continue
    }
    switch (t.kind) {
      case 'resort': case 'nursery': case 'mast': case 'crag': case 'lookout': case 'net': house(t, t.is.key); break
      case 'yard': case 'arch': at(t, keyed.get(`building:${t.is.key}`)?.at); break
      case 'halt': case 'visitorCenter': at(t, keyed.get('building:visitorCenter')?.at); break
      case 'line': case 'passing': {
        const own = cableways.find((w) => w.line.id === t.is.id), stands = own === undefined ? [] : [...own.stations, ...own.masts]
        if (own === undefined) say(t, 'missing')
        else for (const p of t.course) if (p.away !== true && nearest(stands, p, SAME) === undefined) say(t, 'missing', 'post')
        break
      }
      case 'glass': if (level.own?.glass?.some((q) => q.of.ride === t.is.ride && q.of.pen === t.is.pen) !== true) say(t, 'missing'); break
      case 'coaster': {
        const own = level.own?.coasters?.find((w) => w.of.id === t.is.id)
        if (own === undefined) { say(t, 'missing'); break }
        at(t, { x: own.station.at.x + own.station.front.x * (M / 2), z: own.station.at.z + own.station.front.z * (M / 2) })
        const worst = t.course.path.filter((_, i) => i % 8 === 0).reduce((m, p) => Math.max(m, Math.min(...own.path.map((q) => distance(p, q)))), 0)
        if (worst > 2) say(t, 'moved', 'rails', worst)
        if (own.bents.length !== t.course.posts.length) say(t, 'anew', 'posts')
        break
      }
      case 'trail': for (const p of t.course.slice(1, -1)) if (off(p, (w) => w.id.startsWith('ride:')) > LAND.ride.half + 0.5 && planks(p, /^ride/) > LAND.bridgeStrays + SAME) say(t, 'missing', 'a square'); break
      case 'lamp': at(t, nearest(lamps, t.at, SAME)?.at); break
      case 'beside': {
        const is = t.is.asset === 'prop.flowerbed' ? nearest(beds, t.at, SAME) : nearest(land.things.filter((x) => x.asset === t.is.asset), t.at, SAME)
        if (is === undefined) say(t, 'missing'); else if (is.id.startsWith('escape:')) say(t, 'changed')
        break
      }
      case 'clump': { const cell = t.id.slice('clump:'.length); if (!land.stands.some((s) => s.id.startsWith(`grown:${cell}:`))) say(t, 'missing'); break }
      // It stands where it stood or not at all: another of its wood may be a step beside it.
      case 'tree': if (nearest(trees, t.at, 0.5) === undefined) say(t, 'missing'); break
      case 'walk': {
        const d = off(t.at, (w) => w.kind === 'walk'), over = planks(t.at, /^walk/)
        if (Math.min(d, over) > SQUARE) say(t, 'missing'); else if (over <= LAND.half.walk) say(t, 'anew'); else if (d > SAME) say(t, 'moved', undefined, d)
        // And on every side it goes on by day, to a hand's breadth of a pen's fence.
        else ARMS.forEach(([bit, x, z]) => { const p = { x: t.at.x + x * (M / 2 - 2), z: t.at.z + z * (M / 2 - 2) }; if ((t.is.joins & bit) !== 0 && Math.min(off(p, (w) => w.kind === 'walk'), planks(p, /^walk/)) > SAME) say(t, 'missing', 'arm') })
        if (over > LAND.half.walk && Math.abs(surfaceAt(g, t.at.x, t.at.z)) > 0.15) say(t, 'anew', 'height', Math.abs(surfaceAt(g, t.at.x, t.at.z)))
        if (nearest(flowers, t.at, M / 2) === undefined) say(t, 'missing', 'flowers')
        break
      }
      case 'staff': {
        const its = t.is, cell = Math.floor(t.at.z / M) * W + Math.floor(t.at.x / M)
        if (its.way === 'tunnel') {
          const mine = (land.below?.tunnels ?? []).filter((q) => (q.cell as number) === cell)
          if (mine.length === 0) say(t, 'missing')
          else if (its.grate !== undefined) { const g = land.below!.grates.find((q) => (q.cell as number) === cell), far = g === undefined ? undefined : distance(g.at, its.grate); if (far === undefined) say(t, 'missing', 'grate'); else if (far > 2) say(t, 'moved', 'grate', far) }
          if (mine.length > 0) for (const [bit] of ARMS) if ((its.joins & bit) !== 0 && !mine.some((q) => q.id.endsWith(`:to:${bit}`) || !q.id.includes(':to:') && q.id.endsWith(':stair'))) say(t, 'missing', 'arm')
          break
        }
        // One square of both is his walk, which is over it.
        if (things.has(`walk:${cell}`)) break
        if (Math.min(off(t.at, (w) => w.kind === 'drive'), planks(t.at, /^drive/)) > SQUARE) say(t, 'missing')
        break
      }
      case 'bridge': {
        // Planks where the day has them, and the staff path under them.
        if (planks(t.at, /^walk/) > LAND.bridgeStrays + SAME) say(t, 'missing')
        else if (off(t.at, (w) => w.kind === 'drive') > SAME) say(t, 'missing', 'road')
        break
      }
      case 'keepersDoor': at(t, hatches.find((h) => h.pen === t.is.pen)?.gate.at); break
      case 'pen': {
        const { pen: p } = t.is, its = level.animals.find((a) => (a.pen as number) === p.id)
        if (its === undefined || Math.min(...its.cells) !== p.corner) { say(t, 'missing'); break }
        const mine = night.filter((e) => e.key.startsWith(`pen:${p.id}:`)), haha = land.haha.find((h) => (h.pen as number) === p.id), { front } = penEnds(p), stops = level.geometry.colliders.some((c) => c.id.startsWith(`fence:${p.id}:`))
        for (const side of SIDES) {
          if (mine.some((e) => e.key.startsWith(`pen:${p.id}:fence:${side}`))) { if (p.look?.fence && p.fence !== 'moat') say(t, 'anew', 'fence') }
          // Where guests look in there is a drop with a low wall, as by day for one on his feet (game/builder/sunkPens.ts).
          else if (haha?.looks.includes(side) !== true && !stops) say(t, 'changed', `fence ${side}`)
        }
        if (stops && mine.some((e) => e.asset === 'fence.broken')) say(t, 'anew', 'fence drawn down')
        if (!mine.some((e) => e.asset === 'gate.pen')) say(t, 'missing', 'gate')
        say(t, 'anew', 'board')
        if (front >= 0) { const deck = nearest(decks, { x: (xOf(front) + 0.5) * M, z: (yOf(front) + 0.5) * M }, 14); if (deck === undefined) say(t, 'missing', 'platform'); else if (deck.asset === 'platform.deck') say(t, 'anew', 'platform') }
        if ((land.pits.find((q) => (q.pen as number | undefined) === p.id)?.y ?? 0) < 0) say(t, 'anew', 'inside')
        break
      }
      case 'emptyPen': say(t, 'missing'); break
      case 'station': at(t, nearest(night.filter((e) => e.asset === 'station.security'), t.at, M)?.at); break
      case 'control': { const its = level.byRoad === true ? undefined : [level.bunker, ...(level.closedCenters ?? []).map((c) => c.door)].map((c) => ({ at: { x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M } })); at(t, its && nearest(its, t.at, M)?.at); break }
      case 'shelter': at(t, level.byRoad === true || level.noShelter === true ? undefined : { x: (xOf(level.strongpoint) + 0.5) * M, z: (yOf(level.strongpoint) + 0.5) * M }); break
      case 'range': {
        const handed = park.grounds?.find((q) => (q.id as number) === t.is.id), stood = night.filter((e) => e.key.startsWith(`ground:${t.is.id}:`))
        if (handed === undefined) { say(t, 'missing', 'fence'); say(t, 'missing', 'gate'); say(t, 'missing', 'platform'); break }
        if (!stood.some((e) => e.asset === 'fence.wire')) say(t, handed.out ? 'changed' : 'missing', 'fence')
        if (handed.front >= 0) { if (nearest(gates, t.at, M) === undefined) say(t, 'missing', 'gate'); if (nearest(decks, t.at, 14) === undefined) say(t, 'missing', 'platform') }
        break
      }
      case 'crate': if (nearest(night.filter((e) => e.asset === 'prop.crate'), t.at, SAME) === undefined) say(t, 'missing'); break
      case 'river': say(t, off(t.at, (w) => w.kind === 'stream') < SQUARE ? 'anew' : 'missing'); break
      case 'ridge': say(t, land.mounds.some((m) => distance(m.at, t.at) < 14) || surfaceAt(g, t.at.x, t.at.z) > 1 ? 'anew' : 'missing'); break
      default: { const never: never = t as never; throw new Error(`nobody compares ${(never as NightThing).kind}`) }
    }
  }
  return out
}

/** The fault of the table's that a difference is, still open; undefined for none. */
export const owedFor = ({ things }: ConvertedPark, d: Difference): Owes | undefined => things.get(d.of)?.form?.owes.find((o) => o.how === d.how && o.part === d.part)
/** Whether an entry of the list says so. */
const named = (changes: readonly Change[], d: Difference): boolean => changes.some((c) => c.does !== 'adds' && c.of === d.of && (c.part === undefined || c.part === d.part || (d.part === undefined && d.how === 'missing' && c.does === 'takes away')))

/** What differs from the day and stands nowhere: neither in the list nor among what is still owed, or more of it than is owed. */
export function unnamed(zone: ConvertedPark, act: BreachAct): readonly Difference[] {
  const changes = changesOf(zone, act), left = differencesOf(zone, act).filter((d) => !named(changes, d)), kindOf = (id: DayId): Kind => zone.things.get(id)!.kind
  // Things of the kind, and of them those of which the same is owed for the same reason.
  const all = new Map<Kind, number>(), like = new Map<string, number>(), key = (d: Difference): string => `${kindOf(d.of)} ${owedFor(zone, d)?.why}`
  for (const t of zone.things.values()) all.set(t.kind, (all.get(t.kind) ?? 0) + 1)
  for (const d of left) like.set(key(d), (like.get(key(d)) ?? 0) + 1)
  return left.filter((d) => { const o = owedFor(zone, d); if (o?.most === undefined) return o === undefined; const n = like.get(key(d))!, [many, share] = o.most; return n > many || (n > FEW && n > share * all.get(kindOf(d.of))!) })
}
/** Of so few it is not asked what share they are. */
const FEW = 4
