/**
 * Unit `park-screens`. What the builder and the console share in three.js: the park's entities
 * through the entity layer under flat, even daylight; the fixed isometric camera with its pointer
 * (R38); the plan's own marks (pen floors, fence lines by tier, the site's edge); the animals
 * ambling in their pens and the guests walking the walk; flat cell marks (the ghost, the
 * regulation, alarms) and labels pinned to the ground.
 */
import { CanvasTexture, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, PlaneGeometry, type Light } from 'three'
import { arrivals, guestOutfits, guestScale, lookStock, shadowPass } from '../../assets/looks/brochure/index.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { CommandCenterView, EntityView, GroundBox, GroundOutline, GuestView, MeadowView, PenPlan } from '../../contract/view.ts'
import { PLAN_COLOUR, PLAN_LOOK } from '../../core/data/planLook.ts'
import { cellAt, cellCentreWorld } from '../../core/ids.ts'
import { createIsoCamera, fitIso, halfHeight, isoScreenAt, stepFor, type IsoView } from '../../gfx/rigs/iso.ts'
import { createEntityLayer } from '../render/entities.ts'
import { INSTANCED } from '../render/instanced.ts'
import type { ScreenHost } from '../screens.ts'
import { createIsoPointer } from './isoPointer.ts'
import { createCrowd, type Walker } from './crowd.ts'
import { feedingPose, roam } from './roam.ts'
import { hides } from './sightline.ts'
import { createFlutter } from './flutter.ts'
import { glideOn, type Glide } from './glide.ts'
import { showGround } from './viewed.ts'
import { splitStill } from './still.ts'
import { keepPicture } from './snapshot.ts'
import { dayGround, islandForms } from './island.ts'
import { penExhibits } from './exhibits.ts'
import { besideLife, isScatter, WALK_LIFE_INSTANCED } from './walkLife.ts'
import { hallOf, wayIn } from './wayIn.ts'

export interface CellMark {
  readonly cell: SiteCell
  readonly colour: number | string
  readonly opacity: number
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
  /** CSS pixels above its point, so a label over an animal does not hide it. */
  readonly lift?: number
  /** Metres above the ground its point is, so a building's name sits over its roof at every zoom. */
  readonly y?: number
}

export interface PlanFrame {
  readonly entities: readonly EntityView[]
  readonly pens: readonly PenPlan[]
  readonly marks: readonly CellMark[]
  readonly labels?: readonly GroundLabel[]
  /** The small people walking the walk (R38). */
  readonly guests?: readonly GuestView[]
  /** The lab's keepers about the buildings, drawn only. */
  readonly keepers?: readonly GuestView[]
  /** Animals held in a pose of the screen's choosing instead of ambling (the arrival's beat), by entity key. */
  readonly posed?: readonly { readonly key: string; readonly facing: number; readonly clip: 'idle'; readonly clipTime: number }[]
  /** R39: the command centers; the one the player occupies glows purple at its base. */
  readonly commandCenters?: readonly CommandCenterView[]
  /** The ground to frame: the view opens on it, and glides to it as it grows while the player has not moved the view. */
  readonly opening?: GroundBox | GroundOutline
  /** Where the island's meadow flowers grow (art/land). */
  readonly meadow?: MeadowView
  /** When this changes (a new day), the view glides to frame `opening` again even if the player moved it. */
  readonly reframe?: string
  /** The cell under the pointer is lit (a part in hand with no ghost to show where it goes). */
  readonly pointing?: boolean
  /** The untouched seed: the view opens on the way in and the hall (PLAN_LOOK.firstFrame) in place of `opening`. */
  readonly wayIn?: boolean
  /** The park is open: guests step off the shuttle and walk in through the gate (art/arrival's `arrivals`). */
  readonly arriving?: boolean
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
  /** Glides back over `seconds` to where the view was before the last glide (the beat's end). */
  glideBack(seconds: number): void
  /** Where the animal of `pen` stands now, as drawn. */
  animalAt(pen: PenPlan): { x: number; z: number }
  dispose(): void
}

