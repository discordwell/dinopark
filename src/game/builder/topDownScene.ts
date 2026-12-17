/**
 * Unit `park-screens`. What the builder and the console share in three.js: the park's entities
 * through the entity layer under flat, even daylight; the fixed isometric camera with its pointer
 * (R38); the plan's own marks (pen floors, fence lines by tier, the site's edge); the animals
 * ambling in their pens and the guests walking the walk; flat cell marks (the ghost, the
 * regulation, alarms) and labels pinned to the ground.
 */
import { BufferGeometry, CanvasTexture, Color, DirectionalLight, Group, HemisphereLight, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3, type Light } from 'three'
import { lookStock, shadowPass } from '../../assets/looks/brochure/index.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { CommandCenterView, EntityView, GroundBox, GuestView, PenPlan } from '../../contract/view.ts'
import { FENCE_LOOK, PLAN_COLOUR, PLAN_LOOK } from '../../core/data/planLook.ts'
import { cellAt, cellCentreWorld } from '../../core/ids.ts'
import { createIsoCamera, fitIso, halfHeight, isoScreenAt, type IsoView } from '../../gfx/rigs/iso.ts'
import { createEntityLayer } from '../render/entities.ts'
import type { ScreenHost } from '../screens.ts'
import { createIsoPointer } from './isoPointer.ts'
import { createCrowd } from './crowd.ts'
import { roam } from './roam.ts'
import { keepPicture } from './snapshot.ts'

export interface CellMark {
  readonly cell: SiteCell
  readonly colour: number | string
  readonly opacity: number
}

export interface MarkLine {
  readonly from: SiteCell
  readonly to: SiteCell
  readonly colour: number | string
}

/** A short text pinned over a point of the ground (world metres), such as a stop's number. */
export interface GroundLabel {
  readonly x: number
  readonly z: number
  readonly text: string
  /** Extra class names: `stop`, `pen`, `alarm`. */
  readonly kind: string
  /** A colour for the label's edge, such as the species'. */
  readonly colour?: string
}

export interface PlanFrame {
  readonly entities: readonly EntityView[]
  readonly pens: readonly PenPlan[]
  readonly marks: readonly CellMark[]
  readonly lines?: readonly MarkLine[]
  readonly labels?: readonly GroundLabel[]
  /** The small people walking the walk (R38). */
  readonly guests?: readonly GuestView[]
  /** The lab's keepers about the buildings, drawn only. */
  readonly keepers?: readonly GuestView[]
  /** Animals held in a pose of the screen's choosing instead of ambling (the arrival's beat), by entity key. */
  readonly posed?: readonly { readonly key: string; readonly facing: number; readonly clip: 'idle'; readonly clipTime: number }[]
  /** R39: the command centers; the one the player occupies glows purple at its base. */
  readonly commandCenters?: readonly CommandCenterView[]
  /** The ground to frame: the view opens on it, and widens to it as it grows while the player has not moved the view. */
  readonly opening?: GroundBox
}

export interface TopDownScene {
  /** Moves the camera for held keys, then shows the frame. */
  frame(seconds: number, frame: PlanFrame): void
  /** The site cell under the pointer, or null. */
  hover(): SiteCell | null
  /** Where a ground point is on the page in CSS pixels, or null when it is out of view. */
  toScreen(x: number, z: number): { x: number; y: number } | null
  /** Glides the view over `seconds` to a ground point, zoomed in to `step` or closer (the beat on an arrival). */
  glide(x: number, z: number, step: number, seconds: number): void
  /** Where the animal of `pen` stands now, as drawn. */
  animalAt(pen: PenPlan): { x: number; z: number }
  dispose(): void
}

const LIGHT = PLAN_LOOK.light
const MAX_GUESTS = PLAN_LOOK.maxGuests

