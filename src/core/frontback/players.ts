/**
 * 04 9: the three scripted players, the oracle the rules are tuned by.
 *
 * - follower: does only what the advisor names, where the hand says it is cheapest;
 * - optimiser: guests per dollar, and the Act by the letter at the least price;
 * - careful: plant-eaters first, moats for hunters, stations on the path, two armouries.
 *
 * Each chooses among clicks by `preview`, the hand's own answer, after a quick estimate from the
 * two laying fields narrows the cells worth asking about.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { ACT, ADVISOR, BUILDING_SIDE, FB_FENCE, FB_PLAYERS, FB_SPECIES, ICE_AGE, NOVELTY, ROUNDS, SCENE_BONUS, SCENE_SPECIES, STAR_SHARE, STARS, TOWER, type FenceKind } from '../data/frontBack.ts'
import { ZOO_ENDS_AT } from '../data/running.ts'
import { act, beyondPurse, cachedField, lifted, type Action, type PlaceableBuilding } from './actions.ts'
import { mendedReading, preview, reading, scenesAt, spotOf, type SceneProgress } from './hand.ts'
import {
  H, KIND, N, TURNS, W, animalPriceM, buildingsOf, cellOf, cheb, doorOf, endsOf, groundTakes, inParcel, isLane, isSolid, landNamed, maxXOf, openTo, penEnds, plotOnOffer, ringOf, sideOf, squareCells, xOf, yOf,
  type FbPark, type FbPen, type Turn,
} from './park.ts'
import { STAR_ROUND, breachesOf, hasKeepers, mindsWorks, keeperSteps, mendPriceM, mendTurns, pensOf, readPark, scenesOver, largePens, uncoveredPath, weaponsHeld, weaponsNeeded, worksMask } from './rules.ts'
import { routeTo, stepsFrom, type Field } from './ways.ts'
import { ICE_AGE_FROM, nextPart, onProjectGround, standFault } from './iceAge.ts'
import type { SectionId, Tag } from '../data/frontBack.ts'
import * as exact from '../geom/exactMath.ts'

export type PlayerName = 'follower' | 'optimiser' | 'careful'
export const PLAYERS: readonly PlayerName[] = ['follower', 'optimiser', 'careful']

/** What a player remembers within one game, so a fix that did not work is not tried forever. */
export interface Memo {
  tried: Set<string>
  /** The pen a sale made room for: the next click. */
  next: Action | null
}
export const newMemo = (): Memo => ({ tried: new Set(), next: null })

// ------------------------------------------------------------------ the advisor

/** The one need the advisor names (04 10: advice names one need at a time). */
export type Need =
  | { readonly kind: 'section'; readonly section: SectionId }
  | { readonly kind: 'bowl'; readonly pen: number }
  /** A pen broken in the night with no path to its front: it cannot mend until guests see it (R128 (3)). */
  | { readonly kind: 'path'; readonly pen: number }
  /**
   * `scene`: the scene the animal would make where the click puts it, when one is a species short
   * (core rule 31: the headline's letter asks for a scene, so the advisor names one).
   */
  | { readonly kind: 'animal'; readonly species: SpeciesId; readonly scene?: SceneProgress }
  /** R148: buy the plot on offer (LAND.plots[plot]); the click after it places the animal the land makes room for (Advice.then). */
  | { readonly kind: 'land'; readonly plot: number }
  /** R148: the pen whose platform, upgraded to a tower (`tier` 3) or to its second tier (5), stands on a pack of `tag`. */
  | { readonly kind: 'tower'; readonly pen: number; readonly tag: Tag; readonly tier: 3 | 5 }
  /** Nothing on offer fits anywhere; `sell` is the pen whose ground, freed, takes `species` for more guests (ADVISOR.namesSale), or null. */
  | { readonly kind: 'no-room'; readonly species: SpeciesId; readonly sell: number | null }
  /** It fits, but no spot is within the cash yet: wait for the takings. */
  | { readonly kind: 'save'; readonly species: SpeciesId }
  | { readonly kind: 'eye'; readonly pen: number }
  /**
   * R136 (2): the round's demand is not met by the bell counting only the broken pens whose turn comes
   * before it; `pen` is the one of those whose turn comes too late that draws most, at a price the cash
   * pays (ADVISOR.namesMend).
   */
  | { readonly kind: 'mend'; readonly pen: number }
  | { readonly kind: 'open' }

export const unlockedSpecies = (park: FbPark): SpeciesId[] =>
  (Object.keys(FB_SPECIES) as SpeciesId[]).filter((s) => FB_SPECIES[s].round <= openTo(park))

/** And those it will ever have: the zoo is over before the last of them is sold. */
export const mayHave = (park: FbPark): SpeciesId[] => (Object.keys(FB_SPECIES) as SpeciesId[]).filter((s) => FB_SPECIES[s].round <= Math.max(openTo(park), ZOO_ENDS_AT - 1))

/** The fence the Act asks of a species, and no more. */
const letterFence = (park: FbPark, s: SpeciesId): FenceKind => (FB_SPECIES[s].large && park.round >= 4 ? 'electric' : 'wire')

/**
 * The advisor names one need at a time (04 10), and only a need some click can meet now, with the
 * click that meets it: a first-timer who does what it says is never left holding advice nothing on
 * the board can follow (found by playing: the follower idled a fifth of its phases on "buy a
 * dilophosaurus" with $11.3M when the pen and its path cost $11.8M, and on hungry pens no yard could reach).
 */
export interface Advice {
  readonly need: Need
  /** The click the follower makes for it; null for 'save', 'open' and a section or 'no-room' nothing can meet. */
  readonly click: Action | null
  /** For a named sale: the pen the freed ground then takes, the second click of the two. */
  readonly then?: Action
  /**
   * 04 8: the Ice Age project's next part where it fits, which the advisor names once the project is
   * open and nothing presses: the need has no click ('open', 'save', 'no-room'), or it is only a view
   * to mend ('eye') with the round's demand met; and no more than ADVISOR.partsADay parts a day. Null
   * otherwise.
   */
  readonly project: Action | null
}

const advices = new WeakMap<FbPark, Advice>()
const thriftyAdvices = new WeakMap<FbPark, Advice>()
/**
 * The advisor's one need and its click. `pays` false is the advice a player who pays for no mend
 * would follow (R136 (3)'s "the player who pays for none"): the same, never naming a mend.
 */
export function advice(park: FbPark, pays = true): Advice {
  const cache = pays ? advices : thriftyAdvices
  let a = cache.get(park)
  if (!a) {
    advising = true
    let base: Omit<Advice, 'project'>
    try {
      base = adviceFor(park, pays)
    } finally {
      advising = false
    }
    const kind = base.need.kind
    const idle = base.click === null && (kind === 'open' || kind === 'save' || kind === 'no-room')
    const met = kind === 'eye' && mendedReading(park).counted >= ROUNDS[park.round]!.guests
    // Round four, step 4: no more than ADVISOR.partsADay parts named on one day.
    const paced = park.plots.filter((p) => p.day === park.day + 1).length < ADVISOR.partsADay
    a = { ...base, project: park.project && paced && (idle || met) ? stakeClick(park) : null }
    cache.set(park, a)
  }
  return a
}

/**
 * The Ice Age's next part: where the player's plan for the zone puts it (zonePlan), or failing that
 * at the first spot it fits from the site's east edge, north first; null when the project is not open,
 * every part is staked, or none fits or the cash cannot pay.
 */
