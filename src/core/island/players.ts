/**
 * The island's scripted players (07 section 20), sim.mjs's as written: each month a player names the clicks it would
 * make, in order, from what it sees; `playIsland` (play.ts) makes them, and the rules refuse what cannot be done.
 * They read the sign as the assistant teaches it: at the first red head a keep at the suggestion; under red, plants,
 * then a dozen prey, then the keep 2 lower; no red, the prey arrow up and the keep under the suggestion, 2 higher.
 */
import { ISLAND_SECURE, ISLAND_STYLE, PLAYER_RULES as P, type IslandPlayer, type IslandStyle } from '../data/islandPlayers.ts'
import { ANIMAL_BAR, BEDS, FIELD, HUNT, ISLAND_LIGHTS, ISLAND_PEN_TOURS, LETTERS, PREY, SECURITY, TERRAIN, type IslandTerrain, type Setting } from '../data/island.ts'
import { eggPriceM, islandAct, priceOfAct } from './acts.ts'
import { farDrawOf, drawOf } from './guests.ts'
import { holdsOf } from './holds.ts'
import { capOf, forecast, keepOf, redOf, signMonth, suggestedKeep } from './herd.ts'
import { ratingOf } from './rating.ts'
import type { Island, IslandAct, OurZone, WildZone } from './state.ts'
import { switchOf } from './view.ts'
import { asksTown, best, besideTown, oursOf, resortNear, touchesOurs, zoneIndexOf } from './zones.ts'

export function styleOf(player: IslandPlayer, island: Island): IslandStyle {
  const style = ISLAND_STYLE[player]
  if (player !== 'firstTimer') return style
  // The research's first-timer: does what the last line said, misses "prey first" half the time, and reads the sign
  // only after a crash it saw (round-5 research, day.md section 6).
  return { ...style, preyFirst: island.seed % 2 === 0, reads: oursOf(island).some((z) => z.crashes > 0) }
}

const wildTouching = (island: Island, f: (z: WildZone) => boolean = () => true): WildZone[] =>
  island.zones.filter((z): z is WildZone => z.land === 'wild' && touchesOurs(island, z) && f(z))
const view = (z: WildZone): number => TERRAIN[z.terrain].view * farDrawOf(z.fromTown)
function cheapestFor(island: Island, terrains: readonly IslandTerrain[]): WildZone | null {
  return best(wildTouching(island, (z) => terrains.includes(z.terrain)), (z) => -z.priceM * 10 - terrains.indexOf(z.terrain))
}
/** A zone for large plant-eaters to roam: the most guests for its price. */
const roamZone = (island: Island): WildZone | null =>
  best(wildTouching(island, (z) => z.terrain === 'grass' || z.terrain === 'beach' || z.terrain === 'high'), (z) => view(z) / (z.priceM + P.roamPadM))
/** The safari's zone: the cheapest open land, or (a picky player) the most guests for the money. */
function safariZone(island: Island, style: IslandStyle): WildZone | null {
  const lands: IslandTerrain[] = ['grass', 'scrub', 'forest']
  if (!style.picky) return cheapestFor(island, lands)
  return best(wildTouching(island, (z) => lands.includes(z.terrain)), (z) => (TERRAIN[z.terrain].feeds * view(z)) / (z.priceM + P.safariPadM))
}

const at = (z: { readonly x: number; readonly y: number }): number => zoneIndexOf(z)
/** The keep a player gives its hunt zone (sim.mjs's players set it with the zone). */
const huntKeepOf = (player: IslandPlayer, style: IslandStyle): number => (player === 'optimiser' ? P.optimiserHuntKeep : style.keep - P.huntKeepLess)
/**
 * The hunt zone's keep is the player's own: its number, or anything after the zone's first red head (a reader lowers it
 * then). Before that, a keep that is not its own is the switch's (R161: Hunt sets the keep at the suggestion), and a
 * reader sets its own, as sim.mjs's players did with the keep off.
 */
const ownKeep = (island: Island, z: OurZone, own: number): boolean =>
  keepOf(z) === own || island.history.some((h) => h.zones.some((x) => x.zone === at(z) && x.red > 0))
