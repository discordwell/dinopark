/**
 * One click on the island (07 sections 2, 5 and 21): what it costs and what it changes. Every button shows its price
 * before the click (07 section 21), so `priceOfAct` is what the screen reads and `islandAct` what the click does.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { BUILD, FEES, FIELD, ISLAND_COSTS, ISLAND_EGGS, ISLAND_ICE, ISLAND_MAP, ISLAND_RIDING, PREY, SET_M, eggOfKind, type BudgetKind, type Setting } from '../data/island.ts'
import { signMonth, suggestedKeep } from './herd.ts'
import type { Island, IslandAct, IslandRefusal, OurZone, ZoneUse } from './state.ts'
import { draftOf, frozen, isOurs, resortNear, touchesOurs, type Draft } from './zones.ts'

/** What a head of `kind` costs bought now (ISLAND_EGGS, core seventeen): its list price, risen with the heads of its kind held loose. */
export function eggPriceM(island: Pick<Island, 'zones'>, kind: SpeciesId): number {
  if (!ISLAND_EGGS.rises) return eggOfKind(kind)
  const held = island.zones.reduce((s, z) => s + (z.land === 'ours' ? (z.herd?.kind === kind ? z.herd.n : 0) + (z.pack?.kind === kind ? z.pack.n : 0) : 0), 0)
  return eggOfKind(kind) * (1 + held / ISLAND_EGGS.perList)
}

/** Its herd can be ridden: FEES.rideHeads large plant-eaters or more (07 section 5, the stable). */
export const rideable = (z: Pick<OurZone, 'herd'>): boolean => !!z.herd && PREY[z.herd.kind].large && z.herd.n >= FEES.rideHeads
/** Core seventeen (ISLAND_RIDING.raisesStable): Roam raises the stable where none stands and the herd can be ridden. */
export const roamRaisesStable = (z: OurZone, to: Setting): boolean => ISLAND_RIDING.raisesStable && to === 'roam' && !z.buildings.stable && rideable(z)

/** Rule 4: a change of setting costs $1M, and raises the track for tours, a resort where none stands in reach, and (ISLAND_RIDING) the stable for roam. */
export function setPriceM(island: Island, z: OurZone, to: Setting): number {
  const track = z.use.setting !== 'locked' && z.use.track
  return SET_M + (to === 'tours' && !track ? BUILD.track.priceM : 0) + (to !== 'locked' && !resortNear(island, z) ? BUILD.resort.priceM : 0) + (roamRaisesStable(z, to) ? BUILD.stable.priceM : 0)
}

/** A zone on the island's rim or of beach: where sim.mjs's reading lets a guest escape stand (R158). */
export const onCoast = (z: Pick<OurZone, 'terrain' | 'x' | 'y'>): boolean => z.terrain === 'beach' || z.x === 0 || z.y === 0 || z.x === ISLAND_MAP.w - 1 || z.y === ISLAND_MAP.h - 1

type Priced = { readonly ok: true; readonly priceM: number } | { readonly ok: false; readonly refusal: IslandRefusal }
const no: Priced = { ok: false, refusal: { code: 'not-allowed' } }
const why = (code: Exclude<IslandRefusal['code'], 'cash' | 'other-kind'>): Priced => ({ ok: false, refusal: { code } as IslandRefusal })
const otherKind = (kind: SpeciesId): Priced => ({ ok: false, refusal: { code: 'other-kind', kind } })
const price = (priceM: number): Priced => ({ ok: true, priceM })

