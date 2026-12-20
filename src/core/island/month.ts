/**
 * The month's end on the island (07 rules 5 to 14, section 6): what one month's step takes (the island as the player's
 * clicks left it) and returns (the next month's island and what happened). In order: every open zone's herd steps;
 * hunters shoot each hunt zone's pack down to its keep, and every pack above its keep is cut to it (those above to a
 * hunt zone with room, then the restaurant, then sold); the hunter's single shot; guests fill the beds by each zone's
 * rating; upkeep and the breakout bill; attention by view; the letter; the hunter; the Ice Age; the last letter's bell.
 */
import { BEDS, FEES, HUNT, HUNTER, ISLAND_ATTENTION, ISLAND_COSTS, ISLAND_PEN_TOURS, ISLAND_BRIDGE, ISLAND_ICE, ISLAND_LIGHTS, ISLAND_MAMMOTHS, KEEP, LETTERS, PREY, SIGHTSEERS, drawOfKind, eggOfKind, isLargeKind, killOfKind } from '../data/island.ts'
import { drawOf, isSmallZoo, ridden } from './guests.ts'
import { herdStep, keepOf, redOf } from './herd.ts'
import { billOf, hasLooseHunters, ratingOf } from './rating.ts'
import { bedsOf, budgetShare, coversOf, resortCostOf, runningCosts, statementLead, upkeep07 } from './costs.ts'
import type { CostStatement, Island, LetterOutcome, MonthReport, OurZone, ZoneMonth } from './state.ts'
import { asksTown, best, besideTown, draftOf, frozen, oursOf, resortNear, zoneIndexOf, type Draft } from './zones.ts'

/** A letter's date in months from the landing: from the lease, less the months the player spent at the zoo after it. */
export function letterDate(island: Pick<Island, 'lease'>, i: number): number {
  const L = LETTERS[i]!
  return L.by + (L.fromLanding ? 0 : island.lease.leaseMonth - island.lease.movedMonth)
}

const median = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length ? (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2 : NaN
}

/** Rule 14: N's part from the ratings: the median rating of the zones with meat-eaters loose, over ISLAND_ICE.ratingStep, rounded, at most ISLAND_ICE.moreMost. */
export function iceMore(island: Island): number {
  const hz = oursOf(island).filter(hasLooseHunters)
  return hz.length ? Math.min(ISLAND_ICE.moreMost, Math.round(median(hz.map((z) => ratingOf(island, z))) / ISLAND_ICE.ratingStep)) : 0
}

/**
 * 07 section 7, "the assistant's next idea when a letter stalls": the open letter's count has not risen over the last
 * ISLAND_LIGHTS.stallFlatMonths month's ends and is short of its ask, while the beds and the seats are not what holds
 * it (the last month's guests wanted fewer than both): more to see is what would raise it.
 */
export function letterStalled(island: Pick<Island, 'letters' | 'history' | 'zones' | 'runway'>): boolean {
  const L = LETTERS[island.letters.open]
  const h = island.history
  const k = ISLAND_LIGHTS.stallFlatMonths
  if (!L || h.length < k) return false
  const last = h[h.length - 1]!
  const beds = bedsOf(island)
  const seats = island.runway ? BEDS.runwaySeats : BEDS.airstripSeats
  return last.filled < L.ask && last.filled <= h[h.length - k]!.filled && last.wanted < Math.min(beds, seats)
}

/** Rule 9 and the Ice Age's floor: the last letter's bell has rung (its date, and its bridge's two months once taken or due). */
export function bellRung(island: Island): boolean {
  const last = LETTERS.length - 1
  if (island.letters.open > last) return true
  if (island.letters.open < last) return false
  const own = letterDate(island, last)
  return island.month >= island.letters.by + (island.letters.by === own ? ISLAND_BRIDGE.months : 0)
}

