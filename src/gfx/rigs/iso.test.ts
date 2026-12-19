/** R38: one fixed 2:1 dimetric angle at every zoom, and picking that finds the ground point drawn under the pointer. */
import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { applyIso, clampIso, createIsoCamera, fitIso, halfHeight, isoGroundAt, isoPictureCamera, isoScreenAt, roomIso, stepFor, zoomAbout } from './iso.ts'

const W = 1440
const H = 900
const site = { min: { x: 0, z: 0 }, max: { x: 720, z: 480 } }

describe('the isometric camera', () => {
  const steps = PLAN_LOOK.zoomSteps.map((_, i) => i)

  it('looks from the same angle at every zoom: no tilt, no perspective', () => {
    const camera = createIsoCamera()
    const directions = steps.map((step) => {
      applyIso(camera, { target: { x: 300, z: 200 }, step }, W / H)
      return camera.getWorldDirection(new Vector3())
    })
    for (const d of directions) expect(d.distanceTo(directions[0]!)).toBeLessThan(1e-9)
    expect(camera.isOrthographicCamera).toBe(true)
  })

  it('draws a square cell as a diamond twice as wide as it is tall (2:1 dimetric)', () => {
    const camera = createIsoCamera()
    applyIso(camera, { target: { x: 300, z: 200 }, step: 3 }, W / H)
    const corners = [
      [300, 200],
      [350, 200],
      [350, 250],
      [300, 250],
    ].map(([x, z]) => isoScreenAt(camera, W, H, x!, z!))
    const xs = corners.map((c) => c.x)
    const ys = corners.map((c) => c.y)
    expect((Math.max(...xs) - Math.min(...xs)) / (Math.max(...ys) - Math.min(...ys))).toBeCloseTo(2, 6)
  })

  it('picks back the ground point under any pixel at every zoom, so the ghost and the click land where the pointer is', () => {
    const camera = createIsoCamera()
    for (const step of steps) {
      applyIso(camera, { target: { x: 360, z: 240 }, step }, W / H)
      for (const [x, z] of [
        [360, 240],
        [100, 50],
        [700, 470],
        [365.5, 241.25],
      ]) {
        const at = isoScreenAt(camera, W, H, x!, z!)
        const back = isoGroundAt(camera, W, H, at.x, at.y)
        expect(back!.x).toBeCloseTo(x!, 6)
        expect(back!.z).toBeCloseTo(z!, 6)
      }
    }
  })

  it('zooms one step about the pointer, which keeps its ground point', () => {
    const camera = createIsoCamera()
    const view = { target: { x: 360, z: 240 }, step: 4 }
    applyIso(camera, view, W / H)
    const pixel = { x: 1000, y: 300 }
    const about = isoGroundAt(camera, W, H, pixel.x, pixel.y)!
    const zoomed = zoomAbout(view, -1, about, { min: { x: -1e4, z: -1e4 }, max: { x: 1e4, z: 1e4 } })
    applyIso(camera, zoomed, W / H)
    const again = isoGroundAt(camera, W, H, pixel.x, pixel.y)!
    expect(again.x).toBeCloseTo(about.x, 6)
    expect(again.z).toBeCloseTo(about.z, 6)
    expect(zoomed.step).toBe(3)
  })

  it('zooms from between two steps by one step either way, keeping the fraction', () => {
    const bounds = { min: { x: -1e4, z: -1e4 }, max: { x: 1e4, z: 1e4 } }
    const view = { target: { x: 360, z: 240 }, step: 4.4 }
    expect(zoomAbout(view, 1, { x: 300, z: 200 }, bounds).step).toBeCloseTo(5.4, 9)
    expect(zoomAbout(view, -1, { x: 300, z: 200 }, bounds).step).toBeCloseTo(3.4, 9)
    expect(zoomAbout({ ...view, step: 4 }, 1, { x: 300, z: 200 }, bounds).step).toBe(5)
    // Between steps the half-height grows evenly: half way is the geometric middle.
    expect(halfHeight(4.5)).toBeCloseTo(Math.sqrt(PLAN_LOOK.zoomSteps[4]! * PLAN_LOOK.zoomSteps[5]!), 9)
    expect(stepFor(halfHeight(3.7))).toBeCloseTo(3.7, 9)
  })

  it('keeps the view on the site and within the zoom steps', () => {
    expect(clampIso({ target: { x: -50, z: 900 }, step: 99 }, site)).toEqual({ target: { x: 0, z: 480 }, step: PLAN_LOOK.zoomSteps.length - 1 })
  })

  it('frames a patch of ground at the closest zoom, between steps, that shows all of it inside the room the panels leave', () => {
    const camera = createIsoCamera()
    const room = { top: 0.08, bottom: 0.14 }
    for (const ground of [
      { min: { x: 0, z: 384 }, max: { x: 168, z: 480 } },
      { min: { x: 200, z: 100 }, max: { x: 560, z: 400 } },
      { min: { x: 300, z: 300 }, max: { x: 324, z: 324 } },
    ]) {
      for (const [w, h] of [[1440, 900], [960, 540], [844, 390]] as const) {
        const view = fitIso(ground, w / h, room)
        const inside = (v: typeof view) => {
          applyIso(camera, v, w / h)
          return [ground.min, ground.max, { x: ground.min.x, z: ground.max.z }, { x: ground.max.x, z: ground.min.z }].every((c) => {
            const at = isoScreenAt(camera, w, h, c.x, c.z)
            return at.x >= -1e-6 && at.x <= w + 1e-6 && at.y >= room.top * h - 1e-6 && at.y <= h * (1 - room.bottom) + 1e-6
          })
        }
        expect(inside(view)).toBe(true)
        // A little closer would cut some of it off (unless it is already the closest).
        if (view.step > 0) expect(inside({ ...view, step: view.step - 0.02 })).toBe(false)
      }
    }
  })

  // Round twenty-four: the move's zoo stood half under its chat (pen 10's sign under the lease's bubble), centred in a
  // room it was too wide for at the farthest step.
  it('opens ground in the room beside a panel and below a bar, from that room\'s edges when it is too wide to fit', () => {
    const camera = createIsoCamera()
    const [w, h] = [960, 540]
    const room = { left: 392, top: 178 }
    for (const [ground, whole] of [
      [{ min: { x: 250, z: 150 }, max: { x: 420, z: 300 } }, true],
      [{ min: { x: 250, z: 150 }, max: { x: 420, z: 300 } }, false],
      [site, true],
    ] as const) {
      const view = roomIso(ground, w, h, room, whole, { x: 360, z: 240 })
      applyIso(camera, view, w / h)
      const at = [ground.min, ground.max, { x: ground.min.x, z: ground.max.z }, { x: ground.max.x, z: ground.min.z }].map((c) => isoScreenAt(camera, w, h, c.x, c.z))
      expect(Math.min(...at.map((p) => p.x))).toBeGreaterThanOrEqual(room.left - 1e-6)
      expect(Math.min(...at.map((p) => p.y))).toBeGreaterThanOrEqual(room.top - 1e-6)
      if (whole && ground !== site) expect(Math.max(...at.map((p) => p.x))).toBeLessThanOrEqual(w + 1e-6)
      if (whole && ground !== site) expect(Math.max(...at.map((p) => p.y))).toBeLessThanOrEqual(h + 1e-6)
      if (ground === site) expect(view.step).toBe(PLAN_LOOK.zoomSteps.length - 1)
    }
  })

  it('fits the whole site to an offscreen picture of any shape, touching its edges (the breach\'s map, R56)', () => {
    const site = { min: { x: 0, z: 0 }, max: { x: 720, z: 480 } }
    for (const [w, h] of [[1024, 1024], [2048, 1024], [800, 1200]] as const) {
      const camera = isoPictureCamera(site, w / h)
      const corners = [site.min, { x: site.max.x, z: 0 }, site.max, { x: 0, z: site.max.z }].map((c) => new Vector3(c.x, 0, c.z).project(camera))
      for (const p of corners) {
        expect(Math.abs(p.x)).toBeLessThanOrEqual(1)
        expect(Math.abs(p.y)).toBeLessThanOrEqual(1)
      }
      // The site fills the picture one way: its widest reach is within the margin of an edge.
      const reach = Math.max(Math.max(...corners.map((p) => Math.abs(p.x))), Math.max(...corners.map((p) => Math.abs(p.y))))
      expect(reach).toBeGreaterThan(0.95)
    }
  })

  it('turned north up for the held map, fits the site with its edges running across and straight up the picture', () => {
    const site = { min: { x: 0, z: 0 }, max: { x: 720, z: 480 } }
    const camera = isoPictureCamera(site, 2, 0.04, true)
    const [sw, se, ne, nw] = [{ x: 0, z: 480 }, { x: 720, z: 480 }, { x: 720, z: 0 }, { x: 0, z: 0 }].map((c) => new Vector3(c.x, 0, c.z).project(camera))
    // The south edge runs straight across, the west edge straight up, north at the top.
    expect(sw!.y).toBeCloseTo(se!.y, 6)
    expect(sw!.x).toBeCloseTo(nw!.x, 6)
    expect(nw!.y).toBeGreaterThan(sw!.y)
    expect(ne!.x).toBeGreaterThan(nw!.x)
    // Pitched as the builder is: the site's depth is foreshortened by the sine of 30 degrees (2:1 for a square).
    const wide = (se!.x - sw!.x) * 2
    const tall = nw!.y - sw!.y
    expect(tall / wide).toBeCloseTo((480 / 720) * 0.5, 2)
    for (const p of [sw, se, ne, nw]) expect(Math.max(Math.abs(p!.x), Math.abs(p!.y))).toBeLessThanOrEqual(1)
  })
})
