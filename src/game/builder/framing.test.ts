/**
 * Round seven's judge: at the view the game gave, "the built park is ~5% of the frame, a small stamp in an
 * empty field", with "about 45%" off the site. The view the builder gives frames the park's outline and
 * leans toward the site's middle with what room is spare, so the park fills the frame and the land off
 * the site is a strip. Measured on the parks the scripted players build by the end of Series A.
 */
import { describe, expect, it } from 'vitest'
import type { GameState } from '../../contract/game.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { CELL_WORLD_METRES as M, SITE } from '../../core/data/scale.ts'
import { advanceGame, newGame } from '../../core/game.ts'
import { seedOf } from '../../core/ids.ts'
import type { Persona } from '../../core/scripted/personas.ts'
import { scriptedInput } from '../../core/scripted/run.ts'
import { openingGround } from '../../core/view/builderView.ts'
import { applyIso, createIsoCamera, isoGroundAt, isoScreenAt, openingIso, zoomAbout } from '../../gfx/rigs/iso.ts'

/** The park as `persona` leaves it when Series A ends. */
function seriesAEnd(persona: Persona) {
  let state: GameState = newGame(seedOf(1))
  let last = state
  for (let n = 0; n < 100000 && state.act !== 'operations'; n++) {
    const r = advanceGame(state, scriptedInput(state, persona))
    if (!r.ok) throw new Error(`${persona} stuck in ${state.act}`)
    last = state
    state = r.state
  }
  if (last.act !== 'build') throw new Error(`${persona} never built`)
  return last.park
}

/** The shares of a `w` by `h` frame, framed as the builder frames it, whose ground lies inside the park's outline, and off the site. */
function shares(park: ReturnType<typeof seriesAEnd>, w: number, h: number) {
  const outline = openingGround(park)
  const site = { x: SITE.width * M, z: SITE.height * M }
  const camera = createIsoCamera()
  applyIso(camera, openingIso(outline, w / h, { x: site.x / 2, z: site.z / 2 }), w / h)
  const inside = (p: { x: number; z: number }) => {
    const sides = outline.map((a, i) => {
      const b = outline[(i + 1) % outline.length]!
      return Math.sign((b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x))
    })
    return sides.every((k) => k >= 0) || sides.every((k) => k <= 0)
  }
  let n = 0
  let inPark = 0
  let off = 0
  for (let y = 3; y < h; y += 10) {
    for (let x = 3; x < w; x += 10) {
      n++
      const g = isoGroundAt(camera, w, h, x, y)!
      if (g.x < 0 || g.z < 0 || g.x >= site.x || g.z >= site.z) off++
      else if (inside(g)) inPark++
    }
  }
  return { park: inPark / n, off: off / n }
}

describe('the view the builder gives at the end of Series A', () => {
  // Before round seven, at 1440x900: the park 13% to 16% of the frame, off the site 40% to 64%.
  it.each([
    ['careful', 0.4, 0.15],
    ['thrillSeeker', 0.35, 0.2],
    ['twistAware', 0.4, 0.25],
    // A park in a line along the south edge, the advisor's follower: wide and shallow, so the frame has spare room above and below it.
    ['followerLinear', 0.25, 0.3],
  ] as const)('is mostly park for %s: at least %d of the frame, the land off the site at most %d', (persona, least, most) => {
    const park = seriesAEnd(persona)
    for (const [w, h] of [[1440, 900], [1280, 800]] as const) {
      const got = shares(park, w, h)
      expect(got.park, `${w}x${h}`).toBeGreaterThanOrEqual(least)
      expect(got.off, `${w}x${h}`).toBeLessThanOrEqual(most)
    }
  })

  // Round eight: the view opens a step nearer than the fit, and one wheel notch out shows all of the outline again.
  it.each(['careful', 'thrillSeeker', 'twistAware', 'followerLinear'] as const)('shows the whole outline of %s one step out', (persona) => {
    const outline = openingGround(seriesAEnd(persona))
    const site = { x: SITE.width * M, z: SITE.height * M }
    const bounds = { min: { x: 0, z: 0 }, max: site }
    const camera = createIsoCamera()
    for (const [w, h] of [[1440, 900], [1280, 800], [960, 540]] as const) {
      const open = openingIso(outline, w / h, { x: site.x / 2, z: site.z / 2 })
      const out = zoomAbout(open, 1, open.target, bounds)
      applyIso(camera, out, w / h)
      const { top, bottom } = PLAN_LOOK.openingRoom
      for (const c of outline) {
        const at = isoScreenAt(camera, w, h, c.x, c.z)
        expect(at.x, `${w}x${h}`).toBeGreaterThanOrEqual(-1e-6)
        expect(at.x, `${w}x${h}`).toBeLessThanOrEqual(w + 1e-6)
        expect(at.y, `${w}x${h}`).toBeGreaterThanOrEqual(top * h - 1e-6)
        expect(at.y, `${w}x${h}`).toBeLessThanOrEqual(h * (1 - bottom) + 1e-6)
      }
    }
  })
})