/** What the act would cost now, or why it cannot be done (cash aside). */
export function priceOfAct(island: Island, a: IslandAct): Priced {
  // Nothing is built between the cut and the morning (the night is ahead).
  if (island.cut && island.morning === null) return why('night')
  if (a.do === 'runway') return island.runway ? why('most') : price(BUILD.runway.priceM)
  // Rule 14: a part staked on the marked zone, at most ISLAND_ICE.partsAMonth a month (the marking is the first part).
  if (a.do === 'stake') return island.ice.asked === null || island.ice.zone === null ? why('not-asked') : island.ice.stakedThisMonth >= ISLAND_ICE.partsAMonth || island.ice.parts >= ISLAND_ICE.parts ? why('most') : price(ISLAND_ICE.stakeM)
  const z = island.zones[a.zone]
  if (!z) return no
  if (a.do === 'take') {
    if (z.land === 'ours') return { ok: false, refusal: { code: 'ours' } }
    // 07 section 21, frame 1: a click on the town says what it costs ("NEED $604M"), however far it is; with the
    // money it is still not for the day (07 section 4: the town is for after the morning).
    if (z.land === 'town') return { ok: false, refusal: z.priceM > island.cashM ? { code: 'cash', priceM: z.priceM, cashM: island.cashM } : { code: 'town' } }
    return touchesOurs(island, z) ? price(z.priceM) : { ok: false, refusal: { code: 'not-next-to-ours' } }
  }
  // Rule 14: the Ice Age's zone is marked out on high land: a wild one is bought with the marking and stays wild; one of
  // ours is marked as it stands.
  if (a.do === 'ice') {
    if (island.ice.asked === null) return why('not-asked')
    if (island.ice.zone !== null) return why('most')
    if (z.terrain !== 'high' || z.land === 'town') return why('not-high')
    return price(z.land === 'wild' ? z.priceM : 0)
  }
  if (!isOurs(z)) return { ok: false, refusal: { code: 'not-ours' } }
  const b = z.buildings
  switch (a.do) {
    case 'set':
      return z.use.setting === a.to ? why('same') : price(setPriceM(island, z, a.to))
    case 'build':
      switch (a.what) {
        case 'resort': return price(BUILD.resort.priceM)
        case 'station': return b.stations < 2 ? price(BUILD.station.priceM) : why('most')
        case 'track': return z.use.setting === 'locked' ? why('locked') : !z.use.track ? price(BUILD.track.priceM) : why('most')
        // 07 section 5: "The stable ... in a roam zone".
        case 'stable': return b.stable ? why('most') : z.use.setting === 'roam' ? price(BUILD.stable.priceM) : why('needs-roam')
        // 07 section 11: an escape is "a boat or a jeep stand at the zone's edge", in any zone; sim.mjs's on the coast only.
        case 'guestEscape': return b.guestEscape ? why('most') : island.readings.guestEscape === 'sim' && !onCoast(z) ? why('not-coast') : price(BUILD.guestEscape.priceM)
        default: return b[a.what] ? why('most') : price(BUILD[a.what].priceM)
      }
    case 'plant': return z.fields.length < FIELD.most ? price(FIELD.priceM) : why('most')
    case 'pen': return (island.crates[a.crate]?.heads ?? 0) > 0 ? price(BUILD.pen.priceM) : why('none')
    case 'buyPen': return a.heads > 0 ? price(BUILD.pen.priceM + a.heads * eggPriceM(island, a.species)) : why('none')
    case 'herd': return a.n <= 0 ? why('none') : z.herd && z.herd.kind !== a.kind ? otherKind(z.herd.kind) : price(a.n * eggPriceM(island, a.kind))
    case 'pack': {
      if (a.n <= 0) return why('none')
      if (z.pack && z.pack.kind !== a.kind) return otherKind(z.pack.kind)
      if (a.from === undefined) return price(a.n * eggPriceM(island, a.kind))
      const from = island.zones[a.from]
      return from && isOurs(from) && a.from !== a.zone && from.pack?.kind === a.kind && from.pack.n >= a.n ? price(0) : why('none')
    }
    case 'keep': return z.use.setting === 'locked' ? why('locked') : a.n !== null && a.n < 0 ? why('none') : price(0)
    case 'single': {
      if (z.use.setting !== 'hunt') return why('needs-hunt')
      const owned = island.crates.some((c) => c.species === a.species && c.heads > 0) || island.zones.some((o) => isOurs(o) && o.pens.some((p) => p.species === a.species && p.heads > 0))
      return price(owned ? 0 : eggPriceM(island, a.species))
    }
    case 'paint': return z.pens[a.pen] ? price(0) : no
    // R187 (ISLAND_COSTS): a budget's setting, free; only with costs on, only where one of the kind stands, and not for the track or the stable (their work has no half).
    case 'budget': {
      if (!ISLAND_COSTS.on || a.what === 'track' || a.what === 'stable') return no
      if (!standsIn(z, a.what)) return why('none')
      return (z.budget?.[a.what] ?? 'full') === a.to ? why('same') : price(0)
    }
  }
}

