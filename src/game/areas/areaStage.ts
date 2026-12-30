/**
 * One area drawn whole, in its site's own metres (the ground's colours are the whole island's, isleGround.ts: whoever draws
 * it says which area stands at the world's origin). The layers and their order are the builder's
 * (builder/topDownScene.ts): the still scenery with one projected shadow, what moves with another, the part in hand on
 * a layer of its own. Kept while the island's screen is open, hidden when another area is in view.
 */
import { Group, type InstancedMesh, type Mesh, type Object3D, type Raycaster } from 'three'
import { isQuiet, type Hangs } from '../bar/boards.ts'
import { batchWays, commandGlow, guestOutfits, guestScale, joinMovers, movingShadows, penDisplay, setCoat, shadowPass, spaceSigns, type Often, type Sees } from '../../assets/looks/brochure/index.ts'
import { areaPiece } from '../../assets/looks/brochure/areas/hearts.ts'
import { bridlePath } from '../../assets/looks/brochure/areas/land.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { EntityView, GuestView, PenPlan } from '../../contract/view.ts'
import { kindOf } from '../../core/data/areas.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { StandingGroup } from '../../gfx/standing.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import type { Beyond } from '../../core/areas/crossings.ts'
import type { AreaReading } from '../../core/areas/reading.ts'
import { KIND, W, type FbPark } from '../../core/frontback/park.ts'
import { withEmpty } from '../../core/areas/empty.ts'
import type { Crate } from '../../core/areas/state.ts'
import { fbExhibits, fbMeadow, fbPenPlans, occupiedGlow } from '../builder/fbScene.ts'
import { createCrowd, type Walker } from '../builder/crowd.ts'
import { clearOfRides } from '../builder/clearOfRides.ts'
import { BESIDE } from '../../core/running/besideHim.ts'
import type { DayGround } from '../builder/dayGround.ts'
import { createFlutter } from '../builder/flutter.ts'
import { createGondolaScene, type GondolaScene } from '../builder/gondolaScene.ts'
import { createGardenLayer, heldFromAfar, isGarden } from '../builder/gardenLayer.ts'
import type { PlayNow } from '../builder/playParts.ts'
import { between, livedAt, type Body } from '../builder/lived.ts'
import { animalKey, inWalk, withLoose } from '../builder/loose.ts'
import { roam, type AnimalPose } from '../builder/roam.ts'
import { clearInside, roundLid } from '../builder/rideRoom.ts'
import { splitStill } from '../builder/still.ts'
import { apart } from '../builder/underground.ts'
import { glassOf } from '../builder/tunnelScene.ts'
import { siteRope } from '../builder/siteRope.ts'
import { LIP, sunkAt, sunkMesh, sunkPens, type SunkPen } from '../builder/sunkPens.ts'
import { WALK_LIFE_INSTANCED } from '../builder/walkLife.ts'
import { createEntityLayer } from '../render/entities.ts'
import { cutKey } from '../../core/data/genes.ts'
import { INSTANCED } from '../render/instanced.ts'
import { areaEntities, areaPieces, type PlacedPiece } from './areaEntities.ts'
import { rideLine } from '../../core/frontback/meadow.ts'
import { boardOf } from './breedBoard.ts'
import type { TrainNow } from '../running/coasterHand.ts'
import { chasedBy, createCliffs } from './cliffs.ts'
import { amongWashes } from './heldLook.ts'
import { paled } from './trailStart.ts'
import { areaDay } from './dayOf.ts'
import { callPose, createYard, yardMid } from './brood.ts'
import { createSmallOnes } from './smallOnes.ts'
import { createHerds, type Herds, type Roams } from './herds.ts'
import { createJeepTour, type JeepTour } from './jeepTour.ts'
import type { Walking } from './ownDayShow.ts'

/** What the lines that stand change with, before they are laid for this frame. */
const linesKey = (also: Also | null, site: Pick<FbPark, 'lines'>): string => also?.keys.still ?? (site.lines ?? []).map((l) => `${l.id}${JSON.stringify(l.posts)}${Object.values(l.ink).join()}`).join('|')

const PLAN_INSTANCED: ReadonlySet<string> = new Set([...INSTANCED, ...WALK_LIFE_INSTANCED, 'fence.wire', 'fence.electric', 'fence.heavy', 'prop.lamp', 'corner.plant'])
const SEATED: ReadonlySet<string> = new Set(['prop.sign.gate', 'platform.tower'])
/** What lies, grows, stands or lives on a pen's own ground, and goes down with it: neither its fence nor its gates. */
const SINKS = /^(ground\.exhibit|staff\.(door|grate)|plant\.|corner\.plant|garden\.|prop\.(left|post)|animal\.)/
/** Whoever is drawn this high, metres, is no longer on the ground: in a cabin, a car of a coaster, on a platform. */
const OVER_GROUND = 2

