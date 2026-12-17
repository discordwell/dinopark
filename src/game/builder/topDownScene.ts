/**
 * Unit `park-screens`. What the builder and the console share in three.js: the park's entities
 * through the entity layer under flat, even daylight; the fixed isometric camera with its pointer
 * (R38); the plan's own marks (pen floors, fence lines by tier, the site's edge); the animals
 * ambling in their pens and the guests walking the walk; flat cell marks (the ghost, the
 * regulation, alarms) and labels pinned to the ground.
 */
import { BufferGeometry, Color, DirectionalLight, Group, HemisphereLight, InstancedMesh, Line, LineBasicMaterial, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3, type Light } from 'three'
import { lookStock, shadowPass } from '../../assets/looks/brochure/index.ts'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { EntityView, GuestView, PenPlan } from '../../contract/view.ts'
import { FENCE_LOOK, PLAN_COLOUR, PLAN_LOOK } from '../../core/data/planLook.ts'
import { cellAt, cellCentreWorld } from '../../core/ids.ts'
import { createIsoCamera, halfHeight, isoScreenAt } from '../../gfx/rigs/iso.ts'
import { createEntityLayer } from '../render/entities.ts'
import type { ScreenHost } from '../screens.ts'
import { createIsoPointer } from './isoPointer.ts'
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
}

export interface TopDownScene {
  /** Moves the camera for held keys, then shows the frame. */
  frame(seconds: number, frame: PlanFrame): void
  /** The site cell under the pointer, or null. */
  hover(): SiteCell | null
  /** Where a ground point is on the page in CSS pixels, or null when it is out of view. */
  toScreen(x: number, z: number): { x: number; y: number } | null
  /** Brings a ground point to the middle of the view, close in (the advisor's beat on an arrival). */
  focus(x: number, z: number): void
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

  // Guests: the guest stand-in drawn instanced, one set of meshes per outfit, moved every frame.
  const guestSets = [0, 1, 2].map((variant) => {
    const template = getAsset('person.guest', assetSpec('person.guest').size, variant)
    template.root.updateMatrixWorld(true)
    const parts: { mesh: InstancedMesh; local: Matrix4 }[] = []
    template.root.traverse((node) => {
      if (!(node instanceof Mesh) || !node.visible) return
      const mesh = new InstancedMesh(node.geometry, node.material, MAX_GUESTS)
      mesh.count = 0
      mesh.frustumCulled = false
      movingRoot.add(mesh)
      parts.push({ mesh, local: node.matrixWorld.clone() })
    })
    return { template, parts }
  })
  const place = new Matrix4()
  const turn = new Quaternion()
  const up = new Vector3(0, 1, 0)
  const size = new Vector3()
  const at = new Vector3()
  const drawGuests = (guests: readonly GuestView[]) => {
    // Life size close in; drawn larger as the view widens, so a crowd still reads as people from afar.
    const k = Math.min(PLAN_LOOK.guestScale, Math.max(1, halfHeight(pointer.view().step) / PLAN_LOOK.guestLifeSizeBelow))
    size.set(k, k, k)
    guestSets.forEach((set, variant) => {
      const mine = guests.filter((g) => g.variant === variant).slice(0, MAX_GUESTS)
      for (const { mesh, local } of set.parts) {
        mine.forEach((g, i) => {
          place.compose(at.set(g.x, 0, g.z), turn.setFromAxisAngle(up, g.facing), size)
          mesh.setMatrixAt(i, place.multiply(local))
        })
        mesh.count = mine.length
        mesh.instanceMatrix.needsUpdate = true
      }
    })
  }

  /** The pens' animals walk their pens; a stunned one lies where it is. */
  let time = 0
  const amble = (entities: readonly EntityView[], pens: readonly PenPlan[]): readonly EntityView[] => {
    const byKey = new Map(pens.map((p) => [p.animal, p]))
    // The plan draws its own meadow (meadow() below) where the walking world's tile would be.
    return entities.filter((e) => e.asset !== 'ground.park').map((e) => {
      const pen = byKey.get(e.key)
      if (!pen || e.clip === 'stunned') return e
      const pose = roam(pen, time)
      return { ...e, at: { x: pose.x, y: e.at.y, z: pose.z }, facing: pose.facing, clip: pose.clip, clipTime: time }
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

  return {
    frame(seconds, { entities, pens, marks, lines = [], labels = [], guests = [] }) {
      time += seconds
      pointer.frame(seconds)
      const shown = amble(entities, pens)
      const still = shown.filter((e) => e.clip === undefined)
      const moving = shown.filter((e) => e.clip !== undefined)
      layer.sync(still)
      movers.sync(moving)
      drawGuests(guests)
      const stillKey = still.map((e) => `${e.key}@${e.at.x},${e.at.z}`).join('|')
      if (stillKey !== passes.stillKey) {
        passes.stillKey = stillKey
        passes.still = swap(passes.still, [stillRoot])
      }
      const movingKey = `${moving.map((e) => e.key).join('|')}#${guests.length}`
      if (movingKey !== passes.movingKey) {
        passes.movingKey = movingKey
        passes.moving = swap(passes.moving, [movingRoot])
      } else passes.moving?.update()
      drawPens(pens)
      drawMarks(marks, lines)
      drawLabels(labels)
    },
    hover() {
      const h = pointer.hover()
      return h ? cellAt(h.cell.i, h.cell.j) : null
    },
    toScreen,
    focus(x, z) {
      pointer.focus({ x, z }, 3)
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
      for (const set of guestSets) {
        for (const { mesh } of set.parts) mesh.dispose()
        set.template.dispose()
      }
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
