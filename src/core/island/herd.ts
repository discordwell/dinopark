/**
 * The herd (07 section 6, rule 8): three numbers a zone and the one the player sets. P prey, R meat-eaters, C what the
 * plants feed (the land's feed plus its ripe fields, divided by the prey's weight), and the keep. The month by hand:
 *   born:   if 2 <= P <= C, floor(b x P x (1 - P/C)); hungry: if P > C, half of (P - C) die, rounded up (all of them
 *           when P < 2 or C = 0);
 *   eaten:  each raptor one small prey a month, a T. rex half a large one, never below the land's cover S;
 *   then:   fed meat-eaters stay, each two fed raptors have one young (a dilophosaurus 0.3 a head, a T. rex none),
 *           half of the unfed die (rounded up); the young count as grown the next month;
 *   last:   a pack above its keep is cut to it (month.ts, rule 8).
 */
import { FIELD, HUNTER, KEEP, PREY, SIGN, TERRAIN } from '../data/island.ts'
import type { Field, Island, OurZone } from './state.ts'

/** A field feeds at the end of the month FIELD.months after the month it was planted in. */
export const fieldRipe = (f: Field, month: number): boolean => month - f.planted >= FIELD.months

/**
 * The month the sign reads the plants at while the player plays a month (R158, data/island.ts `signFields`): sim.mjs's
 * sign shows the plants as the last month's end fed them, so a field shows from the month after it first feeds.
 */
export const signMonth = (island: Pick<Island, 'month' | 'readings'>): number => (island.readings.signFields === 'sim' ? island.month - 1 : island.month)

/** What the zone's plants feed, in small prey, at the end of `month`. */
export const plantsOf = (z: Pick<OurZone, 'terrain' | 'fields'>, month: number): number =>
  TERRAIN[z.terrain].feeds + z.fields.filter((f) => fieldRipe(f, month)).length * FIELD.feeds

/** C: heads of the zone's herd its plants feed (0 with no herd). */
export const capOf = (z: Pick<OurZone, 'terrain' | 'fields' | 'herd'>, month: number): number =>
  z.herd ? Math.floor(plantsOf(z, month) / PREY[z.herd.kind].weight) : 0

export interface HerdStep {
  readonly prey: number
  readonly hunters: number
  readonly born: number
  readonly hungry: number
  readonly eaten: number
  readonly fed: number
  readonly young: number
  readonly starved: number
}

/** Can this pack eat this herd: raptors small prey, a T. rex large. */
const eats = (z: Pick<OurZone, 'herd' | 'pack'>): boolean =>
  !!z.herd && !!z.pack && (HUNTER[z.pack.kind].eats === 'large') === PREY[z.herd.kind].large

/** The month's step for one open zone, before the keep (07 section 6). */
export function herdStep(z: Pick<OurZone, 'terrain' | 'fields' | 'herd' | 'pack'>, month: number): HerdStep {
  const P = z.herd?.n ?? 0
  const R = z.pack?.n ?? 0
  const C = capOf(z, month)
  let born = 0
  let hungry = 0
  // With fewer than 2 prey or nothing to eat, every head the plants cannot feed dies (R158: sim.mjs's reading).
  if (z.herd && P >= 2 && C > 0) {
    if (P <= C) born = Math.floor(PREY[z.herd.kind].b * P * (1 - P / C))
    else hungry = Math.ceil((P - C) / 2)
  } else if (P > C) hungry = P - C
  let eaten = 0
  let fed = 0
  if (z.pack && R > 0 && eats(z)) {
    const n = HUNTER[z.pack.kind].n
    eaten = Math.min(Math.ceil(n * R), Math.max(0, P - TERRAIN[z.terrain].cover))
    fed = Math.min(R, Math.floor(eaten / n))
  }
  const young = z.pack && fed >= 2 ? Math.floor(HUNTER[z.pack.kind].young * fed) : 0
  const unfed = R - fed
  const starved = unfed - Math.floor(unfed / 2)
  return { prey: Math.max(0, P + born - hungry - eaten), hunters: fed + young + Math.floor(unfed / 2), born, hungry, eaten, fed, young, starved }
}

/** 07 section 6, the sign's suggested keep: one raptor for every KEEP.div heads the zone's plants feed, at least KEEP.least. */
export const suggestedKeep = (z: Pick<OurZone, 'terrain' | 'fields' | 'herd'>, month: number): number => Math.max(KEEP.least, Math.floor(capOf(z, month) / KEEP.div))

/** The keep the zone's use carries, or null (off, or a locked zone, which has none). */
export const keepOf = (z: Pick<OurZone, 'use'>): number | null => (z.use.setting === 'locked' ? null : z.use.keep)

/**
 * The sign's arrows (07 section 6): next month's change in prey and meat-eaters if nobody touches the zone, by the same
 * arithmetic with the keep applied. A locked zone does not step.
 */
export function forecast(z: OurZone, month: number): { readonly prey: number; readonly hunters: number } {
  if (z.use.setting === 'locked') return { prey: 0, hunters: 0 }
  const n = herdStep(z, month)
  const keep = keepOf(z)
  const after = keep !== null ? Math.min(n.hunters, keep) : n.hunters
  return { prey: n.prey - (z.herd?.n ?? 0), hunters: after - (z.pack?.n ?? 0) }
}

/**
 * Red heads (07 section 6): a raptor head turns red for each raptor the herd cannot breed for, the raptors beyond the
 * prey's births counted at the herd's size or at half what the plants feed, whichever is smaller. A pack with no prey
 * it can eat is all red; a locked zone shows none.
 */
export function redOf(z: OurZone, month: number): number {
  if (!z.pack || z.use.setting === 'locked') return 0
  const spec = HUNTER[z.pack.kind]
  const C = capOf(z, month)
  const P = z.herd?.n ?? 0
  const canEat = eats(z) && P >= 2 && C > 0
  const at = Math.min(P, Math.floor(C / 2))
  const breeds = canEat ? Math.floor(PREY[z.herd!.kind].b * at * (1 - at / C)) : 0
  return Math.min(z.pack.n, Math.max(0, Math.ceil((Math.ceil(spec.n * z.pack.n) - breeds) / spec.n)))
}

/**
 * Too soon (R161): in how many months a raptor of this pack first starves if nobody touches the zone but for the keep,
 * set at the sign's suggestion at the first red head as the assistant teaches (a keep already set stays), counted from
 * this month's end (0: it starves at this month's end); null if none starves within SIGN.ahead months, with no pack, or
 * in a locked zone. It is the pack's appetite at its keep against the herd's growth, played by the herd's own step.
 */
export function starvesIn(z: OurZone, month: number): number | null {
  if (!z.pack || z.use.setting === 'locked') return null
  let herd = z.herd
  let pack: OurZone['pack'] = z.pack
  let keep = keepOf(z)
  for (let m = 0; m < SIGN.ahead && pack; m++) {
    const at = { ...z, herd, pack }
    if (keep === null && redOf(at, month + m) > 0) keep = suggestedKeep(at, month + m)
    const n = herdStep(at, month + m)
    if (n.starved > 0) return m
    herd = herd && n.prey > 0 ? { kind: herd.kind, n: n.prey } : null
    const h = keep !== null ? Math.min(n.hunters, keep) : n.hunters
    pack = h > 0 ? { kind: pack.kind, n: h } : null
  }
  return null
}
