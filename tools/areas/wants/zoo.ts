/** All that could be done in a zoo as it stands, each thing at its best place as the page's hand would set it down, and what it brings by the rules' own reading (wants.ts). */
import type { SpeciesId } from '../../../src/contract/park.ts'
import { LINE } from '../../../src/core/data/gondola.ts'
import { FB_FENCE, FB_SPECIES, ROUNDS } from '../../../src/core/data/frontBack.ts'
import { RUN_CLOSING, RUN_EVENING, RUN_MONEY, RUN_OFFERS, RUN_ROUNDS } from '../../../src/core/data/running.ts'
import { FURNITURE, SCENERY } from '../../../src/core/data/scenery.ts'
import { LANDING, MOVE_CLOCK } from '../../../src/core/data/theMove.ts'
import { act, type Action } from '../../../src/core/frontback/actions.ts'
import { atItsRail } from '../../../src/core/frontback/furnish.ts'
import { mayLeave } from '../../../src/core/frontback/move.ts'
import { penById, sideOf, squareCells, type FbPark } from '../../../src/core/frontback/park.ts'
import { hasCome } from '../../../src/core/frontback/pieces.ts'
import { unlockedSpecies } from '../../../src/core/frontback/players.ts'
import { isDressed } from '../../../src/core/frontback/packing.ts'
import { readingOf, ridesOf } from '../../../src/core/frontback/rides.ts'
import { betweenFor } from '../../../src/core/frontback/screen.ts'
import { GUEST_M, feedingTunnelM, tunnelsHide } from '../../../src/core/frontback/serves.ts'
import { reading } from '../../../src/core/frontback/hand.ts'
import { hasKeepers } from '../../../src/core/frontback/rules.ts'
import { createRng } from '../../../src/core/rng.ts'
import { councilOf } from '../../../src/core/running/council.ts'
import { goodCoaster } from '../../../src/core/running/coasterBuilders.ts'
import { gardenNow } from '../../../src/core/running/gardener.ts'
import { goodLine } from '../../../src/core/running/lineBuilders.ts'
import { billsM } from '../../../src/core/running/keepers.ts'
import { askOf } from '../../../src/core/running/rounds.ts'
import { drawsOf, sightsOf, walkTo, wordShare } from '../../../src/core/running/sights.ts'
import { staysOn } from '../../../src/core/running/guests.ts'
import { cashOf, type Run } from '../../../src/core/running/state.ts'
import { holdsOf } from '../../../src/core/running/unrest.ts'
import { lastDayView } from '../../../src/core/view/lastDayView.ts'
import { eveningView } from '../../../src/core/view/eveningView.ts'
import { heldThere } from '../../../src/core/view/fbView.ts'
import { goodSpot, moveSpot } from '../../../src/core/view/goodSpot.ts'
import { nextAnimal, shortZoo } from '../../../src/core/view/whyGuests.ts'
import { yardToFeed } from '../../../src/core/view/yardSpot.ts'
import { zooRound } from '../../../src/core/view/wayPlates.ts'
import { pieceBy } from './pieceBy.ts'
import { hasHad } from './content.ts'
import { oneOfEach, verdict, type Kind, type Stand, type Thing } from './things.ts'


export interface Read { readonly stand: Stand; /** Of the worthwhile, those that can all be had one after another, and what they cost. */ readonly together: { readonly n: number; readonly priceM: number }; readonly things: readonly Thing[]; readonly holds: readonly Held[]; readonly goal: Goal | null }
/** What keeps more from coming, in guests a month, and whether anything lifts it: for how much, or null where nothing does. */
export interface Held { readonly what: string; readonly guests: number; readonly forM: number | null }
/** What he is asked for now: by whom, how far it is, what it pays. */
export interface Goal { readonly who: string; readonly of: number; readonly has: number; readonly paysM: number }

/** Of the guests and the money a ride promises so much came, played on for months: 573 of 760 for six gondolas, nine in ten and three fifths of the money for four coasters. Of animals, walks, towers and benches about all (2027-01-02). */
const COMES = { all: { guests: 1, money: 1 }, line: { guests: 0.75, money: 0.75 }, coaster: { guests: 0.9, money: 0.6 } } as const
/** Money that is not asked after. */
const RICH = 1e6

