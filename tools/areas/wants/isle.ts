/** All that could be done on an island as it stands, each thing at its best place as the page's hand would set it down, and what it brings by the rules' own reading (wants.ts). */
import type { SpeciesId } from '../../../src/contract/park.ts'
import { HATCHERY, LAB, LOTS, OWN_DAY, PLANES, RESORT, TOWN, heartOf, kindOf, type HeartId } from '../../../src/core/data/areas.ts'
import { FB_BUILDING, FB_SPECIES, NOVELTY } from '../../../src/core/data/frontBack.ts'
import { isHunterKind } from '../../../src/core/data/island.ts'
import { SCENERY } from '../../../src/core/data/scenery.ts'
import { SEEN_BEFORE, useOf, type Use } from '../../../src/core/data/squares.ts'
import { resortPriceM, sentM, tryAct, type AreaAct, type Tried } from '../../../src/core/areas/acts.ts'
import { forSale } from '../../../src/core/areas/bred.ts'
import { skyClick } from '../../../src/core/areas/cliffPlayers.ts'
import { unrestIn } from '../../../src/core/areas/escapes.ts'
import { farOffers } from '../../../src/core/areas/farPlayers.ts'
import { isGrown, youngPriceM } from '../../../src/core/areas/hatchery.ts'
import { quieter, roundOn } from '../../../src/core/areas/whyFew.ts'
import { landFor } from '../../../src/core/areas/landPlayers.ts'
import { newPairsOf } from '../../../src/core/areas/newPairs.ts'
import { mayGo } from '../../../src/core/areas/orders.ts'
import { newResort, offerNow } from '../../../src/core/areas/hostOffer.ts'
import { herds, lettersMet } from '../../../src/core/areas/day.ts'
import { drawsOn, mayHaveDays, ownDayAhead, ownDayM, ownDayNamed, type OwnDayAsked } from '../../../src/core/areas/ownDay.ts'
import { partyClick } from '../../../src/core/areas/partyPlayers.ts'
import { seenSo } from '../../../src/core/areas/parties.ts'
import { bestOf, type InHand } from '../../../src/core/areas/places.ts'
import { atJeepGate, jeepGateCells } from '../../../src/core/areas/range.ts'
import { rideGates, rideOn } from '../../../src/core/areas/ride.ts'
import { readIsle, type IsleReading } from '../../../src/core/areas/reading.ts'
import { handServed } from '../../../src/core/areas/servedOn.ts'
import { LENT_M, groundOf, lent } from '../../../src/core/areas/site.ts'
import { areaOf, letterNow, nameOf, type Area, type Isle } from '../../../src/core/areas/state.ts'
import { wishNow } from '../../../src/core/areas/wishes.ts'
import { cellOf, sideOf, squareCells, xOf, yOf } from '../../../src/core/frontback/park.ts'
import { ridesOf } from '../../../src/core/frontback/rides.ts'
import { createRng, type Rng } from '../../../src/core/rng.ts'
import { goodCoaster } from '../../../src/core/running/coasterBuilders.ts'
import { goodLine } from '../../../src/core/running/lineBuilders.ts'
import { holdsOf } from '../../../src/core/running/unrest.ts'
import type { IsleRun } from '../../../src/core/areas/run.ts'
import { hasHad } from './content.ts'
import { pieceBy } from './pieceBy.ts'
import { leavesM, oneOfEach, verdict, type Found, type Kind, type Stand, type Thing } from './things.ts'
import type { Goal, Held, Read } from './zoo.ts'

const KINDS = Object.keys(FB_SPECIES) as SpeciesId[]
type Ok = Extract<Tried, { ok: true }>
const all = <T>(steps: Generator<void, T>): T => { for (;;) { const s = steps.next(); if (s.done) return s.value } }
const good = (all_: readonly Thing[], s: Stand): readonly Thing[] => all_.filter((t) => verdict(t, s) === 'yes')
/** Zones looked at for each kind of animal, the likeliest first, and places in each. */
const ZONES = 3, LOOKS = 8