const holds = (z: OurZone): boolean => !!(z.herd || z.pack || z.pens.length)
const last = (island: Island) => island.history[island.history.length - 1]
const filledOf = (island: Island): number => last(island)?.filled ?? NaN
const wantedOf = (island: Island): number => last(island)?.wanted ?? NaN

function secure(player: IslandPlayer, island: Island, z: OurZone, out: IslandAct[]): void {
  const s = ISLAND_SECURE[player]
  const r = ratingOf(island, z)
  if (r >= s.aim) return
  for (const what of s.list) {
    if (what === 'station' ? z.buildings.stations >= 2 : z.buildings[what]) continue
    if (!priceOfAct(island, { do: 'build', zone: at(z), what }).ok) continue
    const gain = what === 'station' ? SECURITY.station[Math.min(1, z.buildings.stations)]! : SECURITY[what]
    if (r + gain > P.ratingMost) continue
    out.push({ do: 'build', zone: at(z), what })
    return
  }
}

/** A zone's open land stocked in the order the assistant says it: plants' prey, then (prey first) the pack, the station, beds. */
function stockOpen(player: IslandPlayer, island: Island, z: OurZone, out: IslandAct[], style: IslandStyle, preyBefore: number): void {
  const zi = at(z)
  if (!z.herd) out.push({ do: 'herd', zone: zi, kind: 'gallimimus', n: P.seedPrey })
  const gallimimus = z.herd?.kind === 'gallimimus'
  // Plants while the prey double: a reader knows to; anyone does once the bar lights the field then (ISLAND_LIGHTS, core sixteen).
  if (gallimimus && !z.pack && z.fields.length < FIELD.most && (style.reads || ISLAND_LIGHTS.fieldWhilePreyDoubles) && z.use.setting === 'tours') out.push({ do: 'plant', zone: zi }, { do: 'plant', zone: zi })
  if (gallimimus && !z.pack && (!style.preyFirst || z.herd!.n >= preyBefore) && (z.use.setting === 'tours' || (style.noSafari && z.use.setting === 'hunt'))) {
    const from = oursOf(island).find((x) => x !== z && x.pack?.kind === 'velociraptor' && keepOf(x) !== null && x.pack.n >= keepOf(x)!)
    out.push(from ? { do: 'pack', zone: zi, kind: 'velociraptor', n: Math.min(P.raptors, from.pack!.n - P.raptors), from: at(from) } : { do: 'pack', zone: zi, kind: 'velociraptor', n: P.raptors })
  }
  if (z.pack) secure(player, island, z, out)
  if (!resortNear(island, z)) out.push({ do: 'build', zone: zi, what: 'resort' })
}

/** More beds when the beds are full, the runway when the seats are. */
function beds(island: Island, out: IslandAct[]): void {
  const o = oursOf(island)
  const have = o.reduce((s, z) => s + z.buildings.resorts, 0) * BEDS.resort
  const seats = island.runway ? BEDS.runwaySeats : BEDS.airstripSeats
  const filled = filledOf(island)
  if (have && (filled >= P.bedsFull * have || wantedOf(island) > have) && have < seats) {
    const z = best(o, (x) => drawOf(island, x, ratingOf(island, x)).see - BEDS.resort * x.buildings.resorts)!
    out.push({ do: 'build', zone: at(z), what: 'resort' })
  }
  if (have >= seats && filled >= seats - P.seatsMargin) out.push({ do: 'runway' })
}

function iceClicks(island: Island, out: IslandAct[]): void {
  if (island.ice.asked !== null && island.ice.zone === null) {
    // On high land (rule 14): the cheapest wild high zone, else a high zone of ours (sim.mjs took any wild zone then).
    const wild = island.zones.filter((z): z is WildZone => z.land === 'wild')
    const z = best(wild.filter((x) => x.terrain === 'high'), (x) => -x.priceM) ?? oursOf(island).find((x) => x.terrain === 'high') ?? null
    if (z) out.push({ do: 'ice', zone: at(z) })
  }
  for (let i = 0; i < 3; i++) out.push({ do: 'stake' })
}