const ANIMALS: ReadonlySet<Kind> = new Set<Kind>(['a new kind of animal', 'one more of a kind', 'an animal at half price'])
/** Months he still has of the zoo: no end is known to him before the Ministry's letter is open. */
export const leftOf = (run: Run): number => (run.move ? Math.max(1, MOVE_CLOCK.months - run.move.month - 1) : 24)

export function readZoo(run: Run): Read {
  const park: FbPark = { ...run.park, cashM: RICH }, now = drawsOf(park), stays = staysOn(run), cash = cashOf(run), closing = run.stage === 'closing'
  const costs = billsM(park), out: Thing[] = []
  /** What is paid for seats, $M a month. */
  const fares = (p: FbPark): number => ridesOf(p).reduce((n, r) => { const q = readingOf(p, r.id); return n + (r.open && q ? q.guests * q.fareM : 0) }, 0), seats = fares(park)
  /** What a month leaves him, as another ground than this one would have it. */
  const netM = (after: FbPark): number => (drawsOf(after) - now) * stays * GUEST_M + (fares(after) - seats) * stays - (billsM(after) - costs), looksM = councilOf({ ...run, park }).m
  const stand: Stand = { cashM: cash, monthM: now * stays * GUEST_M + seats * stays - costs, guests: now * stays, left: leftOf(run) }
  // The council pays for the best month there was: whoever brings more than that brings its share of it, once, as he lands.
  const best = Math.max(run.park.best?.guests ?? 0, run.today.guests), perBest = LANDING.best.m / (LANDING.best.to - LANDING.best.from)
  const councilM = (guests: number): number => { if (!closing) return 0; const is = now * stays + guests, from = Math.max(best, LANDING.best.from); return Math.max(0, Math.min(is, LANDING.best.to) - Math.max(from, now * stays)) * perBest * Number(is > from) }
  const first = (p: FbPark): number => Math.min(24, ...holdsOf({ park: p, unrest: run.unrest }).map((h) => h.months))
  const soon = first(park)
  const ask = askOf(run), goal: Goal | null = ask !== null ? { who: ROUNDS[run.park.round]!.party, of: ask, has: run.came, paysM: RUN_ROUNDS[run.park.round]!.grantM * run.park.grantShare } : null
  /** A lasting thing: the park as it would be. */
  const lasting = (kind: Kind, says: string, priceM: number, after: FbPark, found: Thing['found'], more: Partial<Thing> = {}, comes: { readonly guests: number; readonly money: number } = COMES.all): void => {
    const guests = (drawsOf(after) - now) * stays * comes.guests, goes = Math.round((first(after) - soon) * 10) / 10
    const meets = goal && goal.has < goal.of && now * stays < goal.of && now * stays + guests >= goal.of ? goal.who : undefined
    out.push({ kind, says, priceM, guests, monthM: netM(after) * comes.money, onceM: councilM(guests) + (closing ? councilOf({ ...run, park: after }).m - looksM : 0) + (meets ? goal!.paysM : 0), found, ...(goes < 0 ? { sooner: -goes } : {}), ...(meets ? { meets } : {}), ...more })
  }
  const tried = (a: Action): { readonly priceM: number; readonly park: FbPark } | null => { const o = act(park, a); return o.ok ? { priceM: o.priceM, park: o.park } : null }
  const cells = (corner: number, s: SpeciesId): string[] => (squareCells(corner, sideOf(s)) ?? []).map((c) => `zoo:${c}`)

  const had = (id: string): boolean => hasHad({ run }, id)

  // ---- animals
  const named = run.stage === 'rounds' ? nextAnimal(run)?.species : undefined, said = new Set(shortZoo(run).map((s) => s.key))
  /** On its best place as the hand would serve it; where no keeper reaches any, with the yard that would feed it, which is a part of its price. */
  const animal = (from: FbPark, s: SpeciesId): { readonly priceM: number; readonly after: FbPark; readonly corner: number; readonly yard: boolean } | null => {
    const at = goodSpot(from, s)
    if (!at) return null
    // Turned as the gold place has it, and the page with it: the best turn for its guests alone left one in five unfed.
    const p = heldThere(from, { kind: 'part', part: { type: 'pen', species: s, fence: 'wire' }, hand: true }, at.corner, at.turn).preview
    if (!p.ok || at.fed) return p.ok ? { priceM: p.priceM, after: p.after, corner: at.corner, yard: false } : null
    const y = hasKeepers(from) ? yardToFeed(p.after, p.after.pens.at(-1)!.id) : null, o = y && act(p.after, { type: 'building', kind: 'yard', corner: y.corner, turn: y.turn })
    return o?.ok ? { priceM: p.priceM + o.priceM, after: o.park, corner: at.corner, yard: true } : null
  }
  const kinds = unlockedSpecies(run.park), grounds = new Map<SpeciesId, ReturnType<typeof animal>>()
  for (const s of kinds) {
    const a = animal(park, s), n = park.pens.filter((p) => p.species === s).length, sale = run.park.sale?.species === s
    grounds.set(s, a)
    if (!a) continue
    lasting(sale ? 'an animal at half price' : n ? 'one more of a kind' : 'a new kind of animal', `${s}${n ? ` no. ${n + 1}` : ''}${a.yard ? ', with a yard' : ''}`, a.priceM, a.after, named === s || sale ? 'named' : 'tile', { takes: [...cells(a.corner, s), ...(sale ? ['sale'] : [])], ...(n ? {} : { first: true as const }), ...(closing ? { onceM: FB_SPECIES[s].priceM } : {}) })
  }
  // Straight into a crate: it is worth what it would cost on the island.
  if (run.park.sale && closing) out.push({ kind: 'an animal at half price', says: `${run.park.sale.species} into a crate`, priceM: run.park.sale.priceM, guests: 0, monthM: 0, onceM: FB_SPECIES[run.park.sale.species].priceM, found: 'named', takes: ['sale'] })

  // ---- what stands
  const rows = reading(park).pens
  for (const p of rows) {
    const { id, name, species, fence } = p.pen
    const round = zooRound(park, id, RICH)
    if (round && round.guests > 0) { const o = tried({ type: 'round', id }); if (o) lasting('a walk round a pen', name, o.priceM, o.park, said.has('round') ? 'named' : 'card', rows.some((x) => x.allRound) ? {} : { first: true }) }
    if (p.lack === 'bowl') { const m = feedingTunnelM(park, id), o = m === null ? null : tried({ type: 'tunnel', id }); if (o) lasting('feeding', `a tunnel to ${name}`, o.priceM, o.park, 'named') }
    const move = moveSpot(park, id)
    if (move) { const o = tried({ type: 'move', id, corner: move.corner, turn: move.turn, ...(p.pen.tunnel ? { way: 'tunnel' as const } : {}) }); if (o) lasting('a place for a pen', name, o.priceM, o.park, 'card', { takes: cells(move.corner, species) }) }
    if (fence === 'wire') {
      const o = tried({ type: 'fence', id, fence: 'electric' }), was = holdsOf({ park, unrest: run.unrest }).find((h) => h.pen === id)?.months ?? Infinity, is = o ? holdsOf({ park: o.park, unrest: run.unrest }).find((h) => h.pen === id)?.months ?? Infinity : 0
      if (o) out.push({ kind: 'a fence', says: `${name}, electric`, priceM: o.priceM, guests: 0, monthM: -FB_FENCE.electric.dayM, onceM: 0, sooner: -Math.min(24, Math.max(0, Math.min(24, is) - Math.min(24, was))), found: was <= 3 ? 'named' : 'card' })
    }
    if (p.lack === 'eye') {
      const b = betweenFor(park, id), t = tunnelsHide(park, id), o = b && tried(b.row)
      if (o) lasting('hiding works', `a ${b.kind} for ${name}`, o.priceM, o.park, 'named')
      else if (t) { const after = t.ids.reduce<{ park: FbPark; m: number } | null>((n, i) => { const o2 = n && act(n.park, { type: 'tunnel', id: i }); return o2?.ok ? { park: o2.park, m: n!.m + o2.priceM } : null }, { park, m: 0 }); if (after) lasting('hiding works', `tunnels for ${name}`, after.m, after.park, 'named') }
    }
    { const o = tried({ type: 'tower', id }); if (o) lasting('a tower', `${p.pen.tower ? 'the second tier' : 'one'} at ${name}`, o.priceM, o.park, 'tile', { takes: ['tower'], ...(park.pens.some((x) => x.tower) ? {} : { first: true as const }) }) }
    { const a = atItsRail(park, id), o = a && tried(a); if (o) lasting('the garden', `pool, tree and post for ${name}`, o.priceM, o.park, 'card', Math.abs(drawsOf(o.park) - now) < 0.5 ? { looks: true } : {}) }
    if (!isDressed(p.pen)) out.push({ kind: 'a look of its own', says: name, priceM: 0, guests: 0, monthM: 0, onceM: closing ? LANDING.looks.m / LANDING.looks.to : 0, found: 'card', ...(closing ? {} : { looks: true as const }) })
    { const o = tried({ type: 'sell', id }); if (o) { const g = (drawsOf(o.park) - now) * stays; out.push({ kind: 'a sale', says: name, priceM: 0, guests: g, monthM: netM(o.park), onceM: -o.priceM, found: 'card' }) } }
  }
  // ---- the garden: what does something by the rules, and what is there to be looked at
  const g = gardenNow(park), does = g && tried(g)
  if (does && g.put.length) lasting('the garden', `${g.put.length} × ${g.put[0]!.kind}`, does.priceM, does.park, 'tile', Math.abs(drawsOf(does.park) - now) < 0.5 ? { looks: true } : {})
  // A fountain, an arch, a clipped hedge or a statue brings a hundredth more to every pen whose walk sees one, each sort once; a bench rests legs where some turn back.
  const fine = (['fountain', 'arch', 'topiary', 'statue', 'bench'] as const).filter((k) => hasCome(run.park, k)).map((kind) => ({ kind, best: park.pens.flatMap((p) => { const a = pieceBy(park, p, kind), o = a && tried(a); return o ? [o] : [] }).sort((x, y) => drawsOf(y.park) - drawsOf(x.park))[0] }))
  for (const { kind, best } of fine) if (best && drawsOf(best.park) - now >= 0.5) lasting('the garden', `a ${kind}`, best.priceM, best.park, 'tile')
  for (const kind of run.park.shed ?? []) if (!fine.some((x) => x.kind === kind && x.best && drawsOf(x.best.park) - now >= 0.5) && !(FURNITURE as readonly string[]).includes(kind) && hasCome(run.park, kind)) out.push({ kind: 'the garden', says: kind, priceM: SCENERY[kind].priceM, guests: 0, monthM: 0, onceM: 0, looks: true, found: 'tile' })

  // ---- rides
  const rng = createRng(run.seed).fork(`wants:${run.park.day}`)
  if (run.park.round >= LINE.round && park.pens.length >= 2) { const a = goodLine(park, rng.fork('line'), 24, 1), o = a && tried(a); if (o) lasting('a gondola', `no. ${(park.lines?.length ?? 0) + 1}`, o.priceM, o.park, 'tile', had('ride:line') ? {} : { first: true }, COMES.line) }
  if (run.coaster !== undefined) { const a = goodCoaster(park, rng.fork('coaster'), 60, 24), o = a && tried(a); if (o) lasting('a coaster', `no. ${(park.coasters?.length ?? 0) + 1}`, o.priceM, o.park, 'tile', had('ride:coaster') ? {} : { first: true }, COMES.coaster) }
  // A longer line is left out: it promises 187 guests more in one of the kept zoos, for its far pens are then no walk, and played on for three months nobody came for it (running/sights.ts walkTo, 2027-01-02).
  for (const l of park.lines ?? []) { const more = [1, 2, 3, 4].flatMap((k) => { const o = tried({ type: 'line', do: 'set', id: l.id, set: { cabins: l.cabins + k } }); return o ? [o] : [] }).sort((x, y) => drawsOf(y.park) - drawsOf(x.park))[0]; if (more) lasting('a change to a ride', `${l.name}, more cabins`, more.priceM, more.park, 'card') }
  for (const c of park.coasters ?? []) { const o = tried({ type: 'coaster', do: 'set', id: c.id, set: { trains: c.trains + 1 } }); if (o) lasting('a change to a ride', `${c.name}, a train more`, o.priceM, o.park, 'card') }
  for (const r of ridesOf(park)) { const o = tried({ type: 'sell', id: r.id }); if (o) { const gs = (drawsOf(o.park) - now) * stays; out.push({ kind: 'a sale', says: r.name, priceM: 0, guests: gs, monthM: netM(o.park), onceM: -o.priceM, found: 'card' }) } }

  // ---- land: what it brings is what can stand there then and could not before
  const plot = tried({ type: 'land' })
  let landM: number | null = null
  if (plot) {
    landM = plot.priceM
    const bestOn = (from: FbPark, known: boolean): { guests: number; priceM: number; after: FbPark; s: SpeciesId; yard: boolean } | null => kinds.flatMap((s) => { const a = known ? grounds.get(s) ?? null : animal(from, s); return a ? [{ guests: drawsOf(a.after) - now, priceM: a.priceM, after: a.after, s, yard: a.yard }] : [] }).sort((x, y) => y.guests - x.guests)[0] ?? null
    const before = bestOn(park, true), then = bestOn(plot.park, false)
    // Only for what it lets stand that had no place, or a worse one.
    if (then && then.guests - (before?.guests ?? 0) >= 0.02 * now) lasting('land', `a strip, and a ${then.s} on it${then.yard ? ' and a yard' : ''}${before ? ` (${before.s} without it +${Math.round(before.guests * stays)})` : ''}`, plot.priceM + then.priceM, then.after, said.has('room') ? 'named' : 'tile', { takes: ['land'], ...(run.park.bought === 0 ? { first: true as const } : {}) })
  }

  // ---- evenings
  const ev = eveningView(run, {})
  if (ev) for (const n of ev.nights) {
    const onceM = n.more * (RUN_MONEY.gateM + 2 * RUN_MONEY.treatM[3]!) + councilM(n.more) + (closing ? LANDING.looks.evening * LANDING.looks.m / LANDING.looks.to : 0)
    out.push({ kind: 'an evening', says: `${ev.who.find((w) => w.pen === ev.asked.pen)!.name}, in ${n.ahead} months, +${n.more}`, priceM: RUN_EVENING.priceM, guests: 0, monthM: 0, onceM, inMonths: n.ahead + 1, found: 'tile', takes: ['evening'], ...(run.evenings?.length ? {} : { first: true as const }) })
  }
  const parade = closing ? lastDayView({ ...run, park, flowM: 0 } as Run, {}) : null
  if (parade) {
    const bye = run.move!.said.includes('lease'), come = (more: number): number => more * GUEST_M + councilM(more) + LANDING.goodbye.m * Math.min(1, (now * stays + more) / LANDING.goodbye.to)
    for (const m of [parade.months[0], parade.months.at(-1)]) if (m) out.push({ kind: 'a great day', says: `the farewell parade, in ${m.ahead} months, +${m.more}`, priceM: parade.costM, guests: 0, monthM: 0, onceM: come(m.more), inMonths: m.ahead + 1, found: 'card', takes: ['farewell'], first: true })
    if (bye) { const more = Math.round(now * RUN_CLOSING.goodbye); out.push({ kind: 'a great day', says: `goodbye, and nothing on it, +${more}`, priceM: 0, guests: 0, monthM: 0, onceM: come(more), inMonths: 1, found: 'card', takes: ['farewell'] }) }
  }

  // ---- letters and offers
  if (run.further && run.further.shown === undefined && !run.further.goes && run.letterAt !== null) {
    const f = run.further
    out.push({ kind: 'a letter', says: `the visit: ${f.want.kind}, $${f.moreM}M or $${f.elseM}M`, priceM: 0, guests: 0, monthM: 0, onceM: f.moreM - f.nowM, inMonths: f.by - run.park.day, found: 'named', takes: ['visit'] })
    out.push({ kind: 'a letter', says: `the money now, $${f.nowM.toFixed(0)}M`, priceM: 0, guests: 0, monthM: 0, onceM: f.nowM, found: 'named', takes: ['visit'] })
  }
  for (const o of [...(run.offer && run.offer.taken === undefined ? [run.offer] : []), ...(run.waiting ?? [])]) {
    const pen = penById(park, o.pen), sells = (o.kind === 'buyer' || o.kind === 'company') && pen ? tried({ type: 'sell', id: o.pen }) : null, gs = sells ? (drawsOf(sells.park) - now) * stays : 0
    out.push({ kind: 'an offer', says: `${o.kind}, ${pen?.name ?? ''}, $${o.m}M`, priceM: 0, guests: gs, monthM: gs * GUEST_M, onceM: o.m - (sells ? FB_SPECIES[o.species].priceM : 0) + (RUN_OFFERS.fame[o.kind as 'film'] ?? 0) * (sightsOf(park).find((s) => s.pen === o.pen)?.guests ?? 0) * GUEST_M * Math.min(3, leftOf(run)) * Number(o.kind === 'film' || o.kind === 'class'), found: 'named', takes: ['offer'] })
  }
  if (run.move) {
    if (run.move.paid === null && !run.move.said.includes('lease')) out.push({ kind: 'leaving', says: 'the lobbyists, three months sooner', priceM: MOVE_CLOCK.lobbyM, guests: 0, monthM: 0, onceM: 0, found: 'named', takes: ['lobby'] })
    if (mayLeave(run.move)) out.push({ kind: 'leaving', says: `to the island now, with $${(cash + councilOf(run).m).toFixed(0)}M`, priceM: 0, guests: 0, monthM: 0, onceM: 0, meets: 'the island', found: 'named', takes: ['leave'] }, { kind: 'leaving', says: 'one more month here first', priceM: 0, guests: 0, monthM: 0, onceM: stand.monthM * (1 - RUN_CLOSING.fadesAMonth * Number(run.move.said.includes('lease'))), inMonths: 1, found: 'named', takes: ['leave'] })
  }
  // Each took the best ground there was: set down one after another, the best first, some find none that is worth it any more.
  let full = park, both = 0, bothM = 0
  const others = oneOfEach(out.filter((t) => verdict(t, stand) === 'yes'), stand).filter((t) => !ANIMALS.has(t.kind) && t.kind !== 'land')
  for (const s of [...kinds].sort((x, y) => (drawsOf(grounds.get(y)?.after ?? park)) - drawsOf(grounds.get(x)?.after ?? park))) {
    const a = animal(full, s), guests = a ? (drawsOf(a.after) - drawsOf(full)) * stays : 0
    if (a && verdict({ kind: 'one more of a kind', says: s, priceM: a.priceM, guests, monthM: guests * GUEST_M, onceM: closing ? FB_SPECIES[s].priceM : 0, found: 'tile' }, stand) === 'yes') { full = { ...a.after, cashM: RICH }; both++; bothM += a.priceM }
  }
  const together = { n: both + others.length, priceM: bothM + others.reduce((n, t) => n + t.priceM, 0) }
  return { stand, together, things: out.filter((t) => t.priceM < RICH / 2), holds: holdsBack(run, park, stays, kinds.map((s) => grounds.get(s) !== null), landM, cash), goal }
}