export function stakeClick(park: FbPark): Action | null {
  const side = nextPart(park)
  if (side === null || park.cashM < ICE_AGE.stakeM) return null
  const planned = zonePlan(park)[park.plots.length]
  if (planned !== undefined && act(park, { type: 'stake', corner: planned }).ok) return { type: 'stake', corner: planned }
  for (let x = W - side; x >= (ICE_AGE.lastParcelOnly ? ICE_AGE_FROM : 0); x--) {
    for (let y = 0; y + side <= H; y++) {
      const a: Action = { type: 'stake', corner: y * W + x }
      if (act(park, a).ok) return a
    }
  }
  return null
}

/**
 * R128 (1): where the player means the mammoths' ground to go, as the corners of every part asked in
 * the order they would be staked: the parts staked so far, then each next part beside the zone and
 * nearest its middle. Before the first part, the first corner from the site's east edge, north first,
 * whose zone grows to every part (else the one that grows furthest). Empty while the project is not
 * open. "Mark out their ground": a person told it leaves that ground, so the players keep these cells
 * free (planGround) and stake where they planned.
 */
const plans = new WeakMap<FbPark, number[]>()
export function zonePlan(park: FbPark): number[] {
  let plan = plans.get(park)
  if (!plan) {
    plan = park.project ? planZone(park) : []
    plans.set(park, plan)
  }
  return plan
}

function planZone(park: FbPark): number[] {
  const sides = ICE_AGE.parts
  const staked = park.plots.map((p) => p.corner)
  if (staked.length >= sides.length) return staked
  if (staked.length) return growZone(park, staked)
  let top: number[] = []
  for (let x = W - sides[0]!; x >= 0; x--) {
    for (let y = 0; y + sides[0]! <= H; y++) {
      const c = y * W + x
      // Where a first part stands; the zone grown from it to every part is one R142's search allows.
      if (standFault(park, c, sides[0]!) !== null) continue
      const plan = growZone(park, [c])
      if (plan.length === sides.length) return plan
      if (plan.length > top.length) top = plan
    }
  }
  return top
}

/** The zone from `start` grown a part at a time, each sharing an edge with the zone, nearest its middle. */
function growZone(park: FbPark, start: readonly number[]): number[] {
  const sides = ICE_AGE.parts
  const taken = new Uint8Array(N)
  const plan = [...start]
  plan.forEach((c, i) => { for (const z of squareCells(c, sides[i]!)!) taken[z] = 1 })
  while (plan.length < sides.length) {
    const side = sides[plan.length]!
    let mx = 0, my = 0, n = 0, x0: number = W, x1 = 0, y0: number = H, y1 = 0
    plan.forEach((c, i) => {
      const s = sides[i]!
      mx += xOf(c) + s / 2; my += yOf(c) + s / 2; n++
      x0 = Math.min(x0, xOf(c)); x1 = Math.max(x1, xOf(c) + s); y0 = Math.min(y0, yOf(c)); y1 = Math.max(y1, yOf(c) + s)
    })
    mx /= n; my /= n
    let best = -1, bestD = Infinity
    for (let y = Math.max(0, y0 - side); y <= Math.min(H - side, y1); y++) {
      for (let x = Math.max(0, x0 - side); x <= Math.min(W - side, x1); x++) {
        const c = y * W + x
        const cells = squareCells(c, side)
        if (!cells || cells.some((z) => taken[z] || !onProjectGround(park, z) || !groundTakes(park.terrain[z]!, true) || park.kind[z] !== KIND.free)) continue
        let touches = false
        for (let i = 0; i < side && !touches; i++) {
          for (const z of [cellOf(x + i, y - 1), cellOf(x + i, y + side), cellOf(x - 1, y + i), cellOf(x + side, y + i)]) if (z >= 0 && taken[z]) touches = true
        }
        if (!touches) continue
        const d = exact.hypot2(x + side / 2 - mx, y + side / 2 - my)
        if (d < bestD - 1e-9) { bestD = d; best = c }
      }
    }
    if (best < 0) break
    plan.push(best)
    for (const z of squareCells(best, side)!) taken[z] = 1
  }
  return plan
}

/** The cells of the planned zone's parts not yet staked, which the players keep free; null while no project is open. */
const grounds = new WeakMap<FbPark, Uint8Array | null>()
export function planGround(park: FbPark): Uint8Array | null {
  if (!grounds.has(park)) {
    const plan = zonePlan(park)
    let mask: Uint8Array | null = null
    const upTo = Math.min(plan.length, FB_PLAYERS.keepZoneParts)
    if (upTo > park.plots.length && park.plots.length >= FB_PLAYERS.keepZoneFrom) {
      mask = new Uint8Array(N)
      for (let i = park.plots.length; i < upTo; i++) for (const z of squareCells(plan[i]!, ICE_AGE.parts[i]!)!) mask[z] = 1
    }
    grounds.set(park, mask)
  }
  return grounds.get(park)!
}
export const advise = (park: FbPark): Need => advice(park).need

