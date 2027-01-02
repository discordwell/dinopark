/**
 * How the scripted players breed (notes/design/11 section 4): one toward an animal he has drawn, one who takes whatever comes,
 * and one not at all. Read by players.ts, which has them build and spend; here is what they do with a nursery, the eggs on
 * its lamp, a grown one, the board and the laboratory. They see what the screen shows and no more.
 */
import { HATCHERY, LAB, NURSERY } from '../data/areas.ts'
import type { Asked } from '../data/breeding.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { DRAWN, copiesOf, givesOf, lacksOf, ofItsKind, type Genes, type Pair, type Trait } from '../data/genes.ts'
import { TURNS, cellOf, type FbPen } from '../frontback/park.ts'
import type { Rng } from '../rng.ts'
import { sentM, tryAct, type AreaAct } from './acts.ts'
import { breedToName, forSale, ownedOf, type Owned } from './bred.ts'
import { nextStep } from './goal.ts'
import { mayPair, nurseKeeps } from './hatchery.ts'
import { hasJar, hasLab, mayNudge, writeM } from './laboratory.ts'
import { calls } from './looksFor.ts'
import { mayGo } from './orders.ts'
import { readIsle } from './reading.ts'
import type { Area, Isle } from './state.ts'

/** Toward an animal of his own; whatever comes; never. */
export type Breeds = 'goal' | 'random' | 'none'

const own = (isle: Isle): readonly Owned[] => ownedOf(isle, HATCHERY.growDays)
const nurseryAreas = (isle: Isle): readonly Area[] => isle.areas.filter((a) => a.brood)

/** An animal of a kind he has two of, with two things anybody would see: what a person draws on the page. */
function draws(isle: Isle, rng: Rng): AreaAct | null {
  const pairs = readIsle(isle).areas.flatMap((a) => a.brood?.pairs.filter((p) => p.lays) ?? [])
  if (!pairs.length) return null
  const species = pairs[rng.int(pairs.length)]!.species, left: Trait[] = DRAWN.filter((t) => t !== 'coat'), out: { [t in Trait]?: Pair } = {}
  for (let n = 2; n > 0; n--) { const t = left.splice(rng.int(left.length), 1)[0]!, of = ofItsKind(species, t), c = of[rng.int(of.length)]!; out[t] = [c, c] }
  return { do: 'want', want: { species, name: 'Dream', genes: out as Genes } }
}

/** A nursery where two of a kind already stand in sight of each other, or a second of one is worth buying. */
function builds(isle: Isle, rng: Rng, tries: number): AreaAct | null {
  if (nurseryAreas(isle).length || isle.cashM < NURSERY.priceM + 4) return null
  let top: { act: AreaAct; worth: number } | null = null
  for (const a of isle.areas) {
    if (!a.site.pens.some((p, i) => a.site.pens.slice(i + 1).some((q) => q.species === p.species && mayPair(a, p, q)))) continue
    for (let i = 0; i < tries; i++) {
      const act: AreaAct = { do: 'nursery', area: a.id, corner: cellOf(rng.int(27), rng.int(17)), turn: TURNS[rng.int(4)]! }, t = tryAct(isle, act)
      if (!t.ok) continue
      const worth = t.after.areas.find((x) => x.area.id === a.id)!.brood!.pairs.filter((p) => p.lays).length * 4 + t.wanted - t.priceM * 0.3
      if (worth > 0 && (!top || worth > top.worth)) top = { act, worth }
    }
  }
  return top?.act ?? null
}