/**
 * Core eighteen (ISLAND_TOWN): from the Tourist Board's letter on, while the investors' letter (open or next) asks for
 * land beside the town and none of ours is, a zone a month toward it (in the Tourist Board's letter only while
 * P.townSpareEarlyM is left over, for that letter's own guests): of the wild zones touching ours (not high land,
 * the Ice Age's), the nearest the town, then the cheapest, once the cash holds its price and P.shownSpareM more.
 */
function townClicks(island: Island, out: IslandAct[]): void {
  const investors = LETTERS.findIndex((L) => L.id === 'investors')
  if (island.letters.open < investors - 1 || island.letters.open > investors || !asksTown(LETTERS[investors]?.id) || besideTown(island)) return
  const z = best(wildTouching(island, (x) => x.terrain !== 'high'), (x) => -x.fromTown * 1000 - x.priceM)
  const spareM = island.letters.open === investors ? P.shownSpareM : P.townSpareEarlyM
  if (z && island.cashM >= z.priceM + spareM) out.push({ do: 'take', zone: at(z) })
}

/** The assistant's next need: what the follower does, one at a time (07 section 15's order). */
function needs(player: IslandPlayer, island: Island, style: IslandStyle): IslandAct[] {
  const o = oursOf(island)
  const F = island.zones[island.landing] as OurZone
  const out: IslandAct[] = []
  const m = signMonth(island)
  const letter = island.letters.open
  if (island.ice.asked !== null) iceClicks(island, out)
  townClicks(island, out)
  for (const z of o.filter((x) => x.use.setting !== 'locked' && x.pack)) {
    const red = redOf(z, m)
    const keep = keepOf(z)
    const k = z.use.setting === 'hunt' ? style.keep - P.huntKeepLess : suggestedKeep(z, m)
    if (keep === null && style.reads && red > 0) out.push({ do: 'keep', zone: at(z), n: k })
    if (keep !== null && style.reads && red > 0) {
      if (z.fields.length < FIELD.most) out.push({ do: 'plant', zone: at(z) })
      else if (z.herd?.kind === 'gallimimus' && island.cashM > P.preyCashM && z.herd.n < capOf(z, m) / 2) out.push({ do: 'herd', zone: at(z), kind: 'gallimimus', n: P.seedPrey })
      else if (keep > 2) out.push({ do: 'keep', zone: at(z), n: Math.max(2, keep - 2) })
    }
    if (keep !== null && style.reads && red === 0 && z.use.setting !== 'hunt' && keep < suggestedKeep(z, m) && forecast(z, m).prey > 0) out.push({ do: 'keep', zone: at(z), n: Math.min(suggestedKeep(z, m), keep + 2) })
  }
  island.crates.forEach((c, i) => { if (c.heads > 0) out.push({ do: 'pen', zone: island.landing, crate: i }) })
  // Core eighteen, step 5 (ISLAND_PEN_TOURS): a first-timer with no safari yet takes what the landing's switch offers,
  // its own Tours on the crates' heads, once a pen is in and the cash holds the track.
  const landingTours = priceOfAct(island, { do: 'set', zone: island.landing, to: 'tours' })
  if (player === 'firstTimer' && ISLAND_PEN_TOURS.pensPayTour && F.pens.length && F.use.setting === 'locked' && !o.some((z) => z !== F && z.use.setting === 'tours') && landingTours.ok && island.cashM >= landingTours.priceM) {
    out.push({ do: 'set', zone: island.landing, to: 'tours' })
  }
  beds(island, out)
  // A letter that stalls short (three months without a guest more) gets the assistant's next idea: open some land.
  const h = island.history
  // The assistant's timing (ISLAND_LIGHTS.stallFlatMonths, core sixteen; sim.mjs's three months its undo), the player's own reading of it.
  const flat = ISLAND_LIGHTS.stallFlatMonths
  const stalled = h.length >= flat && h[h.length - 1]!.filled <= h[h.length - flat]!.filled && filledOf(island) < (LETTERS[letter]?.ask ?? 0)
  if (letter < 1 && !stalled) return out
  // The safari is a zone of open land: the landing's own Tours (on its pens) is not one.
  const safari = o.find((z) => z !== F && z.use.setting === 'tours')
  if (!safari && island.quest.comes === null) {
    const z: OurZone | WildZone | null = o.find((x) => x !== F && x.use.setting === 'locked' && !x.pens.length) ?? (style.noSafari ? roamZone(island) : safariZone(island, style))
    const take: IslandAct[] = z && z.land === 'wild' ? [{ do: 'take', zone: at(z) }] : []
    if (z && style.noSafari) { if (!o.some((x) => x.use.setting === 'roam')) out.push(...take, { do: 'set', zone: at(z), to: 'roam' }, { do: 'herd', zone: at(z), kind: 'triceratops', n: P.roamHerd }) }
    else if (z) out.push(...take, { do: 'set', zone: at(z), to: 'tours' })
  }
  if (safari) stockOpen(player, island, safari, out, style, 2 * P.seedPrey)
  // The hunter: no safari, so he asks for game; a hunt zone, then one animal after another.
  const selling = safari && keepOf(safari) !== null && (safari.pack?.n ?? 0) >= keepOf(safari)!
  if (island.quest.comes !== null || selling || letter >= 2) {
    const hz = o.find((z) => z.use.setting === 'hunt')
    if (!hz) {
      const z: OurZone | WildZone | null = cheapestFor(island, ['forest', 'scrub', 'grass']) ?? o.find((x) => x !== F && x.use.setting === 'locked' && !x.pens.length) ?? null
      if (z) out.push(...(z.land === 'wild' ? [{ do: 'take', zone: at(z) } as IslandAct] : []), { do: 'set', zone: at(z), to: 'hunt' }, { do: 'keep', zone: at(z), n: huntKeepOf(player, style) })
    } else {
      // Its own hunt keep, as sim.mjs's players set it with the zone: while the zone has shown no red head, a keep that
      // is not its own is the switch's (R161: Hunt sets the keep at the suggestion), not the player's.
      if (style.reads && !ownKeep(island, hz, huntKeepOf(player, style))) out.push({ do: 'keep', zone: at(hz), n: huntKeepOf(player, style) })
      stockOpen(player, island, hz, out, style, P.huntPreyBefore)
      const want = HUNT.quest[island.quest.step]?.kind
      if (island.quest.comes !== null && want && want !== 'velociraptor' && hz.use.setting === 'hunt' && !hz.use.singles.includes(want)) out.push({ do: 'single', zone: at(hz), species: want })
    }
  }
  // The beds stand empty: guests want more to see; a second safari, then large plant-eaters to roam.
  const bedsHave = o.reduce((s, z) => s + z.buildings.resorts, 0) * BEDS.resort
  if (letter >= 1 && safari?.pack && wantedOf(island) < P.bedsEmpty * bedsHave) {
    const tours = o.filter((z) => z !== F && z.use.setting === 'tours')
    if (tours.length < 2) { const z = safariZone(island, style); if (z) out.push({ do: 'take', zone: at(z) }, { do: 'set', zone: at(z), to: 'tours' }) }
    else if (!o.some((z) => z.use.setting === 'roam')) { const z = roamZone(island); if (z) out.push({ do: 'take', zone: at(z) }, { do: 'set', zone: at(z), to: 'roam' }, { do: 'herd', zone: at(z), kind: 'triceratops', n: P.roamHerd }) }
  }
  for (const z of o.filter((x) => x.use.setting === 'tours' && x !== safari && x !== F)) stockOpen(player, island, z, out, style, 2 * P.seedPrey)
  for (const z of o.filter((x) => x.use.setting === 'roam')) {
    if (!z.herd) out.push({ do: 'herd', zone: at(z), kind: 'triceratops', n: P.roamHerd })
    if (!resortNear(island, z)) out.push({ do: 'build', zone: at(z), what: 'resort' })
    if (!z.buildings.stable && z.herd && PREY[z.herd.kind].large && z.herd.n >= 4) out.push({ do: 'build', zone: at(z), what: 'stable' })
  }
  for (const z of o.filter(holds)) secure(player, island, z, out)
  // Money to spare: the next zone toward the town, as plant-eaters to roam beside a resort.
  const moreSafari = style.picky && o.filter((z) => z.use.setting === 'tours').length < P.optimiserSafariMost && safariZone(island, style)
  if (letter >= 2 && island.cashM > style.spareM && !moreSafari) {
    const z = best(wildTouching(island, (x) => x.terrain !== 'high'), (x) => -x.fromTown * 100 - x.priceM)
    if (z && z.fromTown < Math.min(...o.map((x) => x.fromTown))) out.push({ do: 'take', zone: at(z) }, { do: 'set', zone: at(z), to: 'roam' }, { do: 'herd', zone: at(z), kind: 'triceratops', n: P.roamHerd }, { do: 'build', zone: at(z), what: 'resort' })
  }
  // The investors' letter: the tyrannosaur for the drive.
  if (letter >= 2 && island.quest.comes === null && safari && !o.some((z) => z.pens.some((p) => p.species === 'tyrannosaurus'))) out.push({ do: 'buyPen', zone: at(safari), species: 'tyrannosaurus', heads: 1 })
  return out
}