function adviceFor(park: FbPark, pays: boolean): Omit<Advice, 'project'> {
  // R128 (3): a broken pen that mends by itself counts as mended; one lacking its path or its keeper is the first need.
  const r = mendedReading(park)
  if (ADVISOR.countsMending) {
    for (const p of r.pens) {
      if (!p.broken) continue
      if (p.lack === 'path') {
        const click = mendingMove(park, p.pen.id)
        if (click) return { need: { kind: 'path', pen: p.pen.id }, click }
      }
      if (p.lack !== 'bowl') continue
      const click = feedPen(park, p.pen.id, 'follower') ?? mendingMove(park, p.pen.id)
      if (click) return { need: { kind: 'bowl', pen: p.pen.id }, click }
    }
  }
  if (r.breaches.length) {
    const section = r.breaches[0]!
    return { need: { kind: 'section', section }, click: meetSection(park, section, 'follower') ?? sellToMeet(park, section, 'follower', newMemo()) }
  }
  const mend = pays && ADVISOR.namesMend ? mendClick(park) : null
  if (mend) return { need: { kind: 'mend', pen: mend.id }, click: mend }
  for (const p of r.pens) {
    if (p.lack !== 'bowl') continue
    const click = feedPen(park, p.pen.id, 'follower') ?? movePen(park, p.pen.id, 2, 'follower')
    if (click) return { need: { kind: 'bowl', pen: p.pen.id }, click }
  }
  // Core round thirteen: the plot on offer, named once, in the first round the parcel stands two thirds full and the
  // cash pays for it, with the animal its land then takes (landPlan) where one adds guests.
  const named = landNamed(park)
  if (named) {
    const land = landPlan(park)
    return land ? { need: { kind: 'land', plot: land.plot }, click: land.buy, then: land.place } : { need: { kind: 'land', plot: named.plot }, click: { type: 'land' } }
  }
  // R128 (3): no new animal while a pen mends by itself; what the park still needs shows once it has.
  const mending = ADVISOR.countsMending && reading(park).pens.some((p) => p.broken && p.seen && p.kept)
  if (r.counted < ROUNDS[park.round]!.guests && !mending) {
    // R148: a platform whose view holds a pack no tower stands on, upgraded, or a tower whose wider view holds five;
    // and an animal that makes a pack where a tower then stands (ADVISOR.namesScene). Each is named before the
    // animal he would name otherwise when it brings at least ADVISOR.towerFirst of that animal's guests a $M.
    const rate = (a: Action | null): number => {
      const out = a ? act(park, a) : null
      return out?.ok ? gainOf(park, out.park) / Math.max(out.priceM, 1e-9) : -Infinity
    }
    const tower = towerClick(park)
    const scene = ADVISOR.namesScene ? sceneClick(park) : null
    // The best-drawing animal the park has fewest of, at the cheapest spot the cash can pay for.
    const ranked = unlockedSpecies(park).sort((a, b) => count(park, a) - count(park, b) || FB_SPECIES[b].crowd - FB_SPECIES[a].crowd)
    let plain: Omit<Advice, 'project'> | null = null
    for (const species of ranked) {
      const click = best(park, penOptions(park, [species], (s) => letterFence(park, s), 80, true), (_g, p) => -p, 0, 3)?.action
      if (click) { plain = { need: { kind: 'animal', species }, click }; break }
    }
    const bar = rate(plain?.click ?? null) * ADVISOR.towerFirst
    const towerRate = tower ? rate(tower.click) : -Infinity
    const sceneRate = scene ? scene.rate : -Infinity
    if (Math.max(towerRate, sceneRate) >= bar && (tower || scene)) return towerRate >= sceneRate ? tower! : scene!.advice
    if (plain) return plain
    // R148: short of the demand with no animal the cash can place, the plot on offer and the animal its land takes,
    // before any sale (measured: named while an animal still fit, its price cost the follower Series B in 29 games of
    // 100).
    const land = landPlan(park)
    if (land) return { need: { kind: 'land', plot: land.plot }, click: land.buy, then: land.place }
    const fits = ranked.find((s) => fitsAnywhere(park, s))
    if (!fits && ranked[0]) {
      // R146 with R148: the land that would take an animal is on offer and the cash is short of it: save for it.
      const offer = plotOnOffer(park)
      if (offer && park.cashM < offer.priceM) return { need: { kind: 'save', species: ranked[0] }, click: null }
      const room = ADVISOR.namesSale ? saleForRoom(park, ranked) : null
      if (room) return { need: { kind: 'no-room', species: room.species, sell: room.sale.id }, click: room.sale, then: room.place }
      return { need: { kind: 'no-room', species: ranked[0], sell: null }, click: null }
    }
    for (const p of r.pens) {
      if (p.lack !== 'eye') continue
      const click = movePen(park, p.pen.id, 3, 'follower')
      if (click) return { need: { kind: 'eye', pen: p.pen.id }, click }
    }
    if (fits) return { need: { kind: 'save', species: fits }, click: null }
  }
  for (const p of r.pens) {
    if (p.lack !== 'eye') continue
    const click = movePen(park, p.pen.id, 3, 'follower')
    if (click) return { need: { kind: 'eye', pen: p.pen.id }, click }
  }
  // R148: with the demand met, the plot on offer once the cash pays it and ADVISOR.landSpareM more.
  const offer = r.counted >= ROUNDS[park.round]!.guests ? plotOnOffer(park) : null
  if (offer && park.cashM >= offer.priceM + ADVISOR.landSpareM) return { need: { kind: 'land', plot: offer.plot }, click: { type: 'land' } }
  return { need: { kind: 'open' }, click: null }
}

/**
 * R136 (2): the mend the bell needs. The park as it will stand on the bell's day, counting as mended
 * only the broken pens whose turn comes before it; when that falls short of the round's demand, the
 * broken pen whose turn comes too late that draws most when mended, at a price the cash pays. Null
 * when the demand is met by turns, nothing is broken, or the bell has rung (the open park asks for no
 * number).
 */
export function mendClick(park: FbPark): (Action & { type: 'mend' }) | null {
  if (!park.broken.length || park.over) return null
  const turns = mendTurns(park, reading(park))
  // A pen mended at the end of day park.day + t is counted from the next day: by the bell's day if t is under this.
  const left = park.deadline - park.day
  const late = new Set(turns.filter((t) => t.days !== null && t.days >= left).map((t) => t.pen))
  if (!late.size) return null
  const byBell = readPark({ ...park, broken: park.broken.filter((id) => late.has(id) || !turns.some((t) => t.pen === id && t.days !== null)) })
  if (byBell.counted >= ROUNDS[park.round]!.guests) return null
  const whole = mendedReading(park)
  let top: { id: number; guests: number } | null = null
  for (const id of late) {
    // A ground draws no guests by day yet (core round nine): no mend of one brings the bell's number nearer.
    const pen = park.pens.find((p) => p.id === id)
    if (!pen) continue
    if (mendPriceM(pen) > park.cashM + 1e-9) continue
    const g = whole.pens.find((p) => p.pen.id === id)!.guests
    if (!top || g > top.guests) top = { id, guests: g }
  }
  return top ? { type: 'mend', id: top.id } : null
}

const count = (park: FbPark, s: SpeciesId): number => park.pens.filter((p) => p.species === s).length

/**
 * R148: the plot on offer bought, and the pen its land then takes that brings most guests a $M (land and pen
 * together), with the cash left after the plot; null when no plot is on offer, its price is beyond the cash, or no
 * pen on the new land adds guests.
 */
export function landPlan(park: FbPark): { plot: number; buy: Action; place: Action; gain: number; priceM: number; rate: number } | null {
  const offer = plotOnOffer(park)
  if (!offer || offer.priceM > park.cashM + 1e-9) return null
  const buy: Action = { type: 'land' }
  const bought = act(park, buy)
  if (!bought.ok) return null
  const after = bought.park
  const edge = maxXOf(park)
  const opts = penOptions(after, unlockedSpecies(after).filter((s) => animalPriceM(after, s) <= after.cashM), (s) => letterFence(after, s), Infinity)
    .filter((a) => a.type === 'pen' && xOf(a.corner) + sideOf(a.species) - 1 > edge)
  const top = best(after, opts, (g, p) => g() / Math.max(p, 1e-9), 0, 16), gain = top?.gain() ?? 0
  if (!top || gain <= 0) return null
  const priceM = offer.priceM + top.priceM
  return { plot: offer.plot, buy, place: top.action, gain, priceM, rate: gain / priceM }
}

/** R148: every platform the player could upgrade now: a seen pen's with no tower, or a tower that can take its second tier. */
function towerOptions(park: FbPark): Action[] {
  if (openTo(park) < TOWER.round) return []
  const r = reading(park)
  const up = new Set(r.towers.filter((t) => t.canUpgrade).map((t) => t.pen))
  return r.pens.filter((p) => p.seen && !p.broken && (!p.pen.tower || up.has(p.pen.id))).map((p) => ({ type: 'tower', id: p.pen.id }))
}

/** R148: the upgrade that adds most guests at a price the cash pays, named with its pack's mark; null when none adds any. */
function towerClick(park: FbPark): Omit<Advice, 'project'> | null {
  const top = best(park, towerOptions(park), (g) => g(), 0, 40)
  if (!top || top.gain() <= 0 || top.action.type !== 'tower') return null
  const id = top.action.id
  const after = act(park, top.action)
  if (!after.ok) return null
  const t = reading(after.park).towers.find((x) => x.pen === id)!
  return { need: { kind: 'tower', pen: id, tag: t.tag!, tier: t.tier }, click: top.action }
}

/**
 * Core rule 31: the animal that brings a scene nearer where scenes are in force: first one that makes a
 * scene a species short (the hand's gold lines would read 3 of 3), then, up to ADVISOR.sceneShort
 * species short, one that adds a species to a spot that has one (2 of 3), at the cheapest such spot
 * the cash can pay for. Null when scenes are not in force or no spot is that near a scene.
 */