/** The best place for an animal, from a crate or bought, that has it fed and in sight of its own kind. */
function beside(isle: Isle, rng: Rng, tries: number, areas: readonly Area[], make: (area: Area, corner: number, turn: (typeof TURNS)[number]) => AreaAct, alone: boolean): AreaAct | null {
  let top: { act: AreaAct; worth: number } | null = null
  for (const a of areas) for (let i = 0; i < tries * 2; i++) {
    const act = make(a, cellOf(rng.int(28), rng.int(18)), TURNS[rng.int(4)]!), t = tryAct(isle, act)
    if (!t.ok) continue
    const after = t.isle.areas.find((x) => x.id === a.id)!, mine = after.site.pens.at(-1)!, read = t.after.areas.find((x) => x.area.id === a.id)!
    const mates = after.site.pens.filter((p) => p.id !== mine.id && p.species === mine.species && mayPair(after, p, mine)).length
    if (!read.site.pens.find((p) => p.pen.id === mine.id)!.kept || (!alone && !mates)) continue
    // Where it would lay, and where nobody who lays now would stop.
    const lays = read.brood?.pairs.filter((p) => p.lays).length ?? 0, mine_ = read.brood?.pairs.some((p) => p.lays && p.pens.includes(mine.id)) ?? false
    const worth = mates * 3 + lays * 4 + (mine_ ? 4 : 0) + t.wanted * 0.3 - t.priceM * 0.4
    if (!top || worth > top.worth) top = { act, worth }
  }
  return top?.act ?? null
}
/** Before there is a nursery: two of a kind stood in sight of each other, those he brought before one he buys. */
function starts(isle: Isle, rng: Rng, tries: number): AreaAct | null {
  if (nurseryAreas(isle).length) return null
  const nest = builds(isle, rng, tries)
  if (nest || isle.areas.some((a) => a.site.pens.some((p, i) => a.site.pens.slice(i + 1).some((q) => q.species === p.species && mayPair(a, p, q))))) return nest
  const out = (key: number) => (a: Area, corner: number, turn: (typeof TURNS)[number]): AreaAct => ({ do: 'uncrate', area: a.id, crate: key, corner, turn })
  const stands = new Set(isle.areas.flatMap((a) => a.site.pens.map((p) => p.species)))
  const mate = isle.crates.find((c) => stands.has(c.species))
  if (mate) { const act = beside(isle, rng, tries, isle.areas.filter((a) => a.site.pens.some((p) => p.species === mate.species)), out(mate.key), false); if (act) return act }
  const two = isle.crates.find((c, i) => isle.crates.slice(i + 1).some((d) => d.species === c.species))
  if (two && !mate) return beside(isle, rng, tries, isle.areas, out(two.key), true)
  const lone = [...stands].sort((x, y) => FB_SPECIES[x].priceM - FB_SPECIES[y].priceM)[0]
  return lone && isle.cashM > FB_SPECIES[lone].priceM * 1.4 + NURSERY.priceM + 8 ? beside(isle, rng, tries, isle.areas.filter((a) => a.site.pens.some((p) => p.species === lone)), (a, corner, turn) => ({ do: 'site', area: a.id, action: { type: 'pen', species: lone, corner, turn, fence: 'wire' } }), false) : null
}

/** How far one is from it: the copies it lacks, and more for each thing it has none of. */
const nears = (want: Genes, g: Genes): number => lacksOf(want, g) + 1.5 * (Object.keys(want) as Trait[]).filter((t) => copiesOf(want, t).some((c) => c !== null && !copiesOf(g, t).includes(c))).length
/** A grown one: into a pen in sight of a mate where it brings the wanted one nearer, to whoever asks for one like it, or sold. */
function grown(isle: Isle, how: Breeds, rng: Rng, tries: number): AreaAct | null {
  const { want } = isle.bred
  for (const a of nurseryAreas(isle)) for (const y of a.brood!.young) {
    if (y.days < HATCHERY.growDays) continue
    if (how === 'goal' && want?.species === y.species) {
      // Nearer than one that lays here: it takes that one's place beside its mate.
      const pens = a.site.pens.filter((p) => p.species === y.species).sort((p, q) => lacksOf(want.genes, q.genes ?? {}) - lacksOf(want.genes, p.genes ?? {})), worst = pens[0]
      if (worst && nears(want.genes, y.genes) < nears(want.genes, worst.genes ?? {})) {
        const act: AreaAct = { do: 'swap', area: a.id, pen: worst.id, from: { kind: 'young', area: a.id, key: y.key, grown: true } }
        if (tryAct(isle, act).ok) return act
      }
      if (pens.length < 2) return { do: 'young', area: a.id, key: y.key, to: 'crate' }
    }
    const order = isle.bred.orders.map((o) => ({ o, go: mayGo(isle, o).find((g) => g.who.who === y.who) })).filter((x) => x.go).sort((x, z) => sentM(z.o, z.go!.who, z.go!.share) - sentM(x.o, x.go!.who, x.go!.share))[0]
    if (order) return { do: 'send', order: order.o.key, from: order.go!.who.at }
    return { do: 'young', area: a.id, key: y.key, to: how === 'random' && rng.int(3) === 0 && a.site.pens.filter((p) => p.species === y.species).length < 3 ? 'crate' : 'sell' }
  }
  // One whose place was taken goes to whoever asks for one like it, or is sold.
  const old = how === 'goal' && want ? isle.crates.find((c) => c.species === want.species && c.who !== undefined && isle.bred.kin.some((k) => k.of?.includes(c.who!))) : undefined
  if (old) { const o = isle.bred.orders.find((x) => mayGo(isle, x).some((g) => g.who.who === old.who)); return o ? { do: 'send', order: o.key, from: { kind: 'crate', key: old.key } } : { do: 'sellCrate', crate: old.key } }
  // One bred here in its crate stands beside its kind.
  const crate = isle.crates.find((c) => c.raised || (how === 'goal' && c.species === want?.species))
  if (!crate) return null
  const make = (a: Area, corner: number, turn: (typeof TURNS)[number]): AreaAct => ({ do: 'uncrate', area: a.id, crate: crate.key, corner, turn })
  return beside(isle, rng, tries, nurseryAreas(isle), make, false) ?? beside(isle, rng, tries, isle.areas, make, true)
}