/** One of `kind` stands in the zone (a budget can be set on it). */
const standsIn = (z: OurZone, kind: BudgetKind): boolean => {
  const b = z.buildings
  switch (kind) {
    case 'resort': return b.resorts > 0
    case 'station': return b.stations > 0
    case 'pen': return z.pens.length > 0
    case 'track': return z.use.setting !== 'locked' && z.use.track
    default: return b[kind]
  }
}

/**
 * The zone's use in its new setting. R161 (4): setting a zone to Hunt sets its keep at the sign's suggestion (`suggested`)
 * when it is off, so the hunters shoot down to it and not the whole pack; a keep the player set stays.
 */
function setUse(use: ZoneUse, to: Setting, suggested: number): Draft<ZoneUse> {
  const track = use.setting !== 'locked' && use.track
  const keep = use.setting !== 'locked' ? use.keep : null
  switch (to) {
    case 'locked': return { setting: 'locked' }
    case 'tours': return { setting: 'tours', track: true, keep }
    case 'roam': return { setting: 'roam', track, keep }
    case 'hunt': return { setting: 'hunt', track, keep: keep ?? suggested, singles: use.setting === 'hunt' ? [...use.singles] : [] }
  }
}

export type ActOutcome = { readonly ok: true; readonly island: Island; readonly priceM: number } | { readonly ok: false; readonly refusal: IslandRefusal }

