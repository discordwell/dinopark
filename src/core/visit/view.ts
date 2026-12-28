/**
 * What of the night's picture one sees who only visits (R444). It has no rain unless it rains there, nothing over it, and nothing of what the night's own story stands about in it. On the calm
 * night all his lamps burn, a moon is out, and a keeper goes round.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { EntityView, FirstPersonView, LampView } from '../../contract/view.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { groundAt } from '../ground/world.ts'
import { keeperNow } from './calm.ts'
import { notHere } from './notHere.ts'

/** The lamp in his hand: metres over the ground, ahead of him and to his side. */
const LAMP = { high: 0.95, ahead: 0.35, side: 0.32, colour: 0xffc46b } as const

function keeper(act: BreachAct): { readonly entities: readonly EntityView[]; readonly lamps: readonly LampView[] } {
  const seconds = act.breach.tick / TICK_HZ, k = keeperNow(act.level, seconds)
  if (k === null) return { entities: [], lamps: [] }
  const y = groundAt(act.level, k.at), sin = exact.sin(k.yaw), cos = exact.cos(k.yaw), at = { x: k.at.x - sin * LAMP.ahead + cos * LAMP.side, y: y + LAMP.high, z: k.at.z - cos * LAMP.ahead - sin * LAMP.side }
  return {
    entities: [{ key: 'visit:keeper', asset: 'person.keeper', at: { x: k.at.x, y, z: k.at.z }, facing: exact.atan2(-sin, -cos), scale: 1, length: null, clip: k.stands ? 'idle' : 'walk', clipTime: k.stands ? seconds : k.walked / 1.3, tint: 'none' }],
    lamps: [{ key: 'visit:lamp', at, colour: LAMP.colour, on: true, lightY: at.y }],
  }
}

export function visitView(act: BreachAct, view: FirstPersonView): FirstPersonView {
  const calm = act.visit === 'calm', { hands, holds: _holds, sky, ...rest } = view, round = calm ? keeper(act) : { entities: [], lamps: [] }
  const entities = view.entities.filter((e) => !notHere(act.visit!, e.key)).map((e) => (calm && e.asset === 'prop.lamp' && e.clip === 'dead' ? { ...e, clip: 'on' as const } : e))
  const lamps = view.lamps.map((l) => (calm && !l.on && l.key.startsWith('lamp:') ? { ...l, on: true } : l))
  return {
    ...rest, ...(calm || hands === undefined ? {} : { hands }),
    entities: [...entities, ...round.entities], lamps: [...lamps, ...round.lamps],
    rain: false, moments: calm ? [] : view.moments, keycaps: [],
    hud: { ...view.hud, prompt: null, hold: null, map: null, caption: null, detail: [], ...(calm ? { crosshair: false, rounds: 0, roundsMax: 0 } : {}) } as FirstPersonView['hud'],
    // And no lightning out of a clear sky, as there is over a coaster's fall on the great night: the land lies in its own light only while there is none at all (horror/storm.ts).
    ...(calm || sky === undefined ? {} : { sky }),
    ...(calm ? { moon: { open: MOON, at: { x: act.breach.player.at.x, z: act.breach.player.at.z }, yaw: MOON_YAW }, over: Math.max(view.over ?? 0, OVER) } : {}),
  }
}
/** How far the cloud is open; the way the moon stands; and how far one sees by it, as from over the mist (firstPersonView.ts `over`): some 120 m, where the air has everything (game/horror/calm.ts). */
const MOON = 1, MOON_YAW = 2.4, OVER = 3.2