/** The two that carry him nearest put together, and one too many of the kind sent off or sold. */
function pairs(isle: Isle, rng: Rng, tries: number): AreaAct | null {
  /** One taken up to stand elsewhere, where there is a place for it beside its own kind that lays. */
  const again = (area: Area, pen: number): AreaAct | null => {
    const act: AreaAct = { do: 'crate', area: area.id, pen }, out = tryAct(isle, act)
    // He looks at it now and then, not at every click.
    if (!out.ok || isle.crates.length || rng.int(6) !== 0) return null
    const to = beside(out.isle, rng, tries, nurseryAreas(out.isle), (a, corner, turn) => ({ do: 'uncrate', area: a.id, crate: isle.nextCrate, corner, turn }), false), then = to && tryAct(out.isle, to)
    const lays = (i: Isle): number => readIsle(i).areas.reduce((n, a) => n + (a.brood?.pairs.filter((p) => p.lays && p.species === isle.bred.want!.species).length ?? 0), 0)
    return then?.ok && lays(then.isle) > lays(isle) ? act : null
  }
  const { want } = isle.bred
  if (!want) return null
  const step = nextStep(isle, want)
  if (step.kind === 'missing' && step.what.from === 'sale') return null
  // Of two in different areas the one that has no nursery by it, or else the second, goes by road to the other.
  if (step.kind === 'pair' && step.a.at.kind === 'pen' && step.b.at.kind === 'pen' && step.a.at.area !== step.b.at.area) {
    const goes = nurseryAreas(isle).some((a) => a.id === (step.a.at as { area: string }).area) ? step.b.at : step.a.at, act = again(isle.areas.find((a) => a.id === goes.area)!, goes.pen)
    if (act) return act
  }
  for (const a of nurseryAreas(isle)) {
    const pens = a.site.pens.filter((p) => p.species === want.species)
    if (step.kind === 'pair' && step.a.at.kind === 'pen' && step.b.at.kind === 'pen' && step.a.at.area === a.id && step.b.at.area === a.id) {
      // Two who cannot see each other, or whom a hunter sees: one of them is stood elsewhere.
      const both = [step.a.at.pen, step.b.at.pen], brood = readIsle(isle).areas.find((x) => x.area.id === a.id)!.brood!
      const [x, y] = both.map((id) => pens.find((q) => q.id === id)) as [FbPen | undefined, FbPen | undefined]
      if (x && y && (!mayPair(a, x, y) || brood.parents.some((q) => both.includes(q.pen) && q.hunter !== null))) { const act = again(a, brood.parents.find((q) => both.includes(q.pen) && q.hunter !== null)?.pen ?? y.id); if (act) return act }
      const p = pens.find((q) => q.who === step.a.who), q = pens.find((x) => x.who === step.b.who), read = readIsle(isle).areas.find((x) => x.area.id === a.id)!.brood!
      if (p && q && mayPair(a, p, q) && !read.pairs.some((x) => x.pens.includes(p.id) && x.pens.includes(q.id))) return { do: 'pair', area: a.id, a: p.id, b: q.id }
    }
    if (pens.length >= 4) {
      const worst = [...pens].sort((x, y) => lacksOf(want.genes, y.genes ?? {}) - lacksOf(want.genes, x.genes ?? {}) || x.id - y.id)[0]!, at = own(isle).find((o) => o.who === worst.who)!
      const o = isle.bred.orders.find((x) => mayGo(isle, x).some((g) => g.who === at))
      return o ? { do: 'send', order: o.key, from: at.at } : { do: 'site', area: a.id, action: { type: 'sell', id: worst.id } }
    }
  }
  return null
}

