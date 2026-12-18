/**
 * The detail as the screen keeps them (lane/actors round six, step 1). Pure of the kit, so the tools read it in Node
 * (tools/actors/figures.ts) as the screen draws it (fpScreen.ts).
 */
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView, FirstPersonView, Vec3 } from '../../contract/view.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'

/**
 * Round six, step 1 (stranger J: "a standing teal figure ... gone 2.5 s later", figures that "appeared and vanished
 * without reason"): a member of the detail the view draws for a hit he lived stays where he was first drawn (the view
 * stands him by the eye's look of the moment), and when the view lets him go at the end of the hit's window while he
 * is on the print, he stays there in his last pose until the first frame he is off it. Only then is he gone: you do
 * not see the detail unless they are taking a hit for you (R108), and nobody vanishes while you look at him.
 */
export function createFigures(): { sync(entities: readonly EntityView[], view: FirstPersonView): EntityView[] } {
  const pinned = new Map<string, { at: Vec3; facing: number }>()
  /** Last frame's members as drawn, and whether each was on the print. */
  let drawn = new Map<string, { e: EntityView; shown: boolean }>()
  const held = new Map<string, EntityView>()
  return {
    sync(entities, view) {
      const out: EntityView[] = []
      const now = new Map<string, { e: EntityView; shown: boolean }>()
      for (const e of entities) {
        if (!e.key.startsWith('member:')) {
          out.push(e)
          continue
        }
        let drawnAs = e
        if (e.clip !== 'death') {
          let pin = pinned.get(e.key)
          if (!pin || !drawn.has(e.key)) pinned.set(e.key, (pin = { at: e.at, facing: e.facing }))
          drawnAs = { ...e, at: pin.at, facing: pin.facing }
        } else pinned.delete(e.key)
        held.delete(e.key)
        out.push(drawnAs)
        now.set(e.key, { e: drawnAs, shown: onPrint(view, drawnAs) })
      }
      for (const [key, was] of drawn) if (!now.has(key) && was.shown && !held.has(key)) held.set(key, was.e)
      for (const [key, e] of held) {
        if (now.has(key)) continue
        if (!onPrint(view, e)) {
          held.delete(key)
          pinned.delete(key)
          continue
        }
        out.push(e)
        now.set(key, { e, shown: true })
      }
      drawn = now
      return out
    },
  }
}

/** Whether any of a figure's feet, middle or head stands inside the night's print (NIGHT_PRINT's field, the print's 16:9) and its far plane. */
export function onPrint(view: FirstPersonView, e: EntityView): boolean {
  const c = view.camera
  if (Math.hypot(e.at.x - c.at.x, e.at.z - c.at.z) > NIGHT_PRINT.far) return false
  const tanY = Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360)
  const tanX = (tanY * 16) / 9
  const height = assetSpec(e.asset).size[1] * e.scale
  return [0.05, 0.5, 0.95].some((share) => {
    const dx = e.at.x - c.at.x
    const dy = e.at.y + height * share - c.at.y
    const dz = e.at.z - c.at.z
    // Into the eye's frame (three's camera: yaw about +Y, looking down -Z at yaw 0), then its pitch.
    const rx = Math.cos(c.yaw) * dx - Math.sin(c.yaw) * dz
    const rz0 = Math.sin(c.yaw) * dx + Math.cos(c.yaw) * dz
    const ry = Math.cos(c.pitch) * dy + Math.sin(c.pitch) * rz0
    const ahead = Math.sin(c.pitch) * dy - Math.cos(c.pitch) * rz0
    return ahead > NIGHT_PRINT.near && Math.abs(rx) <= ahead * tanX && Math.abs(ry) <= ahead * tanY
  })
}