function optimiserExtras(island: Island, list: IslandAct[]): IslandAct[] {
  const o = oursOf(island)
  const out = [...list]
  const m = signMonth(island)
  const style = ISLAND_STYLE.optimiser
  // Its keep is the most the zone's plants will feed once its fields ripen (C/8, where births peak), not past 12.
  const most = (z: OurZone): number => Math.min(P.optimiserKeepMost, Math.floor((TERRAIN[z.terrain].feeds + FIELD.feeds * z.fields.length) / (z.herd ? PREY[z.herd.kind].weight : 1) / P.optimiserDiv))
  for (const z of o) if (z.pack && z.use.setting !== 'locked' && (z.use.setting === 'hunt' ? !ownKeep(island, z, P.optimiserHuntKeep) : keepOf(z) === null)) out.unshift({ do: 'keep', zone: at(z), n: z.use.setting === 'hunt' ? P.optimiserHuntKeep : Math.max(suggestedKeep(z, m), most(z)) })
  for (const z of o) if (z.use.setting === 'tours' && z.fields.length < FIELD.most && z.herd) out.push({ do: 'plant', zone: at(z) })
  const letter = island.letters.open
  if (letter >= 1 && !o.some((z) => z.use.setting === 'hunt') && o.some((z) => z.use.setting === 'tours' && z.pack)) {
    const z = cheapestFor(island, ['forest', 'scrub'])
    if (z) out.push({ do: 'take', zone: at(z) }, { do: 'set', zone: at(z), to: 'hunt' }, { do: 'keep', zone: at(z), n: P.optimiserHuntKeep }, { do: 'herd', zone: at(z), kind: 'gallimimus', n: P.optimiserHuntPrey })
  }
  if (letter >= 1 && island.cashM > P.optimiserRoamCashM && !o.some((z) => z.use.setting === 'roam') && o.some((z) => z.use.setting === 'tours' && keepOf(z) !== null && (z.pack?.n ?? 0) >= keepOf(z)!)) {
    const z = roamZone(island)
    if (z) out.push({ do: 'take', zone: at(z) }, { do: 'set', zone: at(z), to: 'roam' }, { do: 'herd', zone: at(z), kind: 'triceratops', n: P.roamHerd }, { do: 'build', zone: at(z), what: 'resort' })
  }
  const tours = o.filter((z) => z.use.setting === 'tours')
  if (tours.length >= 1 && tours.length < P.optimiserSafariMost && tours.every((z) => (z.pack?.n ?? 0) >= P.raptors) && island.cashM > P.optimiserSafariCashM) {
    const z = safariZone(island, style)
    if (z) out.push({ do: 'take', zone: at(z) }, { do: 'set', zone: at(z), to: 'tours' })
  }
  for (const z of tours.slice(1)) stockOpen('optimiser', island, z, out, style, 2 * P.seedPrey)
  if (letter >= 1) for (const z of o.filter((x) => x.use.setting !== 'locked')) if (!z.buildings.restaurant && (z.herd?.n ?? 0) > P.optimiserRestaurantPrey && !o.some((x) => x.buildings.restaurant)) out.push({ do: 'build', zone: at(z), what: 'restaurant' })
  return out
}