function sceneClick(park: FbPark): { advice: Omit<Advice, 'project'>; rate: number } | null {
  if (openTo(park) < STAR_ROUND.scenes) return null
  const scenes = scenesOver(park)
  for (let short = 1; short <= ADVISOR.sceneShort; short++) {
    const want = SCENE_SPECIES - short + 1
    let top: { a: Action; species: SpeciesId; scene: SceneProgress; rate: number } | null = null
    for (const species of unlockedSpecies(park)) {
      if (animalPriceM(park, species) > park.cashM) continue
      const adds = (a: Action, t: Tag): boolean => {
        if (a.type !== 'pen') return false
        const spot = spotOf(species, a.corner, a.turn)
        return scenes(spot, t) === want - 1 && scenes(spot, t, species) === want
      }
      const spots = penOptions(park, [species], (s) => letterFence(park, s), 400, true).filter((a) => FB_SPECIES[species].tags.some((t) => adds(a, t)))
      for (const a of spots.slice(0, 6)) {
        if (beyondPurse(park, a)) continue
        const p = act(park, a)
        if (!p.ok || p.priceM > park.cashM + 1e-9 || a.type !== 'pen') continue
        const made = scenesAt(p.park, species, spotOf(species, a.corner, a.turn)).find((sc) => sc.have >= want && adds(a, sc.tag))
        if (!made) continue
        // R148: a pack made must take a tower on the new platform (its species seen, in its view), and is worth
        // the animal's guests and the tower's together, a $M of both (the tower's price paid later from the takings).
        const t = short === 1 ? act({ ...p.park, cashM: Infinity }, { type: 'tower', id: park.nextId }) : null
        if (short === 1 && !t?.ok) continue
        const rate = gainOf(park, t?.ok ? t.park : p.park) / Math.max(p.priceM + (t?.ok ? t.priceM : 0), 1e-9)
        if (top && rate <= top.rate) continue
        top = { a, species, scene: made, rate }
      }
    }
    if (top) return { advice: { need: { kind: 'animal', species: top.species, scene: top.scene }, click: top.a }, rate: top.rate }
  }
  return null
}

/**
 * The advisor's named sale (round three, step 5): when nothing on offer fits anywhere, the pen whose
 * ground, sold and freed, takes the first animal of `ranked` that can stand there for the most guests
 * gained, with the cash the sale leaves. Never a pen broken in the night (it mends), never at a loss.
 */
function saleForRoom(park: FbPark, ranked: readonly SpeciesId[]): { species: SpeciesId; sale: Action & { type: 'sell' }; place: Action } | null {
  const now = reading(park).guests
  const pens = reading(park).pens.filter((p) => !p.broken)
  for (const species of ranked) {
    let top: { sale: Action & { type: 'sell' }; place: Action; gain: number } | null = null
    for (const p of pens) {
      const sale = { type: 'sell', id: p.pen.id } as const
      const sold = act(park, sale)
      if (!sold.ok) continue
      const choice = best(sold.park, penOptions(sold.park, [species], (s) => letterFence(sold.park, s), 20), (g) => g())
      if (!choice) continue
      const gain = reading(sold.park).guests + choice.gain() - now
      if (gain > 0 && (!top || gain > top.gain)) top = { sale, place: choice.action, gain }
    }
    if (top) return { species, sale: top.sale, place: top.place }
  }
  return null
}

// ------------------------------------------------------------------ the quick estimate

interface Spot {
  readonly corner: number
  readonly turn: Turn
  readonly front: number
  readonly back: number
  /** $M the path and lane would cost by the cached fields. */
  readonly layM: number
  /** Lane steps from a yard its back would be, -1 when no lane would reach or lanes do not exist yet. */
  readonly steps: number
  /** No works, laid or about to be, within the unspoilt distance of its front. */
  readonly clear: boolean
}

/** The squares a staff path would be laid on to one, and the first there is that it comes from; -1 where none can. */
function offLane(lanes: Field, kind: Uint8Array, to: number): { readonly route: readonly number[]; readonly from: number } {
  const way = routeTo(lanes, to), all = way ? [...way.cells, way.root] : [], at = all.findIndex((c) => isLane(kind[c]!))
  return { route: at < 0 ? all : all.slice(0, at), from: at < 0 ? -1 : all[at]! }
}
/** Every corner and turn a square of `side` could stand at, by the laying fields; estimates, the hand decides. */
/** `keep` false: the ground the player keeps for the Ice Age counts as free (04 9's judge of a sensible click). */
function spotsFor(base: FbPark, side: number, isPen: boolean, ignore = -1, keep = true): Spot[] {
  // A move is estimated on the park with the part taken up, so a pen that boxes the lab in can find
  // the spots its own going frees.
  const park = ignore >= 0 ? lifted(base, ignore) : base
  const maxX = maxXOf(park)
  const pathF = cachedField(park, 'path')
  const lanes = isPen && hasKeepers(park)
  const laneF = lanes ? cachedField(park, 'lane') : null
  const keeper = lanes ? keeperSteps(park) : null
  const works = isPen && mindsWorks(park) ? worksMask(park) : null
  // R128 (1): the ground the player marked out for the mammoths is kept (planGround).
  const kept = keep ? planGround(base) : null
  const { kind, terrain, owner } = park
  const free = (c: number): boolean => c >= 0 && xOf(c) <= maxX && !kept?.[c] && groundTakes(terrain[c]!, isPen) && (kind[c] === KIND.free || (ignore >= 0 && owner[c] === ignore))
  const endOk = (c: number): boolean => c >= 0 && xOf(c) <= maxX && !kept?.[c] && terrain[c] !== 'ridge' && !isSolid(kind[c]!)
  const r = STARS.unspoiltCells
  const out: Spot[] = []
  for (let y = 0; y + side <= H; y++) {
    for (let x = 0; x + side - 1 <= maxX; x++) {
      const corner = y * W + x
      let ok = true
      for (let dy = 0; dy < side && ok; dy++) for (let dx = 0; dx < side && ok; dx++) if (!free(corner + dy * W + dx)) ok = false
      if (!ok) continue
      if (isPen && ringOf(corner, side).some((c) => kind[c] === KIND.pen && !(ignore >= 0 && owner[c] === ignore))) continue
      for (const turn of TURNS) {
        const { front, back } = endsOf(corner, side, turn)
        if (!endOk(front)) continue
        const pathM = pathF.dist[front]!
        if (pathM === Infinity) continue
        if (isPen && !endOk(back)) continue
        if (!laneF || !keeper) { out.push({ corner, turn, front, back, layM: pathM, steps: -1, clear: false }); continue }
        const laneM = laneF.dist[back]!
        if (laneM === Infinity) continue
        const { route, from } = offLane(laneF, kind, back)
        const steps = from >= 0 && keeper[from]! >= 0 ? keeper[from]! + route.length : -1
        let clear = works !== null && !route.some((z) => cheb(z, front) <= r)
        for (let yy = yOf(front) - r; yy <= yOf(front) + r && clear; yy++) {
          for (let xx = xOf(front) - r; xx <= xOf(front) + r && clear; xx++) {
            if (xx >= 0 && yy >= 0 && xx < W && yy < H && works![yy * W + xx]) clear = false
          }
        }
        out.push({ corner, turn, front, back, layM: pathM + laneM, steps, clear })
      }
    }
  }
  return out
}

/** True when a pen of the species fits somewhere in the open parcels (money aside). */
export function fitsAnywhere(park: FbPark, species: SpeciesId, keep = true): boolean {
  const rich: FbPark = { ...park, cashM: Infinity }
  return spotsFor(park, sideOf(species), true, -1, keep).some((s) => act(rich, { type: 'pen', species, corner: s.corner, turn: s.turn, fence: 'wire' }).ok)
}

