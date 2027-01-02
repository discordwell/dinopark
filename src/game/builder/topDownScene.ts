/**
 * Unit `park-screens`. What the builder and the console share in three.js: the park's entities
 * through the entity layer under flat, even daylight; the fixed isometric camera with its pointer
 * (R38); the plan's own marks (pen floors, fence lines by tier, the site's edge); the animals
 * ambling in their pens and the guests walking the walk; flat cell marks (the ghost, the
 * regulation, alarms) and labels pinned to the ground.
 */
import { px } from '../front/words.ts'
import { labelsShown } from './groundLabels.ts'
import { Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, PlaneGeometry, type Light, type Object3D } from 'three'
import { boardsOnPage, type DrawnBoard } from './boards.ts'
import { isQuiet, type Hangs } from '../bar/boards.ts'
import { type Often, type Sees, arrivals, batchWays, commandGlow, commandReach, guestOutfits, guestScale, joinMovers, lookStock, movingShadows, penDisplay, setCoat, shadowPass, spaceSigns, stationReach, type Coat } from '../../assets/looks/brochure/index.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { CommandCenterView, EntityView, GroundBox, GroundOutline, GuestView, MeadowView, PenPlan, SeatReach } from '../../contract/view.ts'
import { PLAN_COLOUR, PLAN_LOOK } from '../../core/data/planLook.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { cellAt, cellCentreWorld } from '../../core/ids.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { follow, viewOf, type Follow } from '../../gfx/rigs/follow.ts'
import { createIsoCamera, halfHeight, isoScreenAt, roomIso, stepFor, type IsoView } from '../../gfx/rigs/iso.ts'
import { canvasBox } from '../../gfx/canvasBox.ts'
import { evenly } from '../../gfx/even/evenly.ts'
import { createSight, type Spot } from '../../gfx/sight.ts'
import { StandingGroup } from '../../gfx/standing.ts'
import { createEntityLayer } from '../render/entities.ts'
import { INSTANCED } from '../render/instanced.ts'
import { SPOT } from '../../core/data/scenery.ts'
import { sxOf, syOf } from '../../core/frontback/pieces.ts'
import type { ScreenHost } from '../screens.ts'
import { createIsoPointer } from './isoPointer.ts'
import { createCrowd, type Walker } from './crowd.ts'
import { animalKey, inWalk } from './loose.ts'
import { drawWindow, livedAt, viewOfBody, type Body, type InAir } from './lived.ts'
import { feedingPose, roam, type AnimalPose } from './roam.ts'
import { createFlutter, windAt } from './flutter.ts'
import { createGardenLayer, heldFromAfar, isGarden } from './gardenLayer.ts'
import type { PlayNow } from './playParts.ts'
import { framing, glideOn, type Framed, type Glide } from './glide.ts'
import { showGround } from './viewed.ts'
import { clearInside } from './rideRoom.ts'
import { splitStill } from './still.ts'
import { glassOf } from './tunnelScene.ts'
import { apart, createUnderground } from './underground.ts'
import { keepPicture } from './snapshot.ts'
import { dayPlanner } from './dayPlan.ts'
import { dressPens, onDecks } from './dayPens.ts'
import { WALK_LIFE_INSTANCED } from './walkLife.ts'
import { hallOf } from './wayIn.ts'

export interface CellMark {
  readonly cell: SiteCell
  /** One of the cell's sixteen spots alone (R299): its number on the site (src/core/frontback/pieces.ts). */
  readonly spot?: number
  /** Seen through whatever stands before it: a spot to find, which a platform's roof would hide. */
  readonly through?: true
  readonly colour: number | string
  readonly opacity: number
}