/** What is wanted and nobody has, bought where it is for sale; written into the best egg; the pair nudged. */
function helps(isle: Isle, rng: Rng, tries: number, ownM: number): AreaAct | null {
  const { want } = isle.bred
  if (!want) return null
  for (const a of nurseryAreas(isle)) {
    const pens = a.site.pens.filter((p) => p.species === want.species)
    const step = nextStep(isle, want)
    if ((step.kind === 'two' || (step.kind === 'missing' && step.what.from === 'sale')) && pens.length < 5 && isle.cashM > FB_SPECIES[want.species].priceM * 2 + 6 && lacksOf(want.genes, forSale(isle, want.species)) > 0) {
      const act = beside(isle, rng, tries, [a], (x, corner, turn) => ({ do: 'site', area: x.id, action: { type: 'pen', species: want.species, corner, turn, fence: 'wire' } }), pens.length === 0)
      if (act) return act
    }
    const gap = step.kind === 'missing' ? step.what : step.kind === 'pair' ? step.besides : null
    if (gap?.from === 'kind' && !isle.bred.asked && ownM > 8) return { do: 'ask', species: want.species, what: [gap.trait, gap.copy] }
    if (!hasLab(isle)) continue
    for (const c of a.brood!.clutches) {
      if (c.species !== want.species || c.settled || ownM < LAB.borrowM + 8) continue
      const i = nurseKeeps(c, want)[0]!, e = c.eggs[i]!
      if (e.wrote) continue
      const what = (Object.keys(want.genes) as Trait[]).flatMap((t) => copiesOf(want.genes, t).flatMap((copy): Asked[] => (copy !== null && copiesOf(e.genes, t).filter((x) => x === copy).length < copiesOf(want.genes, t).filter((x) => x === copy).length && hasJar(isle.bred, [t, copy]) ? [[t, copy]] : [])))[0]
      if (what && writeM(c.species, what) < ownM) return { do: 'write', area: a.id, clutch: c.key, egg: i, what }
    }
    const read = readIsle(isle).areas.find((x) => x.area.id === a.id)!.brood!, p = read.pairs.find((x) => x.species === want.species && x.lays)
    if (p && ownM > LAB.nudgeM + 8 && !a.brood!.courting.find((c) => c.a === p.pens[0] && c.b === p.pens[1])?.nudge) {
      const [x, y] = p.pens.map((id) => givesOf(a.site.pens.find((q) => q.id === id)!)) as [Genes, Genes]
      const may = mayNudge(x, y, Object.keys(want.genes) as Trait[]).find(([t, c]) => copiesOf(want.genes, t).includes(c))
      if (may) return { do: 'nudge', area: a.id, a: p.pens[0], b: p.pens[1], what: may }
    }
  }
  return null
}

/**
 * The next click of one who breeds, before he sees to anything else; null: nothing to do with it now. `isle` with what the
 * bank would lend in his hand, `ownM` what is his: he borrows for a nursery and a mate, not for the laboratory.
 */
export function breederClick(isle: Isle, how: Breeds, rng: Rng, tries: number, ownM: number): AreaAct | null {
  if (how === 'none') return null
  const first = starts(isle, rng, tries)
  if (first) return first
  // Once he has told the nurse what he looks for he goes to the lamp when she calls, and not else (R393).
  for (const a of nurseryAreas(isle)) for (const c of a.brood!.clutches) if (!c.settled && c.days > 0 && calls(isle, c)) {
    const left = c.eggs.map((_, i) => i).filter((i) => !c.kept.includes(i))
    // One toward a goal writes in the egg before he keeps it.
    const write = how === 'goal' && c.days < 0.5 ? helps(isle, rng, tries, ownM) : null
    if (write?.do === 'write') return write
    return { do: 'egg', area: a.id, clutch: c.key, egg: how === 'goal' ? nurseKeeps(c, isle.bred.want).find((i) => left.includes(i))! : left[rng.int(left.length)]! }
  }
  if (how === 'goal' && !isle.bred.want && isle.bred.clutches > 0) { const act = draws(isle, rng); if (act) return act }
  // A family that shares enough is given its name the day it does.
  const family = how === 'goal' ? breedToName(isle, HATCHERY.growDays) : null
  if (family) return { do: 'breed', species: family.species, shows: family.shows, name: `Dream${isle.bred.breeds.length + 1}` }
  return grown(isle, how, rng, tries) ?? (how === 'goal' ? pairs(isle, rng, tries) ?? helps(isle, rng, tries, ownM) : null)
}