/** The stars a spot would give this species, by the estimate. */
function starsFor(park: FbPark, s: SpeciesId, spot: Spot): 1 | 2 | 3 {
  if (!hasKeepers(park) || spot.steps < 0 || spot.steps > FB_SPECIES[s].reach) return 1
  return mindsWorks(park) && spot.clear ? 3 : 2
}

const estGuests = (park: FbPark, s: SpeciesId, stars: number, fence: FenceKind): number =>
  FB_SPECIES[s].crowd * STAR_SHARE[stars]! * NOVELTY[Math.min(count(park, s), NOVELTY.length - 1)]! * FB_FENCE[fence].view

/** Guests a day more once a click is done: the whole of the park read again as it leaves it, so only for who chooses by it (D217). */
const gainOf = (park: FbPark, after: FbPark): number => reading(after).guests - reading(park).guests

interface Choice {
  readonly action: Action
  readonly priceM: number
  readonly gain: () => number
  readonly score: number
}

/** Asks the hand about each action and keeps the best by `score`; actions the hand refuses or the cash cannot pay drop out. */
type Score = (gain: () => number, priceM: number, action: Action) => number

function best(park: FbPark, actions: readonly Action[], score: Score, reserveM = 0, enough = 16): Choice | null {
  let top: Choice | null = null, topScore = -Infinity, asked = 0
  for (const action of actions) {
    if (asked >= enough) break
    if (beyondPurse(park, action)) continue
    const p = act(park, action)
    if (!p.ok) continue
    asked++
    if (p.priceM > park.cashM - reserveM + 1e-9) continue
    if (advising && ADVISOR.keepsTheAct && breaksTheAct(park, p.park)) continue
    const gain = (): number => gainOf(park, p.park), s = score(gain, p.priceM, action)
    if (s > topScore) { topScore = s; top = { action, priceM: p.priceM, gain, score: s } }
  }
  return top
}

/** True while the advisor reads the park (advice): ADVISOR's core seventeen rules are his, not the optimiser's or the careful player's. */
let advising = false
let fixing = false
/**
 * Core seventeen: a part that leaves a section of the Act unmet that the park met (a pen whose path
 * no station covers) shuts the park, unless the cash left then pays the part that meets it.
 */
function breaksTheAct(park: FbPark, after: FbPark): boolean {
  if (fixing) return false
  const now = reading(park).breaches
  const s = breachesOf(after).find((b) => !now.includes(b))
  if (!s) return false
  fixing = true
  try {
    const fix = meetSection(after, s, 'follower', false)
    const f = fix ? act(after, fix) : null
    return !f?.ok || f.priceM > after.cashM + 1e-9 || breachesOf(f.park).includes(s)
  } finally {
    fixing = false
  }
}

/** The best of several groups' best choices by `score`. */
function topOf(choices: readonly (Choice | null)[]): Choice | null {
  let top: Choice | null = null
  for (const c of choices) if (c && (!top || c.score > top.score)) top = c
  return top
}

/** New pens of the given species, best `limit` by estimated guests per $M. */
export function penOptions(park: FbPark, species: readonly SpeciesId[], fenceOf: (s: SpeciesId) => FenceKind, limit: number, byPrice = false, keep = true): Action[] {
  const cands: { a: Action; est: number }[] = []
  const land = (s: SpeciesId): number => exact.square(sideOf(s)) * FB_PLAYERS.landM
  const bySide = new Map<number, Spot[]>(), scenes = scenesOver(park)
  for (const s of species) {
    const side = sideOf(s)
    if (!bySide.has(side)) bySide.set(side, spotsFor(park, side, true, -1, keep))
    const fence = fenceOf(s)
    const base = animalPriceM(park, s) + FB_FENCE[fence].priceM
    for (const spot of bySide.get(side)!) {
      const stars = starsFor(park, s, spot)
      let g = estGuests(park, s, stars, fence)
      if (openTo(park) >= STAR_ROUND.scenes) {
        // A scene pays a quarter to each of its three pens: count the tags the spot would complete.
        for (const tag of FB_SPECIES[s].tags) if (scenes(spot.front, tag, s) >= 3) g += SCENE_BONUS * 3 * FB_SPECIES[s].crowd * STAR_SHARE[stars]! * 0.7
      }
      cands.push({ a: { type: 'pen', species: s, corner: spot.corner, turn: spot.turn, fence }, est: byPrice ? -(base + spot.layM) - spot.corner * 1e-6 : g / (base + spot.layM + land(s)) })
    }
  }
  cands.sort((a, b) => b.est - a.est)
  return cands.slice(0, limit).map((c) => c.a)
}

/** Moves of one pen, best `limit` by estimated stars, then price. */
function moveOptions(park: FbPark, pen: FbPen, limit: number, want: number, keep = true): Action[] {
  const spots = spotsFor(park, sideOf(pen), true, pen.id, keep)
  return spots
    .map((spot) => ({ spot, stars: starsFor(park, pen.species, spot) }))
    .filter((o) => o.stars >= want)
    .sort((a, b) => b.stars - a.stars || a.spot.layM - b.spot.layM)
    .slice(0, limit)
    .map((o): Action => ({ type: 'move', id: pen.id, corner: o.spot.corner, turn: o.spot.turn }))
}

/** Buildings of a kind at spots ordered by `rank` (lower first), `limit` of them. */
function buildingOptions(park: FbPark, kind: PlaceableBuilding, rank: (spot: Spot) => number, limit: number, ignore = -1): Action[] {
  return spotsFor(park, BUILDING_SIDE, false, ignore)
    .map((spot) => ({ spot, r: rank(spot) }))
    .filter((o) => Number.isFinite(o.r))
    .sort((a, b) => a.r - b.r || a.spot.corner - b.spot.corner)
    .slice(0, limit)
    .map((o): Action => (ignore >= 0 ? { type: 'move', id: ignore, corner: o.spot.corner, turn: o.spot.turn } : { type: 'building', kind, corner: o.spot.corner, turn: o.spot.turn }))
}

const centreDist = (corner: number, x: number, y: number): number => exact.hypot2(xOf(corner) + 1 - x, yOf(corner) + 1 - y)

/** Path cells a station at `corner` would cover, of those uncovered. */
function covers(corner: number, uncovered: readonly number[]): number {
  const cx = xOf(corner) + 1, cy = yOf(corner) + 1, r2 = exact.square(ACT.radiusCells)
  let n = 0
  for (const c of uncovered) if (exact.square(xOf(c) + 0.5 - cx) + exact.square(yOf(c) + 0.5 - cy) <= r2) n++
  return n
}

/** Path cells' distance in cells from the nearest path cell to a corner. */
function nearPath(park: FbPark, corner: number): number {
  let bestD = 99
  for (let c = 0; c < N; c++) if (park.kind[c] === KIND.path || park.kind[c] === KIND.under) bestD = Math.min(bestD, cheb(c, corner))
  return bestD
}

// ------------------------------------------------------------------ the Act, three ways

/**
 * 04 3.9: when no new part meets a section, the advisor offers the move. Tries moving each
 * building of `kind` to where the hand shows the section met, cheapest first.
 */