/** What costs the zoo guests, each by the rules' own numbers. */
function holdsBack(run: Run, park: FbPark, stays: number, ground: readonly boolean[], landM: number | null, _cash: number): readonly Held[] {
  const s = sightsOf(park), legs = s.reduce((n, x) => n + x.guests * (1 - wordShare(walkTo(park, x.pen))), 0), full = s.reduce((n, x) => { const w = walkTo(park, x.pen), word = Math.min(w, run.draw.get(x.pen)?.word ?? w); return n + x.guests * (wordShare(w) - wordShare(word)) }, 0)
  const nth = new Map<SpeciesId, number>(), again = park.pens.reduce((n, p) => { const k = (nth.get(p.species) ?? 0) + 1; nth.set(p.species, k); return n + FB_SPECIES[p.species].crowd * (k === 1 ? 0 : k === 2 ? 0.5 : 0.75) }, 0)
  const shorts = shortZoo({ ...run } as Run), ends = (key: string): number | null => shorts.find((x) => x.key === key)?.priceM ?? null
  const seen = unlockedSpecies(park).every((k) => park.pens.some((p) => p.species === k))
  return [
    ...(seen ? [{ what: 'every kind for sale stands', guests: again, forM: null }] : []),
    ...(ground.every((g) => !g) ? [{ what: 'no ground', guests: 0, forM: landM }] : []),
    { what: 'legs', guests: legs * stays, forM: ends('far') }, { what: 'rails full', guests: full * stays, forM: ends('full') },
    ...(stays < 1 ? [{ what: 'word that it closes', guests: drawsOf(park) * (1 - stays), forM: null }] : []),
  ].filter((h) => h.guests >= 1 || h.forM !== null).sort((a, b) => b.guests - a.guests)
}
