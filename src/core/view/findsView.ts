/** What is set where a night's way is emptiest (src/core/journey/finds.ts), as it is seen and heard: from a long way off as it was left, and once he has come to it as its one thing happens. */
import type { BreachState } from '../../contract/breach.ts'
import { STILL_KINDS, type Find, type FindKind, type RoadKind, type StillKind } from '../../contract/journey.ts'
import type { AssetName } from '../../contract/asset-names.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, LampView, OpeningMoment, SoundCue, Vec3 } from '../../contract/view.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { onPiece } from '../breach/ownFolk.ts'
import { isFolkThing } from '../data/folk.ts'
import { FOLK_LIGHTS } from '../data/ownFolk.ts'
import { AT_LIGHTS, BY_HAND, FINDS } from '../data/journey.ts'
import { sinceDone } from '../journey/byHand.ts'
import { LAND } from '../data/land.ts'
import { WARNING, NIGHT_PRINT } from '../data/look.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { canStop, metFor } from '../journey/finds.ts'
import { NIGHT_SIZE } from '../journey/roadThings.ts'
import { rested } from '../land/rests.ts'
import { FIND_PLACES } from '../journey/findPlaces.ts'
import { entity, v3 } from './parkPlan.ts'

/** A point of its own frame in the world: +Z before it. */
const from = (at: Vec2, facing: number, [x, z]: readonly [number, number]): Vec2 => { const [c, s] = [exact.cos(facing), exact.sin(facing)]; return { x: at.x + x * c + z * s, z: at.z - x * s + z * c } }

/** What of a find stands by itself on the ground, with nothing on it that is reckoned from it. */
const STANDS: ReadonlySet<string> = new Set(['left', 'post', 'bench'])

/** How it burns, 0 to 1: steady till he comes, then down and out over its last seconds. */
function burns(kind: FindKind, met: number | null, tick: number): number {
  const over = FINDS.over[kind], shivers = 0.92 + 0.08 * exact.sin(tick * 0.9) * exact.sin(tick * 0.37)
  if (kind === 'balloon') return 1
  if (met === null || met < over * 0.55) return shivers
  if (met >= over) return 0
  // It fails, comes back lower, and goes.
  const k = (met - over * 0.55) / (over * 0.45)
  return exact.sin(tick * (1.1 + 2 * k)) * exact.sin(tick * 0.53) > 0.25 + 0.5 * k ? 0.08 : shivers * (1 - 0.55 * k)
}

/** R386: the battery lamp of whoever left it, still lit, beside each: under the lamps of the tall things, seven metres up, what stood at their feet was black on black (looked at on the page). */
const LEFT_LAMP = { at: [1.15, 0.75], turn: -2.4, over: [0.35, 0.5], high: 1.7, power: 2 } as const
const leftLamp = (i: number, level: BreachLevel, f: { readonly at: Vec2; readonly facing: number }): EntityView => { const p = from(f.at, f.facing, LEFT_LAMP.at); return entity(`find:${i}:left`, 'prop.handlamp', v3(p.x, groundAt(level, p), p.z), { facing: f.facing + LEFT_LAMP.turn }) }
/** Seconds gone by since something stopped that had come to its end before he came out of the gate it stands by (R432). */
const LONG_OVER = 3600
const isStill = (k: FindKind): k is StillKind => (STILL_KINDS as readonly FindKind[]).includes(k)
/** Seconds since he came to it, for what comes to an end by that; null: he has not, or it goes on beside him, for one thing of a night stops as he comes and no more (journey/finds.ts `stopped`). A telephone's is since he lifted it, and it has been put down. */
const endsBy = (b: BreachState, i: number, { kind: k, over: ended }: Find): number | null => {
  // 570, 602, 560: hung up or shut it is over; wound it goes on, till its record is out, and one that had come to its end as well.
  const done = sinceDone(b, i)
  if (done !== null) return k !== 'gramophone' ? done + over(k) : done < BY_HAND.winds.plays ? null : done - BY_HAND.winds.plays + over(k)
  if (ended === true) return LONG_OVER
  return k === 'telephone' ? (b.call?.find === i ? Math.max(0, (b.tick - b.call.at) / TICK_HZ) : null) : k === 'tap' || (canStop(k) && b.stopped !== i) ? null : metFor(b, i)
}
const over =(k: FindKind): number => (k === 'telephone' ? 0 : FINDS.over[k])