function moveToMeet(park: FbPark, section: SectionId, kind: PlaceableBuilding | 'pen'): Action | null {
  let top: { a: Action; price: number } | null = null
  const things: { id: number; side: number; isPen: boolean }[] = kind === 'pen'
    ? park.pens.map((p) => ({ id: p.id, side: sideOf(p), isPen: true }))
    : buildingsOf(park, kind).map((b) => ({ id: b.id, side: BUILDING_SIDE, isPen: false }))
  for (const t of things) {
    for (const spot of spotsFor(park, t.side, t.isPen, t.id)) {
      const a: Action = { type: 'move', id: t.id, corner: spot.corner, turn: spot.turn }
      const p = preview(park, a)
      if (!p.ok || p.priceM > park.cashM || p.reading.breaches.includes(section)) continue
      if (!top || p.priceM - p.guestsDelta * 0.01 < top.price) top = { a, price: p.priceM - p.guestsDelta * 0.01 }
    }
  }
  return top?.a ?? null
}

type Style = PlayerName

function meetSection(park: FbPark, section: SectionId, style: Style, fallback = true): Action | null {
  const r = reading(park)
  const keepGuests: Score = (gain, priceM) => (style === 'follower' ? -priceM : gain() * 10 - priceM)
  switch (section) {
    case 's4': {
      const top = [...r.pens].sort((a, b) => b.guests - a.guests)[0]
      const vc = doorOf(park.buildings[0]!)
      const rank = (s: Spot): number => {
        if (style === 'optimiser' && top) return cheb(s.corner, top.pen.corner) // beside the best pen: it halves that pen's breakouts
        if (style === 'careful') {
          const hunters = park.pens.filter((p) => FB_SPECIES[p.species].tags.includes('hunter'))
          if (hunters.some((p) => cheb(p.corner, s.corner) < 6)) return Infinity
        }
        return cheb(s.corner, vc)
      }
      return best(park, buildingOptions(park, 'control', rank, 60), keepGuests, 0, 12)?.action ?? null
    }
    case 's7': {
      const unc = uncoveredPath(park)
      const opts = buildingOptions(park, 'station', (s) => {
        const n = covers(s.corner, unc)
        if (n === 0) return Infinity
        return -n * 100 + (style === 'careful' ? nearPath(park, s.corner) * 10 : style === 'follower' ? nearPath(park, s.corner) : 0)
      }, style === 'optimiser' ? 60 : 30)
      if (style === 'optimiser') {
        // Fewest stations: of the spots that cover nearly the most, the one guests mind least.
        const mostCover = Math.max(0, ...opts.map((a) => (a.type === 'building' ? covers(a.corner, unc) : 0)))
        const near = opts.filter((a) => a.type === 'building' && covers(a.corner, unc) >= mostCover * 0.9)
        return best(park, near, (g, p) => g() * 10 - p)?.action ?? null
      }
      return best(park, opts, keepGuests, 0, 3)?.action ?? (fallback ? moveToMeet(park, 's7', 'station') ?? moveToMeet(park, 's7', 'pen') : null)
    }
    case 's14': {
      const control = buildingsOf(park, 'control')[0]
      if (!control) return null
      const cx = xOf(control.corner) + 1, cy = yOf(control.corner) + 1
      const opts = buildingOptions(park, 'shelter', (s) => {
        const d = centreDist(s.corner, cx, cy)
        return d < ACT.radiusCells ? Infinity : style === 'optimiser' ? 0 : d
      }, 60)
      return best(park, opts, keepGuests, 0, style === 'optimiser' ? 16 : 4)?.action ?? (fallback ? moveToMeet(park, 's14', 'shelter') ?? moveToMeet(park, 's14', 'control') : null)
    }
    case 's9': {
      const pen = largePens(park).find((p) => p.fence === 'wire')
      const a: Action | null = pen ? { type: 'fence', id: pen.id, fence: style === 'careful' ? 'moat' : 'electric' } : null
      return a && act(park, a).ok ? a : null
    }
    case 's11': {
      const stations = buildingsOf(park, 'station')
      const need = weaponsNeeded(park) - weaponsHeld(park)
      const big = largePens(park)[0]
      if (!stations.length || !big || need <= 0) return null
      const armoury = stations.find((s) => s.armoury)
      if (style === 'careful' && !armoury) {
        const near = [...stations].sort((a, b) => cheb(a.corner, big.corner) - cheb(b.corner, big.corner))[0]!
        const a: Action = { type: 'certify', id: near.id, weapons: need }
        if (act(park, a).ok) return a
      }
      const a: Action = { type: 'certify', id: (armoury ?? stations[0]!).id, weapons: need }
      return act(park, a).ok ? a : null
    }
  }
}

/**
 * When neither a new part nor a move meets a section, the room has to come from a pen: move it
 * aside, or sell it, whichever lets the section be met for the fewest guests lost. Two clicks,
 * planned as one. Core seventeen: the pen's move comes first, since the advisor otherwise sold
 * a pen it could have kept.
 */
function sellToMeet(park: FbPark, section: SectionId, style: Style, memo: Memo): Action | null {
  const r = reading(park)
  const before = r.counted
  type Room = { first: Action; place: Action; loss: number }
  let top = null as Room | null
  const consider = (first: Action): void => {
    const done = act(park, first)
    if (!done.ok || done.priceM > park.cashM + 1e-9) return
    const place = meetSection(done.park, section, style, false)
    if (!place) return
    const p = preview(done.park, place)
    if (!p.ok || p.priceM > done.park.cashM + 1e-9 || p.reading.breaches.includes(section)) return
    if (p.reading.pens.some((x) => x.broken && !r.pens.find((y) => y.pen.id === x.pen.id)?.broken)) return
    const loss = before - p.reading.counted
    if (!top || loss < top.loss) top = { first, place, loss }
  }
  const pens = r.pens.filter((p) => !p.broken).sort((a, b) => a.guests - b.guests || a.pen.id - b.pen.id)
  if (style === 'follower' && ADVISOR.roomByMove > 0) for (const pen of pens) for (const m of moveOptions(park, pen.pen, ADVISOR.roomByMove, 1)) consider(m)
  for (const pen of pens) {
    if (top && pen.guests >= top.loss) break
    consider({ type: 'sell', id: pen.pen.id })
  }
  if (!top) return null
  memo.next = top.place
  return top.first
}

// ------------------------------------------------------------------ the three players

/** A yard that would feed the pen: spots near its back, the hand checks the bowl fills. */
export function feedPen(park: FbPark, penId: number, style: Style): Action | null {
  const pen = park.pens.find((p) => p.id === penId)!
  const { back } = penEnds(pen)
  const fromBack = back >= 0 && isLane(park.kind[back]!) ? stepsFrom(park, [back], isLane) : null
  const opts = buildingOptions(park, 'yard', (s) => {
    const d = cheb(s.front, back)
    if (fromBack) {
      // The lane steps the yard's door would be from this back, by the lane it would lay.
      const laneF = cachedField(park, 'lane')
      const { route, from } = offLane(laneF, park.kind, s.front)
      const steps = from >= 0 && fromBack[from]! >= 0 ? fromBack[from]! + route.length : 99
      if (steps > FB_SPECIES[pen.species].reach) return Infinity
      return style === 'follower' ? d : steps
    }
    return d
  }, style === 'follower' ? 12 : 30)
  const kept = (of: FbPark): boolean => pensOf(of).base.some((b) => b.pen.id === penId && b.kept)
  let top: Action | null = null, topScore = -Infinity
  for (const a of kept(park) ? [] : opts) {
    if (beyondPurse(park, a)) continue
    const p = act(park, a)
    if (!p.ok || p.priceM > park.cashM + 1e-9 || !kept(p.park)) continue
    const s = style === 'follower' ? -p.priceM : gainOf(park, p.park) * 10 - p.priceM
    if (s > topScore) { topScore = s; top = a }
  }
  return top
}