export function readIsleWants(run: IsleRun): Read {
  const now = readIsle(run.isle), opened = withRooms({ ...run.isle, cashM: LENT_M }), { isle } = opened, r = readIsle(isle), out: Thing[] = [], letter = letterNow(run.isle)
  const stand: Stand = { cashM: run.isle.cashM, monthM: now.takesM - now.costsM, guests: now.guests, left: 24 }
  // What one more who finds a room leaves, for what is held back by rooms alone.
  const aGuestM = now.guests > 0 ? (now.takesM / now.guests) * 0.7 : 0.3
  const goal: Goal | null = letter && run.isle.letter.at === undefined ? { who: `letter ${letter.id}`, of: letter.ask, has: run.isle.guests, paysM: letter.paysM } : null
  const wishes = isle.areas.flatMap((a) => { const w = wishNow(isle, a.id); return w && !w.done && run.isle.asks[a.id] === undefined ? [{ id: a.id, w }] : [] })
  const { party } = isle
  /** What is asked and would be there then, and what it pays. */
  const met = (t: Ok): { readonly names: readonly string[]; readonly m: number } => {
    const names: string[] = []
    let m = 0
    if (goal && goal.has < goal.of && r.guests < goal.of && t.after.guests >= goal.of) { names.push(goal.who); m += goal.paysM }
    for (const { id, w } of wishes) { const is = wishNow(t.isle, id); if (is?.id === w.id && is.done) { names.push(`wish ${w.id}`); m += w.paysM } }
    if (party && party.kind === 'sees' && !seenSo(isle, party) && seenSo(t.isle, party)) { names.push('a letter of somebody'); m += party.paysM }
    return { names, m }
  }
  const put = (kind: Kind, says: string, t: Ok, found: Found, more: Partial<Thing> = {}): Thing => {
    // With the rooms or the seats all taken, whoever comes for it wants a part of a hotel, or of larger planes, which are paid with it.
    const { names, m } = met(t), needs = opened.needs && t.guests > 0.5 ? { needs: opened.needs } : {}, partM = opened.needs ? Math.max(0, t.guests) * opened.aGuestM : 0
    const thing: Thing = { kind, says, priceM: t.priceM + partM, guests: t.guests, wish: t.wanted, monthM: t.netM, ...needs, onceM: m, found: names.length ? 'named' : found, ...(names.length ? { meets: names.join(', ') } : {}), ...more }
    out.push(thing)
    return thing
  }
  const ok = (a: AreaAct | null, on = isle): Ok | null => { if (!a) return null; const t = tryAct(on, a); return t.ok ? t : null }
  const name = (id: HeartId): string => nameOf(areaOf(isle, id)!)
  /** For how many months a fence holds one, 24 at the most. */
  const months = (on: Isle, id: HeartId, pen: number): number => Math.min(24, holdsOf({ park: areaOf(on, id)!.site, unrest: unrestIn(on, id) }).find((h) => h.pen === pen)?.months ?? 24)
  const cells = (id: HeartId, corner: number, side: number): string[] => (squareCells(corner, side) ?? []).map((c) => `${id}:${c}`)
  const spot = (on: Isle, id: HeartId, hand: InHand, n = LOOKS): { readonly t: Ok; readonly corner: number } | null => { const p = all(bestOf(on, id, hand, n)); return p && { t: p.way.tried, corner: p.corner } }
  /** One that hunts behind a strong fence: wire takes from its zone's rating, and it brought fewer than nobody. */
  const penHand = (on: Isle, s: SpeciesId): InHand => handServed(on, { part: { pen: s, genes: forSale(on, s) }, ignore: -1, act: (at, corner, turn) => ({ do: 'site', area: at, action: { type: 'pen', species: s, corner, turn, fence: FB_SPECIES[s].tags.includes('hunter') ? 'electric' : 'wire' } }) })
  const penOn = (on: Isle, id: HeartId, s: SpeciesId, n = LOOKS): { readonly t: Ok; readonly corner: number } | null => { const p = all(bestOf(on, id, penHand(on, s), n)); return p && p.way.fed > 0 ? { t: p.way.tried, corner: p.corner } : null }

  // ---- animals, each kind in the zone where it draws most
  /** What a kind would draw in a zone by itself, to know where to look. */
  const draws = (a: IsleReading['areas'][number], i: number, s: SpeciesId): number => FB_SPECIES[s].crowd * NOVELTY[Math.min(a.site.pens.filter((p) => p.pen.species === s).length, NOVELTY.length - 1)]! * a.comfort * a.road * SEEN_BEFORE[Math.min(r.areas.slice(0, i).filter((b) => b.site.pens.some((p) => p.pen.species === s)).length, SEEN_BEFORE.length - 1)]!
  let ground = false
  const best: { readonly s: SpeciesId; readonly id: HeartId }[] = []
  for (const s of KINDS) {
    const zones = r.areas.map((a, i) => ({ id: a.area.id, d: draws(a, i, s) })).sort((a, b) => b.d - a.d).slice(0, ZONES)
    const found = zones.flatMap(({ id }) => { const p = penOn(isle, id, s); return p ? [{ id, ...p }] : [] }).sort((a, b) => b.t.wanted - a.t.wanted)[0]
    if (!found) continue
    ground = true
    best.push({ s, id: found.id })
    const shown = owns(isle, s), coat = forSale(isle, s)
    put(shown ? 'one more of a kind' : 'a new kind of animal', `${s} in ${name(found.id)}${Object.keys(coat).length ? ', in the dealer’s colours' : ''}`, found.t, 'tile', { sooner: 24 - months(found.t.isle, found.id, areaOf(found.t.isle, found.id)!.site.pens.at(-1)!.id), takes: cells(found.id, found.corner, sideOf(s)), ...(shown ? {} : { first: true as const }) })
  }
  for (const c of isle.crates.slice(0, 3)) {
    const found = isle.areas.slice(0, ZONES).flatMap((a) => { const p = spot(isle, a.id, handServed(isle, { part: { pen: c.species, genes: c.genes }, ignore: -1, who: c.who, act: (at, corner, turn) => ({ do: 'uncrate', area: at, crate: c.key, corner, turn }) })); return p ? [{ id: a.id, ...p }] : [] }).sort((a, b) => b.t.wanted - a.t.wanted)[0]
    if (found) put('an animal let out of its crate', `${c.name}, ${c.species}`, found.t, 'tile', { takes: cells(found.id, found.corner, 3) })
  }

  // ---- what stands
  for (const a of r.areas) {
    const { id } = a.area
    for (const p of a.site.pens) {
      const { pen } = p, round = roundOn(isle, id, pen.id)
      if (round && round.guests > 0) { const t = ok({ do: 'site', area: id, action: { type: 'round', id: pen.id } }); if (t) put('a walk round a pen', `${pen.name}, ${name(id)}`, t, 'card') }
      if (p.lack === 'bowl') { const t = ok({ do: 'site', area: id, action: { type: 'tunnel', id: pen.id } }); if (t) put('feeding', `a tunnel to ${pen.name}`, t, 'named') }
      if (pen.fence === 'wire') { const t = ok({ do: 'site', area: id, action: { type: 'fence', id: pen.id, fence: 'electric' } }); if (t) put('a fence', `${pen.name}, electric`, t, 'card', { sooner: months(isle, id, pen.id) - months(t.isle, id, pen.id) }) }
      if (!pen.tower) { const t = ok({ do: 'site', area: id, action: { type: 'tower', id: pen.id } }); if (t) put('a tower', `at ${pen.name}, ${name(id)}`, t, 'tile', { takes: [`tower${id}`] }) }
      if (!pen.look) out.push({ kind: 'a look of its own', says: pen.name, priceM: 0, guests: 0, monthM: 0, onceM: 0, looks: true, found: 'card' })
      { const t = ok({ do: 'site', area: id, action: { type: 'sell', id: pen.id } }); if (t) out.push({ kind: 'a sale', says: pen.name, priceM: 0, guests: t.guests, monthM: t.netM, onceM: -t.priceM, found: 'card' }) }
    }
    // For its guests any place does: how soon its men are where is another question, and a long one.
    if (a.comfort < 1 && a.rating < 4) { const p = spot(isle, id, { part: { building: true }, ignore: -1, act: (at, corner, turn) => ({ do: 'site', area: at, action: { type: 'building', kind: 'station', corner, turn } }) }, 4); if (p) put('guards', `a station in ${name(id)}`, p.t, 'named') }
  }

  // ---- rooms and seats
  const hotel: InHand = { part: { resort: true }, ignore: -1, act: (area, corner, turn) => ({ do: 'resort', area, corner, turn }) }
  if (opened.lets > 0.5) { const g = opened.lets, whole = goal !== null && goal.has < goal.of && now.guests + g >= goal.of - 0.5; out.push({ kind: opened.needs === 'rooms' ? 'a hotel' : 'larger planes', says: `for the ${Math.round(g)} who want to come and find none`, priceM: opened.priceM, guests: g, wish: 0, monthM: g * aGuestM - 0.9, onceM: whole ? goal!.paysM : 0, ...(whole ? { meets: goal!.who } : {}), found: 'named' }) }
  const hotels = r.areas.map((a) => ({ id: a.area.id, far: a.wanted * (1 / Math.max(0.1, a.road) - 1) })).sort((a, b) => b.far - a.far).slice(0, ZONES).flatMap(({ id }) => { const p = spot(isle, id, hotel, 12); return p ? [{ id, ...p }] : [] }).sort((a, b) => b.t.guests - a.t.guests || b.t.netM - a.t.netM)
  if (hotels[0] && !opened.needs) put('a hotel', `in ${name(hotels[0].id)}`, hotels[0].t, 'tile', { takes: cells(hotels[0].id, hotels[0].corner, RESORT.side) })
  if (now.heldBy === 'beds') for (const a of now.areas) for (const h of a.resorts) { const q = h.resort.given || h.beds <= h.rooms ? null : quieter(run.isle, a.area.id, h.resort.id, h.resort.corner), g = q ? Math.min(q.rooms, now.wanted - now.rooms) : 0; if (q) out.push({ kind: 'a hotel', says: 'moved to quieter ground', priceM: q.priceM, guests: g, monthM: g * aGuestM, onceM: 0, found: 'named' }) }
  if (opened.needs !== 'seats') { const t = ok({ do: 'planes' }); if (t) put('larger planes', `${PLANES.bigger[isle.planes]!.seats} seats`, t, 'tile') }

  // ---- what each kind of zone has of its own
  const rng = createRng(isle.seed).fork(`wants:${isle.day}`)
  for (const a of isle.areas) for (const t of ownThings(isle, a, rng.fork(a.id))) put(t.kind, `${t.says}, ${name(a.id)}`, t.t, 'tile', { ...t.more, ...(t.first ? { first: true as const } : {}) })

  // ---- rides
  const most = [...r.areas].sort((a, b) => b.wanted - a.wanted).filter((a) => a.area.site.pens.length >= 3).slice(0, 2)
  const rides: Thing[] = []
  for (const a of most) {
    const id = a.area.id, site = lent(a.area, isle.day)
    for (const [kind, act] of [['a gondola', goodLine(site, rng.fork(`line${id}`), 24, 1)], ['a coaster', goodCoaster(site, rng.fork(`coaster${id}`), 50, 20)]] as const) { const t = act && ok({ do: 'site', area: id, action: act as never }); if (t) rides.push({ kind, says: `in ${name(id)}`, priceM: t.priceM + (opened.needs ? Math.max(0, t.guests) * opened.aGuestM : 0), guests: t.guests, wish: t.wanted, monthM: t.netM, onceM: met(t).m, found: 'tile', ...(hasHad({ isle: run }, kind === 'a gondola' ? 'ride:line' : 'ride:coaster') ? {} : { first: true as const }) }) }
  }
  for (const kind of ['a gondola', 'a coaster'] as const) { const best = rides.filter((t) => t.kind === kind).sort((a, b) => (b.wish ?? 0) - (a.wish ?? 0))[0]; if (best) out.push(best) }
  if (isle.areas.length > 1) { const far = farOffers(isle, 3)[0]; if (far) put('a gondola', `from ${name(far.from)} to ${name(far.to)}`, far.tried, 'card', isle.far?.length ? {} : { first: true }) }
  for (const a of isle.areas) for (const x of ridesOf(a.site)) { const t = ok({ do: 'site', area: a.id, action: { type: 'sell', id: x.id } }); if (t) out.push({ kind: 'a sale', says: x.name, priceM: 0, guests: t.guests, monthM: t.netM, onceM: -t.priceM, found: 'card' }) }

  // ---- land: a new zone with the first things that belong in it
  for (const [use, squares] of [['zoo', 2], ['stables', 2], ['safari', 3], ['aviary', 3], ['hatchery', 3], ['resort', 1]] as readonly (readonly [Use, number])[]) {
    const land = landFor(isle, use, squares), bought = land && ok(land.act as AreaAct)
    if (!land || !bought) continue
    const whole = settle({ ...bought.isle, cashM: LENT_M }, use, rng.fork(use), penOn, goal && goal.has < goal.of && now.guests < goal.of ? { of: goal.of, paysM: goal.paysM } : null)
    const after = readIsle(whole.isle), t: Ok = { ...bought, isle: whole.isle, priceM: bought.priceM + whole.priceM, after, wanted: after.wanted - r.wanted, guests: after.guests - r.guests, rooms: after.rooms - r.rooms, netM: after.takesM - after.costsM - (r.takesM - r.costsM) }
    put('land', `${use}, ${squares} plots${whole.what.length ? `, with ${whole.what.join(', ')}` : ''}`, t, 'unsaid', { takes: [`land${use}`], ...(isle.areas.some((a) => useOf(kindOf(a.id)) === use) ? {} : { first: true as const }) })
  }

  // ---- breeding, the laboratory, orders
  if (!isle.areas.some((a) => a.brood)) { const p = isle.areas.slice(0, 2).flatMap((a) => { const q = spot(isle, a.id, { part: { nursery: true }, ignore: -1, act: (at, corner, turn) => ({ do: 'nursery', area: at, corner, turn }) }, 6); return q ? [q] : [] })[0]; if (p) put('breeding', 'a nursery', p.t, 'tile', { first: true }) }
  // A second of a kind by its mate draws three quarters of what the first does (HATCHERY.couple), where one is bought for it.
  for (const n of newPairsOf(isle).slice(0, 3)) { const a = r.areas.find((x) => x.area.id === n.area)!, buys = n.goes.some((g) => 'buys' in g), guests = buys ? (FB_SPECIES[n.species].crowd / 20) * NOVELTY[1] * HATCHERY.couple * a.comfort * a.road : 0; out.push({ kind: 'breeding', says: `two ${n.species} that lay, ${name(n.area)}`, priceM: n.priceM, guests: r.heldBy === 'wanted' ? guests : 0, wish: guests, monthM: r.heldBy === 'wanted' ? guests * aGuestM : 0, onceM: 0, found: 'card', takes: [`pair${n.species}`] }) }
  for (const a of r.areas) {
    const { brood } = a.area
    for (const c of brood?.clutches ?? []) if (!c.settled) out.push({ kind: 'breeding', says: `which of three ${c.species} eggs`, priceM: 0, guests: 0, monthM: 0, onceM: 0, looks: true, found: 'named', takes: [`clutch${c.key}`] })
    for (const y of brood?.young ?? []) if (isGrown(y)) out.push({ kind: 'breeding', says: `${y.name}, grown: a pen or a buyer`, priceM: 0, guests: 0, monthM: 0, onceM: youngPriceM(brood!, y.species, y.genes), found: 'named' })
    for (const c of brood?.clutches ?? []) if (c.days > 0) out.push({ kind: 'the laboratory', says: `a trait into a ${c.species} egg`, priceM: LAB.writeM, guests: 0.15 * (FB_SPECIES[c.species].crowd / 20) * a.road, monthM: 0.15 * (FB_SPECIES[c.species].crowd / 20) * a.road * aGuestM, onceM: 0, inMonths: HATCHERY.growDays + 1, found: 'card' })
  }
  for (const o of isle.bred.orders) {
    const his = mayGo(isle, o).map((g) => ({ m: sentM(o, g.who, g.share), who: g.who })).sort((x, y) => y.m - x.m)[0]
    if (his) { const t = his.who.at.kind === 'pen' ? ok({ do: 'send', order: o.key, from: his.who.at }) : null; out.push({ kind: 'an order', says: `${his.who.name} sent away`, priceM: 0, guests: t?.guests ?? 0, monthM: t?.netM ?? 0, onceM: his.m, found: 'named', meets: 'an order' }) }
    else out.push({ kind: 'an order', says: `to be bred: ${o.wants.map((w) => w.join(' ')).join(', ')}`, priceM: 0, guests: 0, monthM: 0, onceM: 0, looks: true, found: 'named' })
  }

  // ---- letters, a day of his own, the town
  if (party && !party.yes) { const a = partyClick(run.isle), t = a && ok(a); out.push({ kind: 'a letter', says: `${party.kind}${party.how ? ` ${party.how}` : ''}, pays ${party.paysM}`, priceM: Math.max(0, t?.priceM ?? 0), guests: 0, monthM: 0, onceM: a ? party.paysM : 0, ...(a ? { meets: 'a letter of somebody' } : { looks: true as const }), found: 'named', takes: ['party'] }) }
  if (mayHaveDays(isle) && !ownDayAhead(isle)) {
    // The smallest parade that meets the letter by the rules' own count of who is there, or one of three where none does.
    const a = [...isle.areas].sort((x, y) => y.site.pens.length - x.site.pens.length)[0]!, held = (n: number): { readonly n: number; readonly m: number; readonly more: number; readonly met: boolean } | null => {
      const walk = a.site.pens.slice(0, n).map((p) => ({ area: a.id, pen: p.id, float: true }))
      if (walk.length < n) return null
      const asked: OwnDayAsked = { name: 'The day', words: '', area: a.id, who: { area: a.id, pen: walk[0]!.pen }, walk, past: [], sky: [walk[0]!.pen], water: [], ride: null, ahead: 2 }
      const named = ownDayNamed(isle, asked), day = named.ownDays!.at(-1)!, more = drawsOn(day) * now.guests, then: Isle = { ...run.isle, guests: Math.round(now.guests + more), ownDays: [...(run.isle.ownDays ?? []), { ...day, on: run.isle.day, hung: run.isle.day - 2 }] }
      return { n, m: ownDayM(isle, asked), more, met: lettersMet(then, run.tick).happened.length > 0 && lettersMet(run.isle, run.tick).happened.length === 0 }
    }
    const all = Array.from({ length: OWN_DAY.walkers - 1 }, (_, i) => held(i + 2)).filter((x) => x !== null), day = all.find((x) => x.met) ?? all[1] ?? all[0]
    if (day) out.push({ kind: 'a great day', says: `a parade of ${day.n}, +${Math.round(day.more)} that month`, priceM: day.m, guests: 0, monthM: 0, onceM: day.more * aGuestM + (day.met ? letter!.paysM : 0), ...(day.met ? { meets: goal?.who ?? 'the letter' } : {}), inMonths: 3, found: 'tile', takes: ['evening'], ...(isle.ownDays?.length ? {} : { first: true as const }) })
  }
  if (!isle.town) out.push({ kind: 'the town', says: 'all of it', priceM: TOWN.priceM, guests: 0, monthM: r.leaseM, onceM: 0, found: 'tile' })
  const rails = r.areas.flatMap((a) => a.pens.map((p) => ({ area: a.area, pen: p.pen, guests: p.guests * a.comfort * a.road }))).sort((x, y) => y.guests - x.guests).slice(0, 5)
  const fine = (['fountain', 'arch', 'topiary', 'statue'] as const).flatMap((kind) => { const best = rails.flatMap(({ area, pen }) => { const a = pieceBy(lent(area, isle.day), area.site.pens.find((x) => x.id === pen)!, kind), t = a && ok({ do: 'site', area: area.id, action: a }); return t && t.wanted >= 0.1 ? [{ t, area }] : [] }).sort((x, y) => y.t.wanted - x.t.wanted)[0]; return best ? [{ kind, ...best }] : [] })
  for (const f of fine) put('the garden', `a ${f.kind}, ${name(f.area.id)}`, f.t, 'tile')
  for (const kind of Object.keys(SCENERY) as (keyof typeof SCENERY)[]) if (SCENERY[kind].place !== 'pen' && !fine.some((f) => f.kind === kind)) out.push({ kind: 'the garden', says: kind, priceM: SCENERY[kind].priceM, guests: 0, monthM: 0, onceM: 0, looks: true, found: 'tile' })

  const roads = r.areas.reduce((n, a) => n + a.wanted * (1 / Math.max(0.1, a.road) - 1), 0), calm = r.areas.reduce((n, a) => n + a.wanted * (1 / a.comfort - 1), 0), seen = r.areas.reduce((n, a) => n + a.pens.reduce((m, p) => m + p.guests * a.comfort * a.road * (1 / SEEN_BEFORE[Math.min(p.seenIn, SEEN_BEFORE.length - 1)]! - 1), 0), 0)
  const holds: Held[] = [
    ...(now.heldBy === 'beds' ? [{ what: 'rooms', guests: Math.min(now.wanted, now.seats) - now.rooms, forM: resortPriceM(run.isle) }] : []), ...(now.heldBy === 'seats' ? [{ what: 'seats', guests: Math.min(now.wanted, now.rooms) - now.seats, forM: PLANES.bigger[run.isle.planes]?.priceM ?? null }] : []),
    { what: 'the road from the hotels', guests: roads, forM: resortPriceM(isle) }, { what: 'shown in another zone', guests: seen, forM: null }, { what: 'too little or too much guarded', guests: calm, forM: calm > 0.5 ? FB_BUILDING.station.priceM : null }, ...(ground ? [] : [{ what: 'no ground', guests: 0, forM: 22.5 }]),
  ].filter((h) => h.guests >= 1 || h.what === 'no ground').sort((a, b) => b.guests - a.guests)
  // As in the zoo: the animals one after another, each where it then draws most, and of the land one zone.
  let full = isle, both = 0, bothM = 0
  const others = oneOfEach(good(out, stand), stand).filter((t) => t.kind !== 'one more of a kind' && t.kind !== 'a new kind of animal'), lands = others.filter((t) => t.kind === 'land').sort((a, b) => leavesM(b, stand) - leavesM(a, stand)).slice(1)
  for (const s of best) {
    const p = penOn(full, s.id, s.s)
    if (p && verdict({ kind: 'one more of a kind', says: s.s, priceM: p.t.priceM + Math.max(0, p.t.guests) * opened.aGuestM, guests: p.t.guests, monthM: p.t.netM, onceM: 0, found: 'tile' }, stand) === 'yes') { full = { ...p.t.isle, cashM: LENT_M }; both++; bothM += p.t.priceM + Math.max(0, p.t.guests) * opened.aGuestM }
  }
  // The town is an aim of its own, for $604M, and would hide what all the rest comes to.
  const rest = others.filter((t) => !lands.includes(t) && t.kind !== 'the town'), together = { n: both + rest.length, priceM: bothM + rest.reduce((n, t) => n + t.priceM, 0) }
  return { stand, together, things: out.filter((t) => t.priceM < LENT_M / 2), holds, goal: goal ?? (wishes[0] ? { who: `wish ${wishes[0].w.id}`, of: wishes[0].w.need ?? 1, has: wishes[0].w.have ?? 0, paysM: wishes[0].w.paysM } : null) }
}