/** Make one click: refused (and nothing changed) when it is not allowed or cannot be paid. */
export function islandAct(island: Island, a: IslandAct): ActOutcome {
  const p = priceOfAct(island, a)
  if (!p.ok) return p
  // A free act is never refused for cash (core twenty: a player below zero must be able to cut a budget).
  if (p.priceM > 0 && p.priceM > island.cashM) return { ok: false, refusal: { code: 'cash', priceM: p.priceM, cashM: island.cashM } }
  const d = draftOf(island)
  const where = a.do === 'runway' ? d.landing : a.do === 'stake' ? d.ice.asked !== null ? d.ice.zone! : d.landing : a.zone
  const zd = d.zones[where]!
  const z = isOurs(zd) ? zd : null
  switch (a.do) {
    case 'take': {
      const w = d.zones[a.zone]!
      d.zones[a.zone] = {
        x: w.x, y: w.y, terrain: w.terrain, fromTown: w.fromTown, people: w.people, priceM: w.priceM, land: 'ours',
        use: { setting: 'locked' }, herd: null, pack: null, pens: [], fields: [],
        buildings: { resorts: 0, stations: 0, fence: false, moat: false, armoury: false, restaurant: false, stable: false, guestShelter: false, guestEscape: false },
        attention: { zone: 0, herd: 0, pack: 0 }, toursSince: null, peak: 0, crashes: 0,
      }
      break
    }
    case 'runway': d.runway = true; break
    case 'set': {
      // The switch raises what the setting needs (rule 4): the track for tours, a resort where none stands in reach.
      if (a.to !== 'locked' && !resortNear(island, island.zones[a.zone]!)) z!.buildings.resorts++
      const was = island.zones[a.zone] as OurZone
      if (roamRaisesStable(was, a.to)) z!.buildings.stable = true
      z!.use = setUse(was.use, a.to, suggestedKeep(was, signMonth(island)))
      if (a.to === 'tours' && z!.toursSince === null) z!.toursSince = d.month
      break
    }
    case 'build': {
      const b = z!.buildings
      if (a.what === 'resort') b.resorts++
      else if (a.what === 'station') b.stations = (b.stations + 1) as 1 | 2
      else if (a.what === 'track') { if (z!.use.setting !== 'locked') z!.use.track = true }
      else b[a.what] = true
      break
    }
    case 'plant': z!.fields.push({ planted: d.month }); break
    case 'pen': {
      const c = d.crates[a.crate]!
      z!.pens.push({ species: c.species, heads: c.heads, name: c.name, attention: c.attention + 1, fromZoo: true, stars: c.stars, ...(c.coat ? { coat: c.coat } : {}) })
      c.heads = 0
      break
    }
    case 'buyPen': z!.pens.push({ species: a.species, heads: a.heads, name: a.species, attention: 1, fromZoo: false }); break
    case 'herd': z!.herd = { kind: a.kind, n: (z!.herd?.n ?? 0) + a.n }; break
    case 'pack': {
      if (a.from !== undefined) {
        const from = d.zones[a.from] as Draft<OurZone>
        const left = from.pack!.n - a.n
        from.pack = left > 0 ? { kind: a.kind, n: left } : null
        from.peak = left
      }
      z!.pack = { kind: a.kind, n: (z!.pack?.n ?? 0) + a.n }
      break
    }
    case 'keep': if (z!.use.setting !== 'locked') z!.use.keep = a.n; break
    case 'single': {
      const crate = d.crates.find((c) => c.species === a.species && c.heads > 0)
      const pen = d.zones.flatMap((o) => (isOurs(o) ? o.pens : [])).find((p) => p.species === a.species && p.heads > 0)
      if (crate) crate.heads--
      else if (pen) pen.heads--
      if (z!.use.setting === 'hunt') z!.use.singles.push(a.species)
      break
    }
    case 'paint': z!.pens[a.pen]!.attention++; break
    case 'ice': if (d.ice.asked !== null) { d.ice.zone = a.zone; d.ice.parts++ } break
    case 'stake': if (d.ice.asked !== null) { d.ice.parts++; d.ice.stakedThisMonth++ } break
    case 'budget': {
      const { [a.what]: _was, ...rest } = z!.budget ?? {}
      const next = a.to === 'full' ? rest : { ...rest, [a.what]: a.to }
      if (Object.keys(next).length) z!.budget = next
      else delete z!.budget
      break
    }
  }
  for (const o of d.zones) if (isOurs(o)) o.pens = o.pens.filter((pn) => pn.heads > 0)
  d.cashM -= p.priceM
  // sim.mjs's reading: a stake in the month its zone is marked is a click on the landing's zone (its zone read before it was marked).
  d.clicks.push(a.do === 'stake' && island.readings.stakeView === 'sim' && d.clicks.includes(where) ? d.landing : where)
  // Rule 15: an act in a zone is a unit to it; an act on an animal (stocking, its keep, its stable) a unit to it too.
  const at = d.zones[where]!
  if (isOurs(at) && a.do !== 'stake' && a.do !== 'ice') {
    at.attention.zone++
    if (a.do === 'herd' || (a.do === 'build' && a.what === 'stable')) at.attention.herd++
    if (a.do === 'pack' || a.do === 'keep') at.attention.pack++
  }
  // R158, sim.mjs's reading: an armoury is a unit to a T. rex in a pen, the zone's first, else the island's first.
  if (a.do === 'build' && a.what === 'armoury' && island.readings.armouryRex === 'sim') {
    const rex = (z?.pens ?? []).find((pn) => pn.species === 'tyrannosaurus') ?? d.zones.flatMap((o) => (isOurs(o) ? o.pens : [])).find((pn) => pn.species === 'tyrannosaurus')
    if (rex) rex.attention++
  }
  // Rule 14: the click on the Ice Age's Nth part is the cut.
  // After the morning the parts are staked on toward the mammoths (07 step 11): the day is cut once.
  if ((a.do === 'stake' || a.do === 'ice') && d.ice.asked !== null && d.ice.parts >= d.ice.n && d.cut === null) d.cut = { month: d.month, by: 'part' }
  return { ok: true, island: frozen(d), priceM: p.priceM }
}