/** Moves a pen to where the hand shows it at `want` stars, cheapest first. */
function movePen(park: FbPark, penId: number, want: number, style: Style): Action | null {
  const pen = park.pens.find((p) => p.id === penId)!
  const opts = moveOptions(park, pen, style === 'follower' ? 4 : 10, want)
  const r = best(park, opts, (g, p) => (style === 'follower' ? -p : g() * 10 - p))
  return r && r.gain() > 0 ? r.action : null
}

/**
 * A move that lets a broken pen mend: seen and kept, else at least seen, the cheapest the cash pays.
 * A broken pen draws nobody until it mends, so `movePen`'s gain in guests never finds one.
 */
function mendingMove(park: FbPark, penId: number): Action | null {
  const pen = park.pens.find((p) => p.id === penId)!
  let seenOnly: Action | null = null
  for (const a of moveOptions(park, pen, 8, 1)) {
    const o = act(park, a)
    if (!o.ok || o.priceM > park.cashM + 1e-9) continue
    const r = readPark(o.park).pens.find((x) => x.pen.id === penId)!
    if (r.seen && r.kept) return a
    if (r.seen) seenOnly ??= a
  }
  return seenOnly
}

function follower(park: FbPark, memo: Memo, pays = true): Action | null {
  const then = planned(park, memo)
  if (then) return then
  const { need, click, project } = advice(park, pays)
  const key = (s: string): boolean => {
    const k = `${park.round}:${park.day}:${s}:${park.pens.length}:${park.buildings.length}`
    if (memo.tried.has(k)) return false
    memo.tried.add(k)
    return true
  }
  switch (need.kind) {
    case 'section': return key(need.section) ? click ?? sellToMeet(park, need.section, 'follower', memo) : null
    case 'bowl': return key(`bowl${need.pen}`) ? click : null
    case 'path': return key(`path${need.pen}`) ? click : null
    case 'mend': return click
    case 'eye': return project ?? (key(`eye${need.pen}`) ? click : null)
    case 'animal': case 'tower': return click
    case 'land': memo.next = advice(park, pays).then ?? null; return click
    // "Nothing fits. Sell the pen that draws least to make room": only when the room pays; else the Ice Age's next part.
    case 'no-room':
      if (click && key(`room${need.sell}`)) { memo.next = advice(park, pays).then ?? null; return click }
      return makeRoom(park, memo) ?? project
    case 'save': case 'open': return project
  }
}

/** Guests a day per $M, counting the ground a part covers at FB_PLAYERS.landM a cell. */
const landRatio = (park: FbPark): Score => (gain, priceM, action) => {
  const cells = action.type === 'pen' ? exact.square(sideOf(action.species)) : action.type === 'building' ? exact.square(BUILDING_SIDE) : 0
  const cost = priceM + cells * FB_PLAYERS.landM
  return cost <= 0 ? gain() * 100 + park.cashM * 0 : gain() / cost
}

function optimiser(park: FbPark, memo: Memo): Action | null {
  const then = planned(park, memo)
  if (then) return then
  const r = reading(park)
  if (r.breaches.length) {
    const k = `${park.day}:${r.breaches[0]}:${park.buildings.length}:${park.pens.length}`
    if (!memo.tried.has(k)) { memo.tried.add(k); const a = meetSection(park, r.breaches[0]!, 'optimiser') ?? sellToMeet(park, r.breaches[0]!, 'optimiser', memo); if (a) return a }
  }
  // Short of the demand, a click that closes the gap on its own is worth most, the cheapest of
  // them; otherwise the most guests the cash can buy now. Past the demand, guests per dollar,
  // counting the ground, and only a good buy.
  const gap = ROUNDS[park.round]!.guests - r.counted
  const short = gap > 0
  const perDollar = landRatio(park)
  const ratio: Score = (g, p, a) => (short && g() >= gap ? 100000 - p : short ? g() + perDollar(g, p, a) : perDollar(g, p, a))
  const moves: Action[] = []
  for (const p of r.pens) if (p.stars < 3 && p.lack !== null) moves.push(...moveOptions(park, p.pen, 4, p.stars + 1))
  const yards: Action[] = []
  for (const h of r.pens.filter((p) => p.lack === 'bowl').slice(0, 2)) { const y = feedPen(park, h.pen.id, 'optimiser'); if (y) yards.push(y) }
  const top = topOf([
    best(park, penOptions(park, unlockedSpecies(park), (s) => letterFence(park, s), 60), ratio, 0, 24),
    best(park, moves, ratio),
    best(park, yards, ratio),
    best(park, towerOptions(park), ratio, 0, 40),
  ])
  // R148: the plot on offer, and the pen its land takes, scored as one buy (land and pen together).
  const land = landPlan(park)
  const landScore = land ? ratio(() => land.gain, land.priceM, land.place) : -Infinity
  if (land && landScore > (top?.score ?? -Infinity) && (short || landScore >= FB_PLAYERS.optimiserMinRatio)) { memo.next = land.place; return land.buy }
  if (top && top.gain() > 0 && (short || top.score >= FB_PLAYERS.optimiserMinRatio)) return top.action
  // With nothing better to buy, the Ice Age's next part (04 8).
  if (r.counted < ROUNDS[park.round]!.guests) return makeRoom(park, memo) ?? stakeClick(park)
  return stakeClick(park)
}

/** When nothing fits: sell the pen that draws least, once a round (04 3.9). */
function makeRoom(park: FbPark, memo: Memo): Action | null {
  const plan = replan(park)
  if (!plan) return null
  memo.next = plan.place
  return plan.sale
}

/** The click a sale made room for, if the hand still takes it. */
function planned(park: FbPark, memo: Memo): Action | null {
  const next = memo.next
  memo.next = null
  return next && act(park, next).ok ? next : null
}

/**
 * 04 3.9 on a full site: sell a pen that draws little, when the ground it frees takes an animal the
 * cash can pay that draws more. Returns the sale, the first click of the two; the second is the
 * pen the player would then place anyway. Never offered at a loss, so it cannot cycle.
 */
export function replan(park: FbPark): { sale: Action; place: Action } | null {
  const r = reading(park)
  if (r.pens.length < 3) return null
  // A pen broken in the night draws nothing today and mends by itself once kept (04 8.5): not a pen to sell.
  for (const weak of r.pens.filter((p) => !p.broken).sort((a, b) => a.guests - b.guests || a.pen.id - b.pen.id).slice(0, 3)) {
    const sale: Action = { type: 'sell', id: weak.pen.id }
    const sold = act(park, sale)
    if (!sold.ok) continue
    const after = sold.park
    const affordable = unlockedSpecies(after).filter((sp) => animalPriceM(after, sp) <= after.cashM)
    for (const a of penOptions(after, affordable, (sp) => letterFence(after, sp), 30)) {
      if (beyondPurse(after, a)) continue
      const p = preview(after, a)
      if (p.ok && p.priceM <= after.cashM && reading(p.after).guests > r.guests) return { sale, place: a }
    }
  }
  return null
}

