/**
 * What of the night's picture one sees who only visits (R444). It has no rain unless it rains there, nothing over it, and nothing of what the night's own story stands about in it. On the calm
 * night his lamps burn, a moon is out, a keeper goes round who has a nod for him, one that sleeps lifts its head as he goes by, and his rides are dark till he takes them.
 */
import { assetSpec } from '../../contract/asset-names.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { EntityView, FirstPersonView, LampView } from '../../contract/view.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { groundAt } from '../ground/world.ts'
import { greeting, headUp, keeperNow } from './calm.ts'
import { lampsOfCalm, owlOf } from './life.ts'
import { notHere } from './notHere.ts'

/** The lamp in his hand: metres over the ground, ahead of him and to his side. */
const LAMP = { high: 0.95, ahead: 0.35, side: 0.32, colour: 0xffc46b } as const

function keeper(act: BreachAct): { readonly entities: readonly EntityView[]; readonly lamps: readonly LampView[] } {
  const { breach: b, level } = act, seconds = b.tick / TICK_HZ, k = keeperNow(level, act.keeper?.seconds ?? seconds)
  if (k === null) return { entities: [], lamps: [] }
  const bows = greeting(act.keeper, b.tick), him = b.player.at, yaw = bows === null ? k.yaw : exact.atan2(-(him.x - k.at.x), -(him.z - k.at.z)), stands = bows !== null || k.stands
  const y = groundAt(level, k.at), sin = exact.sin(yaw), cos = exact.cos(yaw), at = { x: k.at.x - sin * LAMP.ahead + cos * LAMP.side, y: y + LAMP.high, z: k.at.z - cos * LAMP.ahead - sin * LAMP.side }
  return {
    entities: [{ key: 'visit:keeper', asset: 'person.keeper', at: { x: k.at.x, y, z: k.at.z }, facing: exact.atan2(-sin, -cos), scale: 1, length: null, clip: stands ? 'idle' : 'walk', clipTime: stands ? seconds : k.walked / 1.3, tint: 'none', ...(bows ? { tilt: bows } : {}) }],
    lamps: [{ key: 'visit:lamp', at, colour: LAMP.colour, on: true, lightY: at.y }],
  }
}

/** Seconds of its getting up in which an animal that lies has its head up and no more. */
const HEAD_UP = 0.62
/** One that has heard him go by lifts its head. */
function lifted(act: BreachAct, e: EntityView): EntityView {
  const a = e.key.startsWith('actor:') ? act.breach.actors[Number(e.key.slice(6))] : undefined, up = a === undefined ? 0 : headUp(a, act.breach.tick)
  const rises = (assetSpec(e.asset).clips as readonly string[]).includes('stunRise')
  if (up > 0 && e.clip === 'sleep' && !rises) return { ...e, headUp: up }
  return up > 0 && rises ? { ...e, clip: 'stunRise', clipTime: up * HEAD_UP } : e
}

export function visitView(act: BreachAct, view: FirstPersonView): FirstPersonView {
  const stays = view.entities.filter((e) => !notHere(act.visit!, e.key)), { hands, holds: _holds, sky, ...rest } = view
  const mine = { keycaps: [], rain: false, hud: { ...view.hud, prompt: null, hold: null, map: null, caption: null, detail: [] } } as const
  if (act.visit !== 'calm') return { ...rest, ...(hands === undefined ? {} : { hands }), ...(sky === undefined ? {} : { sky }), ...mine, entities: stays }
  const round = keeper(act), { at } = act.breach.player
  return {
    ...rest, ...mine,
    entities: [...stays.map((e) => (e.asset === 'prop.lamp' && e.clip === 'dead' ? { ...e, clip: 'on' as const } : lifted(act, e))), ...round.entities],
    lamps: [...lampsOfCalm(act, view.lamps), ...round.lamps],
    // His rides are heard, and an owl.
    moments: [...view.moments.filter((m) => m.key.startsWith('own:')), ...owlOf(act)],
    hud: { ...mine.hud, crosshair: false, rounds: 0, roundsMax: 0 } as FirstPersonView['hud'],
    // `sky` is left out: no lightning out of a clear sky, as there is over a coaster's fall on the great night.
    moon: { open: MOON, at: { x: at.x, z: at.z }, yaw: MOON_YAW }, over: Math.max(view.over ?? 0, OVER),
  }
}
/** How far the cloud is open; the way the moon stands; and how far one sees by it, as from over the mist (firstPersonView.ts `over`): some 120 m, where the air has everything (game/horror/calm.ts). */
const MOON = 1, MOON_YAW = 2.4, OVER = 3.2