function carefulExtras(island: Island, list: IslandAct[]): IslandAct[] {
  const o = oursOf(island)
  const out = [...list]
  const first = o.find((z) => !z.buildings.armoury)
  if (island.letters.open >= 2 && o.filter((z) => z.buildings.armoury).length < P.carefulArmouries && first) out.push({ do: 'build', zone: at(first), what: 'armoury' })
  return out
}

/** sim.mjs's key for "the same click named twice in one month is made once". */
function keyOf(island: Island, a: IslandAct): string {
  const zone = 'zone' in a ? a.zone : a.do === 'runway' ? island.landing : -1
  const what = a.do === 'build' ? a.what : a.do === 'set' ? a.to : 'kind' in a ? a.kind : 'species' in a ? a.species : a.do === 'pen' ? island.crates[a.crate]!.species : a.do === 'paint' ? (island.zones[a.zone] as OurZone).pens[a.pen]!.species : ''
  return `${a.do === 'build' ? a.what : a.do}:${zone}:${a.do === 'build' ? '' : what}`
}

/**
 * The setting a zone's switch shows best (core seventeen, step 2: stranger X "made the same choice (Tours) on all ten
 * squares because Tours was best on every number for guests"): the most guests in beds at the month's end, then the
 * most who would come, then the most pay a month; the lit setting keeps a tie. Locked is not weighed: it closes the zone.
 */