function careful(park: FbPark, memo: Memo): Action | null {
  const then = planned(park, memo)
  if (then) return then
  const r = reading(park)
  if (r.breaches.length) {
    const k = `${park.day}:${r.breaches[0]}:${park.buildings.length}:${park.pens.length}`
    if (!memo.tried.has(k)) { memo.tried.add(k); const a = meetSection(park, r.breaches[0]!, 'careful') ?? sellToMeet(park, r.breaches[0]!, 'careful', memo); if (a) return a }
  }
  const fence = (s: SpeciesId): FenceKind => (FB_SPECIES[s].tags.includes('hunter') ? 'moat' : 'wire')
  // R148: the careful player buys the plot on offer once the round's demand is met and the cash pays it and his
  // land reserve, or short of it when no animal he would keep fits anywhere.
  const offer = plotOnOffer(park)
  const met = r.counted >= ROUNDS[park.round]!.guests
  if (offer && met && park.cashM >= offer.priceM + FB_PLAYERS.carefulLandReserveM) return { type: 'land' }
  const hungry = r.pens.find((p) => p.lack === 'bowl')
  if (hungry && !memo.tried.has(`feed:${hungry.pen.id}:${park.pens.length}`)) {
    memo.tried.add(`feed:${hungry.pen.id}:${park.pens.length}`)
    const a = feedPen(park, hungry.pen.id, 'careful') ?? movePen(park, hungry.pen.id, 2, 'careful')
    if (a) return a
  }
  const grazers = unlockedSpecies(park).filter((s) => !FB_SPECIES[s].tags.includes('hunter'))
  const allGrazers = grazers.every((s) => count(park, s) > 0)
  const allow = unlockedSpecies(park).filter((s) => !FB_SPECIES[s].tags.includes('hunter') || (allGrazers && count(park, s) < 1))
  const short = r.counted < ROUNDS[park.round]!.guests
  const ratio = landRatio(park)
  const moves: Action[] = []
  for (const p of r.pens) if (p.stars < 3 && p.lack === 'eye') moves.push(...moveOptions(park, p.pen, 3, 3))
  const reserve = short ? 0 : FB_PLAYERS.carefulReserveM
  const top = topOf([best(park, penOptions(park, allow, fence, 60), ratio, reserve), best(park, moves, ratio, reserve), best(park, towerOptions(park), ratio, reserve, 40)])
  if (top && top.gain() > 0 && (short || top.score >= FB_PLAYERS.carefulMinRatio)) return top.action
  // Beyond the letter: moats for every hunter, a second armoury, a station near every path.
  for (const p of park.pens) if (FB_SPECIES[p.species].tags.includes('hunter') && p.fence !== 'moat' && park.cashM >= 12) return { type: 'fence', id: p.id, fence: 'moat' }
  if (park.round >= 4 && largePens(park).length && park.cashM >= 18) {
    const plain = buildingsOf(park, 'station').filter((s) => !s.armoury)
    if (buildingsOf(park, 'station').filter((s) => s.armoury).length < 2 && plain.length) return { type: 'certify', id: plain[plain.length - 1]!.id, weapons: 3 }
  }
  if (park.round >= 3 && park.cashM >= 18 && buildingsOf(park, 'station').length < 5 && !memo.tried.has(`st:${park.pens.length}`)) {
    memo.tried.add(`st:${park.pens.length}`)
    const doors = buildingsOf(park, 'station').map(doorOf)
    const steps = stepsFrom(park, doors, (k) => k !== KIND.free && !isSolid(k))
    let far = -1
    for (let c = 0; c < N; c++) if ((park.kind[c] === KIND.path || park.kind[c] === KIND.under) && (steps[c]! < 0 || steps[c]! > 12) && (far < 0 || steps[c]! > steps[far]!)) far = c
    if (far >= 0) {
      const a = best(park, buildingOptions(park, 'station', (s) => cheb(s.corner, far) + nearPath(park, s.corner), 4), (g, p) => g() * 10 - p, FB_PLAYERS.carefulReserveM)
      if (a) return a.action
    }
  }
  if (r.counted < ROUNDS[park.round]!.guests) {
    const land = landPlan(park)
    if (land) { memo.next = land.place; return land.buy }
    return makeRoom(park, memo) ?? stakeClick(park)
  }
  return stakeClick(park)
}

export const PLAYER: Readonly<Record<PlayerName, (park: FbPark, memo: Memo) => Action | null>> = { follower, optimiser, careful }

/**
 * R150: what each player does with his animals beyond the rules, after a click of his (playGame applies it): acts
 * that count only as attention (park.attention), so his night's big one is the animal he cared for. The follower
 * opens each new animal's card and paints his first animal a coat each round; the careful player names each hunter
 * he places; the optimiser does nothing that pays nothing (FB_PLAYERS.coats, carefulNames).
 */
export const TOUCH: Readonly<Record<PlayerName, (before: FbPark, action: Action, after: FbPark) => readonly Action[]>> = {
  follower: (before, action, after) => {
    if (action.type !== 'pen') return []
    const placed = after.pens.find((p) => !before.pens.some((q) => q.id === p.id))
    const out: Action[] = placed ? [{ type: 'look', id: placed.id }] : []
    const first = after.pens[0]
    const coat = FB_PLAYERS.coats[Math.min(after.round, FB_PLAYERS.coats.length - 1)]!
    if (first && first.coat !== coat) out.push({ type: 'paint', id: first.id, coat })
    return out
  },
  careful: (before, action, after) => {
    if (action.type !== 'pen' || !FB_SPECIES[action.species].tags.includes('hunter')) return []
    const placed = after.pens.find((p) => !before.pens.some((q) => q.id === p.id))
    if (!placed) return []
    // Two of his were called Sentry once he had sold one and bought another.
    const worn = new Set(after.pens.map((p) => p.name)), name = FB_PLAYERS.carefulNames.find((x) => !worn.has(x))
    return name === undefined ? [] : [{ type: 'rename', id: placed.id, name }]
  },
  optimiser: () => [],
}

/** R136 (3): the follower who pays for no mend, which waits for the keeper yards' turns. */
export const thriftyFollower = (park: FbPark, memo: Memo): Action | null => follower(park, memo, false)

/**
 * 04 9's "stuck with no sensible move", judged apart from any player: is there one click the cash
 * can pay that adds guests a day? A broken pen mended now (R136), a new pen of any species on offer, a move of a pen short of its
 * stars, a yard for a hungry pen, or a tower (R148). The hand answers each; the estimate only orders the asking.
 */
export function sensibleClick(park: FbPark): Action | null {
  const r = reading(park)
  if (r.breaches.length) return null
  const gains = (a: Action): boolean => {
    if (beyondPurse(park, a)) return false
    const p = preview(park, a)
    return p.ok && p.priceM <= park.cashM + 1e-9 && p.guestsDelta > 0
  }
  // R136 (2): a broken pen mended now draws again today.
  for (const id of park.broken) { const a: Action = { type: 'mend', id }; if (gains(a)) return a }
  const affordable = unlockedSpecies(park).filter((s) => animalPriceM(park, s) <= park.cashM)
  for (const a of penOptions(park, affordable, () => 'wire', 40, false, false)) if (gains(a)) return a
  for (const p of r.pens) if (p.stars < 3 && p.lack !== null) for (const a of moveOptions(park, p.pen, 12, p.stars + 1, false)) if (gains(a)) return a
  for (const p of r.pens.filter((x) => x.lack === 'bowl').slice(0, 3)) { const y = feedPen(park, p.pen.id, 'optimiser'); if (y && gains(y)) return y }
  for (const a of towerOptions(park)) if (gains(a)) return a
  const land = landPlan(park)
  if (land) return land.buy
  return replan(park)?.sale ?? null
}
