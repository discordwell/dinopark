/**
 * What the first-person HUD marks on the frame, read from the view alone: the red wash of an animal coming for you out of
 * the frame (tellBearings), the claw of a hit on its way from out of the frame (strikeMarks), and the first hurt's line
 * (hurtToldOf). Pure, so the page draws them (src/game/fp/hud.ts) and the native harness says them (tools/play) from one
 * reading of the same view. Moved here from hud.ts, unchanged, on 2026-12-20.
 */
import type { FirstPersonView } from '../../contract/view.ts'
import { BREACH_HUD, EYES, HURT_TOLD, HURT_TOLD_NO_STATION, NIGHT_PRINT, RED_WASH, STRIKE_MARK } from '../data/look.ts'
import * as exact from '../geom/exactMath.ts'

/**
 * The red edges: the bearings of the headline's tell and of each animal coming for you out of the frame, nearest first.
 * The second stranger's night: two minutes of red with nothing in a full turn taught nothing; the headline's shows only
 * while the hunting headline is near enough to turn and find (BREACH_HUD.tellMetres).
 * Look round twenty-seven (stranger W, sprawling n164 to n168: "the red edge wash jumped sides when I turned toward it ...
 * nothing was ever there"; two raptors, one each side, and the edge showed the nearer one outside 30 degrees only): every
 * animal coming for you that stands out of the frame (wider than the frame's half width at `aspect`, NIGHT_PRINT's
 * field) shows on its side, at most BREACH_HUD.tellMost; one in the frame shows none, as its eyes are there.
 */
export function tellBearings(view: FirstPersonView, aspect: number, wash: boolean = RED_WASH.today): number[] {
  // Look round twenty-nine (R177 (3), 08 section 10: "Red means blood"): no wash under the map's night; on today's night
  // while `wash` (RED_WASH.today) holds.
  if (view.way !== undefined || !wash) return []
  const within = (key: string, metres: number): boolean => {
    const e = view.entities.find((x) => x.key === key)
    return e !== undefined && exact.hypot2(e.at.x - view.camera.at.x, e.at.z - view.camera.at.z) <= metres
  }
  const out: number[] = []
  if (view.hud.headlineNear && within('headline', BREACH_HUD.tellMetres)) out.push(bearingOf(view, 'headline')!)
  // Lane/actors round two (both strangers: the raptor pack "was never on screen until one was already in the air at my
  // face"): an animal warning you or coming for you (its eyes marked) out of the frame shows on its side too.
  const half = (exact.atan(exact.tan(((NIGHT_PRINT.fovDegrees / 2) * Math.PI) / 180) * aspect) * 180) / Math.PI
  const coming = view.glints
    .filter((g) => g.kind === 'marked' && within(g.key, EYES.showMetres))
    .map((g) => ({ bearing: bearingOf(view, g.key)!, metres: distanceTo(view, g.key) }))
    .filter((c) => Math.abs(((c.bearing + 180) % 360) - 180) > half)
    .sort((a, b) => a.metres - b.metres)
  return [...out, ...coming.map((c) => c.bearing)].slice(0, BREACH_HUD.tellMost)
}

const distanceTo = (view: FirstPersonView, key: string): number => {
  const e = view.entities.find((x) => x.key === key)!
  return exact.hypot2(e.at.x - view.camera.at.x, e.at.z - view.camera.at.z)
}

/** Degrees clockwise from straight ahead to the entity keyed `key` (0 ahead, 90 to the right), or null when it is not in the view. */
export function bearingOf(view: FirstPersonView, key: string): number | null {
  const e = view.entities.find((x) => x.key === key)
  if (!e) return null
  const { at, yaw } = view.camera
  const dx = e.at.x - at.x
  const dz = e.at.z - at.z
  const ahead = -dx * exact.sin(yaw) - dz * exact.cos(yaw)
  const side = dx * exact.cos(yaw) - dz * exact.sin(yaw)
  return ((exact.atan2(side, ahead) * 180) / Math.PI + 360) % 360
}

/**
 * R139 (look round eighteen): the mark of a hit on its way whose striker told out of the frame (STRIKE_MARK), one for
 * each tell: where on the frame's border it stands (`x`, `y`, 0 to 1 from the top left of a frame `aspect` wide to 1
 * tall), `turn` degrees clockwise from pointing up (out to the striker), how many slashes show, and whether it is lit
 * this instant, `seconds` on the screen's clock.
 */
export function strikeMarks(view: FirstPersonView, aspect: number, seconds: number, wash: boolean = RED_WASH.today): { x: number; y: number; turn: number; slashes: number; lit: boolean }[] {
  // Look round twenty-nine (R177 (3)): the claw at the edge is red for an unseen animal too; it leaves with the wash.
  if (view.way !== undefined || !wash) return []
  const M = STRIKE_MARK
  const { at, yaw, fovDegrees } = view.camera
  // Look round twenty: a striker standing inside the frame is its own warning (R139: "in the frame for a second").
  const halfWide = exact.atan(exact.tan((fovDegrees * Math.PI) / 360) * aspect)
  const bearingOf = (tell: { readonly at: { readonly x: number; readonly z: number } }): number => {
    const [dx, dz] = [tell.at.x - at.x, tell.at.z - at.z]
    return exact.atan2(dx * exact.cos(yaw) - dz * exact.sin(yaw), -dx * exact.sin(yaw) - dz * exact.cos(yaw))
  }
  return (view.hud.strikeTells ?? []).filter((tell) => Math.abs(bearingOf(tell)) > halfWide).map((tell) => {
    const bearing = bearingOf(tell)
    // The border's point on the bearing, as the haze's: ahead up, to the right right, behind down.
    const [ux, uy] = [exact.sin(bearing), -exact.cos(bearing)]
    const t = Math.min(aspect / 2 / Math.max(1e-9, Math.abs(ux)), 0.5 / Math.max(1e-9, Math.abs(uy)))
    const toGo = Math.min(1, Math.max(0, tell.inSeconds / M.leadSeconds))
    const hz = M.hzTo + (M.hzFrom - M.hzTo) * toGo
    return {
      x: (aspect / 2 + ux * t) / aspect,
      y: 0.5 + uy * t,
      turn: (bearing * 180) / Math.PI,
      slashes: Math.min(M.slashes, 1 + Math.floor((1 - toGo) * M.slashes)),
      lit: (seconds * hz) % 1 < 0.6,
    }
  })
}

/** Look round twenty-nine, R181 (3): the first-hurt line while the save's first hurt is under BREACH_HUD.hurtToldSeconds old, else null. */
export function hurtToldOf(view: FirstPersonView): string | null {
  const t = view.hurt?.toldSeconds
  return t !== undefined && t < BREACH_HUD.hurtToldSeconds ? (view.hurt?.noStation ? HURT_TOLD_NO_STATION : HURT_TOLD) : null
}