/** What is held over the area before a click: laid on its own layer, so the still scenery is not laid again. */
export interface Held {
  readonly entities: readonly EntityView[]
  /** The coat of the animal among them. */
  readonly coat?: string | undefined
  readonly pieces: readonly PlacedPiece[]
  /** The riders' line being drawn, over the one laid, which is pale meanwhile. */
  readonly trail?: { readonly line: readonly number[]; readonly home: boolean }
  /** A thing that would hide the ground it stands on: over the red of what it has moved aside for, and seen through where something stands in its way (heldLook.ts). */
  readonly look?: 'whole' | 'glass'
}

/** Who is about in the area in view: its guests and keepers on their feet, its animals' own day, and those that are out. */
export interface About {
  readonly guests: readonly Walker[]
  readonly keepers: readonly GuestView[]
  readonly poses: ReadonlyMap<string, AnimalPose>
  readonly trains?: readonly TrainNow[]
  readonly play?: PlayNow
  readonly out: readonly number[]
  /** What goes about besides: one that is being fetched, and its van (builder/fetched.ts). */
  readonly more?: readonly EntityView[]
  /** An evening of his own, or its rehearsal (ownDayShow.ts). */
  readonly walking?: Walking | null
  /** He is among them, under a hatch's lid (R429) or on his feet (R444): every animal is as large as life (1), and not as the plan has them to be seen from above (0, or absent); between the two on his way down. */
  readonly lifeSize?: number
  /** Where he stands on his feet, or will: the sunk pens lie as deep as they are (builder/sunkPens.ts), and are not painted so. */
  readonly afoot?: { readonly x: number; readonly z: number } | false
  /** Something carries him: he stands at no fence. */
  readonly carried?: boolean
  /** He looks out from a hatch here: nothing grows before his eyes. */
  readonly under?: { readonly x: number; readonly z: number } | undefined
}

export interface Place { readonly x: number; readonly z: number }
const NO_ARCHES: readonly Place[] = [], NOTHING_BEYOND: Beyond = { walks: [], joins: new Map() }
/** People made ahead at a time: a millisecond and a half of them. */
const WARMS = 20
const shows = (o: Object3D | null): boolean => o === null || (o.visible && shows(o.parent))
const NO_COATS: ReadonlyMap<string, string> = new Map()
/** What another hand has laid over the area: things that stand, things that move, and what each changes with. */
export interface Also { readonly still: Object3D; readonly moving: Object3D; readonly keys: { readonly still: string; readonly moving: string } }

export interface AreaStage {
  readonly root: Group
  /** The ground it would be drawn on now, for whoever keeps a picture of it. */
  ground(a: AreaReading): DayGround | null
  /** Draws the area as `a` reads, `seconds` on, for a view `half` metres half-high over a window `high` pixels high. */
  draw(a: AreaReading, seconds: number, half: number, high: number, opts: { /** Boards that are not drawn now (bar/boards.ts). */ readonly quiet?: readonly Hangs[]; readonly full: boolean; readonly skip: number; readonly held: Held | null; /** Held over the zone next door: where the corner of that one lies from this one's, metres. */ readonly heldOff?: { readonly x: number; readonly z: number } | null; readonly occupied: boolean; readonly crates?: readonly Crate[]; readonly about?: About | null; /** The gondolas of the area in view, as its hand has laid them (areaLine.ts); left out, those that stand are drawn with no cabin on them. */ readonly also?: Also | null; /** The jeeps are out, and the riders. */ readonly open?: boolean; /** Seconds on the wall since the last frame, the clock paused or not: what was just laid springs up by them. Left out, it all stands. */ readonly wall?: number; /** Something is in the hand: the ground is shown level, as it is built on. */ readonly level?: boolean; /** The middle of his view, in the site's metres. */ readonly looks?: { readonly x: number; readonly z: number }; /** The arches he can go through on his feet, in the site's metres: the rope at its edge is open there. */ readonly arches?: readonly Place[]; /** What can be seen of the site in this picture, by its own metres: who is out of sight is neither posed nor laid a shadow for. Left out, all of it is drawn. */ readonly sees?: Sees | undefined; /** Every how manieth picture who is at a place is posed in, and what of a slow computer's small things there is drawn (`thin`). */ readonly often?: Often | undefined; readonly thin?: Thin | undefined }): void
  /** All who were left out of the last frame as out of sight, drawn after all: somebody looks at a place through another lens. */
  whole(): void
  /** Metres the ground is drawn over the lawn at a place of the site now; nothing while something is in the hand, when it is drawn level. */
  up(x: number, z: number): number
  /** Where a pen's animal stands now, and how large it is drawn. */
  animalAt(pen: number): Body | null
  /** Where a young one in the yard is now, by its key, in the site's metres. */
  youngAt(key: number): { readonly x: number; readonly z: number } | null
  /** Where a line of sight meets what stands here as it is drawn, in the site's metres, the nearest first. */
  struck(ray: Raycaster): readonly { readonly x: number; readonly y: number; readonly z: number }[]
  /** It carries somebody round the riding loop now. */
  rides(pen: number): boolean
  /** All who are, by their pens, and where each is, in the site's metres. */
  riding(): ReadonlyMap<number, Body>
  /** Those with a name on its ranges, by their numbers on the site: where each is, in the site's metres, and what it is about (R425). */
  roaming(): ReadonlyMap<number, Roams>
  /** Checks only: where the herds of its ranges are. */
  herds(): ReturnType<Herds['placed']>
  /** The riding loop's, for him who walks here (R444). */
  readonly saddle: Pick<Herds, 'saddles' | 'mount' | 'mounts'>
  /** Those of the open range's yard, for him (R444). */
  readonly jeeps: Pick<JeepTour, 'at' | 'people' | 'rounds'>
  /** A pack is after its herd on one of its ranges now. */
  chasing(): boolean
  /** Its card's window looks at this pen's animal this frame: in the next it is drawn in full, however far off the view is. */
  watch(pen: number): void
  /** The animals that shine of themselves at dusk, where they stand, and how far their light falls. */
  shining(): readonly { readonly x: number; readonly z: number; readonly r: number }[]
  /** Where the cliffs' pteranodons are (R275), in the site's metres; none elsewhere. */
  flyers(): readonly { readonly id: number; readonly x: number; readonly y: number; readonly z: number }[]
  /** What the pteranodons were heard doing since it was last asked. */
  heard(): readonly { readonly sound: 'sky.cry' | 'sky.plunge'; readonly x: number; readonly z: number }[]
  /** Makes what only he sees who walks there, before he does: a thing at each asking. Together they are a tenth of a second in the picture in which he goes down. Nothing is made while the zone has not been drawn yet. */
  readies(arches: readonly Place[]): Generator<undefined, void>
  /** He is up again: all of that is let go, and with it whoever was to be seen besides from beside. */
  leaves(): void
  /** The sunk pens as he sees them now who is on his feet, in the site's metres: the lawn is open over them (looks/brochure/press.ts `setHoles`). */
  holes(): readonly { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number; readonly deep: number }[]
  /** What stands there as it was last drawn, in one word: another word, and something else stands there. */
  laid(): string
  /** The gate boards as the last frame seated them. */
  boards(): readonly Object3D[]
  /** Who was below the ground in the last frame: keepers in the tunnels, and their carts. */
  goBelow(): readonly EntityView[]
  /** What keeps its full strength while the tunnels are shown: the boards, what is held over the ground, the glass of the rides. */
  strong(): readonly Object3D[]
  dispose(): void
}