/** A short text pinned over a point of the ground (world metres), such as a stop's number. */
export interface GroundLabel {
  readonly x: number
  readonly z: number
  readonly text: string
  /** Extra class names: `stop`, `pen`, `alarm`, `day`. */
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
  readonly guests?: readonly Walker[]
  /** Seconds of the zoo's own life this frame, where its clock is not the page's (the running day: none while paused, more when fast); absent, the frame's seconds. */
  readonly life?: number
  /** The lab's keepers about the buildings, drawn only. */
  readonly keepers?: readonly GuestView[]
  /** What the children of the garden have set going (R439). */
  readonly play?: PlayNow | undefined
  /** R39: the command centers; the one the player occupies glows purple. */
  readonly commandCenters?: readonly CommandCenterView[]
  /** R39: a command center's reach, shown only while one is placed or inspected. */
  readonly reach?: SeatReach | null
  /** The regulation's coverage, shown only while a station is in hand (or R is held). */
  readonly coverage?: readonly { readonly cell: SiteCell; readonly covered: boolean }[] | null
  /** The ground to frame: the view opens on it, and glides to it when there is more `land` of his, while the player has not moved the view. */
  readonly opening?: GroundBox | GroundOutline
  /** How far his land goes. With every pen he built the map had moved under his next click (day-6, D249; again 2026-12-29). */
  readonly land?: number
  /** Where the island's meadow flowers grow (art/land). */
  readonly meadow?: MeadowView
  /** When this changes (a new day), the view glides to frame `opening` again even if the player moved it. */
  readonly reframe?: string
  /**
   * The right edge in CSS pixels of the panel down the screen's left (the palette), 0 while it is hidden: an
   * opening frames the park in the room beside it (art/morning2), from the first frame it shows on.
   */
  readonly paletteRight?: number
  /** Boards that are not drawn now (bar/boards.ts), by where they hang. */
  readonly quiet?: readonly Hangs[]
  /**
   * Round twenty-four: the pixels at the window's top that panels keep; the opening frames the park below them, so none
   * covers a pen's sign. Kept once shown, as the palette's room is.
   */
  readonly roomTop?: number
  /** The cell under the pointer is lit (a part in hand with no ghost to show where it goes). */
  readonly pointing?: boolean
  /** Something is in his hand, or he is about to click: the view does not go to frame what has grown till that is over. */
  readonly still?: boolean
  /** The view opens on the way in and the hall (PLAN_LOOK.firstFrame) in place of `opening`: art's pages (src/lookspage). */
  readonly wayIn?: boolean
  /** Guests step off the shuttle and walk in through the gate (art/arrival's `arrivals`). */
  readonly arriving?: boolean
  /** Of the guests on the way in, one in this many (a few early arrivals before the park opens). */
  readonly arrivingEvery?: number
  /** R78: an unseen pen's gate hangs the closed-eye pennant (art/day-pens); not on demo day. */
  readonly pennants?: boolean
  /** The entities come dressed (the front-and-back builder lays its gates and signs itself): no plaque is put on a gate. */
  readonly dressed?: boolean
  /** A disposable object in world metres added for this frame, such as art/signs' hand preview; the caller disposes it. */
  readonly extra?: Object3D | null
  /** What lies below the ground (underground.ts), and whether it is shown; absent: no such view is to be had. */
  readonly tunnels?: { readonly on: boolean; readonly all: () => readonly EntityView[] } | null
  /**
   * The part in hand where it would go: a layer of its own, moved as the pointer moves. Laid with the still
   * scenery it rebuilt the day's plan and its shadow at every cell the pointer crossed, and the picture fell
   * seconds behind the pointer on a software GPU (stranger N, 139, 175 to 177).
   */
  readonly ghost?: readonly EntityView[]
  /** R150, round twenty: the painted coats, by the animal's entity key; round twenty-one: worn through art's setCoat. */
  readonly coats?: ReadonlyMap<string, Coat>
  /** Each pen's animal where its own day has it, by entity key (the running zoo's life.ts); absent, it ambles its figure of eight. */
  readonly poses?: ReadonlyMap<string, AnimalPose>
  /** Things another module lays and moves itself (the gondolas, gondolaScene.ts), shadowed with the rest: made again when a key changes. */
  readonly also?: { readonly still: Object3D; readonly moving: Object3D; readonly keys: { readonly still: string; readonly moving: string } } | undefined
}

export interface TopDownScene {
  /** Moves the camera for held keys, then shows the frame. */
  frame(seconds: number, frame: PlanFrame): void
  /** The site cell under the pointer, or null. */
  hover(): SiteCell | null
  /** The point of the ground under the pointer, in metres, or null off the site. */
  pointer(): { readonly x: number; readonly z: number } | null
  /** Half the view's height in metres. */
  half(): number
  /** The step of PLAN_LOOK.zoomSteps he can zoom in to. */
  nearest(step: number): void
  /** Where a ground point is on the page in CSS pixels, or null when it is out of view. */
  toScreen(x: number, z: number, y?: number): { x: number; y: number } | null
  /** The same for ground that is off the window too, so that a mark at its edge can point there. */
  pageAt(x: number, z: number, y?: number): { x: number; y: number }
  /** Glides the view over `seconds` to a ground point, zoomed in to `step` or closer (the beat on an arrival). */
  glide(x: number, z: number, step: number, seconds: number): void
  /** Glides back over `seconds` to where the view was before the last glide (the beat's end). */
  glideBack(seconds: number): void
  /** Where the animal of `pen` stands now, as drawn. */
  animalAt(pen: PenPlan): { x: number; z: number }
  /** The same with how large it is drawn, by its key; null while it is not there. */
  bodyAt(key: string): Body | null
  /** Draws the animal of a pen once more, close, in a box of the page (CSS pixels): after the frame, on the same canvas. */
  /** `signs`: the boards with it, as in a photograph of the whole. */
  closeUp(pen: string | InAir, box: { readonly left: number; readonly top: number; readonly width: number; readonly height: number }, signs?: boolean): void
  /** The view goes in to a pen's animal and stays with it, until the player moves the view or this is given null. */
  stayWith(pen: string | null, atOnce?: boolean): void
  /** The pen whose animal the view stays with. */
  staysWith(): string | null
  /** The view goes along with a place of the ground that moves, `step` near as it sets out, until the player moves it himself or this is given null; whether it still does. */
  goAlong(at: { readonly x: number; readonly z: number } | null, step: number): void
  goesAlong(): boolean
  /** How often he has slid the view himself, and the ground at its middle (slides.ts). */
  slid(): number
  /** The same with every step he has zoomed. */
  moves(): number
  middle(): { readonly x: number; readonly z: number }
  /** Metres of ground one CSS pixel spans at the view's zoom (art/signs' handPreview scale). */
  metresPerPixel(): number
  /**
   * Each gate board as the last frame drew it: where it stands on the ground and its face's box on the page
   * in CSS pixels, grown with the view and lifted clear of its neighbours (art/morning2's planPrint and
   * spaceSigns), so a click target can cover the board a player sees.
   */
  boards(): readonly DrawnBoard[]
  dispose(): void
}

