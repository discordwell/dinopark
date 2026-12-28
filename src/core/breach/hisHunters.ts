/**
 * Who walks there by night is his (R427). The owner: "we need the hostile dinosaur pool to draw from the pool of dinosaurs in your park." A player who owned one crested one by name met eleven pairs of
 * them: "I own one Basil: where do the others come from?" So every animal of the night's pairs is somebody: one with a name, in its own coat, once, or one of so many he has on a range.
 *
 * What the cut and the area make of the pairs stands: how many there are, where each lives, which sleep. Here it is only said who they are, and so of which kind:
 * 1. a pair that a pen of this area keeps, or that came out of one, is led by that pen's own;
 * 2. whoever of this area's own is out and has no pair leads the free one nearest its pen;
 * 3. the others are of those that come (journey/hunters.ts has the order), and where he has too few, nobody he knows, of the kind he has most of.
 * With one that has a name goes another of its kind, or it goes alone.
 *
 * R431: nobody is made up for him any more. Where his are all out the other pairs are nobody at all, and what is left of them is their places (`LevelPack.who` empty; prowlRounds.ts makes them
 * `ProwlLevel.open`): those he has come to them as the night goes on (animals/again.ts). The pens' places are filled last, and a hatch at which nobody is stands shut and empty.
 *
 * Undo: `Laying.his` and `RoadSpec.pairs` absent (HIS_HUNTERS.on in data/journey.ts); every pair is then of the kinds of the area's own pens, by turns.
 */
import type { PackId } from '../../contract/ids.ts'
import type { HisHunters, HunterIs, HuntersOf, RoadPair } from '../../contract/journey.ts'
import type { Cause, BreachLevel, LevelPack } from '../../contract/level.ts'
import type { PackSpecies } from '../../contract/park.ts'
import type { ZoneHatch } from '../../contract/room.ts'
import type { HeartId } from '../data/areas.ts'
import { PACKS } from '../data/species.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld, penId } from '../ids.ts'

/** One place in a pair: who takes it, and of which kind. */
interface Head { readonly is: HunterIs; readonly species: PackSpecies }
/** Those that can come, handed out one after another. */
interface Coming {
  /** The next of them, of any kind or of one; `from`: of that range; `nameless`: no one with a name. Null: there is none left. */
  next(of?: PackSpecies, from?: number, nameless?: boolean): Head | null
  has(of: PackSpecies): boolean
}

function comingOf(come: HisHunters['come'], area: HeartId | null): Coming {
  const left = come.map((g) => g.map((of) => ({ of, n: of.n })))
  const able = (g: (typeof left)[number], of?: PackSpecies, from?: number, nameless = false) => g.filter((h) => h.n > 0 && !(nameless && h.of.name !== undefined) && (of === undefined || h.of.species === of) && (from === undefined || (h.of.home === from && h.of.area === area)))
  return {
    next(of, from, nameless) {
      for (const g of left) {
        // Of several ranges the one that has the most left, so that each is met by its numbers.
        const h = able(g, of, from, nameless).reduce<(typeof g)[number] | null>((a, b) => (a === null || b.n > a.n ? b : a), null)
        if (h === null) continue
        h.n--
        const { species, n: _n, ...is } = h.of
        return { is, species }
      }
      return null
    },
    has: (of) => left.some((g) => able(g, of).length > 0),
  }
}

/** A pair to be filled: how many it is, who leads it if that is said already, and the range of this ground it is of. */
interface Place { readonly count: number; readonly lead?: Head; readonly range?: number; /** Behind the fence of its pen. */ readonly shut?: true; /** Kept in a pen or a stall, whoever it is. */ readonly kept?: true }
/** R431: whoever waits in an area still to come is called out only where a leg would have fewer than so many about. */
const LEAST = 3
/**
 * Who is in each: first whoever leads it, all of them by turns; then who goes with whoever has a name, then with the rest, and last behind the fences. One with a name that is back leads: with another goes nobody the
 * night has had.
 */
