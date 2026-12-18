import type { BuildAct, OperationsAct } from '../../contract/game.ts'
import type { EntityView } from '../../contract/view.ts'
import type { ScreenHost } from '../../game/screens.ts'
import { mountBuilder } from '../../game/builder/builderScreen.ts'
import { mountConsole } from '../../game/console/consoleScreen.ts'
import { createStage } from '../../gfx/stage.ts'
import { applyIso, isoPictureCamera, isoScreenAt } from '../../gfx/rigs/iso.ts'
import { IDLE_UI } from '../../core/view/screen.ts'
import { builderView } from '../../core/view/builderView.ts'
import { consoleView } from '../../core/view/consoleView.ts'
import { advanceOperations } from '../../core/acts/operations.ts'
import { startSeedAct } from '../../core/acts/seed.ts'
import { seedOf } from '../../core/ids.ts'
import { OrthographicCamera } from 'three'
import { pairs } from './views.ts'
import series from './s-mid-t.json?raw'
import evening from './s-day1.json?raw'

declare global {
  interface Window {
    islandCost: {
      triangles: number
      calls: number
      height: number
      river?: { cells: number; probes: number; leaks: number }
    }
  }
}

// Saved states of the round-eight builder photographs. Stop the operations
// clock at the visible progress of each print, independent of GPU speed.
function day(ticks: number) {
  let act: OperationsAct = JSON.parse(evening)
  for (let i = 0; i < ticks; i++) {
    const next = advanceOperations(act, {
      kind: 'tick',
      input: { command: i === 0 ? { kind: 'startDay' } : null },
    })
    if (!next.ok || next.state.act !== 'operations') throw Error('Day ended')
    act = next.state
  }
  return consoleView(act, [])
}

const lenses: Record<string, [number, number, number]> = {
  hall: [264, 451, 1.65],
  grove: [98, 239, 1.65],
  cliff: [306, 396, 1.65],
  beach: [313, 523, 1.65],
  river: [517, 51, 1.65],
  together: [272, 410, 2.35],
  arch: [-55, 278, 2],
  almond: [452, 497, 2],
  falls: [313, -54, 2],
  widest: [360, 240, 8],
  'seed-9': [360, 240, 8],
}

export function expose(name: string) {
  const overlay = document.createElement('div')
  overlay.className = 'overlay'
  const stage = createStage()
  document.body.append(overlay)
  let camera = new OrthographicCamera()
  const use = stage.useCamera
  stage.useCamera = (c) => {
    if (c instanceof OrthographicCamera) camera = c
    use(c)
  }
  const host: ScreenHost = {
    stage,
    overlay,
    act() {
      throw Error('Still')
    },
    hold() {},
    console() {},
    setUi() {},
  }
  const frame = Number(name)
  let river: readonly EntityView[] = []
  const draw = (() => {
    if (frame >= 5 || name === 'widest' || name === 'island') {
      const screen = mountConsole(host)
      const view = day(frame === 7 ? 300 : frame === 5 ? 48 : 161)
      if (name === 'widest') river = view.entities.filter((e) => e.asset === 'ground.water')
      return (dt: number) => screen.draw(view, dt)
    }
    const screen = mountBuilder(host)
    const state: BuildAct = JSON.parse(series)
    const view = builderView(
      frame >= 2 && frame <= 4 ? state : startSeedAct(seedOf(name.endsWith('9') ? 9 : 1)),
      IDLE_UI.cursor,
      [],
    )
    return (dt: number) => screen.draw(view, dt)
  })()
  draw(0)
  const by =
    name === 'widest' || name.startsWith('island') || name === 'seed-9'
      ? 8
      : [3, 6].includes(frame)
        ? 2
        : [4, 7].includes(frame)
          ? -3
          : 0
  if (by)
    stage.renderer.domElement.dispatchEvent(
      new WheelEvent('wheel', { clientX: 720, clientY: 450, deltaY: 100 * by }),
    )
  draw(1.14)
  if (!pairs.includes(name)) {
    overlay.hidden = true
    if (name.startsWith('island')) {
      camera = isoPictureCamera({ min: { x: -155, z: -155 }, max: { x: 875, z: 635 } }, 1.6)
      use(camera)
    } else {
      const [x, z, step] = lenses[name]!
      applyIso(camera, { target: { x, z }, step }, 1.6)
    }
  }
  stage.render()
  const { triangles, calls } = stage.renderer.info.render
  window.islandCost = { triangles, calls, height: camera.top }
  if (name === 'widest') {
    // Same nine points as the loose-animal proof, but require that the
    // real console lens contains the entire channel. Read the existing pass.
    const gl = stage.renderer.getContext()
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight
    const pixels = new Uint8Array(w * h * 4)
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    let probes = 0,
      leaks = 0
    for (const e of river) {
      const mask = (e.variant ?? 0) & 15
      const arc = [3, 6, 12, 9].includes(mask) ? 12 * (1 - Math.SQRT1_2) : 0
      const x = e.at.x + (mask & 2 ? arc : -arc),
        z = e.at.z + (mask & 4 ? arc : -arc)
      for (const dx of [-3, 0, 3])
        for (const dz of [-3, 0, 3]) {
          const p = isoScreenAt(camera, w, h, x + dx, z + dz)
          if (p.x < 0 || p.x >= w || p.y < 0 || p.y >= h) continue
          const i = 4 * (Math.floor(p.x) + w * (h - 1 - Math.floor(p.y)))
          probes++
          if (pixels[i]! > pixels[i + 2]!) leaks++
        }
    }
    window.islandCost.river = { cells: river.length, probes, leaks }
  }
  window.__viewerReady = true
}