export function shownBest(island: Island, zone: number): Setting | null {
  const sw = switchOf(island, zone)
  const lit = sw.find((s) => s.lit)
  if (!lit) return null
  const key = (s: (typeof sw)[number]): number[] => [s.guests, s.wanted, Math.round(s.payM * 10) / 10]
  const better = (a: number[], b: number[]): boolean => { for (let i = 0; i < a.length; i++) if (a[i]! !== b[i]!) return a[i]! > b[i]!; return false }
  let top = lit
  for (const s of sw) if (s.setting !== 'locked' && (s.offer.ok || s.lit) && better(key(s), key(top))) top = s
  return top.setting === lit.setting ? null : top.setting
}

/** The shown player's month (ISLAND_STYLE.shown): the assistant's lines, land as the letter asks, each zone set by its switch. */
function shownPlan(island: Island): IslandAct[] {
  const o = oursOf(island)
  const F = island.zones[island.landing] as OurZone
  const out: IslandAct[] = []
  const m = signMonth(island)
  if (island.ice.asked !== null) iceClicks(island, out)
  townClicks(island, out)
  island.crates.forEach((c, i) => { if (c.heads > 0) out.push({ do: 'pen', zone: island.landing, crate: i }) })
  // The keep at the first red head, at the suggestion (the assistant's "Set a keep and I'll sell any above it").
  for (const z of o) if (z.pack && z.use.setting !== 'locked' && keepOf(z) === null && redOf(z, m) > 0) out.push({ do: 'keep', zone: at(z), n: suggestedKeep(z, m) })
  // Each zone set by its switch, read again each month.
  for (const z of o) if (z !== F && (z.herd || z.pack)) { const to = shownBest(island, at(z)); if (to) out.push({ do: 'set', zone: at(z), to }) }
  beds(island, out)
  // Raptors once a gallimimus herd has doubled ("Prey first! ... Then raptors."), a field while they double (the lit field).
  for (const z of o) {
    if (z.herd?.kind === 'gallimimus' && !z.pack && z.use.setting !== 'locked') {
      if (z.fields.length < FIELD.most && ISLAND_LIGHTS.fieldWhilePreyDoubles) out.push({ do: 'plant', zone: at(z) })
      if (z.herd.n >= 2 * P.seedPrey) out.push({ do: 'pack', zone: at(z), kind: 'velociraptor', n: P.raptors })
    }
  }
  for (const z of o.filter(holds)) secure('shown', island, z, out)
  const lift = liftShown(island, 'shown')
  if (lift) out.push(lift)
  // Land while the letter is short: the cheapest zone touching ours (not the town, not high land), stocked from the bar in turn.
  const L = LETTERS[island.letters.open]
  const short = L && !(filledOf(island) >= L.ask)
  const stocked = o.filter((z) => z !== F && (z.herd || z.pack)).length
  const empty = o.find((z) => z !== F && !z.herd && !z.pack && !z.pens.length)
  const kind = P.shownLots[stocked % P.shownLots.length]!
  const lot = ANIMAL_BAR.find((a) => a.kind === kind)!
  const lotM = lot.heads * eggPriceM(island, kind)
  const land = empty ?? best(wildTouching(island, (z) => z.terrain !== 'high'), (z) => -z.priceM)
  if (short && land && island.cashM >= (land.land === 'wild' ? land.priceM : 0) + lotM + P.shownSpareM && (L.id !== 'council' || stocked === 0)) {
    const stock: IslandAct[] = [...(land.land === 'wild' ? [{ do: 'take', zone: at(land) } as IslandAct] : []), { do: 'herd', zone: at(land), kind, n: lot.heads }]
    out.push(...stock)
    // Then its switch, read once the lot is in (as stranger X did: the herd dropped, then the setting by its numbers).
    let after: Island | null = island
    for (const a of stock) { const r: ReturnType<typeof islandAct> | null = after && islandAct({ ...after, cashM: Math.max(after.cashM, 1e6) }, a); after = r && r.ok ? r.island : null }
    const to = after && shownBest(after, at(land))
    if (to) out.push({ do: 'set', zone: at(land), to })
  }
  return out
}