function filled(places: readonly Place[], come: Coming, his: HisHunters): readonly RoadPair[] {
  if (his.again !== undefined) return filledInTwos(places, come, his, his.again)
  const again = comingOf([his.back], null), leads = places.map((p) => p.lead ?? (p.range === undefined ? null : come.next(undefined, p.range)) ?? come.next() ?? again.next())
  const turn = (i: number): number => (places[i]!.shut ? 2 : leads[i]?.is.name === undefined ? 1 : 0), out: RoadPair[] = []
  for (const i of places.map((_, k) => k).sort((a, b) => turn(a) - turn(b) || a - b)) {
    const lead = leads[i] ?? null, species = lead?.species ?? his.most, who: (HunterIs | null)[] = [lead?.is ?? null]
    while (who.length < places[i]!.count) {
      const other = come.next(species)
      // Nobody of its own kind is his any more: one with a name goes alone.
      if (other === null && lead?.is.name !== undefined) break
      who.push(other?.is ?? null)
    }
    out[i] = { species, who }
  }
  return out
}

/**
 * R431: with nobody made up they still come in twos, as many of them as he has, and the other places are open. (Until 2026-12-28 each place had one of them first, and with thirteen for thirteen places all thirteen went
 * alone: nobody on such an island had another to lose, or to find.) Whoever has a name and no other of its kind goes alone, as ever. The pens' places are the last to have somebody.
 */
function filledInTwos(places: readonly Place[], come: Coming, his: HisHunters, { rest: waits, most: all }: NonNullable<HisHunters['again']>): readonly RoadPair[] {
  const again = comingOf([his.back], null), rest = comingOf([waits], null), leads: (Head | null)[] = places.map((p) => p.lead ?? null), who: HunterIs[][] = places.map(() => [])
  const order = places.map((_, k) => k).sort((a, b) => Number(places[a]!.kept === true) - Number(places[b]!.kept === true) || a - b), about = (): number => who.filter((w, i) => w.length > 0 && places[i]!.kept !== true).length
  /** So many of those that come, and no more: the others are for the areas still to come. */
  let left = all
  const some = (next: () => Head | null): Head | null => { const h = left > 0 ? next() : null; if (h !== null) left--; return h }
  const others = (i: number, nameless: boolean): void => { while (who[i]!.length < places[i]!.count) { const o = some(() => come.next(leads[i]!.species, undefined, nameless)); if (o === null) return; who[i]!.push(o.is) } }
  // Whoever has a place here already chooses first.
  for (const i of order) if (leads[i] !== null) { who[i] = [leads[i]!.is]; others(i, true) }
  for (const i of order) if (leads[i] === null) {
    leads[i] = some(() => (places[i]!.range === undefined ? null : come.next(undefined, places[i]!.range)) ?? come.next() ?? again.next()) ?? (places[i]!.kept !== true && about() < LEAST ? rest.next() : null)
    if (leads[i] !== null) { who[i] = [leads[i]!.is]; others(i, true) }
  }
  // More of them than places: those with a name go with one another.
  for (const i of order) if (leads[i] !== null) others(i, false)
  /** What nobody is at yet is laid for the largest of those that are free on this ground, so that each of them has room there. */
  const most: PackSpecies = leads.some((l, i) => l?.species === 'dilophosaurus' && places[i]!.kept !== true) ? 'dilophosaurus' : 'velociraptor'
  return places.map((_, i) => ({ species: leads[i]?.species ?? most, who: who[i]! }))
}

/** The pairs of a road, the first of them first: those that got away by day (R343) lead one each; `lone`: the first of them is one alone (R418). */
export function roadPairs(his: HisHunters, away: readonly HuntersOf[], most: number, lone = false): readonly RoadPair[] {
  const lead = away.map(({ n: _n, species, ...is }): Head => ({ is, species }))
  return filled(Array.from({ length: Math.max(most, lead.length) }, (_, i): Place => ({ count: lone && i === 0 ? 1 : 2, ...(lead[i] === undefined ? {} : { lead: lead[i] }) })), comingOf(his.come, null), his)
}

const penOf = (c: Cause): number | null => (c.kind === 'fence' || c.kind === 'stun' ? (c.pen as number) : null)