/** R386: small ones asleep in the warmth under a lamp: how many, where each lies, and how it goes as he comes: two one way, two the other, each a breath after the last. */
const BROOD = { lie: [[-0.55, 0.1], [0.05, -0.35], [0.5, 0.25], [-0.1, 0.55]], starts: 0.09, pace: 6.4, gone: 3.2 } as const

/** R432: what he set by day for those who sat here, drawn as the garden has it, a small roof for the garden's large one. */
const HIS: Readonly<Record<RoadKind, AssetName>> = { bench: 'garden.bench', lamp: 'garden.lamp', flowers: 'garden.flowers', roof: 'camp.roof' }
/** A piece's colour in its variant, as the garden reads it (looks/brochure/garden/index.ts `pieceVariant`). */
const inkOf = (t: { readonly ink: number }): number => t.ink * 16
/** By day too (game/areas/roadHand.ts): which asset it is, and which of its variants. */
export const roadThingDrawn = (t: { readonly kind: RoadKind; readonly ink: number }): { readonly asset: AssetName; readonly variant: number } => ({ asset: HIS[t.kind], variant: t.kind === 'roof' ? 0 : inkOf(t) })
export const hisByRoad = (level: BreachLevel): EntityView[] => (level.road?.things ?? []).map((t) => { const { asset, variant } = roadThingDrawn(t); return entity(`find:his:${t.by}:${t.kind}`, asset, v3(t.at.x, groundAt(level, t.at), t.at.z), { facing: t.facing, variant, scale: NIGHT_SIZE[t.kind], ...(t.kind === 'lamp' && t.burns !== true ? { clip: 'dead' as const } : {}) }) })
/** His lamps there, with a light as the land's own have. */
export const hisLampsByRoad = (level: BreachLevel): LampView[] => (level.road?.things ?? []).flatMap((t): LampView[] => {
  if (t.kind !== 'lamp') return []
  const y = groundAt(level, t.at)
  return [{ key: `lamp:find:his:${t.by}`, at: v3(t.at.x, y + assetSpec('garden.lamp').size[1] * NIGHT_SIZE.lamp, t.at.z), lightY: y + LAND.lamp.head * NIGHT_SIZE.lamp, colour: 0xffd7a0, on: t.burns === true }]
})