export function createTopDownScene(host: ScreenHost, site: { readonly width: number; readonly height: number; readonly cellWorldMetres: number }, onPick?: (cell: SiteCell) => void): TopDownScene {
  const { stage } = host
  const M = site.cellWorldMetres
  const W = site.width * M
  const D = site.height * M
  const root = new Group()
  stage.scene.add(root)
  // Still scenery and moving things in two layers, so the still one's shadows are cast once per change.
  const stillRoot = new Group()
  const movingRoot = new Group()
  root.add(stillRoot, movingRoot)
  const layer = createEntityLayer(stillRoot, { shareStill: true })
  const movers = createEntityLayer(movingRoot)
  // The look's own ink shades every kit asset: tops at full colour, sides in two values (brochure.md).
  const shop = lookStock('builder')
  shop.setLights({ sun: [...PLAN_LOOK.kitSun] })

  // The stage's own sun and sky would cast shadows and grade the picture: the plan brings its own flat light.
  const stageLights = stage.scene.children.filter((c): c is Light => (c as Light).isLight === true && c.visible)
  for (const light of stageLights) light.visible = false
  const sky = new HemisphereLight(LIGHT.sky, LIGHT.ground, LIGHT.skyIntensity)
  const sun = new DirectionalLight(LIGHT.sun, LIGHT.sunIntensity)
  sun.position.set(...LIGHT.sunFrom)
  root.add(sky, sun)
  // No fog and no horizon: beyond the site is the same plain ground to the window's edge.
  const fog = stage.scene.fog
  stage.scene.fog = null
  const background = stage.scene.background
  stage.scene.background = new Color(PLAN_COLOUR.surround)

  const camera = createIsoCamera()
  stage.useCamera(camera)
  const pointer = createIsoPointer({
    canvas: stage.renderer.domElement,
    camera,
    scene: root,
    grid: { origin: { x: 0, z: 0 }, cellSize: M },
    bounds: { min: { x: 0, z: 0 }, max: { x: W, z: D } },
    view: { target: { x: W / 2, z: D / 2 }, step: PLAN_LOOK.zoomStart },
    onPick: (h) => {
      const cell = cellAt(h.cell.i, h.cell.j)
      if (cell !== null) onPick?.(cell)
    },
  })

  const owned: { dispose(): void }[] = []
  const own = <T extends { dispose(): void }>(thing: T): T => {
    owned.push(thing)
    return thing
  }
  const flat = (w: number, d: number) => own(new PlaneGeometry(w, d).rotateX(-Math.PI / 2))
  // Flat ground is all top: the look prints tops at full ink, unlit.
  const ink = (colour: string) => own(new MeshBasicMaterial({ color: colour }))

  // Beyond the site: plainer ground out past any window's edge; the site's meadow in one clean green.
  const surround = new Mesh(flat(W * 12, D * 12), ink(PLAN_COLOUR.surround))
  surround.position.set(W / 2, -0.3, D / 2)
  root.add(surround)
  const meadow = new Mesh(flat(W, D), ink(PLAN_COLOUR.meadow))
  meadow.position.set(W / 2, 0, D / 2)
  root.add(meadow)
  const kerb = ink(PLAN_COLOUR.siteEdge)
  const edge = 3
  for (const [x, z, w, d] of [
    [W / 2, -edge / 2, W + 2 * edge, edge],
    [W / 2, D + edge / 2, W + 2 * edge, edge],
    [-edge / 2, D / 2, edge, D],
    [W + edge / 2, D / 2, edge, D],
  ] as const) {
    const strip = new Mesh(flat(w, d), kerb)
    strip.position.set(x, 0.05, z)
    root.add(strip)
  }

  // Pens: a paddock floor and the fence drawn flat round it by tier, so a pen reads from any height.
  const penGroup = new Group()
  root.add(penGroup)
  const inks = new Map<string, MeshBasicMaterial>()
  const fenceMaterial = (colour: string) => {
    let m = inks.get(colour)
    if (!m) inks.set(colour, (m = ink(colour)))
    return m
  }
  const penGeometries: BufferGeometry[] = []
  let drawnPens = ''
  const ring = (x: number, z: number, span: number, width: number, y: number, colour: string) => {
    const material = fenceMaterial(colour)
    for (const [cx, cz, w, d] of [
      [x + span / 2, z + width / 2, span, width],
      [x + span / 2, z + span - width / 2, span, width],
      [x + width / 2, z + span / 2, width, span - 2 * width],
      [x + span - width / 2, z + span / 2, width, span - 2 * width],
    ] as const) {
      const geometry = new PlaneGeometry(w, d).rotateX(-Math.PI / 2)
      penGeometries.push(geometry)
      const mesh = new Mesh(geometry, material)
      mesh.position.set(cx, y, cz)
      penGroup.add(mesh)
    }
  }
  const drawPens = (pens: readonly PenPlan[]) => {
    const signature = JSON.stringify(pens.map((p) => [p.x, p.z, p.span, p.tier]))
    if (signature === drawnPens) return
    drawnPens = signature
    penGroup.clear()
    for (const g of penGeometries.splice(0)) g.dispose()
    pens.forEach((pen, n) => {
      const geometry = new PlaneGeometry(pen.span, pen.span).rotateX(-Math.PI / 2)
      penGeometries.push(geometry)
      const floor = new Mesh(geometry, fenceMaterial(PLAN_COLOUR.paddocks[n % PLAN_COLOUR.paddocks.length]!))
      floor.position.set(pen.x + pen.span / 2, 0.06, pen.z + pen.span / 2)
      penGroup.add(floor)
      const look = FENCE_LOOK[pen.tier]
      ring(pen.x, pen.z, pen.span, look.width, 0.09, look.colour)
      if (look.inner) ring(pen.x + look.width, pen.z + look.width, pen.span - 2 * look.width, Math.max(0.8, look.width / 4), 0.1, look.inner)
    })
  }

  const markGroup = new Group()
  root.add(markGroup)
  const plane = flat(M * 0.9, M * 0.9)
  const materials = new Map<string, MeshBasicMaterial>()
  const material = (colour: number | string, opacity: number) => {
    const key = `${colour}:${opacity}`
    let m = materials.get(key)
    if (!m) {
      m = new MeshBasicMaterial({ color: new Color(colour), transparent: true, opacity, depthWrite: false })
      materials.set(key, m)
    }
    return m
  }
  let drawnMarks = ''
  const drawMarks = (marks: readonly CellMark[], lines: readonly MarkLine[]) => {
    const signature = JSON.stringify([marks, lines])
    if (signature === drawnMarks) return
    drawnMarks = signature
    for (const child of [...markGroup.children]) {
      child.removeFromParent()
      if (child instanceof Line) {
        child.geometry.dispose()
        ;(child.material as LineBasicMaterial).dispose()
      }
    }
    for (const mark of marks) {
      const mesh = new Mesh(plane, material(mark.colour, mark.opacity))
      const c = cellCentreWorld(mark.cell, M)
      mesh.position.set(c.x, 0.4, c.z)
      mesh.renderOrder = 2
      markGroup.add(mesh)
    }
    for (const line of lines) {
      const a = cellCentreWorld(line.from, M)
      const b = cellCentreWorld(line.to, M)
      const geometry = new BufferGeometry().setFromPoints([new Vector3(a.x, 2, a.z), new Vector3(b.x, 2, b.z)])
      markGroup.add(new Line(geometry, new LineBasicMaterial({ color: new Color(line.colour) })))
    }
  }

  const labelLayer = document.createElement('div')
  labelLayer.className = 'dp-labels'
  host.overlay.prepend(labelLayer)
  const labelEls: HTMLDivElement[] = []
  const toScreen = (x: number, z: number) => {
    const rect = stage.renderer.domElement.getBoundingClientRect()
    const at = isoScreenAt(camera, rect.width, rect.height, x, z)
    if (at.x < 0 || at.y < 0 || at.x > rect.width || at.y > rect.height) return null
    return { x: rect.left + at.x, y: rect.top + at.y }
  }
  const drawLabels = (labels: readonly GroundLabel[]) => {
    while (labelEls.length < labels.length) {
      const el = document.createElement('div')
      labelLayer.append(el)
      labelEls.push(el)
    }
    const shown: { el: HTMLDivElement; x: number; y: number; w: number; h: number }[] = []
    labelEls.forEach((el, i) => {
      const label = labels[i]
      const at = label ? toScreen(label.x, label.z) : null
      el.hidden = !label || !at
      if (!label || !at) return
      const className = `dp-label ${label.kind}`
      if (el.className !== className) el.className = className
      if (el.textContent !== label.text) el.textContent = label.text
      const colour = label.colour ?? ''
      if (el.style.borderColor !== colour) el.style.borderColor = colour
      shown.push({ el, x: at.x, y: at.y, w: el.offsetWidth, h: el.offsetHeight })
    })
    // Labels of neighbouring cells would sit on one another: from the top down, push each below any it meets.
    shown.sort((a, b) => a.y - b.y)
    const placed: typeof shown = []
    for (const label of shown) {
      for (let tries = 0; tries < 8; tries++) {
        const hit = placed.find((p) => Math.abs(p.x - label.x) < (p.w + label.w) / 2 + 2 && Math.abs(p.y - label.y) < (p.h + label.h) / 2 + 1)
        if (!hit) break
        label.y = hit.y + (hit.h + label.h) / 2 + 1
      }
      placed.push(label)
      label.el.style.transform = `translate(${label.x}px, ${label.y}px) translate(-50%, -50%)`
    }
  }

  // Guests and the lab's keepers: pools of posed copies in the kit's crowd batches (crowd.ts).
  const guestCrowd = createCrowd(movingRoot, 'person.guest', 4, Math.ceil(MAX_GUESTS / 4))
  const keeperCrowd = createCrowd(movingRoot, 'person.keeper', 2, Math.ceil(PLAN_LOOK.keepers.count / 2))
  const drawPeople = (guests: readonly GuestView[], keepers: readonly GuestView[]) => {
    // Life size close in; drawn larger as the view widens, so a crowd still reads as people from afar.
    const k = Math.min(PLAN_LOOK.guestScale, Math.max(1, halfHeight(pointer.view().step) / PLAN_LOOK.guestLifeSizeBelow))
    guestCrowd.draw(guests, time, k)
    keeperCrowd.draw(keepers, time, k)
  }

  // R39, the owner: "a purple glow to show which command center you're occupying". A mark from the game
  // to the player, not a light in the world: flat on the ground over the shadows, breathing, and never
  // smaller on screen than PLAN_LOOK.glow.minPixels, so it reads at every zoom.
  const glowTexture = own(new CanvasTexture(glowImage()))
  const glowMaterial = own(new MeshBasicMaterial({ map: glowTexture, transparent: true, depthWrite: false }))
  const glowGeometry = flat(2, 2)
  const glows = new Group()
  root.add(glows)
  const drawGlows = (centers: readonly CommandCenterView[]) => {
    const mine = centers.filter((c) => c.occupied)
    while (glows.children.length < mine.length) {
      const mesh = new Mesh(glowGeometry, glowMaterial)
      mesh.renderOrder = 2.5
      glows.add(mesh)
    }
    const metresPerPixel = (2 * halfHeight(pointer.view().step)) / Math.max(1, stage.renderer.domElement.clientHeight)
    const breathe = 1 + PLAN_LOOK.glow.breathe * Math.sin((time * 2 * Math.PI) / PLAN_LOOK.glow.periodSeconds)
    glows.children.forEach((mesh, i) => {
      const c = mine[i]
      mesh.visible = c !== undefined
      if (!c) return
      const radius = Math.max(c.span * PLAN_LOOK.glow.spans, PLAN_LOOK.glow.minPixels * metresPerPixel) * breathe
      mesh.position.set(c.x, PLAN_LOOK.glow.y, c.z)
      mesh.scale.set(radius, 1, radius)
    })
  }

  /** How much larger than life an animal is drawn at this zoom: never too small to see, never too big for its pen. */
  const grown = (asset: EntityView['asset'], pen: PenPlan) => {
    const length = Math.max(...assetSpec(asset).size)
    const metresPerPixel = (2 * halfHeight(pointer.view().step)) / Math.max(1, stage.renderer.domElement.clientHeight)
    const wanted = (PLAN_LOOK.animalMinPixels * metresPerPixel) / length
    return Math.max(1, Math.min(wanted, (pen.span * PLAN_LOOK.animalMaxPenShare) / length))
  }

  /** The pens' animals walk their pens; a stunned one lies where it is. */
  let time = 0
  /** Seconds each animal has been held still, by entity key. */
  const paused = new Map<string, number>()
  const amble = (entities: readonly EntityView[], pens: readonly PenPlan[], posed: NonNullable<PlanFrame['posed']>, step: number): readonly EntityView[] => {
    const byKey = new Map(pens.map((p) => [p.animal, p]))
    const held = new Map(posed.map((p) => [p.key, p]))
    // The plan draws its own meadow (meadow() below) where the walking world's tile would be.
    return entities.filter((e) => e.asset !== 'ground.park').map((e) => {
      const pen = byKey.get(e.key)
      if (!pen) return e
      const scale = e.scale * grown(e.asset, pen)
      const hold = held.get(e.key)
      // A held animal stops where it is: its amble's clock waits while it is held, and goes on from there.
      if (hold) paused.set(e.key, (paused.get(e.key) ?? 0) + step)
      const pose = roam(pen, time - (paused.get(e.key) ?? 0))
      if (hold) return { ...e, scale, at: { x: pose.x, y: e.at.y, z: pose.z }, facing: hold.facing, clip: hold.clip, clipTime: hold.clipTime }
      if (e.clip === 'stunned') return { ...e, scale }
      return { ...e, scale, at: { x: pose.x, y: e.at.y, z: pose.z }, facing: pose.facing, clip: pose.clip, clipTime: time }
    })
  }

  // Projected shadows (brochure.md): one pass for still scenery, rebuilt when it changes, and one for
  // animals and guests, rebuilt when who is there changes and moved every frame.
  type Pass = ReturnType<typeof shadowPass>
  const passes: { still: Pass | null; stillKey: string; moving: Pass | null; movingKey: string } = { still: null, stillKey: '', moving: null, movingKey: '' }
  const swap = (old: Pass | null, roots: Group[]): Pass => {
    if (old) {
      old.mesh.removeFromParent()
      old.dispose()
    }
    const pass = shadowPass(roots)
    stage.scene.add(pass.mesh)
    return pass
  }

  let gliding: { from: IsoView; to: IsoView; t: number; seconds: number } | null = null

  // The view frames what stands; while the player leaves the view as it was framed, it follows the park as it grows.
  let framed: { key: string; view: IsoView } | null = null
  const frameOn = (ground: GroundBox) => {
    const key = JSON.stringify(ground)
    if (framed?.key === key) return
    const now = pointer.view()
    const untouched = framed === null || (now.step === framed.view.step && now.target.x === framed.view.target.x && now.target.z === framed.view.target.z)
    if (!untouched) {
      framed = { key, view: framed!.view }
      return
    }
    const rect = stage.renderer.domElement.getBoundingClientRect()
    const fit = fitIso(ground, rect.width / Math.max(1, rect.height), PLAN_LOOK.openingRoom)
    // Never closer in than it was: a park that grows widens the view.
    const step = framed === null ? fit.step : Math.max(fit.step, now.step)
    pointer.show({ target: fit.target, step })
    framed = { key, view: pointer.view() }
  }

  return {
    frame(seconds, { entities, pens, marks, lines = [], labels = [], guests = [], keepers = [], commandCenters = [], posed = [], opening }) {
      time += seconds
      if (opening) frameOn(opening)
      if (gliding) {
        gliding.t = Math.min(gliding.seconds, gliding.t + seconds)
        const k = gliding.seconds === 0 ? 1 : gliding.t / gliding.seconds
        const ease = k * k * (3 - 2 * k)
        const { from, to } = gliding
        // Out to the closer of the two steps at once; the ground slides under an eased glide.
        pointer.show({ target: { x: from.target.x + (to.target.x - from.target.x) * ease, z: from.target.z + (to.target.z - from.target.z) * ease }, step: k < 0.5 ? from.step : to.step })
        if (gliding.t >= gliding.seconds) gliding = null
      }
      pointer.frame(seconds)
      const shown = amble(entities, pens, posed, seconds)
      const still = shown.filter((e) => e.clip === undefined)
      const moving = shown.filter((e) => e.clip !== undefined)
      layer.sync(still)
      movers.sync(moving)
      drawPeople(guests, keepers)
      const stillKey = still.map((e) => `${e.key}@${e.at.x},${e.at.z}`).join('|')
      if (stillKey !== passes.stillKey) {
        passes.stillKey = stillKey
        passes.still = swap(passes.still, [stillRoot])
      }
      const movingKey = moving.map((e) => e.key).join('|')
      if (movingKey !== passes.movingKey) {
        passes.movingKey = movingKey
        passes.moving = swap(passes.moving, [movingRoot])
      } else passes.moving?.update()
      drawPens(pens)
      drawGlows(commandCenters)
      drawMarks(marks, lines)
      drawLabels(labels)
    },
    hover() {
      const h = pointer.hover()
      return h ? cellAt(h.cell.i, h.cell.j) : null
    },
    toScreen,
    animalAt(pen) {
      return roam(pen, time - (paused.get(pen.animal) ?? 0))
    },
    glide(x, z, step, seconds) {
      const from = pointer.view()
      gliding = { from, to: { target: { x, z }, step: Math.min(from.step, step) }, t: 0, seconds }
    },
    dispose() {
      // The card between acts shows the park as it was left.
      stage.render()
      keepPicture(stage.renderer.domElement)
      labelLayer.remove()
      pointer.dispose()
      for (const pass of [passes.still, passes.moving]) {
        pass?.mesh.removeFromParent()
        pass?.dispose()
      }
      layer.dispose()
      movers.dispose()
      guestCrowd.dispose()
      keeperCrowd.dispose()
      for (const light of stageLights) light.visible = true
      stage.useCamera(null)
      stage.scene.background = background
      if (stage.scene.fog === null) stage.scene.fog = fog
      root.removeFromParent()
      for (const g of penGeometries) g.dispose()
      for (const thing of owned) thing.dispose()
      for (const m of materials.values()) m.dispose()
    },
  }
}

/** The glow's picture: a soft purple pool, brightest in a ring round the middle, gone at the edge. */
function glowImage(): HTMLCanvasElement {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')!
  const { inner, outer } = PLAN_COLOUR.glow
  const fill = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  fill.addColorStop(0, `${outer}cc`)
  fill.addColorStop(0.42, `${outer}e6`)
  fill.addColorStop(0.5, `${inner}ff`)
  fill.addColorStop(0.58, `${outer}d9`)
  fill.addColorStop(0.8, `${outer}59`)
  fill.addColorStop(1, `${outer}00`)
  g.fillStyle = fill
  g.fillRect(0, 0, size, size)
  return canvas
}