/** The pairs of an area with who each of them is. */
export function whoWalks(level: BreachLevel, his: HisHunters, area: HeartId): BreachLevel {
  const m = level.cellWorldMetres, at = (p: LevelPack) => p.at ?? cellCentreWorld(p.cell, m), come = comingOf(his.come, area)
  const hunts = level.packs.filter((p) => p.species !== 'compy'), own = new Map(his.here.map((h) => [h.home, h]))
  const lead = new Map<PackId, HuntersOf>()
  // The pair of a pen is led by its own; of a second one out of the same pen nobody can say that.
  for (const p of hunts) { const h = own.get(penOf(p.cause) ?? -1); if (h !== undefined) { lead.set(p.id, h); own.delete(h.home) } }
  const kept = new Set(level.rooms?.flatMap((r) => r.hatches.flatMap((h) => (h.keeps?.pack != null && lead.has(h.keeps.pack) && h.hold !== 'feeding' ? [h.keeps.pack] : []))) ?? [])
  const penned = new Set(his.again === undefined ? [] : level.rooms?.flatMap((r) => r.hatches.flatMap((h) => (h.keeps?.pack != null ? [h.keeps.pack] : []))))
  // Out, and with no pair of its own: not at home behind its fence, not out on a road (R343), and not the one that has the night to itself.
  const out = [...own.values()].filter((h) => h.range !== undefined || level.animals.some((a) => (a.pen as number) === h.home && a.state !== 'held' && a.away !== true && !(a.state === 'headline' && level.bigOne === undefined)))
  const middle = (home: number): Vec2 => { const on = level.animals.find((a) => (a.pen as number) === home)!.cells.map((c) => cellCentreWorld(c, m)); return { x: on.reduce((s, p) => s + p.x, 0) / on.length, z: on.reduce((s, p) => s + p.z, 0) / on.length } }
  for (const h of out) {
    const alone = !come.has(h.species)
    // One that will go alone takes the place of one that went alone, so that there are as many about as there were.
    // One that runs on a range (R425) has a pair of that range first.
    const off = h.range === undefined ? ((pen) => (p: LevelPack): number => distance(at(p), pen))(middle(h.home)) : (p: LevelPack): number => (p.cause.kind === 'ground' && p.cause.ground === h.range ? 0 : 1)
    const near = hunts.filter((p) => !lead.has(p.id)).sort((a, b) => (alone ? a.count - b.count : 0) || off(a) - off(b) || a.id - b.id)[0]
    if (near !== undefined) lead.set(near.id, h)
  }
  const pairs = filled(hunts.map((p): Place => { const h = lead.get(p.id); return { count: p.count, ...(kept.has(p.id) ? { shut: true as const } : {}), ...(penned.has(p.id) ? { kept: true as const } : {}), ...(h === undefined ? {} : { lead: { is: { area: h.area, home: h.home, name: h.name, ...(h.coat === undefined ? {} : { coat: h.coat }), ...(h.genes === undefined ? {} : { genes: h.genes }) }, species: h.species } }), ...(p.cause.kind === 'ground' ? { range: p.cause.ground } : {}) } }), come, his)
  const made = new Map(hunts.map((p, i): [PackId, LevelPack] => {
    const { species, who } = pairs[i]!, led = lead.get(p.id), first = who[0] ?? null
    const cause: Cause = led !== undefined ? (penOf(p.cause) === led.home ? p.cause : { kind: 'fence', pen: penId(led.home) }) : p.cause.kind === 'ground' && first?.area === area && first.home === p.cause.ground ? p.cause : penOf(p.cause) === null && p.cause.kind !== 'ground' ? p.cause : { kind: 'scatter' }
    return [p.id, { ...p, species, count: who.length, who, cause, ...(species === p.species ? {} : { strength: PACKS[species].strength }) }]
  }))
  const packs = level.packs.map((p) => made.get(p.id) ?? p)
  // R431: a pen or a stall that has nobody to keep it.
  const empty = new Set(packs.flatMap((p) => (p.count === 0 && penned.has(p.id) ? [p.id] : [])))
  if (empty.size === 0) return { ...level, packs }
  return {
    ...level, packs: packs.filter((p) => !empty.has(p.id)),
    rooms: level.rooms!.map((r) => ({ ...r, hatches: r.hatches.map((h): ZoneHatch => { if (h.keeps?.pack == null || !empty.has(h.keeps.pack)) return h; const { keeps: _k, holder: _h, ...bare } = h; return { ...bare, hold: 'kept' } }) })),
  }
}