export function findEntities(level: BreachLevel, b: BreachState): EntityView[] {
  return (level.finds ?? []).flatMap((f, i): EntityView[] => {
    const met = endsBy(b, i, f), lit = burns(f.kind, met, b.tick) > 0, seconds = b.tick / TICK_HZ
    const put = (what: string, asset: EntityView['asset'], place: readonly [number, number], turn = 0, more: Parameters<typeof entity>[3] = {}, high = 0): EntityView => { const p = from(f.at, f.facing, place), e = entity(`find:${i}:${what}`, asset, v3(p.x, 0, p.z), { facing: f.facing + turn, ...more }), on = (x: number, z: number): number => groundAt(level, { x, z }); return STANDS.has(what) ? rested(on, e) : { ...e, at: { ...e.at, y: on(p.x, p.z) + high } } }
    const P = FIND_PLACES
    // On his own thing it is drawn with that (scene/ownGarden.ts).
    if (f.on) return []
    if (isStill(f.kind)) {
      const done = met !== null && met >= over(f.kind)
      return [leftLamp(i, level, f), entity(`find:${i}:still`, 'prop.still', v3(f.at.x, groundAt(level, f.at), f.at.z), { facing: f.facing, variant: 2 * STILL_KINDS.indexOf(f.kind) + (done ? 1 : 0), clip: done ? 'dead' : 'on', clipTime: done ? met - over(f.kind) : seconds })]
    }
    if (f.kind === 'brood') return [leftLamp(i, level, f), ...BROOD.lie.flatMap(([x, z], k): EntityView[] => {
      const ran = met === null ? 0 : Math.max(0, met - k * BROOD.starts), way = k % 2 === 0 ? -1 : 1
      if (ran > BROOD.gone) return []
      const p = from(f.at, f.facing, [x + way * ran * BROOD.pace * 0.93, z - ran * BROOD.pace * 0.36])
      return [entity(`find:${i}:small:${k}`, 'animal.compy', v3(p.x, groundAt(level, p), p.z), { facing: ran > 0 ? f.facing + way * 1.94 : f.facing + 1.7 * k, clip: ran > 0 ? 'run' : 'idle', clipTime: ran > 0 ? ran : seconds * 0.35 + k })]
    })]
    if (f.kind === 'lamp') return [put('lamp', 'prop.handlamp', P.lamp.lamp, -Math.PI / 2), put('left', 'prop.left', P.lamp.chair, 0.7)]
    if (f.kind === 'radio') { const crate = P.radio.scale; return [put('crate', 'prop.crate', [0, 0], 0.4, { scale: crate }), put('set', 'prop.radio', [0, 0], 0, { scale: 1.5 }, assetSpec('prop.crate').size[1] * crate)] }
    if (f.kind === 'flare') return [put('flare', 'prop.flare', [0, 0], 0.9, { scale: 1.8, clip: 'burn', clipTime: seconds, variant: lit ? 0 : 1 })]
    // It is let go of as he comes, and the wind has it.
    const up = met === null ? 0 : Math.max(0, met - FINDS.over.balloon), goes = up * up * 0.45
    return [
      put('post', 'prop.lamp', P.balloon.post, 0, { clip: 'on' }), put('bench', 'prop.bench', P.balloon.bench),
      ...(up > 16 ? [] : [put('balloon', 'prop.balloons', [P.balloon.tied[0] + goes * 0.5 + 0.25 * exact.sin(up * 1.7), P.balloon.tied[1] - goes * 0.3], 0.2 * exact.sin(seconds * 1.3), {}, up * 1.7)]),
    ]
  })
}

/** Of the pieces he built for those with something of their own to do, by their ids, those at which it still goes on: the record turns, the water runs (breach/ownFolk.ts). */
export const goesOn = (level: BreachLevel, b: BreachState): readonly number[] => (level.finds ?? []).flatMap((f, i) => { if (!f.on) return []; const met = endsBy(b, i, f); return met !== null && met >= over(f.kind) ? [] : [f.on.piece] })
/** What burns on of them all night: the lantern in his shelters, and the fire where a kettle was put over it that evening. */
export const builtLamps = (level: BreachLevel): LampView[] => (level.own?.pieces ?? []).flatMap((p): LampView[] => {
  const l = p.broken !== true && isFolkThing(p.kind) ? FOLK_LIGHTS[p.kind] : undefined
  if (l === undefined || (p.kind === 'fireplace' && !level.finds?.some((f) => f.on?.piece === p.id))) return []
  const at = onPiece(p, l.at)
  return [{ key: `lamp:own:${p.id}`, at: v3(at.x, p.y, at.z), lightY: p.y + l.up, colour: l.colour, on: true, light: { power: l.power, pool: 'hall' } }]
})