/** A herd by what is left of it after three months: four that hunt among four triceratops promise five guests more, and have all starved by then. */
function lives(was: Isle, t: Ok): Ok {
  const later = (i: Isle): Isle => { let now = i; for (let k = 0; k < 3; k++) now = { ...herds(now).isle, day: now.day + 1 }; return now }, before = readIsle(later(was)), after = readIsle(later(t.isle))
  return { ...t, wanted: after.wanted - before.wanted, guests: after.guests - before.guests, netM: after.takesM - after.costsM - (before.takesM - before.costsM) }
}
/** Two acts as one, by what they come to together. */
const joined = (was: Isle, a: Ok, b: Ok): Ok => { const before = readIsle(was), after = readIsle(b.isle); return { ...b, priceM: a.priceM + b.priceM, before, after, wanted: after.wanted - before.wanted, guests: after.guests - before.guests, rooms: after.rooms - before.rooms, netM: after.takesM - after.costsM - (before.takesM - before.costsM) } }
/**
 * The island with rooms and seats enough for a while, where these hold the guests back: whatever is asked of it then is what it would bring if they followed, for nobody builds for guests who find no bed. What a hotel
 * and planes cost for each guest goes on its price.
 */
function withRooms(isle: Isle): { readonly isle: Isle; readonly needs?: 'rooms' | 'seats'; /** What lets those in who want to come now and find no bed or no seat, and how many that is. */ readonly priceM: number; readonly lets: number; readonly aGuestM: number } {
  const r = readIsle(isle), needs = r.heldBy === 'beds' ? 'rooms' as const : r.heldBy === 'seats' ? 'seats' as const : undefined
  // Nearly full is full, for whatever is asked next.
  if (!needs && r.rooms - r.wanted > 20 && r.seats - r.wanted > 20) return { isle, priceM: 0, lets: 0, aGuestM: 0 }
  let now = isle, priceM = 0, lets = 0
  const beds = { m: 0, n: 0 }, seats = { m: 0, n: 0 }
  for (let i = 0; i < 4; i++) {
    const q = readIsle(now), act: AreaAct | null = q.seats - r.wanted <= 20 && PLANES.bigger[now.planes] ? { do: 'planes' } : null
    if (q.rooms - r.wanted > 20 && q.seats - r.wanted > 20) break
    const short = q.guests < r.wanted - 0.5, was = now
    let m = 0
    if (act) { const t = tryAct(now, act); if (t.ok) { m += t.priceM; seats.m += t.priceM; seats.n += t.after.seats - q.seats; now = { ...t.isle, cashM: LENT_M } } }
    if (q.rooms - r.wanted <= 20) { const o = offerNow(now), t = o && tryAct(now, newResort().act(o.area, o.place.corner, o.place.turn)) || hotelAnywhere(now); if (!t?.ok) break; m += t.priceM; beds.m += t.priceM; beds.n += Math.max(10, t.rooms); now = { ...t.isle, cashM: LENT_M } }
    if (now === was) break
    if (short) { priceM += m; lets = readIsle(now).guests - r.guests }
  }
  return { isle: now, priceM, lets, aGuestM: (beds.n ? beds.m / beds.n : 0) + (seats.n ? seats.m / seats.n : 0), ...(needs ? { needs } : { needs: 'rooms' as const }) }
}
const hotelAnywhere = (isle: Isle): Ok | null => isle.areas.flatMap((a) => { const p = all(bestOf(isle, a.id, newResort(), 12)); return p ? [p.way.tried] : [] }).sort((a, b) => b.rooms - a.rooms)[0] ?? null

