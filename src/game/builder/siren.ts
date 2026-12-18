/**
 * Unit `park-screens`. A breakout by day as a picture (brochure.md "The daytime siren"): the loose animal
 * outside the bay it broke or the gate it opened, in its alarm ring; the guests near it running and the far
 * ones walking on; the jeep leaving its station with its member's face, crossing the park, and the ending
 * (caught, hurt, put down). The rules decide everything; this only draws what they decided, on the screen's clock.
 */
import { Group } from 'three'
import { batchPack, escapeBay, escapeWalks, loosePieces, scatterGuests, type DayOrder, type SirenGuest } from '../../assets/looks/brochure/index.ts'
import type { PenId, SiteCell } from '../../contract/ids.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { EntityView, GuestView } from '../../contract/view.ts'
import { createEntityLayer } from '../render/entities.ts'

type Point = { readonly x: number; readonly z: number }

/** One breakout on the screen: where it got out, how long ago on the screen's clock, and the team sent, if any. */
export interface LooseShot {
  readonly key: string
  readonly pen: PenId
  readonly species: SpeciesId
  /** Where it got out, in world metres: the open ground beside its fence. */
  readonly at: Point
  /** Screen seconds since the alarm was first drawn. */
  readonly seconds: number
  readonly order?: DayOrder
  /** The station whose parked jeep has left, once a team is sent. */
  readonly station?: SiteCell
}

/** How long an ending plays after the rules resolve the alarm (the packet's 2.4 s). */
export const ENDING_SECONDS = 2.4

export interface Siren {
  /** The entities without what a breakout takes off the plan: the loose animal in its pen and the jeep that left. */
  hide(entities: readonly EntityView[], shots: readonly LooseShot[]): readonly EntityView[]
  /** The still plan with each breakout's bay broken or gate open, laid again only when `planKey` or the breakouts change. */
  cut(plan: readonly EntityView[], planKey: string, shots: readonly LooseShot[]): { readonly pieces: readonly EntityView[]; readonly key: string }
  /** Poses the breakouts' actors for this frame at the view's half-height `h`; returns what moved for the shadow pass and the guests. */
  draw(shots: readonly LooseShot[], h: number): { readonly key: string; readonly at: readonly { readonly at: Point; readonly seconds: number; readonly jeep?: Point }[] }
  /** The walk's guests as the breakouts move them: near ones run, far ones walk on (each from the nearest breakout). */
  scatter(guests: readonly GuestView[], walk: readonly Point[], at: ReturnType<Siren['draw']>['at']): readonly SirenGuest[]
  dispose(): void
}

export function createSiren(parent: Group): Siren {
  const actors = new Group()
  parent.add(actors)
  const layer = createEntityLayer(actors, { packs: { 'animal.gallimimus': batchPack, 'animal.compy': batchPack } })
  let cutDone: { key: string; pieces: readonly EntityView[]; exits: Map<string, ReturnType<typeof escapeBay>['exit']> } | null = null
  let walks: { of: readonly Point[]; walks: ReturnType<typeof escapeWalks> } | null = null
  const exitOf = new Map<string, ReturnType<typeof escapeBay>['exit']>()
  return {
    hide(entities, shots) {
      if (shots.length === 0) return entities
      const gone = new Set(shots.flatMap((s) => [`pen:${s.pen}:animal`, `pen:${s.pen}:animal:loose`, ...(s.station === undefined ? [] : [`jeep:${s.station}`])]))
      return entities.filter((e) => !gone.has(e.key))
    },
    cut(plan, planKey, shots) {
      if (shots.length === 0) return { pieces: plan, key: planKey }
      const key = `${planKey}!${shots.map((s) => `${s.key}:${s.pen}@${s.at.x},${s.at.z}`).join('|')}`
      if (cutDone?.key !== key) {
        let pieces = plan
        const exits = new Map<string, ReturnType<typeof escapeBay>['exit']>()
        // Each cut is fed to the next, so two breakouts of one plan both show.
        for (const s of shots) {
          const bay = escapeBay(pieces, s, s.at)
          pieces = bay.pieces
          exits.set(s.key, bay.exit)
        }
        cutDone = { key, pieces, exits }
      }
      exitOf.clear()
      for (const [k, v] of cutDone.exits) exitOf.set(k, v)
      return { pieces: cutDone.pieces, key }
    },
    draw(shots, h) {
      const pieces: EntityView[] = []
      const at: { at: Point; seconds: number; jeep?: Point }[] = []
      for (const s of shots) {
        const exit = exitOf.get(s.key)
        if (!exit) continue
        const shot = loosePieces({ key: s.key, species: s.species, exit, at: s.at, halfHeight: h, seconds: s.seconds, order: s.order })
        pieces.push(...shot.pieces)
        const jeep = shot.pieces.find((e) => e.asset === 'prop.jeep')?.at
        at.push({ at: s.at, seconds: s.seconds, ...(jeep ? { jeep: { x: jeep.x, z: jeep.z } } : {}) })
      }
      layer.sync(pieces)
      return { key: pieces.map((e) => `${e.key}/${e.asset}/${e.variant ?? 0}`).join('|'), at }
    },
    scatter(guests, walk, at) {
      if (at.length === 0 || guests.length === 0) return guests
      if (walks?.of !== walk) walks = { of: walk, walks: escapeWalks([{ points: walk.map((p) => ({ x: p.x, y: 0, z: p.z })) }]) }
      const each = at.map((a) => scatterGuests(guests, walks!.walks, a.at, a.seconds, a.jeep))
      if (each.length === 1) return each[0]!
      // Several at once: each guest takes the nearest breakout's answer.
      return guests.map((g, i) => {
        let best = 0
        for (let k = 1; k < at.length; k++) if (Math.hypot(g.x - at[k]!.at.x, g.z - at[k]!.at.z) < Math.hypot(g.x - at[best]!.at.x, g.z - at[best]!.at.z)) best = k
        return each[best]![i]!
      })
    },
    dispose() {
      layer.dispose()
      actors.removeFromParent()
    },
  }
}