/** `groundOf`: the ground with height the area's night would have, as last laid (builder/dayGround.ts); `beyond`: what lies round it that is his (core/areas/crossings.ts `beyondOf`). */
/** Of what stands many times over in a patch, what is too small to be drawn on a slow computer: how many of the page's dots a metre has at a place, and fewer than how many is too small. */
export interface Thin { dots(x: number, z: number, r: number): number; readonly least: number }
/** What is left out so: it is not hidden, for whoever reads the ground he walks on reads what is not hidden. True while anything is. */
function thinOut(roots: readonly Object3D[], thin: Thin | undefined, was: boolean): boolean {
  if (!thin && !was) return false
  for (const root of roots) for (const patch of root.children) if (patch.name.startsWith('patch:')) for (const m of patch.children) {
    const { boundingSphere: s } = m as InstancedMesh, asset = m.name.slice(0, m.name.indexOf('@')) as AssetName
    m.layers.mask = thin && s && assetSpec(asset).size[1] * thin.dots(s.center.x, s.center.z, s.radius) < thin.least ? 0 : 1
  }
  return thin !== undefined
}

export function createAreaStage(heart: AreaReading['area']['id'], groundOf: (a: AreaReading) => DayGround | null, beyond: () => Beyond = () => NOTHING_BEYOND): AreaStage {
  const root = new Group()
  const stillRoot = new Group(), flowerRoot = new Group(), movingRoot = new Group(), heldRoot = new Group(), pieceRoot = new Group()
  // Named for the account of a frame (areasScene.ts parts).
  stillRoot.name = 'what stands'; flowerRoot.name = 'flowers and stones'; movingRoot.name = 'what moves'; pieceRoot.name = 'the heart and resorts'
  stillRoot.add(pieceRoot)
  root.add(stillRoot, flowerRoot, movingRoot, heldRoot)
  // What is laid stands till something is laid anew; rides, pieces and rocks beside it look after themselves.
  const laidRoot = new StandingGroup(), flowersLaid = new StandingGroup()
  stillRoot.add(laidRoot)
  flowerRoot.add(flowersLaid)
  const layer = createEntityLayer(laidRoot, { shareStill: true, instanced: PLAN_INSTANCED, patchMetres: PLAN_LOOK.patchMetres })
  const flowers = createEntityLayer(flowersLaid, { shareStill: true, instanced: new Set(['plant.meadow']), patchMetres: PLAN_LOOK.meadowPatchMetres })
  let coats: ReadonlyMap<string, string> = new Map()
  /** The coats of those who have come over for an evening. */
  let visitors: ReadonlyMap<string, string> = new Map()
  const movers = createEntityLayer(movingRoot, { placed: (e, instance) => setCoat(instance, coats.get(animalKey(e.key)) ?? visitors.get(animalKey(e.key)) ?? null) })
  let heldCoat: string | null = null
  const heldLayer = createEntityLayer(heldRoot, { shareStill: true, instanced: new Set(), placed: (e, instance) => { if (e.tint === 'none') setCoat(instance, heldCoat) } })
  const guests = createCrowd(movingRoot, 'person.guest', guestOutfits, PLAN_LOOK.maxGuests)
  const keepers = createCrowd(movingRoot, 'person.keeper', 2 + ROSTER.length, 24)
  /** Who was below the ground in the last frame (builder/underground.ts). */
  let below: readonly EntityView[] = []
  let ridesDrawn: Object3D | undefined
  const flutter = createFlutter(movingRoot)
  const garden = createGardenLayer(root)
  const herds = createHerds(movingRoot), jeeps = createJeepTour(movingRoot)
  const yard = createYard(movingRoot), small = createSmallOnes(movingRoot)
  // The cliffs stand their own rocks where every other area lays low ones (R275).
  const cliffs = kindOf(heart) === 'aviary' ? createCliffs(root, movingRoot) : null
  let bare: { of: readonly EntityView[]; park: readonly EntityView[] } | null = null
  const ground = (park: readonly EntityView[]): readonly EntityView[] => { if (!cliffs) return park; if (bare?.of !== park) bare = { of: park, park: park.filter((e) => e.asset !== 'ground.ridge') }; return bare.park }
  const dayOf = areaDay()
  const glow = commandGlow()
  root.add(glow)

  const placeAll = (parent: Group): ((pieces: readonly PlacedPiece[], ghost?: boolean) => boolean) => {
    const live = new Map<string, { made: string; asset: AssetInstance }>()
    return (pieces) => {
      let changed = false
      const seen = new Set<string>()
      for (const p of pieces) {
        seen.add(p.key)
        const made = `${p.name}${JSON.stringify(p.variant)}`
        let at = live.get(p.key)
        if (at && at.made !== made) { at.asset.root.removeFromParent(); at.asset.dispose(); at = undefined }
        if (!at) { at = { made, asset: areaPiece(p.name, p.variant) }; live.set(p.key, at); parent.add(at.asset.root); changed = true }
        const o = at.asset.root
        if (o.position.x !== p.x || o.position.z !== p.z || o.rotation.y !== p.turn) { o.position.set(p.x, 0.03, p.z); o.rotation.y = p.turn; o.scale.setScalar(p.scale); changed = true }
      }
      for (const [k, v] of live) if (!seen.has(k)) { v.asset.root.removeFromParent(); v.asset.dispose(); live.delete(k); changed = true }
      return changed
    }
  }
  const pieces = placeAll(pieceRoot), heldPieces = placeAll(heldRoot)
  /** The held thing its materials were changed for, and the way back. */
  let looked: { readonly of: Held | null; readonly back: (() => void) | null } = { of: null, back: null }
  /** The riders' way, laid and in the hand. */
  const trail = (parent: Group): ((line: readonly number[] | null, home: boolean, pale?: boolean) => boolean) => {
    let key = '', made: AssetInstance | null = null
    return (line, home, pale = false) => {
      const next = line && line.length > 1 ? `${line.join()}:${home}:${pale}` : ''
      if (next === key) return false
      key = next
      made?.root.removeFromParent()
      made?.dispose()
      made = next ? bridlePath(rideLine(line!, home)) : null
      if (made && pale) paled(made.root)
      if (made) parent.add(made.root)
      return true
    }
  }
  const laidTrail = trail(root), heldTrail = trail(heldRoot)

  const pass: { still: ReturnType<typeof shadowPass> | null; stillKey: string; moving: ReturnType<typeof movingShadows> | null; movingKey: string } = { still: null, stillKey: '', moving: null, movingKey: '' }
  const swap = <P extends { readonly mesh: Mesh; dispose(): void }>(old: P | null, cut: (roots: readonly Object3D[]) => P, of: Group): P => {
    old?.mesh.removeFromParent()
    old?.dispose()
    const p = cut([of])
    p.mesh.name = 'shadows'
    root.add(p.mesh)
    return p
  }
  let ways: { readonly key: string; readonly on: DayGround | null; readonly batch: ReturnType<typeof batchWays> } | null = null
  let time = 0
  let entityFor: { site: unknown; ride: unknown; ranges: unknown; skip: number; arched: string; entities: readonly EntityView[]; plans: readonly PenPlan[]; stands: FbPark; exhibits: ReturnType<typeof fbExhibits> } | null = null
  /** A pen's wire as it is seen from high up, the same one for the same wire. */
  const farWires = new WeakMap<EntityView, EntityView>()
  const farWire = (e: EntityView): EntityView => { let f = farWires.get(e); if (!f) farWires.set(e, (f = { ...e, variant: PLAN_LOOK.farPlan.wireVariant, key: `${e.key}:far` })); return f }
  /** Draws whoever was left out of the last frame. */
  let everybody: (() => void) | null = null
  let seated: readonly Object3D[] = []
  let bodies = new Map<string, Body>()
  let watched: string | null = null, thinned = false, joined: ReturnType<typeof joinMovers> = null
  /** The metres each has gone while it is drawn as large as life. */
  const went = new Map<string, { x: number; z: number; metres: number }>()
  const gone = (key: string, at: AnimalPose): number => {
    const was = went.get(key), by = was ? Math.hypot(at.x - was.x, at.z - was.z) : 0, metres = (was?.metres ?? 0) + (by < 3 ? by : 0)
    went.set(key, { x: at.x, z: at.z, metres })
    return metres
  }
  let lights: { x: number; z: number; r: number }[] = []
  let ownLines: GondolaScene | null = null, laid: Also | null = null
  let walked: Walking | null = null

  /** The sunk pens while he is on his feet here (R444), of the ground and the site they were read from; and what stands in one stands so much lower. */
  interface Drops { readonly of: DayGround; readonly site: FbPark; readonly open: string; readonly pens: readonly SunkPen[]; readonly fenced: ReadonlySet<number>; readonly mesh: Mesh; readonly rope: Mesh }
  let drops: Drops | null = null
  const sinks = (e: EntityView): EntityView => {
    if (!drops?.pens.length || !SINKS.test(e.asset)) return e
    const deep = sunkAt(drops.pens, e.at.x, e.at.z)
    // What is drawn in patches is laid again by its key; what moves is the same one.
    return deep === 0 ? e : { ...e, key: e.clip === null ? `${e.key}~` : e.key, at: { ...e.at, y: e.at.y - deep } }
  }
  const lowered = new WeakMap<readonly EntityView[], { readonly in: Drops; readonly out: readonly EntityView[] }>()
  const sunk = (views: readonly EntityView[]): readonly EntityView[] => {
    if (!drops?.pens.length) return views
    const was = lowered.get(views)
    if (was?.in === drops) return was.out
    const out = views.map(sinks)
    lowered.set(views, { in: drops, out })
    return out
  }
  /** The last that were made, whether they hang there now or not: he goes down and up again, and nothing else has been built. */
  let dug: Drops | null = null
  const dugFor = (on: DayGround, site: FbPark, arches: readonly Place[]): Drops => {
    const open = arches.map((a) => `${a.x},${a.z}`).join()
    if (dug?.of === on && dug.site === site && dug.open === open) return dug
    for (const m of dug ? [dug.mesh, dug.rope] : []) { m.removeFromParent(); m.geometry.dispose() }
    const pens = sunkPens(on.relief, site), deep = new Set(pens.map((p) => p.pen))
    return (dug = { of: on, site, open, pens, fenced: new Set(on.relief.drops.flatMap((d) => (deep.has(d.pen) ? [] : [d.pen]))), mesh: sunkMesh(pens), rope: siteRope(on.up, (x, z) => { const k = site.kind[Math.floor(z / M) * W + Math.floor(x / M)]; return k !== KIND.building && k !== KIND.pen }, site.squares, arches) })
  }
  const dig = (on: DayGround | null, site: FbPark, arches: readonly Place[]): void => {
    const next = on && dugFor(on, site, arches)
    if (next === drops) return
    for (const m of drops ? [drops.mesh, drops.rope, drops.of.old] : []) m?.removeFromParent()
    drops = next
    if (!next) return
    root.add(next.mesh, next.rope)
    if (next.of.old) stillRoot.add(next.of.old)
  }
  /** The banks, standing while nothing is in the hand. */
  let banks: DayGround | null = null, shown: Object3D | null = null
  const stand = (on: DayGround | null, foot: boolean): void => {
    const show = on && (foot ? on.banks() : on.group)
    banks = on
    if (show === shown) return
    shown?.removeFromParent()
    shown = show
    if (show) root.add(show)
  }
  const up = (x: number, z: number): number => banks?.up(x, z) ?? 0
  /** Whoever and whatever is on the ground stands on it as it is drawn, bank or lawn (D287: the four stood in it to the hair); who rides over it in a cabin or a car does not. */
  const lift = (x: number, y: number, z: number): number => (y < OVER_GROUND ? y + up(x, z) : y)
  const onGround = (e: EntityView): EntityView => { const y = lift(e.at.x, e.at.y, e.at.z); return y - e.at.y < 0.05 ? e : { ...e, at: { ...e.at, y } } }
  const onFeet = (w: Walker): Walker => { const was = w.y ?? 0, y = lift(w.x, was, w.z); return y - was < 0.05 ? w : { ...w, y } }

  return {
    root,
    ground: groundOf,
    draw(a, seconds, half, high, { full, skip, held, heldOff = null, occupied, crates, about, also = null, open = true, level = false, wall = Infinity, looks, quiet = [], arches = NO_ARCHES, sees, often, thin }) {
      time += seconds
      // Shadows and joined paths are cut in the world's metres: drawn at its own corner, and stood beside the zone in view after it (areasScene.ts).
      root.position.set(0, 0, 0)
      const { site, ride } = a.area
      const fences = site.grounds, round = beyond(), arched = [...round.joins].join()
      if (!entityFor || entityFor.site !== site || entityFor.ride !== ride || entityFor.ranges !== fences || entityFor.skip !== skip || entityFor.arched !== arched) {
        // Its paving goes on under an arch into the next zone's.
        const entities = areaEntities(a.area, skip).map((e) => { const side = (e.asset === 'ground.path' && e.key.startsWith('walk:')) || e.asset === 'walk.bridge' ? round.joins.get(Number(e.key.split(':')[1])) : undefined; return side === undefined ? e : { ...e, key: `${e.key}>`, variant: (e.variant ?? 0) | side } })
        const stands = withEmpty(site)
        entityFor = { site, ride, ranges: fences, skip, arched, entities, plans: fbPenPlans(stands), stands, exhibits: fbExhibits(stands) }
        coats = new Map(stands.pens.flatMap((p) => (p.coat ? [[`pen:${p.id}:animal`, p.coat] as const] : [])))
      }
      visitors = about?.walking?.coats ?? NO_COATS
      const { plans, stands, exhibits } = entityFor
      const far = half >= PLAN_LOOK.farPlan.fromHalfHeight
      const callers = new Set(a.brood?.young.flatMap((y) => (y.calls === null ? [] : [y.calls]))), to = a.brood ? yardMid(a) : null
      const byKey = new Map(plans.map((p) => [p.animal, p]))
      const walking = about?.walking ?? null, as = walking && [...entityFor.entities, ...walking.guests]
      const inside = as ? as.filter((e) => walking!.moved.get(e.key) !== null) : (about?.out ?? []).reduce((all, pen) => withLoose(all, site, pen), entityFor.entities)
      const standing_ = about?.more?.length ? [...inside, ...about.more] : inside
      bodies = new Map()
      lights = []
      const close = watched
      watched = null
      // Who carries riders round the loop is out there, and not in its pen; a card open on it looks at it there.
      const riding = herds.riding()
      const posed = standing_.flatMap((e) => {
        const pen = byKey.get(e.key), ridden = pen && riding.get(pen.pen as number)
        if (ridden) { bodies.set(e.key, ridden); return [] }
        if (!pen) {
          // One that is being fetched has its size and its steps already (builder/fetched.ts).
          if (inWalk(e.key)) return e
          const home = byKey.get(animalKey(e.key))
          // Out of its pen it is as large as the plan draws it in it (builder/loose.ts).
          if (home) { const d = penDisplay(home.species, home, { x: home.x + home.span / 2, z: home.z + home.span / 2, facing: e.facing }, half, true, e.scale); return { ...e, scale: e.scale * d.scale, variant: d.variant, clipTime: time } }
          return far && e.asset === 'fence.wire' ? farWire(e) : e
        }
        const lived = about?.poses.get(e.key)
        if (lived) {
          // One that calls to its young leaves what it was about for it (brood.ts).
          const called = to && open && callers.has(pen.pen as number) ? callPose(pen, time, lived, to) : null
          const pose = called ?? lived, plan = (): ReturnType<typeof livedAt> => livedAt(e, pen, pose, half, time), life = about?.lifeSize ?? 0, own = life > 0 ? livedAt(e, pen, pose, half, time, gone(e.key, lived)) : null
          const at = own ? (life < 1 ? between(plan(), own, life) : own) : plan()
          bodies.set(e.key, at.body)
          if (e.traits?.glow === 2) lights.push({ x: at.body.x, z: at.body.z, r: at.body.long * 0.85 })
          return e.key === close ? { ...at.entity, variant: 0 } : at.entity
        }
        const pose = roam(pen, time)
        const d = penDisplay(pen.species, pen, pose, half, false, e.scale)
        return { ...e, scale: e.scale * d.scale, variant: d.variant, at: { x: pose.x, y: e.at.y, z: pose.z }, facing: d.facing, clip: pose.clip, clipTime: pose.clip === 'walk' ? time * d.walkRate : time }
      })
      const { still: all, moving: loose } = splitStill(walking ? [...posed.map((e) => { const other = walking.moved.get(e.key); return other ? { ...e, ...other } : e }), ...walking.more] : posed)
      const { above: moving, below: under } = apart(loose)
      below = under
      const still = all.filter((e) => !isGarden(e))
      const day = dayOf(still, exhibits, fbMeadow(stands), posed)
      const foot = Boolean(about?.afoot)
      const pieceSet = areaPieces(a.area, full, crates, boardOf(a.area, a.breeds)).map((p) => (foot && p.name === 'jeepYard' ? { ...p, variant: { ...p.variant, empty: true } } : p))
      const cliffKey = cliffs?.still(a.area, stillRoot, foot, round.walks) ?? ''
      const standing = `${foot ? 'afoot' : ''}${about?.under ? `${about.under.x},${about.under.z}` : ''}${cliffKey}${day.key}#${walking?.keys.still ?? ''}#${linesKey(also, site)}#${pieceSet.map((p) => `${p.key}${p.x},${p.z},${p.turn}${p.variant.full}${p.variant.board ? JSON.stringify(p.variant.board) : ''}`).join()}`
      const banked = groundOf(a), ground_ = level ? null : banked
      // From high up its ways are many and small, and on foot there are several zones round him: they are joined into one mesh, on the ground they lie on now.
      const waysKey = far || foot ? day.key : ''
      if (ways && (ways.key !== waysKey || ways.on !== ground_ || standing !== pass.stillKey)) { ways.batch.dispose(); ways = null }
      stand(ground_, foot)
      dig(foot ? banks : null, site, arches)
      const on = (views: readonly EntityView[]): readonly EntityView[] => (banks ? sunk(clearOfRides(banks.on(views, drops?.fenced), site)) : clearOfRides(views, site))
      const plain = ground(day.park)
      layer.sync(on(walking ? plain.filter((e) => !walking.aside(e)) : plain))
      const rode = fbMeadow(stands).inside ?? null
      clearInside(laidRoot, about?.under ? roundLid(rode, about.under) : rode)
      flowers.sync(on(day.flowers))
      pieces(pieceSet)
      const planted = all.filter(isGarden)
      garden.draw(on(fbMeadow(stands).rides?.clears(planted) ?? planted), wall, half, about?.play && { ...about.play, coats: on(about.play.coats) })
      // Those that break out together are made one after another: all in the frame of the alarm, they held it up.
      // And those of a zone that comes to live round him, or that he comes down to: they are cut finer for him than for one above.
      const goes = banks ? moving.map((e) => sinks(onGround(e))) : moving, wait = movers.sync(goes, 0, about?.out.length || foot ? 2 : Infinity, sees, often)
      heldCoat = held?.coat ?? null
      if (looked.of !== held) looked.back?.()
      heldLayer.sync((held?.entities ?? []).flatMap((e) => heldFromAfar(e, half)))
      heldPieces(held?.pieces ?? [])
      heldRoot.position.set(heldOff?.x ?? 0, 0, heldOff?.z ?? 0)
      if (looked.of !== held) looked = { of: held, back: held?.look ? amongWashes(heldRoot, held.look === 'glass') : null }
      // The trail there is lies there till the new one is closed, pale (2026-12-29).
      laidTrail(a.area.ride, true, held?.trail !== undefined && !heldOff)
      heldTrail(held?.trail?.line ?? null, held?.trail?.home ?? false)
      const grow = Math.min(PLAN_LOOK.guestScale, Math.max(1, half / PLAN_LOOK.guestLifeSizeBelow))
      herds.makeWay(foot ? jeeps.goes() : null)
      const herdsChanged = herds.draw(a, seconds, grow, half, open, about?.walking?.loose.length ? [...(about.out ?? []), ...about.walking.loose] : about?.out, about?.trains, about?.lifeSize, (!about?.carried && about?.afoot) || null), smallChanged = small.draw(a, seconds, grow, open, up), yardChanged = yard.draw(a, seconds, grow, open, looks === undefined ? null : { ...looks, half }) || smallChanged
      if (foot) jeeps.draw(a, seconds, herds.placed().filter((m) => m.kind !== 'jeep'), up); else jeeps.gone()
      const flockChanged = cliffs?.move(a, seconds, 1 + (grow - 1) * 1.45, guestScale(half), chasedBy(about?.trains ?? [])) ?? false
      const flagsChanged = flutter.draw(day.flags, time)
      // In a picture of the area its gondolas stand still.
      const { lines } = site
      if (also || !lines?.length) { ownLines?.dispose(); ownLines = null } else ownLines ??= createGondolaScene()
      const rides: Also | null = also ?? (ownLines ? { still: ownLines.still, moving: ownLines.moving, keys: ownLines.frame({ park: site, lines: lines!, drawn: null, resting: new Set(lines!.map((l) => l.id)), clock: 0, test: null, half, mpp: (2 * half) / high }, 0) } : null)
      ridesDrawn = rides?.still
      if (laid && laid.still !== rides?.still) { laid.still.removeFromParent(); laid.moving.removeFromParent() }
      if (rides && rides.still.parent !== stillRoot) { stillRoot.add(rides.still); movingRoot.add(rides.moving) }
      laid = rides
      // What goes round hangs in the area it is held in: another one, drawn for its picture, puts away only what hangs in itself (it had taken lamps and floats out of the evening).
      if (walked && walked !== walking && (!walking || walked.still !== walking.still)) for (const g of [walked.still, walked.moving]) if (g.parent === stillRoot || g.parent === movingRoot) g.removeFromParent()
      walked = walking
      if (walking && walking.still.parent !== stillRoot) { stillRoot.add(walking.still); movingRoot.add(walking.moving) }
      // From high up they are too small to see, and the crowd is not posed.
      const near = half <= 330
      const feet = (all: readonly Walker[] | undefined): readonly Walker[] => (!near || !all ? [] : banks ? all.map(onFeet) : all)
      // Round him on his feet each stands where he has walked to (running/beside.ts).
      const people = foot ? about!.guests : feet(about?.guests), crew = feet(about?.keepers), size = guestScale(half), clock = time
      const crowdChanged = guests.draw(people, clock, size, sees, often)
      const keepersChanged = keepers.draw(crew, clock, size, sees, often)
      everybody = sees ? () => { movers.sync(goes); guests.draw(people, clock, size); keepers.draw(crew, clock, size); pass.moving?.update() } : null
      if (standing !== pass.stillKey) {
        pass.stillKey = standing
        pass.still = swap(pass.still, shadowPass, stillRoot)
      }
      if (waysKey && !ways) ways = { key: waysKey, on: ground_, batch: batchWays(stillRoot) }
      const movingKey = moving.map((e) => `${e.key}@${e.variant ?? 0}${cutKey(e.traits)}`).join('|') + `#${wait}` + (also?.keys.moving ?? '') + (walking?.keys.moving ?? '')
      if (movingKey !== pass.movingKey || crowdChanged || keepersChanged || flagsChanged || herdsChanged || yardChanged || flockChanged) {
        pass.movingKey = movingKey
        pass.moving = swap(pass.moving, movingShadows, movingRoot)
        joined?.dispose()
        joined = null
      }
      pass.moving?.update(sees)
      // All that moves part by part is one call; made again when who is there changes, or one of them is another cut now.
      if (!joined?.update()) {
        joined?.dispose()
        joined = joinMovers(movingRoot)
        if (joined) root.add(joined.mesh)
      }
      const boards = laidRoot.children.filter((o) => SEATED.has(o.name))
      laidRoot.loose(boards)
      seated = [...boards, ...movingRoot.children.filter((o) => SEATED.has(o.name))]
      thinned = thinOut([laidRoot, flowersLaid], thin, thinned)
      const hides = seated.filter((o) => o.name === 'prop.sign.gate' && isQuiet(quiet, o.position))
      for (const o of seated) o.visible = !hides.includes(o)
      seated = seated.filter((o) => o.visible)
      spaceSigns(seated as Object3D[], half, high)
      const seat = occupied && heart === 'landing' ? occupiedGlow(site) : null
      glow.visible = seat !== null
      if (seat) { glow.position.set(seat.x, PLAN_LOOK.glow.y, seat.z); const s = Math.max(1, seat.span / M); glow.scale.set(s, 1, s) }
    },
    whole() {
      if (!everybody) return
      const { x, y, z } = root.position
      root.position.set(0, 0, 0)
      everybody()
      everybody = null
      root.position.set(x, y, z)
      root.updateMatrixWorld()
    },
    struck: (ray) => ray.intersectObject(stillRoot, true).filter((h) => shows(h.object)).map((h) => root.worldToLocal(h.point)),
    rides: (pen) => herds.riding().has(pen),
    riding: () => herds.riding(),
    chasing: () => herds.chasing(),
    animalAt: (pen) => bodies.get(`pen:${pen}:animal`) ?? herds.roaming().get(pen) ?? null,
    roaming: () => herds.roaming(),
    herds: () => herds.placed(),
    saddle: herds, jeeps,
    up,
    youngAt: (key) => yard.at(key),
    watch(pen) { watched = `pen:${pen}:animal` },
    shining: () => lights,
    flyers: () => cliffs?.all() ?? [],
    heard: () => cliffs?.heard() ?? [],
    laid: () => pass.stillKey,
    *readies(arches) {
      if (!entityFor) return
      if (banks) yield* banks.cut()
      yield
      if (banks) dugFor(banks, entityFor.site as FbPark, arches)
      yield
      while (guests.warm(BESIDE.most, WARMS)) yield
    },
    leaves() {
      // One that has been drawn from above since has its hills and its fences as they are seen from there. One that hangs nowhere has not, and is laid anew when it is drawn next.
      if (drops) { for (const m of [drops.mesh, drops.rope, drops.of.old]) m?.removeFromParent(); drops = null }
      if (dug) for (const m of [dug.mesh, dug.rope]) { m.removeFromParent(); m.geometry.dispose() }
      dug = null
      if (banks && shown && shown !== banks.group) { shown.removeFromParent(); shown = null }
      banks?.uncut()
      if (!root.parent && guests.draw([], time, 1)) pass.movingKey = ''
      guests.trim()
    },
    holes: () => drops?.pens.map((p) => ({ x0: p.x0 + LIP, z0: p.z0 + LIP, x1: p.x1 - LIP, z1: p.z1 - LIP, deep: p.deep })) ?? [],
    boards: () => seated,
    goBelow: () => below,
    strong: () => [...seated, heldRoot, ...glassOf(ridesDrawn)],
    dispose() {
      looked.back?.()
      joined?.dispose()
      pieces([]); heldPieces([]); laidTrail(null, false); heldTrail(null, false)
      ways?.batch.dispose()
      for (const m of dug ? [dug.mesh, dug.rope] : []) m.geometry.dispose()
      for (const p of [pass.still, pass.moving]) { p?.mesh.removeFromParent(); p?.dispose() }
      layer.dispose(); flowers.dispose(); movers.dispose(); heldLayer.dispose();
      guests.dispose(); keepers.dispose(); flutter.dispose(); garden.dispose(); herds.dispose(); jeeps.dispose(); yard.dispose(); small.dispose(); cliffs?.dispose(); ownLines?.dispose()
      ;(glow as Mesh).geometry.dispose()
      root.removeFromParent()
    },
  }
}