const LIGHT = PLAN_LOOK.light

/** The plan draws its fences and lamps instanced too: a park lays hundreds of the same bay and post. */
const PLAN_INSTANCED: ReadonlySet<string> = new Set([...INSTANCED, ...WALK_LIFE_INSTANCED, 'fence.wire', 'fence.electric', 'fence.heavy', 'prop.lamp'])
/** The island's meadow flowers, instanced by asset and variant; the coast is one mesh. */
const ISLAND_INSTANCED: ReadonlySet<string> = new Set(['plant.meadow'])
const MAX_GUESTS = PLAN_LOOK.maxGuests

/** A press that draws (R85: the walk tool in hand) instead of panning: whether one does now, and the cells it crosses. */
export interface Drawing {
  readonly draws: () => boolean
  readonly onDraw: (cells: readonly SiteCell[], done: boolean) => void
}

export function createTopDownScene(host: ScreenHost, site: { readonly width: number; readonly height: number; readonly cellWorldMetres: number }, onPick?: (cell: SiteCell) => void, drawing?: Drawing): TopDownScene {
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
  const layer = createEntityLayer(stillRoot, { shareStill: true, instanced: PLAN_INSTANCED, patchMetres: PLAN_LOOK.patchMetres })
  // The island (art/land): the coast round the site and the meadow's flowers, one batch for all of them
  // (a patch wider than the world) and no projected shadow; the coast is one mesh and casts none.
  const islandRoot = new Group()
  root.add(islandRoot)
  const island = createEntityLayer(islandRoot, { shareStill: true, instanced: ISLAND_INSTANCED, patchMetres: PLAN_LOOK.meadowPatchMetres })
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
  // No fog and no horizon: beyond the island's coast is the sea to the window's edge.
  const fog = stage.scene.fog
  stage.scene.fog = null
  const background = stage.scene.background
  stage.scene.background = new Color(PLAN_COLOUR.sea)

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
    draws: drawing?.draws,
    onDraw: drawing && ((cells, done) => drawing.onDraw(cells.flatMap((c) => cellAt(c.i, c.j) ?? []), done)),
  })

  const owned: { dispose(): void }[] = []
  const own = <T extends { dispose(): void }>(thing: T): T => {
    owned.push(thing)
    return thing
  }
  const flat = (w: number, d: number) => own(new PlaneGeometry(w, d).rotateX(-Math.PI / 2))
  // Flat ground is all top: the look prints tops at full ink, unlit.
  const ink = (colour: string) => own(new MeshBasicMaterial({ color: colour }))

  // The site's edge, the way in and the coast (wayIn.ts), drawn only: made again when the hall moves. The
  // coast goes in the island's layer, the rest with the park's still scenery.
  let verge: { hall: string; entities: EntityView[]; coast: EntityView[] } | null = null
  const vergeOf = (entities: readonly EntityView[]) => {
    const hall = hallOf(entities)
    const key = hall ? `${hall.at.x},${hall.at.z},${hall.scale}` : ''
    if (verge?.hall !== key) {
      const pieces = wayIn(site, hall)
      verge = { hall: key, entities: pieces.filter((e) => e.asset !== 'ground.coast'), coast: pieces.filter((e) => e.asset === 'ground.coast') }
    }
    return verge
  }
  // The meadow's flowers and the life beside the walk, laid again only when what is built changes.
  const groundOf = dayGround(site)
  const exhibitsOf = penExhibits()
  // The terrain's shores and forest edges, formed again only when the still scenery changes.
  let formed: { key: string; entities: EntityView[] } = { key: '', entities: [] }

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
  const drawMarks = (marks: readonly CellMark[]) => {
    const signature = JSON.stringify(marks)
    if (signature === drawnMarks) return
    drawnMarks = signature
    for (const child of [...markGroup.children]) child.removeFromParent()
    for (const mark of marks) {
      const mesh = new Mesh(plane, material(mark.colour, mark.opacity))
      const c = cellCentreWorld(mark.cell, M)
      mesh.position.set(c.x, 0.4, c.z)
      mesh.renderOrder = 2
      markGroup.add(mesh)
    }
  }

  const labelLayer = document.createElement('div')
  labelLayer.className = 'dp-labels'
  host.overlay.prepend(labelLayer)
  const labelEls: HTMLDivElement[] = []
  const toScreen = (x: number, z: number, y = 0) => {
    const rect = stage.renderer.domElement.getBoundingClientRect()
    const at = isoScreenAt(camera, rect.width, rect.height, x, z, y)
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
      const at = label ? toScreen(label.x, label.z, label.y) : null
      el.hidden = !label || !at
      if (!label || !at) return
      const className = `dp-label ${label.kind}`
      if (el.className !== className) el.className = className
      if (el.textContent !== label.text) el.textContent = label.text
      const colour = label.colour ?? ''
      if (el.style.borderColor !== colour) el.style.borderColor = colour
      shown.push({ el, x: at.x, y: at.y - (label.lift ?? 0), w: el.offsetWidth, h: el.offsetHeight })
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
  const guestCrowd = createCrowd(movingRoot, 'person.guest', guestOutfits, MAX_GUESTS)
  // The lab's keepers, and before opening the few who walk the walk.
  const keeperCrowd = createCrowd(movingRoot, 'person.keeper', 2, PLAN_LOOK.keepers.count + Math.ceil(MAX_GUESTS / PLAN_LOOK.keepersOnWalkEvery))
  // The way in's guests, at their own size and on their own walk: off the shuttle's step, through the gate, into the hall.
  const arrivalCrowd = createCrowd(movingRoot, 'person.guest', 4, arrivals(0, 0, 0).length)
  // The walk's flags, swinging (art/crowd).
  const flutter = createFlutter(movingRoot)
  /**
   * One scale for the world: close in, people and animals are life size beside life-size trees; as the
   * view widens both grow by this one factor, so a guest beside an animal keeps their proportion.
   */
  const grow = () => Math.min(PLAN_LOOK.guestScale, Math.max(1, halfHeight(pointer.view().step) / PLAN_LOOK.guestLifeSizeBelow))
  /** Draws the people; true when who is drawn changed, so the moving shadow pass is rebuilt. */
  const drawPeople = (guests: readonly GuestView[], keepers: readonly GuestView[], arriving: readonly Walker[]): boolean => {
    const k = grow()
    // The walk's guests grow on their own curve (art/crowd): life size close in, a bright hat that reads from afar.
    const a = guestCrowd.draw(guests, time, guestScale(halfHeight(pointer.view().step)))
    const b = keeperCrowd.draw(keepers, time, k)
    const c = arrivalCrowd.draw(arriving, time, 1)
    return a || b || c
  }

  // R39, the owner: "a purple glow to show which command center you're occupying". A mark from the game
  // to the player, not a light in the world: flat on the ground over the shadows, breathing, and never
  // smaller on screen than PLAN_LOOK.glow.minPixels, so it reads at every zoom.
  const glowTexture = own(new CanvasTexture(glowImage()))
  const glowMaterial = own(new MeshBasicMaterial({ map: glowTexture, transparent: true, depthWrite: false }))
  const glowGeometry = flat(2, 2)
  const glows = new Group()
  root.add(glows)
  // R39: what the occupied seat watches, a square of purple ground round it.
  const watchTexture = own(new CanvasTexture(frameImage(PLAN_LOOK.watch)))
  const watch = new Mesh(glowGeometry, own(new MeshBasicMaterial({ map: watchTexture, transparent: true, depthWrite: false })))
  watch.renderOrder = 2.4
  root.add(watch)
  // R39: each pen the seat watches, ringed in the same purple: what a near seat sees and a far one does not.
  const watchedMaterial = own(new MeshBasicMaterial({ map: own(new CanvasTexture(frameImage(PLAN_LOOK.watchedPen))), transparent: true, depthWrite: false }))
  const watchedRings = new Group()
  root.add(watchedRings)
  const drawWatched = (pens: readonly PenPlan[]) => {
    const watched = pens.filter((p) => p.watched)
    while (watchedRings.children.length < watched.length) {
      const mesh = new Mesh(glowGeometry, watchedMaterial)
      mesh.renderOrder = 2.45
      watchedRings.add(mesh)
    }
    watchedRings.children.forEach((mesh, i) => {
      const pen = watched[i]
      mesh.visible = pen !== undefined
      if (!pen) return
      const half = pen.span / 2 + PLAN_LOOK.watchedPen.margin
      mesh.position.set(pen.x + pen.span / 2, PLAN_LOOK.watchedPen.y, pen.z + pen.span / 2)
      mesh.scale.set(half, 1, half)
    })
  }
  /** R39, moving in: the glow on its way from the seat left to the one taken, or null when it is home. */
  let travel: { from: { x: number; z: number }; to: string; t: number } | null = null
  let seatAt: { corner: string; x: number; z: number } | null = null
  const drawGlows = (centers: readonly CommandCenterView[], seconds: number) => {
    const mine = centers.filter((c) => c.occupied)
    const seat = mine[0]
    if (seat && seatAt && seatAt.corner !== String(seat.corner)) travel = { from: { x: seatAt.x, z: seatAt.z }, to: String(seat.corner), t: 0 }
    seatAt = seat ? { corner: String(seat.corner), x: seat.x, z: seat.z } : null
    if (travel && (!seat || travel.to !== String(seat.corner) || travel.t >= PLAN_LOOK.seatMove.travelSeconds)) travel = null
    if (travel) travel.t += seconds
    const k = travel ? Math.min(1, travel.t / PLAN_LOOK.seatMove.travelSeconds) : 1
    const ease = k * k * (3 - 2 * k)
    /** Where the glow stands this frame: on its way, or at the seat. */
    const at = (c: CommandCenterView) => (travel ? { x: travel.from.x + (c.x - travel.from.x) * ease, z: travel.from.z + (c.z - travel.from.z) * ease } : c)
    const swell = 1 + (PLAN_LOOK.seatMove.travelSwell - 1) * Math.sin(Math.PI * k)
    watch.visible = seat !== undefined
    if (seat) {
      const p = at(seat)
      watch.position.set(p.x, PLAN_LOOK.watch.y, p.z)
      watch.scale.set(seat.watchMetres, 1, seat.watchMetres)
    }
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
      const radius = Math.max(c.span * PLAN_LOOK.glow.spans, PLAN_LOOK.glow.minPixels * metresPerPixel) * breathe * swell
      const p = at(c)
      mesh.position.set(p.x, PLAN_LOOK.glow.y, p.z)
      mesh.scale.set(radius, 1, radius)
    })
  }

  /** How much larger than life an animal is drawn at this zoom: as the people are, and never too big for its pen. */
  const grown = (asset: EntityView['asset'], pen: PenPlan) => {
    const length = Math.max(...assetSpec(asset).size)
    return Math.max(1, Math.min(grow(), (pen.span * PLAN_LOOK.animalMaxPenShare) / length))
  }

  /** The pens' animals walk their pens; a stunned one lies where it is. */
  let time = 0
  /** Seconds each animal has been held still, by entity key. */
  const paused = new Map<string, number>()
  /** Where each animal fed by hand stands, by entity key, for its pen's label. */
  const fedAt = new Map<string, { x: number; z: number }>()
  const amble = (entities: readonly EntityView[], pens: readonly PenPlan[], posed: NonNullable<PlanFrame['posed']>, step: number): readonly EntityView[] => {
    const byKey = new Map(pens.map((p) => [p.animal, p]))
    const held = new Map(posed.map((p) => [p.key, p]))
    return entities.map((e) => {
      const pen = byKey.get(e.key)
      if (!pen) return e
      const scale = e.scale * grown(e.asset, pen)
      const hold = held.get(e.key)
      // A held animal stops where it is: its amble's clock waits while it is held, and goes on from there.
      if (hold) paused.set(e.key, (paused.get(e.key) ?? 0) + step)
      const pose = roam(pen, time - (paused.get(e.key) ?? 0))
      if (hold) return { ...e, scale, at: { x: pose.x, y: e.at.y, z: pose.z }, facing: hold.facing, clip: hold.clip, clipTime: hold.clipTime }
      if (e.clip === 'stunned') return { ...e, scale }
      // R50: an animal fed by hand stands at its deck's fence, eating.
      const fed = feedingPose(pen, assetSpec(e.asset).size[2] * scale)
      if (fed) {
        fedAt.set(e.key, fed)
        return { ...e, scale, at: { x: fed.x, y: e.at.y, z: fed.z }, facing: fed.facing, clip: fed.clip, clipTime: time }
      }
      fedAt.delete(e.key)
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

  let gliding: Glide | null = null
  /** Where the view was before the last glide, to go back to. */
  let before: IsoView | null = null

  // The view frames what stands; while the player leaves the view as it was framed, it follows the park as it grows.
  let framed: { key: string; again: string } | null = null
  /** The view as the scene itself last placed it (a framing or a glide); the player has moved it when it differs. */
  let placed: IsoView | null = null
  const place = (view: IsoView) => {
    pointer.show(view)
    placed = pointer.view()
  }
  const moved = () => {
    const now = pointer.view()
    return placed === null || now.step !== placed.step || now.target.x !== placed.target.x || now.target.z !== placed.target.z
  }
  const frameOn = (ground: GroundBox | GroundOutline, hall: EntityView | null, again: string) => {
    const key = hall ? `way in ${hall.at.x}` : JSON.stringify(ground)
    if (framed?.key === key && framed.again === again) return
    const untouched = framed === null || framed.again !== again || !moved()
    if (!untouched) {
      framed = { key, again }
      return
    }
    const rect = stage.renderer.domElement.getBoundingClientRect()
    const aspect = rect.width / Math.max(1, rect.height)
    let to: IsoView
    if (hall) {
      // The first frame: the way in, the hall and the lab together, wider only on a narrow window.
      const { right, step, halfWide } = PLAN_LOOK.firstFrame
      to = { target: { x: hall.at.x + right, z: D }, step: Math.max(step, stepFor(halfWide / aspect)) }
    } else to = fitIso(ground, aspect, PLAN_LOOK.openingRoom, { x: W / 2, z: D / 2 })
    // From one framing to the next, a glide: the player sees where the view went.
    if (framed === null) place(to)
    else glideTo(to, PLAN_LOOK.reframeSeconds)
    framed = { key, again }
  }
  const glideTo = (to: IsoView, seconds: number) => {
    // The glide starts from the view as it stands, the player's last move included.
    placed = pointer.view()
    gliding = { from: placed, to, t: 0, seconds }
  }

  return {
    frame(seconds, { entities, pens, marks, labels = [], guests = [], keepers = [], commandCenters = [], posed = [], opening, meadow, reframe = '', pointing = false, wayIn: firstFrame = false, arriving = false }) {
      time += seconds
      // The river's, the moat's and the sea's water moves on the screen's own clock (art/land).
      shop.setLights({ time })
      pointer.light(pointing)
      const hall = hallOf(entities)
      if (opening) frameOn(opening, firstFrame ? hall : null, reframe)
      // The player's own pan or zoom takes the view back from a glide.
      const on = gliding && placed ? glideOn(gliding, seconds, pointer.view(), placed) : null
      gliding = on?.glide ?? null
      if (on) place(on.view)
      pointer.frame(seconds)
      {
        const rect = stage.renderer.domElement.getBoundingClientRect()
        const v = pointer.view()
        // An iso camera has no roll: the screen's width lies on the ground, 2 x half-height x aspect metres across.
        showGround({ centre: v.target, span: 2 * halfHeight(v.step) * (rect.width / Math.max(1, rect.height)) })
      }
      const ambled = amble(entities, pens, posed, seconds)
      // A held animal is the picture: no tree stands between it and the camera while it is held (fences and buildings stay).
      const held = ambled.filter((e) => posed.some((p) => p.key === e.key)).map((e) => e.at)
      const shown = held.length === 0 ? ambled : ambled.filter((e) => !e.asset.startsWith('plant.') || !held.some((at) => hides(e, at, PLAN_LOOK.arrival.clear)))
      const { still: plain, moving } = splitStill(shown)
      const still = exhibitsOf(plain, pens, entities)
      const day = groundOf(meadow)
      const near = day.life.length === 0 ? still : [...besideLife(still.filter(isScatter), day.life), ...still.filter((e) => !isScatter(e)), ...day.life.filter((e) => e.clip === null)]
      const stillKey = near.map((e) => `${e.key}@${e.at.x},${e.at.z}`).join('|')
      if (stillKey !== formed.key) formed = { key: stillKey, entities: islandForms(near) }
      const ring = vergeOf(entities)
      layer.sync([...formed.entities, ...ring.entities])
      island.sync([...ring.coast, ...day.flowers])
      movers.sync(moving)
      const flagsChanged = flutter.draw(day.flags, time)
      const crowdChanged = flagsChanged || drawPeople(guests, keepers, arriving && hall ? arrivals(hall.at.x, D, time) : [])
      if (stillKey !== passes.stillKey) {
        passes.stillKey = stillKey
        passes.still = swap(passes.still, [stillRoot])
      }
      const movingKey = moving.map((e) => e.key).join('|')
      if (movingKey !== passes.movingKey || crowdChanged) {
        passes.movingKey = movingKey
        passes.moving = swap(passes.moving, [movingRoot])
      } else passes.moving?.update()
      drawGlows(commandCenters, seconds)
      drawWatched(pens)
      drawMarks(marks)
      // A pen's name and the walk's stop numbers only close in: from afar they pile on one another in the
      // middle (round four, 960x540), and the number printed on each pen's ground says which pen it is.
      const afar = halfHeight(pointer.view().step) > PLAN_LOOK.penNamesWithin
      drawLabels(afar ? labels.filter((l) => !l.kind.split(' ').some((k) => k === 'pen' || k === 'stop')) : labels)
    },
    hover() {
      const h = pointer.hover()
      return h ? cellAt(h.cell.i, h.cell.j) : null
    },
    toScreen,
    animalAt(pen) {
      return fedAt.get(pen.animal) ?? roam(pen, time - (paused.get(pen.animal) ?? 0))
    },
    glide(x, z, step, seconds) {
      const from = pointer.view()
      before = from
      glideTo({ target: { x, z }, step: Math.min(from.step, step) }, seconds)
    },
    glideBack(seconds) {
      if (!before) return
      glideTo(before, seconds)
      before = null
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
      island.dispose()
      movers.dispose()
      guestCrowd.dispose()
      keeperCrowd.dispose()
      arrivalCrowd.dispose()
      flutter.dispose()
      showGround(null)
      for (const light of stageLights) light.visible = true
      stage.useCamera(null)
      stage.scene.background = background
      if (stage.scene.fog === null) stage.scene.fog = fog
      root.removeFromParent()
      for (const thing of owned) thing.dispose()
      for (const m of materials.values()) m.dispose()
    },
  }
}

/** A square of faint purple with a brighter edge: the watch round the seat, and the ring round a watched pen. */
function frameImage(look: { readonly edge: number; readonly edgeAlpha: number; readonly fillAlpha: number }): HTMLCanvasElement {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')!
  const { outer } = PLAN_COLOUR.glow
  const edge = Math.max(2, Math.round(size * look.edge))
  const hex = (alpha: number) => Math.round(alpha * 255).toString(16).padStart(2, '0')
  g.fillStyle = `${outer}${hex(look.fillAlpha)}`
  g.fillRect(0, 0, size, size)
  g.strokeStyle = `${outer}${hex(look.edgeAlpha)}`
  g.lineWidth = edge
  g.strokeRect(edge / 2, edge / 2, size - edge, size - edge)
  return canvas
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