export type { DrawnBoard }

const LIGHT = PLAN_LOOK.light

/** The plan draws its fences and lamps instanced too: a park lays hundreds of the same bay and post. */
const PLAN_INSTANCED: ReadonlySet<string> = new Set([...INSTANCED, ...WALK_LIFE_INSTANCED, 'fence.wire', 'fence.electric', 'fence.heavy', 'prop.lamp', 'corner.plant'])
/** What spaceSigns seats: art/morning2's boards and banners, art/zoo's towers (their roof badge) and sale boards. */
const SEATED: ReadonlySet<string> = new Set(['prop.sign.gate', 'prop.sign.scene', 'platform.tower', 'prop.sign.sale'])

/** The island's meadow flowers, instanced by asset and variant; the coast is one mesh. */
const ISLAND_INSTANCED: ReadonlySet<string> = new Set(['plant.meadow'])
const MAX_GUESTS = PLAN_LOOK.maxGuests
/** A press that draws (R85: the walk tool in hand) instead of panning: whether one does now, and the cells it crosses. */
export interface Drawing {
  readonly draws: () => boolean
  readonly onDraw: (cells: readonly SiteCell[], done: boolean) => void
}

export function createTopDownScene(host: Pick<ScreenHost, 'stage' | 'overlay'> & Partial<ScreenHost>, site: { readonly width: number; readonly height: number; readonly cellWorldMetres: number }, onPick?: (cell: SiteCell) => void, drawing?: Drawing): TopDownScene {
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
  // What is laid stands till something is laid anew; the rides beside it look after themselves.
  const laidRoot = new StandingGroup()
  stillRoot.add(laidRoot)
  const layer = createEntityLayer(laidRoot, { shareStill: true, instanced: PLAN_INSTANCED, patchMetres: PLAN_LOOK.patchMetres })
  // The island (art/land): the coast round the site and the meadow's flowers, one batch for all of them
  // (a patch wider than the world) and no projected shadow; the coast is one mesh and casts none.
  const islandRoot = new StandingGroup()
  root.add(islandRoot)
  const island = createEntityLayer(islandRoot, { shareStill: true, instanced: ISLAND_INSTANCED, patchMetres: PLAN_LOOK.meadowPatchMetres })
  // R150: an animal's painted coat is put on it as it is placed, before any batch (art's setCoat, brochure.md).
  let coats: ReadonlyMap<string, Coat> = new Map()
  const movers = createEntityLayer(movingRoot, { placed: (e, instance) => setCoat(instance, coats.get(animalKey(e.key)) ?? null) })
  // The part in hand: its own layer, casting no shadow, so moving it lays nothing else again.
  const ghostRoot = new Group()
  root.add(ghostRoot)
  const ghostLayer = createEntityLayer(ghostRoot, { shareStill: true, instanced: new Set() })
  // The player's own scenery (R299), with a shadow pass of its own.
  const gardenRoot = new Group()
  root.add(gardenRoot)
  const garden = createGardenLayer(gardenRoot)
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

  // The day's plan (dayPlan.ts): exhibits, courts, the coloured ground, the cut ridges, the coast and the meadow, laid again only when what stands changes.
  const planOf = dayPlanner(site)

  const markGroup = new Group()
  root.add(markGroup)
  const plane = flat(M * 0.9, M * 0.9), small = flat(SPOT.metres * 0.86, SPOT.metres * 0.86)
  const materials = new Map<string, MeshBasicMaterial>()
  const material = (colour: number | string, opacity: number, through = false) => {
    const key = `${colour}:${opacity}:${through}`
    let m = materials.get(key)
    if (!m) {
      m = new MeshBasicMaterial({ color: new Color(colour), transparent: true, opacity, depthWrite: false, depthTest: !through })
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
      const mesh = new Mesh(mark.spot === undefined ? plane : small, material(mark.colour, mark.opacity, mark.through))
      const c = mark.spot === undefined ? cellCentreWorld(mark.cell, M) : { x: (sxOf(mark.spot) + 0.5) * SPOT.metres, z: (syOf(mark.spot) + 0.5) * SPOT.metres }
      mesh.position.set(c.x, 0.4, c.z)
      mesh.renderOrder = 2
      markGroup.add(mesh)
    }
  }

  const labelLayer = document.createElement('div')
  labelLayer.className = 'dp-labels'
  host.overlay.prepend(labelLayer)
  const labelEls: HTMLDivElement[] = []
  const pageAt = (x: number, z: number, y = 0) => {
    const rect = canvasBox(stage.renderer.domElement)
    const at = isoScreenAt(camera, rect.width, rect.height, x, z, y)
    return { x: rect.left + at.x, y: rect.top + at.y }
  }
  const toScreen = (x: number, z: number, y = 0) => {
    const rect = canvasBox(stage.renderer.domElement), at = pageAt(x, z, y)
    return at.x < rect.left || at.y < rect.top || at.x > rect.right || at.y > rect.bottom ? null : at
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
      // A label whose point is on screen is read whole: it stays inside the window's edges (the console's '$41,589 of the day's takings' was cut at the left).
      label.x = Math.min(innerWidth - label.w / 2 - 4, Math.max(label.w / 2 + 4, label.x))
      label.el.style.transform = `translate(${px(label.x)}, ${px(label.y)}) translate(-50%, -50%)`
    }
  }

  // Guests and the lab's keepers: pools of posed copies in the kit's crowd batches (crowd.ts).
  const guestCrowd = createCrowd(movingRoot, 'person.guest', guestOutfits, PLAN_LOOK.maxWithCompany + PLAN_LOOK.eveningGuests)
  // The lab's keepers, and before opening the few who walk the walk.
  const keeperCrowd = createCrowd(movingRoot, 'person.keeper', 2 + ROSTER.length,PLAN_LOOK.keepers.count + Math.ceil(MAX_GUESTS / PLAN_LOOK.keepersOnWalkEvery))
  // The way in's guests, at their own size and on their own walk: off the shuttle's step, through the gate, into the hall.
  const arrivalCrowd = createCrowd(movingRoot, 'person.guest', 4, arrivals(0, 0, 0).length)
  const underground = createUnderground(stage)
  // The walk's flags, swinging (art/crowd).
  const flutter = createFlutter(movingRoot)
  /**
   * One scale for the world: close in, people and animals are life size beside life-size trees; as the
   * view widens both grow by this one factor, so a guest beside an animal keeps their proportion.
   */
  const grow = () => Math.min(PLAN_LOOK.guestScale, Math.max(1, halfHeight(pointer.view().step) / PLAN_LOOK.guestLifeSizeBelow))
  /** Draws the people; true when who is drawn changed, so the moving shadow pass is rebuilt. */
  const drawPeople = (guests: readonly Walker[], keepers: readonly GuestView[], arriving: readonly Walker[], entities: readonly EntityView[], sees?: Sees, often?: Often): boolean => {
    const k = grow()
    // The walk's guests grow on their own curve (art/crowd): life size close in, a bright hat that reads from afar.
    // Up to four of those stopped by a feeding deck stand on it at the rail (art/day-pens' deckPlace).
    const a = guestCrowd.draw(onDecks(guests, entities, CELL_WORLD_METRES), time, guestScale(halfHeight(pointer.view().step)), sees, often)
    const b = keeperCrowd.draw(keepers, time, k, sees, often)
    const c = arrivalCrowd.draw(arriving, time, 1, sees)
    return a || b || c
  }

  // R39, the owner: the command center the player sits in is marked by purple light. The occupied dome is lit
  // purple (building.bunker variant 1) with one clean ring of light on its cell (art/exhibits' commandGlow),
  // pulsing on the look's own clock; no purple lines across the river or the walks (blind judge, round seven).
  const glow = commandGlow()
  glow.visible = false
  stage.scene.add(glow)
  const drawGlow = (centers: readonly CommandCenterView[]) => {
    const seat = centers.find((c) => c.occupied)
    glow.visible = seat !== undefined
    if (!seat) return
    glow.position.set(seat.x, PLAN_LOOK.glow.y, seat.z)
    // The ring is drawn for one cell; a wider room (the new core's 2x2 buildings) gets a ring as wide as it.
    const s = Math.max(1, seat.span / CELL_WORLD_METRES)
    glow.scale.set(s, 1, s)
  }
  /** The occupied dome, lit; every other command center as it stands. A new key, so the layer builds it again when the seat moves. */
  const litSeat = (entities: readonly EntityView[], centers: readonly CommandCenterView[]): readonly EntityView[] => {
    const seat = centers.find((c) => c.occupied)
    if (!seat) return entities
    return entities.map((e) => (e.asset === 'building.bunker' && e.at.x === seat.x && e.at.z === seat.z ? { ...e, key: `${e.key}:lit`, variant: 1 } : e))
  }

  // The reach of a command center while it is placed or inspected (commandReach), and a station's coverage
  // while a station is in hand (stationReach): kit meshes made again only when what they show changes.
  const reachRoot = new Group()
  stage.scene.add(reachRoot)
  let reachDrawn: { key: string; mesh: Mesh | null } = { key: '', mesh: null }
  const drawReach = (key: string, make: () => Mesh | null) => {
    if (reachDrawn.key === key) return
    if (reachDrawn.mesh) {
      reachDrawn.mesh.removeFromParent()
      reachDrawn.mesh.geometry.dispose()
    }
    const mesh = key === '' ? null : make()
    if (mesh) reachRoot.add(mesh)
    reachDrawn = { key, mesh }
  }

  /** The pens' animals walk their pens; a stunned one lies where it is. */
  let time = 0
  /** Where each animal fed by hand stands, by entity key, for its pen's label. */
  const fedAt = new Map<string, { x: number; z: number }>()
  // Each pen's animal at its display size by day (art/day-pens' penDisplay): larger than life as the view widens,
  // never past its fence; the night keeps true scale (fpScreen never comes here).
  let poses: ReadonlyMap<string, AnimalPose> | undefined
  const animals = new Map<string, Body>()
  let watched: string | null = null
  const amble = (entities: readonly EntityView[], pens: readonly PenPlan[]): readonly EntityView[] => {
    const byKey = new Map(pens.map((p) => [p.animal, p]))
    const h = halfHeight(pointer.view().step), near = watched
    watched = null
    return entities.map((e) => {
      const pen = byKey.get(e.key)
      if (!pen) {
        if (inWalk(e.key)) {
          const [, tall, long] = assetSpec(e.asset).size
          animals.set(animalKey(e.key), { x: e.at.x, z: e.at.z, long: long * e.scale, tall: tall * e.scale })
          return e
        }
        // Out of its pen it is still as large as the plan draws it (loose.ts).
        const home = byKey.get(animalKey(e.key))
        if (!home) return e
        const d = penDisplay(home.species, home, { x: home.x + home.span / 2, z: home.z + home.span / 2, facing: e.facing }, h, true, e.scale)
        return { ...e, scale: e.scale * d.scale, variant: d.variant, clipTime: time }
      }
      const lived = poses?.get(e.key)
      if (lived) {
        const at = livedAt(e, pen, lived, h, time)
        animals.set(e.key, at.body)
        // The one its card's window looks at is drawn in full, however far off the view is.
        return e.key === near ? { ...at.entity, variant: 0 } : at.entity
      }
      const pose = roam(pen, time)
      if (e.clip === 'stunned') {
        const d = penDisplay(pen.species, pen, { ...e.at, facing: e.facing }, h, true, e.scale)
        return { ...e, scale: e.scale * d.scale, variant: d.variant }
      }
      // R50: an animal fed by hand stands at its deck's fence, eating, at one steady size whatever its hidden walk.
      if (pen.feeding) {
        const d = penDisplay(pen.species, pen, { x: pen.x + pen.span / 2, z: pen.z + pen.span / 2, facing: 0 }, h, true, e.scale)
        const fed = feedingPose(pen, assetSpec(e.asset).size[2] * e.scale * d.scale)
        if (fed) {
          fedAt.set(e.key, fed)
          return { ...e, scale: e.scale * d.scale, variant: d.variant, at: { x: fed.x, y: e.at.y, z: fed.z }, facing: fed.facing, clip: fed.clip, clipTime: time }
        }
      }
      fedAt.delete(e.key)
      const d = penDisplay(pen.species, pen, pose, h, false, e.scale)
      return { ...e, scale: e.scale * d.scale, variant: d.variant, at: { x: pose.x, y: e.at.y, z: pose.z }, facing: d.facing, clip: pose.clip, clipTime: pose.clip === 'walk' ? time * d.walkRate : time }
    })
  }

  // Projected shadows (brochure.md): one pass for still scenery, rebuilt when it changes, and one for
  // animals and guests, rebuilt when who is there changes and moved every frame.
  const passes: { still: ReturnType<typeof shadowPass> | null; stillKey: string; moving: ReturnType<typeof movingShadows> | null; movingKey: string } = { still: null, stillKey: '', moving: null, movingKey: '' }
  const swap = <P extends { readonly mesh: Mesh; dispose(): void }>(old: P | null, cut: (roots: readonly Object3D[]) => P, roots: Group[]): P => {
    if (old) {
      old.mesh.removeFromParent()
      old.dispose()
    }
    const pass = cut(roots)
    stage.scene.add(pass.mesh)
    return pass
  }

  let ways: { key: string; batch: ReturnType<typeof batchWays> } | null = null
  /** Those not drawn in the last frame. */
  let quieted: readonly Object3D[] = []
  /** The gate boards of the last frame, as spaceSigns seated them. */
  let drawn: readonly Object3D[] = []
  let room = 0
  let roomTop = 0

  /** The frame's extra object, while it is shown. */
  let extraShown: Object3D | null = null

  // The window onto one animal: the same scene through a lens of its own.
  const lens = createIsoCamera()
  /** What is seen in this picture, and what was looked at through that lens after the last one; and whoever was left out of this one, drawn after all. */
  const sight = createSight()
  let joined: ReturnType<typeof joinMovers> = null
  let looked: readonly Spot[] = [], looks: readonly Spot[] = [], everybody: (() => void) | null = null
  let staying: { pen: string; since: number } | null = null
  /** What the view goes along with, and how near: until his own wheel says otherwise. */
  let along: { readonly x: number; readonly z: number; step: number | null } | null = null
  /** How it does; null as it sets out, or once he has turned his wheel. */
  let way: Follow | null = null

  let gliding: Glide | null = null
  /** Where the view was before the last glide, to go back to. */
  let before: IsoView | null = null

  // The view frames his land; while the player leaves the view as it was framed, it follows that as it grows.
  let framed: Framed | null = null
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
  /** While the view is on its way to frame what has grown: what it framed before, for when that is cut short. */
  let framedBefore: Framed | null = null
  /** A view was asked for, and nothing has been framed since: what waited to be framed is let go. */
  let askedView = false
  const frameOn = (ground: GroundBox | GroundOutline, land: number, hall: EntityView | null, again: string, room: number, top: number, still: boolean) => {
    if (!gliding) framedBefore = null
    if (still && framedBefore) { framed = framedBefore; framedBefore = gliding = null }
    const next = framing(framed, { hall: hall?.at.x ?? null, ground: land, again, room, top }, moved(), still, askedView), first = framed === null, was = framed
    framed = next.framed
    if (!still) askedView = false
    if (!next.go) return
    const rect = canvasBox(stage.renderer.domElement)
    // art/morning2: the park fitted and centred in the room the panels leave, not under them.
    const { right, step, halfWide } = PLAN_LOOK.firstFrame
    const to: IsoView = hall
      ? { target: { x: hall.at.x + right, z: D }, step: Math.max(step, stepFor((halfWide * rect.height) / Math.max(1, rect.width))) }
      : roomIso(ground, rect.width, rect.height, { left: room, top }, { x: W / 2, z: D / 2 })
    // From one framing to the next, a glide: the player sees where the view went.
    if (first) place(to)
    else { glideTo(to, PLAN_LOOK.reframeSeconds); framedBefore = was }
  }
  const glideTo = (to: IsoView, seconds: number) => {
    // The glide starts from the view as it stands, the player's last move included.
    framedBefore = null
    placed = pointer.view()
    gliding = { from: placed, to, t: 0, seconds }
  }

  return {
    frame(seconds, { entities: placedEntities, pens, marks, labels = [], guests = [], keepers = [], commandCenters = [], opening, land = 0, meadow, reframe = '', paletteRight = 0, quiet = [], roomTop: top = 0, pointing = false, still: handStill = false, wayIn: firstFrame = false, arriving = false, arrivingEvery = 1, reach = null, coverage = null, pennants = true, dressed = false, extra = null, tunnels = null, ghost = [], coats: painted, life = seconds, poses: lived, also, play }) {
      poses = lived
      const entities = litSeat(dressed ? placedEntities : dressPens(placedEntities, pens, pennants), commandCenters)
      if (extra !== extraShown) {
        extraShown?.removeFromParent()
        if (extra) root.add(extra)
        extraShown = extra
      }
      time += life
      // The river's, the moat's and the sea's water moves on the screen's own clock (art/land).
      shop.setLights({ time, wind: windAt(halfHeight(pointer.view().step)) })
      pointer.light(pointing)
      const hall = hallOf(entities)
      // The palette's room, kept once it has shown: a day or a letter that hides it does not move the view.
      room = Math.max(room, paletteRight)
      roomTop = Math.max(roomTop, top)
      if (opening) frameOn(opening, land, firstFrame ? hall : null, reframe, room, roomTop, handStill)
      // The player's own pan or zoom takes the view back from a glide.
      const on = gliding && placed ? glideOn(gliding, seconds, pointer.view(), placed) : null
      gliding = on?.glide ?? null
      if (on) place(on.view)
      // With an animal: the view goes where it goes, at the zoom the player has; his own pan leaves it.
      const it = staying ? animals.get(staying.pen) : undefined
      if (staying && !it) staying = null
      else if (staying && it && !gliding) {
        const now = pointer.view()
        if (placed && (now.target.x !== placed.target.x || now.target.z !== placed.target.z) && now.step === placed.step) staying = null
        else {
          const to = viewOfBody(it, 1).target, k = 1 - Math.exp(-3 * seconds)
          place({ target: { x: now.target.x + (to.x - now.target.x) * k, z: now.target.z + (to.z - now.target.z) * k }, step: now.step })
        }
      }
      if (along) {
        const now = pointer.view(), his = way !== null && placed !== null && (now.target.x !== placed.target.x || now.target.z !== placed.target.z || now.step !== placed.step)
        if (his && now.step === placed!.step) along = way = null
        else {
          if (his) { along.step = null; way = null }
          way = follow(way, now, { target: { x: along.x, z: along.z }, step: along.step ?? now.step }, seconds)
          place(viewOf(way))
        }
      }
      // A mouse laid aside at the window's edge does not take the view away from what it goes along with.
      pointer.frame(seconds, along === null)
      {
        const rect = canvasBox(stage.renderer.domElement)
        const v = pointer.view()
        // An iso camera has no roll: the screen's width lies on the ground, 2 x half-height x aspect metres across.
        showGround({ centre: v.target, span: 2 * halfHeight(v.step) * (rect.width / Math.max(1, rect.height)) })
      }
      // art/morning2's wide plan: standing wire as its far variant (a key of its own, so the instances are made again).
      const half = halfHeight(pointer.view().step)
      const far = half >= PLAN_LOOK.farPlan.fromHalfHeight
      const { still: all, moving: goes } = splitStill(far ? amble(entities, pens).map(farWire) : amble(entities, pens))
      const { above: moving, below: under } = apart(goes)
      const still = all.filter((e) => !isGarden(e))
      const day = planOf(still, pens, meadow, entities)
      // The ground's colour field is the stock's: bound again before each draw, as the paper map binds its own (art/ground).
      shop.setGround(day.field)
      const stillKey = day.key
      // The joined ways go before anything that changes the stills or their shadows, and come back for the same layout and band.
      const waysKey = far ? stillKey : ''
      if (ways && ways.key !== waysKey) {
        ways.batch.dispose()
        ways = null
      }
      layer.sync(day.park)
      clearInside(laidRoot, meadow?.inside ?? null)
      island.sync(day.island)
      coats = painted ?? new Map()
      looked = looks
      looks = []
      sight.look(camera, looked)
      evenly.at('above')
      const detail = evenly.detail(), often: Often | undefined = detail.poses === 1 || half < detail.far ? undefined : () => detail.poses
      movers.sync(moving, 0, Infinity, sight.sees, often)
      ghostLayer.sync(ghost.flatMap((e) => heldFromAfar(e, half)))
      if (also && also.still.parent !== stillRoot) { stillRoot.add(also.still); movingRoot.add(also.moving) }
      const planted = all.filter(isGarden)
      garden.draw(meadow?.rides?.clears(planted) ?? planted, seconds, half, play)
      const flagsChanged = flutter.draw(day.flags, time)
      const comes = arriving && hall ? arrivals(hall.at.x, D, time).filter((_, i) => i % arrivingEvery === 0) : []
      everybody = () => { movers.sync(moving); drawPeople(guests, keepers, comes, entities); passes.moving?.update() }
      const crowdChanged = drawPeople(guests, keepers, comes, entities, sight.sees, often) || flagsChanged
      const allStill = also ? `${stillKey}#${also.keys.still}` : stillKey
      if (allStill !== passes.stillKey) {
        passes.stillKey = allStill
        passes.still = swap(passes.still, shadowPass, [stillRoot])
      }
      if (far && !ways) ways = { key: waysKey, batch: batchWays(stillRoot) }
      // An animal's far variant and a gate's plaque are new instances of the same key: the pass follows them.
      const movingKey = moving.map((e) => `${e.key}@${e.variant ?? 0}`).join('|') + (also?.keys.moving ?? '')
      if (movingKey !== passes.movingKey || crowdChanged) {
        passes.movingKey = movingKey
        passes.moving = swap(passes.moving, movingShadows, [movingRoot])
        joined?.dispose()
        joined = null
      }
      passes.moving?.update(sight.sees)
      // All that moves part by part is one call; made again when who is there changes, or one of them is another cut now.
      if (!joined?.update()) {
        joined?.dispose()
        joined = joinMovers(movingRoot)
        if (joined) root.add(joined.mesh)
      }
      // art/morning2: the gate boards, scene banners, towers' roof badges and sale boards (art/zoo) seated clear of one another at this zoom.
      const boards = laidRoot.children.filter((o) => SEATED.has(o.name)), signs = [...boards, ...movingRoot.children.filter((o) => SEATED.has(o.name))]
      laidRoot.loose(boards)
      quieted = signs.filter((o) => o.name === 'prop.sign.gate' && isQuiet(quiet, o.position))
      for (const o of signs) o.visible = !quieted.includes(o)
      const hung = signs.filter((o) => o.visible)
      spaceSigns(hung, half, canvasBox(stage.renderer.domElement).height || stage.renderer.domElement.height)
      drawn = hung.filter((o) => o.name !== 'prop.sign.scene')
      if (tunnels) underground.frame(tunnels.on, seconds, () => ({ tunnels: [{ id: 'zoo', x: 0, z: 0, all: tunnels.all() }], who: under, full: [...hung, ghostRoot, markGroup, ...(extraShown ? [extraShown] : []), ...glassOf(also?.still)] }))
      else underground.off()
      drawGlow(commandCenters)
      if (coverage) drawReach(`station ${JSON.stringify(coverage)}`, () => stationReach(coverage))
      else if (reach) drawReach(`seat ${JSON.stringify(reach)} ${meadow?.clear.length}`, () => commandReach(reach.center, openGround(meadow), reach.watched))
      else drawReach('', () => null)
      drawMarks(marks)
      drawLabels(labelsShown(labels, halfHeight(pointer.view().step) > PLAN_LOOK.penNamesWithin))
    },
    hover() {
      const h = pointer.hover()
      return h ? cellAt(h.cell.i, h.cell.j) : null
    },
    pointer: () => pointer.hover()?.point ?? null,
    half: () => halfHeight(pointer.view().step),
    nearest: (step) => pointer.nearest(step),
    toScreen,
    pageAt,
    animalAt(pen) {
      return fedAt.get(pen.animal) ?? roam(pen, time)
    },
    boards: () => boardsOnPage(drawn, stage, camera),
    bodyAt: (key) => animals.get(key) ?? null,
    closeUp(pen, box, signs = false) {
      const a = typeof pen === 'string' ? animals.get(pen) : pen
      if (!a || box.width < 8 || box.height < 8) return
      watched = typeof pen === 'string' ? pen : null
      // Who stands about there is drawn for this window as well, and in the next picture known beforehand.
      const spot = { x: a.x, z: a.z, r: ('half' in a ? a.half : a.long + a.tall) * 4 }
      if (!looked.some((s) => Math.hypot(s.x - spot.x, s.z - spot.z) < spot.r / 4)) { everybody?.(); everybody = null }
      looks = [...looks, spot]
      const hidden = [...(signs ? [] : [...laidRoot.children, ...movingRoot.children].filter((o) => SEATED.has(o.name))), markGroup, ...(extraShown ? [extraShown] : [])].filter((o) => o.visible)
      // A photograph of the whole has every board.
      const back = signs ? quieted : []
      for (const o of back) o.visible = true
      for (const o of hidden) o.visible = false
      drawWindow(stage, lens, a, box)
      for (const o of hidden) o.visible = true
      for (const o of back) o.visible = false
    },
    stayWith(pen, atOnce = false) {
      if (pen === null) {
        if (staying) { staying = null; if (before) { glideTo(before, atOnce ? 0.001 : 0.7); before = null } }
        return
      }
      const a = animals.get(pen)
      if (!a) return
      before ??= pointer.view()
      staying = { pen, since: time }
      glideTo(viewOfBody(a, 2.6), 0.9)
    },
    staysWith: () => staying?.pen ?? null,
    goAlong(at, step) {
      if (!at || !along) { way = null; gliding = null }
      along = at && { x: at.x, z: at.z, step: along && along.step === null ? null : step }
    },
    goesAlong: () => along !== null,
    slid: () => pointer.slid(),
    moves: () => pointer.moves(),
    middle: () => pointer.view().target,
    metresPerPixel() {
      return (2 * halfHeight(pointer.view().step)) / Math.max(1, canvasBox(stage.renderer.domElement).height)
    },
    glide(x, z, step, seconds) {
      const from = pointer.view()
      before = from
      askedView = true
      glideTo({ target: { x, z }, step: Math.min(from.step, step) }, seconds)
    },
    glideBack(seconds) {
      if (!before) return
      glideTo(before, seconds)
      before = null
    },
    dispose() {
      underground.dispose()
      // The card between acts shows the park as it was left.
      stage.render()
      keepPicture(stage.renderer.domElement)
      labelLayer.remove()
      extraShown?.removeFromParent()
      pointer.dispose()
      for (const pass of [passes.still, passes.moving]) {
        pass?.mesh.removeFromParent()
        pass?.dispose()
      }
      ways?.batch.dispose()
      joined?.dispose()
      layer.dispose()
      island.dispose()
      movers.dispose()
      ghostLayer.dispose()
      garden.dispose()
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
      glow.removeFromParent()
      glow.geometry.dispose()
      ;(glow.material as { dispose(): void }).dispose()
      drawReach('', () => null)
      reachRoot.removeFromParent()
      for (const thing of owned) thing.dispose()
      for (const m of materials.values()) m.dispose()
    },
  }
}

/**
 * The reach's test of open ground (commandReach's `clear`): a disc of `radius` metres lies wholly on cells
 * nothing stands on and no water or ridge crosses (the meadow's clear cells), inside the site.
 */
/** art/morning2: standing wire at the wide plan's distance is the far variant, under a key of its own. */
function farWire(e: EntityView): EntityView {
  return e.asset === 'fence.wire' ? { ...e, variant: (e.variant ?? 0) >= 200 ? e.variant! + 100 : PLAN_LOOK.farPlan.wireVariant, key: `${e.key}:far` } : e
}

function openGround(meadow: MeadowView | undefined): (x: number, z: number, radius: number) => boolean {
  const open = new Set<number>(meadow?.clear ?? [])
  const M = CELL_WORLD_METRES
  return (x, z, radius) => {
    for (let j = Math.floor((z - radius) / M); j <= Math.floor((z + radius) / M); j++)
      for (let i = Math.floor((x - radius) / M); i <= Math.floor((x + radius) / M); i++) {
        const cell = cellAt(i, j)
        if (cell === null || !open.has(cell)) return false
      }
    return true
  }
}