export function endMonth(island: Island): { readonly island: Island; readonly report: MonthReport } {
  // The day ends at the cut; after the morning (morning.ts) the same island runs on (07 section 9, build step 11).
  if (island.cut && island.morning === null) throw new Error('endMonth: the island is cut and its night is ahead')
  if (island.debt?.sold != null) throw new Error('endMonth: the island was sold (R187)')
  const d = draftOf(island)
  const month = d.month
  type Per = { born: number; hungry: number; eaten: number; young: number; starved: number; moved: number; served: number; sold: number; shot: number; killsM: number; crashed: boolean; takingsM: number; shooters: number }
  const none = (): Per => ({ born: 0, hungry: 0, eaten: 0, young: 0, starved: 0, moved: 0, served: 0, sold: 0, shot: 0, killsM: 0, crashed: false, takingsM: 0, shooters: 0 })
  const per = new Map<number, Per>()
  const rec = (z: Draft<OurZone>): Per => {
    const k = zoneIndexOf(z)
    if (!per.has(k)) per.set(k, none())
    return per.get(k)!
  }
  // 1. The herd's step in every open zone (rule 5: a locked zone does not step).
  const open = oursOf(d).filter((z) => z.use.setting !== 'locked' && (z.herd || z.pack))
  for (const z of open) {
    const st = herdStep(z as unknown as OurZone, month)
    const r = rec(z)
    Object.assign(r, { born: st.born, hungry: st.hungry, eaten: st.eaten, young: st.young, starved: st.starved })
    z.herd = z.herd && st.prey > 0 ? { kind: z.herd.kind, n: st.prey } : null
    const packKind = z.pack?.kind
    z.pack = packKind && st.hunters > 0 ? { kind: packKind, n: st.hunters } : null
    const n = z.pack?.n ?? 0
    z.peak = Math.max(z.peak, n)
    // A crash (07 section 6): a pack that starves to half its peak, from a peak of 8 or more; a cut, a hunt or a move lowers the peak with it.
    if (st.starved > 0 && z.peak >= 8 && n <= z.peak / 2) {
      z.crashes++
      z.peak = n
      r.crashed = true
      if (d.firstCrash === null) d.firstCrash = month
    }
  }
  const firstRed = d.firstRed === null && open.some((z) => redOf(z as unknown as OurZone, month) > 0)
  if (firstRed) d.firstRed = month
  // 2. Hunters shoot down to the keep (rule 13); every pack above its keep is cut to it (rule 8).
  const huntZones = open.filter((z) => z.use.setting === 'hunt')
  const most = HUNT.most + HUNT.perStep * d.quest.step
  let covers = coversOf(d as unknown as Island)
  let huntM = 0
  let questM = 0
  let shooters = 0
  let salesM = 0
  let kitchenM = 0
  const questKill = (kind: string): void => {
    const want = HUNT.quest[d.quest.step]
    if (d.quest.comes === null || !want || want.kind !== kind) return
    d.cashM += want.payM
    d.ledger.quest += want.payM
    questM += want.payM
    d.quest.step = (d.quest.step + 1) as Draft<Island>['quest']['step']
  }
  for (const z of [...open.filter((x) => x.use.setting !== 'hunt'), ...huntZones]) {
    const keep = keepOf(z as unknown as OurZone)
    if (z.use.setting === 'hunt' && z.pack) {
      const room = keep === null ? z.pack.n : Math.max(0, z.pack.n - keep)
      const take = Math.min(most, room)
      if (take > 0) {
        const kind = z.pack.kind
        huntM += take * killOfKind(kind)
        const left = z.pack.n - take
        z.pack = left > 0 ? { kind, n: left } : null
        z.peak = left
        shooters += take * HUNT.party
        rec(z).shot += take
        rec(z).shooters += take * HUNT.party
        rec(z).takingsM += take * killOfKind(kind)
        rec(z).killsM += take * killOfKind(kind)
        questKill(kind)
      }
    }
    if (keep === null || !z.pack || z.pack.n <= keep) continue
    const kind = z.pack.kind
    let over = z.pack.n - keep
    z.pack = keep > 0 ? { kind, n: keep } : null
    z.peak = keep
    for (const h of huntZones) {
      if (h === z || (h.pack && h.pack.kind !== kind)) continue
      const hk = keepOf(h as unknown as OurZone)
      const room = Math.max(0, (hk ?? 0) + most - (h.pack?.n ?? 0))
      const move = Math.min(room, over)
      if (move) { h.pack = { kind, n: (h.pack?.n ?? 0) + move }; over -= move; rec(z).moved += move }
    }
    const served = Math.min(over, covers)
    covers -= served
    over -= served
    if (served) { const m = served * (isLargeKind(kind) ? KEEP.restaurantLargeM : KEEP.restaurantSmallM); kitchenM += m; d.ledger.kitchen += m; rec(z).served += served; rec(z).takingsM += m }
    if (over) { const m = over * eggOfKind(kind) * KEEP.sellShare; salesM += m; d.ledger.sales += m; rec(z).sold += over; rec(z).takingsM += m }
  }
  // 3. The hunter's own shot: the single animal he asked for, in a hunt zone (section 8).
  if (d.quest.comes !== null) {
    const want = HUNT.quest[d.quest.step]
    const z = want && oursOf(d).find((x) => x.use.setting === 'hunt' && x.use.singles.includes(want.kind))
    if (want && z && z.use.setting === 'hunt') {
      z.use.singles.splice(z.use.singles.indexOf(want.kind), 1)
      huntM += killOfKind(want.kind)
      shooters++
      rec(z).shooters++
      rec(z).takingsM += killOfKind(want.kind)
      rec(z).killsM += killOfKind(want.kind)
      d.cashM += want.payM
      d.ledger.quest += want.payM
      questM += want.payM
      d.quest.step = (d.quest.step + 1) as Draft<Island>['quest']['step']
    }
  }
  d.ledger.hunt += huntM
  // 4. Guests (rules 6, 7, 10): sightseers from zones with a resort in reach, as the rating makes them comfortable;
  //    hunters book beds first; beds are the resorts' and seats the airstrip's or the runway's.
  const ours = oursOf(d) as unknown as OurZone[]
  const beds = bedsOf(d as unknown as Island)
  // The morning after a run for the town (rule 19): the strip is shut and lands nobody until it opens again.
  const shut = d.morning !== null && month < d.morning.stripOpens
  const cap = shut ? 0 : Math.min(beds, d.runway ? BEDS.runwaySeats : BEDS.airstripSeats)
  let wanted = 0
  let gate = 0
  let billM = 0
  const rows: { z: OurZone; see: number; pens: number; gate: number; rating: number; bill: number; guests: number; takingsM: number }[] = []
  for (const z of ours) {
    const rating = ratingOf(d as unknown as Island, z)
    const draw = drawOf(d as unknown as Island, z, rating)
    const bill = billOf(z, rating)
    billM += bill
    const row = { z, see: 0, pens: 0, gate: 0, rating, bill, guests: 0, takingsM: 0 }
    rows.push(row)
    if (!resortNear(d as unknown as Island, z)) continue
    row.see = draw.see
    row.pens = draw.pens
    row.gate = draw.gate
    wanted += draw.see
    gate += draw.gate
  }
  const hunterBeds = Math.min(shooters, cap)
  const share = wanted > 0 ? Math.min(1, (cap - hunterBeds) / wanted) : 0
  let filled = hunterBeds
  let moneyM = hunterBeds * FEES.roomM
  // R187's statement: the month's takings by what took them (rooms, pens, the loose animals' fees).
  let roomsM = hunterBeds * FEES.roomM
  let pensM = 0
  let looseM = 0
  for (const row of rows) {
    // The zone's kills and its cut's money, its hunters' rooms (the beds they took, by the zone they shot in) and its day visitors.
    const p = per.get(zoneIndexOf(row.z)) ?? none()
    row.takingsM += p.takingsM + (shooters ? (hunterBeds * FEES.roomM * p.shooters) / shooters : 0) + row.gate * FEES.gateM
    if (!row.see) continue
    const z = row.z
    const n = row.see * share
    row.guests = n
    filled += n
    const pens = row.pens * share
    const loose = Math.max(0, n - pens * (isSmallZoo(z) ? SIGHTSEERS.zooBonus : 1))
    const fee = z.use.setting === 'tours' ? FEES.toursM : z.use.setting === 'roam' ? FEES.roamM + (ridden(z) ? FEES.rideM : 0) : 0
    // Core eighteen (ISLAND_PEN_TOURS): a Tours zone's pen guests ride its track and pay the tour's fee.
    const penFee = ISLAND_PEN_TOURS.pensPayTour && z.use.setting === 'tours' && z.use.track ? FEES.toursM : FEES.penM
    const m = n * FEES.roomM + loose * fee + (n - loose) * penFee
    roomsM += n * FEES.roomM
    looseM += loose * fee
    pensM += (n - loose) * penFee
    const by = z.use.setting === 'locked' || z.use.setting === 'hunt' || loose < n / 2 ? 'locked' : z.use.setting
    d.ledger[by] += m
    moneyM += m
    row.takingsM += m
  }
  moneyM += gate * FEES.gateM
  d.ledger.locked += gate * FEES.gateM
  // R187 (ISLAND_COSTS on): the lease, the budgets and the food replace 07's upkeep; the breakout bill stays.
  let costs: CostStatement | undefined
  if (ISLAND_COSTS.on) {
    const run = runningCosts(d as unknown as Island)
    const perBed = beds > 0 ? (Math.min(filled, beds) / beds) * FEES.roomM : 0
    costs = {
      ...run,
      tookM: { rooms: roomsM, pens: pensM, loose: looseM, hunt: huntM, kitchen: kitchenM, sales: salesM, gate: gate * FEES.gateM },
      resorts: ours.filter((z) => z.buildings.resorts > 0).map((z) => ({ zone: zoneIndexOf(z), tookM: z.buildings.resorts * BEDS.resort * budgetShare(z, 'resort') * perBed, costM: resortCostOf(z) })),
    }
  }
  const upkeepM = costs ? costs.totalM + billM : upkeep07(d as unknown as Island, billM)
  const netM = moneyM + huntM + salesM + kitchenM - upkeepM
  d.cashM += netM
  // 5. Attention by view (rule 15): the month's eyes rest on the zone clicked most, the last one clicked breaking a tie;
  //    the zone gets a unit, and so does its biggest show.
  const counts = new Map<number, number>()
  for (const c of d.clicks) counts.set(c, (counts.get(c) ?? 0) + 1)
  const busiest = best(oursOf(d), (z) => (counts.get(zoneIndexOf(z)) ?? 0) + (zoneIndexOf(z) === d.lastClicked ? ISLAND_ATTENTION.lastClickedTie : 0))
  if (busiest) {
    busiest.attention.zone += ISLAND_ATTENTION.view
    const M = SIGHTSEERS.countMost
    const shows: [number, () => void][] = [
      ...busiest.pens.map((p): [number, () => void] => [drawOfKind(p.species) * p.heads, () => { p.attention += ISLAND_ATTENTION.view }]),
      ...(busiest.herd ? [[PREY[busiest.herd.kind].draw * Math.min(M, busiest.herd.n), () => { busiest.attention.herd += ISLAND_ATTENTION.view }] as [number, () => void]] : []),
      ...(busiest.pack ? [[HUNTER[busiest.pack.kind].draw * Math.min(M, busiest.pack.n), () => { busiest.attention.pack += ISLAND_ATTENTION.view }] as [number, () => void]] : []),
    ]
    best(shows, (s) => s[0])?.[1]()
  }
  if (d.clicks.length) d.lastClicked = d.clicks[d.clicks.length - 1]!
  d.clicks = []
  if (d.ice.asked !== null) d.ice.stakedThisMonth = 0
  const filledN = Math.round(filled)
  // Whole guests, as the beds count them (core sixteen: the screen showed 39.501).
  const wantedN = Math.round(wanted + shooters)
  // What the sign shows when the next month opens (herd.ts signMonth for month + 1).
  const signAt = d.readings.signFields === 'sim' ? month : month + 1
  const zones: ZoneMonth[] = rows.map((row) => {
    const { takingsM: _t, shooters: _s, ...r } = per.get(zoneIndexOf(row.z)) ?? none()
    const z = row.z
    return {
      zone: zoneIndexOf(z), setting: z.use.setting, holds: !!(z.herd || z.pack || z.pens.length), ...r, rating: row.rating, guests: row.guests, billM: row.bill,
      takingsM: row.takingsM, prey: z.herd?.n ?? 0, hunters: z.pack?.n ?? 0, red: redOf(z, signAt),
    }
  })
  d.history.push({ filled: filledN, wanted: wantedN, netM, kitchenM, zones })
  // 6. The letter (rule 9): met when the count reaches the ask (and, for the investors', a zone beside the town); short at its date, the bridge once; then missed.
  let letter: MonthReport['letter'] = null
  const openLetter = (i: number): void => {
    d.letters.open = i
    d.letters.bridged = false
    const L = LETTERS[i]
    if (L) { d.letters.openedAt[L.id] = month + 1; d.letters.by = Math.max(letterDate(d as unknown as Island, i), month + 1) }
  }
  const L = LETTERS[d.letters.open]
  let grantM = 0
  // Core eighteen (ISLAND_TOWN): the investors' letter wants a zone beside the town too.
  if (L && filledN >= L.ask && (!asksTown(L.id) || besideTown(d))) {
    const out: LetterOutcome = { id: L.id, month, how: month <= letterDate(d as unknown as Island, d.letters.open) ? 'first' : 'bridge' }
    d.letters.decided.push(out)
    letter = out
    // R161 (2): a letter met pays, as a party's round does in the zoo; met in the bridge's months, the bridged share.
    grantM = L.grantM * (out.how === 'first' ? 1 : ISLAND_BRIDGE.grantShare)
    d.cashM += grantM
    openLetter(d.letters.open + 1)
  } else if (L && month >= d.letters.by) {
    if (!d.letters.bridged && d.letters.by === letterDate(d as unknown as Island, d.letters.open)) {
      d.letters.by += ISLAND_BRIDGE.months
      d.letters.bridged = true
      d.cashM += ISLAND_BRIDGE.loanM
      letter = { id: L.id, how: 'bridged' }
    } else {
      const out: LetterOutcome = { id: L.id, month, how: 'missed' }
      d.letters.decided.push(out)
      letter = out
      openLetter(d.letters.open + 1)
    }
  }
  // 7. The hunter (rule 12): 3 months into the Tourist Board's letter, if no zone is set to tours.
  const tourismAt = d.letters.openedAt.tourism
  let hunterCame = false
  if (d.letters.open >= 1 && d.quest.comes === null && tourismAt !== null && month >= tourismAt + HUNT.comesAfter && !oursOf(d).some((z) => z.use.setting === 'tours')) {
    d.quest.comes = month
    hunterCame = true
  }
  // 8. The Ice Age (rule 14): 3 months into the investors' letter, once a raptor safari of 6 or more has run 3 months or the hunter has had his raptor.
  const investorsAt = d.letters.openedAt.investors
  let iceAsked = false
  if (d.letters.open === 2 && d.ice.asked === null && investorsAt !== null && month >= investorsAt + ISLAND_ICE.afterLetter) {
    const safari = oursOf(d).some((z) => z.use.setting === 'tours' && z.pack?.kind === 'velociraptor' && z.pack.n >= ISLAND_ICE.safariHeads && z.toursSince !== null && month - z.toursSince >= ISLAND_ICE.safariMonths)
    if (safari || d.quest.step >= 1) {
      d.ice = { asked: month, n: ISLAND_ICE.wait + iceMore(d as unknown as Island), zone: null, parts: 0, stakedThisMonth: 0, landed: null }
      iceAsked = true
    }
  }
  // 8b. After the morning (07 step 11): the mammoths land on the Ice Age's zone, every part staked, six months after
  //     its letter; the zone is ours from then, locked, and they draw from the next month's end.
  if (d.morning !== null && d.ice.asked !== null && d.ice.zone !== null && d.ice.landed == null && d.ice.parts >= ISLAND_ICE.parts && month >= d.ice.asked + ISLAND_MAMMOTHS.landMonths) {
    d.ice.landed = month
    const w = d.zones[d.ice.zone]!
    if (w.land !== 'ours') {
      d.zones[d.ice.zone] = {
        x: w.x, y: w.y, terrain: w.terrain, fromTown: w.fromTown, people: w.people, priceM: w.priceM, land: 'ours',
        use: { setting: 'locked' }, herd: null, pack: null, pens: [], fields: [],
        buildings: { resorts: 0, stations: 0, fence: false, moat: false, armoury: false, restaurant: false, stable: false, guestShelter: false, guestEscape: false },
        attention: { zone: 0, herd: 0, pack: 0 }, toursSince: null, peak: 0, crashes: 0,
      }
    }
  }
  // 8c. R187 (ISLAND_COSTS on, 06 section 10 target 5): cash below zero at ISLAND_COSTS.belowMonths month's ends in a
  //     row brings the investors' bridge once (the debt paid and rescueM more); the next time, the forced sale.
  if (ISLAND_COSTS.on) {
    const was = d.debt ?? { below: 0, rescued: null, sold: null }
    const below = d.cashM < 0 ? was.below + 1 : 0
    if (below < ISLAND_COSTS.belowMonths) d.debt = { ...was, below }
    else if (was.rescued === null) { d.cashM = ISLAND_COSTS.rescueM; d.debt = { below: 0, rescued: month, sold: null } }
    else d.debt = { ...was, below, sold: month }
  }
  // 8d. Core twenty, step 5: what the month's statement leads with, the cash as the month leaves it.
  if (costs) {
    const entry = d.history[d.history.length - 1]!
    const last = d.history.slice(0, -1).findLast((h) => h.lead !== undefined)?.lead
    d.history[d.history.length - 1] = { ...entry, lead: statementLead(costs, d.cashM, last) }
  }
  // 9. The last letter's bell, if the Ice Age's part has not come first.
  const bell = bellRung(d as unknown as Island)
  if (bell && d.cut === null) d.cut = { month, by: 'bell' }
  else d.month = month + 1
  return { island: frozen(d), report: { month, zones, filled: filledN, wanted: wantedN, netM, letter, grantM, hunterCame, questPaidM: questM, served: zones.reduce((s, z) => s + z.served, 0), kitchenM, iceAsked, firstRed, ...(costs ? { costs } : {}) } }
}