/**
 * Core nineteen (IslandView.holds): the buy the screen names as lifting the guests most this month, taken while the
 * open letter is short and PLAYER_RULES.shownSpareM is left after its price. The no-safari player never takes Tours.
 */
function liftShown(island: Island, player: IslandPlayer): IslandAct | null {
  const L = LETTERS[island.letters.open]
  if (!P.readsLift.includes(player) || !L || filledOf(island) >= L.ask) return null
  const lift = holdsOf(island).lift
  if (!lift || !lift.offer.ok || island.cashM < lift.offer.priceM + P.shownSpareM) return null
  if (player === 'noSafari' && lift.click.do === 'set' && lift.click.to === 'tours') return null
  return lift.click
}

/** The clicks a player makes this month, in order. */
export function planMonth(player: IslandPlayer, island: Island): IslandAct[] {
  const style = styleOf(player, island)
  let list = player === 'shown' ? shownPlan(island) : needs(player, island, style)
  // Core nineteen: a no-safari player with nothing else to click this month reads the screen's lift.
  if (player === 'noSafari' && !list.length) { const lift = liftShown(island, player); if (lift) list = [lift] }
  if (player === 'optimiser') list = optimiserExtras(island, list)
  if (player === 'careful') list = carefulExtras(island, list)
  if (player === 'neglect') list = list.filter((a) => a.do !== 'keep' && a.do !== 'plant')
  if (player === 'idle') list = list.filter((a) => a.do === 'pen' || (a.do === 'build' && a.what === 'resort') || a.do === 'runway')
  if (player === 'painter') {
    const F = island.zones[island.landing] as OurZone
    const pen = best(F.pens.map((p, i) => ({ p, i })).filter(({ p }) => p.species !== 'velociraptor' && p.species !== 'dilophosaurus' && p.species !== 'tyrannosaurus'), ({ p }) => PREY[p.species as keyof typeof PREY]?.draw ?? 0)
    if (pen) list.unshift({ do: 'paint', zone: island.landing, pen: pen.i })
  }
  const seen = new Set<string>()
  list = list.filter((a) => {
    if (a.do === 'stake') return true
    const k = keyOf(island, a)
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
  const stakes = list.filter((a) => a.do === 'stake' || a.do === 'ice').length
  return list.slice(0, style.perMonth + (player === 'careful' ? Math.min(1, stakes) : stakes))
}