export function findLamps(level: BreachLevel, b: BreachState): LampView[] {
  return (level.finds ?? []).flatMap((f, i): LampView[] => {
    if (f.on) return []
    const k = burns(f.kind, endsBy(b, i, f), b.tick), on = k > 0
    const lamp = (key: string, place: readonly [number, number], high: number, power: number, pool?: 'hall' | 'flare', far = false): LampView => { const p = from(f.at, f.facing, place), y = groundAt(level, p); return { key: `lamp:find:${i}:${key}`, at: v3(p.x, y, p.z), lightY: y + high, colour: 0xffe2b0, on, light: { power, ...(pool === undefined ? {} : { pool }) }, ...(far ? { far: true as const } : {}) } }
    // Its glass, and what it throws along the ground.
    if (f.kind === 'lamp') return [lamp('glass', FIND_PLACES.lamp.lamp, 0.35, 2.6 * k), lamp('near', [0, 2.6], 1.5, 6.5 * k, 'hall'), lamp('far', [0, 6.4], 2.2, 6 * k, 'hall')]
    if (f.kind === 'radio') return [lamp('dial', [0, 0.35], 0.95, 2 * k)]
    if (f.kind === 'flare') return [lamp('fire', [0, 0], 1.7, -7 * k, 'flare'), lamp('over', [0, 0], 3.6, -7 * k)]
    // 561 (far-11, 2026-12-27: "its lantern goes out in the same moment as the spring runs down: hm"): that is a lamp by itself, and burns on.
    if (isStill(f.kind) || f.kind === 'brood') return [lamp('glass', LEFT_LAMP.at, 0.35, 1.3), lamp('over', LEFT_LAMP.over, LEFT_LAMP.high, LEFT_LAMP.power, 'hall')].map((l) => ({ ...l, on: true }))
    if (f.kind !== 'balloon') return []
    const post = from(f.at, f.facing, FIND_PLACES.balloon.post), y = groundAt(level, post)
    return [{ key: `lamp:find:${i}:post`, at: v3(post.x, y + assetSpec('prop.lamp').size[1], post.z), lightY: y + NIGHT_PRINT.lampHeight, colour: 0xffd7a0, on: true }]
  })
}

/** What goes on sounding of them; and each one's end, once. */
export function findMoments(level: BreachLevel, b: BreachState, seconds: number): OpeningMoment[] {
  if (level.finds === undefined || b.player.underground !== null) return []
  return level.finds.flatMap((f, i): OpeningMoment[] => {
    const d = distance(f.at, b.player.at), met = endsBy(b, i, f), at: Vec3 = v3(f.at.x, groundAt(level, f.at) + (f.on?.up ?? 0) + 0.6, f.at.z)
    const beat = (every: number, sound: SoundCue['sound'], volume: number): OpeningMoment[] => { const k = Math.floor(seconds / every); return seconds - k * every < Math.min(WARNING.momentWindow, every) ? [{ key: `find:${i}:${k}`, cue: { sound, at, volume } }] : [] }
    const once = (when: number, sound: SoundCue['sound'], volume: number): OpeningMoment[] => (met !== null && met >= when && met < when + WARNING.momentWindow ? [{ key: `find:${i}:end`, cue: { sound, at, volume } }] : [])
    if (isStill(f.kind)) {
      // It goes on, whether he is there or not; the one that stops says so, and nothing else is heard. A telephone he has answered is put down (view/unaskedView.ts).
      const { every, metres } = AT_LIGHTS.heard[f.kind], done = sinceDone(b, i)
      const at_ = (key: string, when: number, sound: SoundCue['sound'], volume: number): OpeningMoment[] => (done !== null && done >= when && done < when + WARNING.momentWindow ? [{ key: `find:${i}:${key}`, cue: { sound, at, volume } }] : [])
      if (done !== null && f.kind !== 'gramophone') return [...at_('hand', 0, 'still.stops', 0.8), ...(f.kind === 'tap' ? BY_HAND.drips.flatMap((when, k) => at_(`drip${k}`, when, 'room.drip', 0.9 - 0.2 * k)) : [])]
      if (done !== null && done < BY_HAND.winds.plays) { const k = Math.floor(done / BY_HAND.winds.phrase); return at_(`phrase${k}`, k * BY_HAND.winds.phrase, k % 2 === 0 ? 'still.record' : 'still.again', 1) }
      return met !== null && met >= over(f.kind) ? (f.kind === 'telephone' ? [] : once(over(f.kind), 'still.stops', 0.8)) : d < metres ? beat(every, `still.${f.kind}`, 0.9) : []
    }
    switch (f.kind) {
      case 'brood': return once(0, 'stir.small', 0.9)
      case 'radio': return met === null ? (d < FINDS.heard.radio ? beat(4.1, 'find.tune', 1) : []) : once(0, 'find.dies', 1)
      case 'flare': return burns('flare', met, b.tick) > 0 && d < FINDS.heard.flare ? beat(1.1, 'find.flare', 0.9) : []
      case 'lamp': return once(FINDS.over.lamp - 2.4, 'stir.lamp', 0.7)
      case 'balloon': return once(FINDS.over.balloon, 'find.lets', 1)
    }
  })
}