/** One of the kind is his, in a pen, in a field or in its crate. */
const owns = (isle: Isle, s: SpeciesId): boolean => isle.crates.some((c) => c.species === s) || isle.areas.some((a) => a.site.pens.some((p) => p.species === s) || a.ranges.some((x) => x.prey?.kind === s || x.pack?.kind === s))
interface Own { readonly kind: Kind; readonly says: string; readonly t: Ok; /** Nothing of the sort runs, flies or is laid in any of his zones yet. */ readonly first?: boolean; readonly more?: Partial<Thing> }
/** A trail, a field or a herd, a mast or a flyer: what only this kind of zone takes, the best of each. */
function ownThings(isle: Isle, area: Area, rng: Rng): readonly Own[] {
  const out: Own[] = [], go = (a: AreaAct): Ok | null => { const t = tryAct(isle, a); return t.ok ? t : null }, top = (rows: readonly (Ok | null)[], by: (t: Ok) => number): Ok | null => rows.reduce<Ok | null>((a, b) => (b && (!a || by(b) > by(a)) ? b : a), null)
  const gates = rideGates(area)
  if (gates) {
    const t = top(Array.from({ length: 30 }, () => loopOf(area, rng, gates)).flatMap((line) => (line ? [go({ do: 'ride', area: area.id, line })] : [])), (x) => x.wanted)
    if (t && (t.wanted > 0 || !area.ride)) out.push({ kind: 'a riding trail', says: area.ride ? 'another way' : 'the first', t, first: !isle.areas.some((a) => a.ride) })
  }
  if (heartOf(area).jeepGate) {
    // What hunts is sold within the month where more are let loose than he keeps there: the keep goes up with them.
    for (const g of area.ranges) for (const l of LOTS) {
      const t = go({ do: 'lot', area: area.id, range: g.id, kind: l.kind }), pack = t ? areaOf(t.isle, area.id)!.ranges.find((x) => x.id === g.id)!.pack : null, k = t && pack && isHunterKind(l.kind) ? tryAct(t.isle, { do: 'keep', area: area.id, range: g.id, n: Math.max(g.keep ?? 0, pack.n) }) : null
      const whole = t && lives(isle, k?.ok ? joined(isle, t, k) : t)
      if (whole) out.push({ kind: 'a herd', says: `${l.heads} ${l.kind}`, t: whole, first: !owns(isle, l.kind) })
    }
    for (const g of area.ranges) if (g.hunted) { const t = go({ do: 'hunt', area: area.id, range: g.id, on: false }); if (t) out.push({ kind: 'a herd', says: 'no more hunting', t, more: { takes: [`hunt${area.id}`] } }) }
    if (!area.ranges.length) { const t = top(Array.from({ length: 24 }, () => go(field(area, rng))), (x) => x.after.areas.find((y) => y.area.id === area.id)!.ranges.at(-1)!.land.feeds - x.priceM); if (t) out.push({ kind: 'a herd', says: 'a field', t }) }
    for (const g of area.ranges) if (g.pack && !g.hunted && atJeepGate(area, groundOf(area, g.id)!)) { const t = go({ do: 'hunt', area: area.id, range: g.id, on: true }); if (t) out.push({ kind: 'a herd', says: 'hunting', t, more: { takes: [`hunt${area.id}`] } }) }
  }
  if (area.sky) { const a = skyClick({ ...isle }, area, rng, 'even', 12), t = a && go(a); if (t) out.push({ kind: 'the net', says: a!.do, t, first: a!.do === 'lookout' && !area.sky.lookouts.length }) }
  return out
}
function loopOf(area: Area, rng: Rng, g: NonNullable<ReturnType<typeof rideGates>>): number[] | null {
  let line: number[] | null = [g.out]
  for (let k = 1 + rng.int(3); k >= 0 && line; k--) { const more = rideOn(area, line, cellOf(2 + rng.int(27), 10 + rng.int(9))); if (more) line = [...line, ...more] }
  const home = line && rideOn(area, line, g.home)
  return line && home ? [...line, ...home] : null
}
function field(area: Area, rng: Rng): AreaAct {
  const gate = jeepGateCells(area)[0]!, w = 7 + rng.int(9), h = 5 + rng.int(8), x = Math.max(0, xOf(gate) - rng.int(w)), y = yOf(gate)
  return { do: 'range', area: area.id, range: null, from: cellOf(x, y), to: cellOf(Math.min(29, x + w), Math.min(19, y + h)) }
}
/** The first things that belong in a zone that has just been bought: two animals, a trail, a field with its herd, a flyer; what they cost and the island then. */
function settle(isle: Isle, use: Use, rng: Rng, penOn: (on: Isle, id: HeartId, s: SpeciesId, n?: number) => { readonly t: Ok } | null, goal: { readonly of: number; readonly paysM: number } | null): { readonly isle: Isle; readonly priceM: number; readonly what: readonly string[] } {
  const id = isle.areas.at(-1)!.id, what: string[] = []
  let now = isle, priceM = 0
  const does = (t: Ok | null | undefined, says: string): boolean => { if (!t) return false; now = { ...t.isle, cashM: LENT_M }; priceM += t.priceM; what.push(says); return true }
  const animal = (): void => {
    const here = new Set(areaOf(now, id)!.site.pens.map((p) => p.species)), best = KINDS.filter((s) => !here.has(s)).flatMap((s) => { const p = penOn(now, id, s, 4); return p ? [{ s, t: p.t }] : [] }).sort((a, b) => b.t.wanted / (b.t.priceM + 4) - a.t.wanted / (a.t.priceM + 4))[0]
    if (best && best.t.wanted > 0) does(best.t, best.s)
  }
  if (use === 'zoo' || use === 'hatchery' || use === 'stables') { animal(); animal() }
  // The net is a ladder of small steps of which the first few bring hardly anybody: as far up it as pays best, the letter that it meets with it.
  if (use === 'aviary') {
    const from = readIsle(isle), steps: { isle: Isle; priceM: number; what: string[]; worth: number }[] = []
    for (let i = 0; i < 15; i++) {
      const a = skyClick(now, areaOf(now, id)!, rng.fork(`${i}`), 'even', 12), t = a && tryAct(now, a)
      if (!t?.ok) break
      does(t, a!.do)
      const r = readIsle(now)
      steps.push({ isle: now, priceM, what: [`a net and ${areaOf(now, id)!.sky!.flyers.length} that fly`], worth: 24 * (r.takesM - r.costsM - from.takesM + from.costsM) - priceM + (goal && r.guests >= goal.of ? goal.paysM + 50 : 0) })
    }
    const top = steps.sort((a, b) => b.worth - a.worth)[0]
    return top ?? { isle: now, priceM, what }
  }
  if (use === 'stables' || use === 'safari') for (let i = 0; i < (use === 'stables' ? 1 : 2); i++) { const own = [...ownThings(now, areaOf(now, id)!, rng.fork(`${i}`))].sort((a, b) => b.t.wanted - a.t.wanted)[0]; does(own?.t, own?.says ?? '') }
  return { isle: now, priceM, what }
}
