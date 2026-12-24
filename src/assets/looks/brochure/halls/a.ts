import { Group, type Object3D } from 'three'
import { PI, Cut, type Press } from '../ink.ts'
import { clamp, ease } from '../motion.ts'
import { broodBurns, broodLamps, broodPiece, broodPieceLamps, broodShell, broodThing, broodWall } from './b-brood.ts'
import { FEED, feedLamps, feedPiece, feedPieceLamps, feedShell, feedThing, feedWall } from './b-feed.ts'
import { HOIST, larderLamps, larderPiece, larderShell, larderThing, larderWall } from './b-larder.ts'
import { loftLamps, loftPiece, loftShell, loftThing, loftWall, SWIVEL } from './b-loft.ts'
import { DAMPER, weatherLamps, weatherLooks, weatherPiece, weatherPieceLamps, weatherShell, weatherThing, weatherWall } from './b-weather.ts'
import { TUBS } from '../../../../core/data/halls.ts'
import type { Light } from '../press.ts'
import type { Drawn, HallHand, Moving } from './seam.ts'

/** The design model's hand: to be drawn; till then the session's (R352). */
const group = (...of: readonly Cut[]): { readonly root: Group; readonly parts: Object3D[] } => { const root = new Group(), parts = of.map((c) => c.finish(false)); root.add(...parts); return { root, parts } }
/** A lever's bar on its stand (b-lib.ts stand): from standing back to laid forward, toward whoever holds it. */
const levered = (bar: Object3D, x: number, z: number, share: number): void => { bar.position.set(x, 0.55, z); bar.rotation.x = -(0.05 + 1.15 * ease(share)) }

function thing(press: Press, hall: Drawn): Moving {
  const m = new Cut(press)
  if (hall === 'hatchery') {
    const { still, hoop, lit } = broodThing(m), { root, parts } = group(still, hoop, lit)
    return { root, pose: (share, since) => { parts[1]!.position.y = -0.22 * (since === null ? share : Math.max(0, 1 - since * 3)); parts[2]!.visible = broodBurns(since) > 0.4 } }
  }
  if (hall === 'stables') {
    const { still, bar, grain } = feedThing(m), { root, parts } = group(still, bar, grain)
    return { root, pose: (share, since) => { levered(parts[1]!, FEED.x, FEED.z, share); const left = since === null ? 1 : 1 - 0.86 * clamp(since / 7); parts[2]!.scale.y = left; parts[2]!.position.y = 1.5 - 0 * left } }
  }
  if (hall === 'high') {
    const { still, bar, slats, flying, hanging } = weatherThing(m), { root, parts } = group(still, bar, flying, hanging), slat = slats.finish(false)
    const all = Array.from({ length: 5 }, (_, i) => { const s = i === 0 ? slat : slat.clone(); s.position.set(DAMPER.x, DAMPER.y - DAMPER.high / 2 + (i + 0.5) * (DAMPER.high / 5), 8.28); root.add(s); return s })
    return { root, pose: (share, since) => {
      const shut = since === null ? 0.25 * share : clamp(0.25 + since / 0.5)
      levered(parts[1]!, DAMPER.x, DAMPER.z, share)
      for (const s of all) s.rotation.x = (1 - shut) * (PI / 2 - 0.2)
      parts[2]!.visible = shut < 0.9; parts[3]!.visible = shut >= 0.9
    } }
  }
  if (hall === 'safari') {
    const { still, bar, rows } = larderThing(m), { root, parts } = group(still, bar, ...rows)
    return { root, pose: (share, since) => {
      levered(parts[1]!, HOIST.x, HOIST.z, share)
      rows.forEach((_, i) => { const r = parts[2 + i]!, t = since === null ? 0 : clamp((since - (rows.length - 1 - i) * HOIST.stagger) / HOIST.up); r.position.y = HOIST.high * t * t; r.visible = t < 1 })
    } }
  }
  const { still, lamp, lit, eyes, flocks } = loftThing(m), { root, parts } = group(still, eyes, ...flocks), head = new Group()
  head.add(lamp.finish(false), lit.finish(false)); root.add(head); head.position.set(SWIVEL.x, SWIVEL.high, SWIVEL.z)
  return { root, pose: (share, since) => {
    // It hangs with its face to the boards; up it comes to the bars, and goes along them.
    const up = since === null ? ease(share) : 1, along = since === null ? 0 : ease(clamp((since - 0.5) / 2.2))
    head.rotation.set(1.15 * (1 - up), -0.12 + 0.98 * along, 0, 'YXZ')
    head.children[1]!.visible = since !== null && since > 0.45
    parts[1]!.visible = since !== null && since > 0.5 && since < 1.9
    flocks.forEach((_, i) => { const f = parts[2 + i]!, t = since === null ? 0 : Math.max(0, since - 1.7 - i * 0.55); f.position.set((i - 1) * 0.8 * t, -2.4 * t * t, 1.4 * t); f.visible = t < 1.3 })
  } }
}

export const handA: HallHand = {
  shell: (m, hall) => ({ hatchery: broodShell, stables: feedShell, high: weatherShell, safari: larderShell, aviary: loftShell })[hall](m),
  shellLamps: (hall, seconds, shade) => (hall === 'hatchery' ? broodLamps() : hall === 'stables' ? feedLamps(seconds) : hall === 'high' ? weatherLamps(seconds, shade) : hall === 'safari' ? larderLamps(seconds) : loftLamps()),
  wall: (m, hall) => ({ hatchery: broodWall, stables: feedWall, high: weatherWall, safari: larderWall, aviary: loftWall })[hall](m),
  piece: (m, hall, own) => ({ hatchery: broodPiece, stables: feedPiece, high: weatherPiece, safari: larderPiece, aviary: loftPiece })[hall](m, own),
  pieceLamps: (hall, own) => (hall === 'hatchery' ? broodPieceLamps(own) : hall === 'stables' ? feedPieceLamps(own) : hall === 'high' ? weatherPieceLamps(own) : []),
  thing,
  thingLamps: (hall, _share, since) => {
    // A caged lamp over each lever, so that it is seen from the door.
    const by: Light[] = hall === 'stables' ? [[FEED.x, 3, FEED.z - 0.9, 2.2, undefined, 'hall']] : hall === 'high' ? [[DAMPER.x, 2.3, DAMPER.z - 0.9, 1.8, undefined, 'hall']] : hall === 'safari' ? [[HOIST.x, 3.1, HOIST.z - 0.6, 1.6, undefined, 'tube']] : hall === 'aviary' ? [[SWIVEL.x, 2.7, SWIVEL.z - 0.8, 1.4, undefined, 'hall']] : []
    if (since === null || hall === 'stables' || hall === 'high' || hall === 'safari') return by
    if (hall === 'hatchery') return broodBurns(since) > 0.2 ? [[TUBS.dark.x, 1.62, TUBS.dark.z, 3 * broodBurns(since), undefined, 'brood']] : []
    if (hall === 'aviary' && since > 0.45) { const along = ease(clamp((since - 0.5) / 2.2)); return [[SWIVEL.x + 0.5 + 8.6 * along, 2.3, 12.0, 4, undefined, 'beam'], [SWIVEL.x, 1.5, SWIVEL.z + 0.5, 1.5, undefined, 'hall']] }
    return []
  },
  looks: weatherLooks,
}
