/**
 * Unit `fp-view`. The first-person view model of the breach, the only first person in the game
 * (R31). The still scenery is built once per level; the frame view carries what moves.
 *
 * Every rule number comes from the data tables. The numbers in `LOOK` are presentation only (how
 * many trees a forest cell shows, how long a hit's member stays on screen), never rules.
 */
import { halfOfGrate } from '../land/place/below.ts'
import { gratesNear, onIron, inTunnel, tunnelLamps, type Lies } from './staffTunnelView.ts'
import { HEART_PIECES } from '../data/heartPieces.ts'
import { HEIGHTS } from '../data/ground.ts'
import { coatOf as coatText, coatParts } from '../data/coatMix.ts'
import { aLittle, bornScale, lookOf, type Genes, type Look } from '../data/genes.ts'
import type { ClipName } from '../../contract/asset-names.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { Actor, ActorAttention, ActorMode, BreachEvent, BreachState, Hit } from '../../contract/breach.ts'
import type { PenId } from '../../contract/ids.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { ActorId, MemberId, RelayId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel, LevelRelay } from '../../contract/level.ts'
import { exhibitSignSpot, viewBenchSpot, gateInside, levelNav, type Door } from '../../level/geometry.ts'
import type { ParkStand, ParkState, PenState, RiskRecord, SpeciesId } from '../../contract/park.ts'
import type { EntityView, FirstPersonView, Glint, GuardScene, HudView, JobLight, LampView, LeadPlace, MapGround, MapMarker, MapView, OpeningMoment, Prompt, SceneryView, SoundCue, TurnedView, Vec3 } from '../../contract/view.ts'
import type { WayView } from '../../contract/way.ts'
import type { Does, PairMind } from '../../contract/prowl.ts'
import { AGAIN, GRAZE, PROWLERS, PROWL_LOOK, PROWL_VOICES } from '../data/prowl.ts'
import { eyeHeightOf, lineReach, yourEye } from '../ground/sight.ts'
import { feetOf, floorAt, isEdge, groundAt, worldOf } from '../ground/world.ts'
import { dealt } from '../journey/dealt.ts'
import { brinkBy, groundOf } from '../land/ground.ts'
import type { RoomView } from '../../contract/room.ts'
import { AMMO, COMPANION, HELI_BOARD, HOLDS, JOB, PLAYER, QUIET_SENDS } from '../data/breach.ts'
import { BEACON_PLAIN, CHECKPOINT_EYE, GROWL_BODY, HIT_READ,SHELTER_PLAIN, WAY_LAMPS, WALK_LAMP, WAY_RADIO, JOB_LIGHT, MEND_SIGN, NIGHT_PRINT, CABLE, EYES, FEED_DECK, FOOTFALLS, HANDS, HURT_HELD, PISTOL_HELD, LEVER, MAN_ROUTE, MAP_FACE, NIGHT_PLANTS, NIGHT_RAIL, WALK_RAIL, PEN_GATE, RELAY_LOOK, SHOT_READ, SITE_EDGE, SPARE_CENTER, STAMP, STATION_ROOM, STRONGPOINT_DOOR, STRIKE_MARK, WARNING, WARY, WATCHING, WAY, WAY_LIGHT, WITNESS, GROUND_BREAK, RUN_EYES, BOARDING, HELI_FLIGHT } from '../data/look.ts'
import { FODDER, HUNTER_SIGHT, LARGE, REACH, SHOULDER, STRIKE_WARNING, TRUCE, BIG_ONE_NIGHT } from '../data/animals.ts'
import { reeling } from '../breach/shoulder.ts'
import { nobodyHeard } from '../breach/silences.ts'
import { opensFor, trembles } from '../breach/felt.ts'
import { isStair, STAIR_HIGH } from '../land/stair.ts'
import { FELT } from '../data/felt.ts'
import { heartUp } from '../breach/aid.ts'
import { feltMoments } from './feltView.ts'
import { passingMoments } from './passingView.ts'
import { tideEntities, tideMoments } from './tideView.ts'
import { SILENCE } from '../data/silences.ts'
import { FENCES } from '../data/parts.ts'
import { CELL_WORLD_METRES, SITE, TICK_HZ } from '../data/scale.ts'
import { ROAD_LIES } from '../data/journey.ts'
import { ROOM } from '../data/room.ts'
import { PACKS, SPECIES, SPECIES_IDS } from '../data/species.ts'
import { calledRefugeOf, jobLightsOf, jobShapeOf, jobsOf, leverLenses, shelterVariant } from './jobs.ts'
import { GATE_LEAF, placeVariant } from './placeName.ts'
import { withoutScreen } from './ownHands.ts'
import { GATE_LEAVE, GATE_WARNS, TOWN_GATE } from '../data/mapNight.ts'
import { bigByNet, bigHasGone } from '../breach/animals/bigWay.ts'
import { fromGateFrame, leavingFor, townLampsLit, underGate } from '../breach/gateLeave.ts'
import { moonNow } from '../breach/moon.ts'
import { throughScope } from './scopeView.ts'
import { townBreath } from '../breach/townRoad.ts'
import { foldedMapOf, keycapsOf } from './keycaps.ts'
import { ownWay } from '../breach/wayPlaces.ts'
import { archBars, belowRoom, eyeDrop, keeperGaps, roomEntities, roomLamps, roomHoldShare, roomMoments, roomViewOf, zonePen } from './roomView.ts'
import { landFrame, landScenery } from './landView.ts'
import { besideRoad, leavesOf, roadGates, stubPrints, shutLeaves } from './roadView.ts'
import { gateLamps } from './gateWarns.ts'
import { skylineLamps } from './skylineView.ts'
import { dearCoats, dearEntities, dearMoments, shutEntrances } from './dearView.ts'
import { fieldCoats, fieldEntities, fieldMoments } from './fieldView.ts'
import { homeCoats, homeEntities, homeMoments } from './homeView.ts'
import { callMoments, pipeEntities, pipeMoments, unaskedEntities, unaskedMoments } from './unaskedView.ts'
import { fanYawOf, mapNightViewOf, wayViewOf } from './wayView.ts'
import { townAir, townFrame, townMoments, townViewOf } from './townView.ts'
import { gunHolds } from '../breach/mapNight.ts'
import { stileHigh } from '../breach/stiles.ts'
import { smallOnes } from '../breach/stirs.ts'
import { hallKind, holderOf, zoneBelow } from '../breach/roomPlace.ts'
import { CLEAR_SOUND } from '../data/sound.ts'
import { beforeTheGatesName } from '../breach/wayBodies.ts'
import { noBoomAt } from '../breach/overhead.ts'
import { hidesAName } from '../breach/ringSight.ts'
import { aidAt, packHolds, boardNumberOf, doorOpen, doorRelaysOf, holdSecondsOf, hornsWhenOn, rackAt, rackInReach, rackPoint, refugeDark, relayInReach, stationHolds, stationState } from '../breach/power.ts'
import { distance, forward, sub, type Vec2 } from '../geom/vec2.ts'
import { heldHome, packOf, penCentre, speedOf, whoIs } from '../breach/animals/spawn.ts'
import { bigOneNear, bigOneWalks } from '../breach/animals/bigOneNight.ts'
import { shadowSpot } from '../breach/animals/step.ts'
import { heldAt } from '../breach/sight.ts'
import { cellAt, cellCentreWorld, cellOfWorld, cellX, cellY } from '../ids.ts'
import { buildingCells, penCells, penSide } from '../park/footprint.ts'
import { createRng } from '../rng.ts'
import { meadowOf, parkEntities, penNumber } from './parkPlan.ts'
import { bannerPosts, dressLevel, lampSpot, pavedLayout } from './dressing.ts'
import { nightLife } from './walkLife.ts'
import { mapRaisedFor, openingFrame, openingScenery, paperGoingDown, standsOnTheSet } from './opening.ts'
import { leadOf, litWayOf, type Lead } from '../breach/lead.ts'
import { mindedNow, seenDown } from '../breach/hits.ts'
import { relayBoxGap } from '../../level/pads.ts'
import { groundFences } from './groundFence.ts'
import { bankRails, gatePosts, railCaps } from './railCaps.ts'
import { inTheGatesWay } from '../breach/gateWay.ts'
import { clearLine, fieldTo, navCellCentre, nextPoint, warmField, wayCells } from '../breach/way.ts'
import { soundsFor } from './sounds.ts'
import { takenOf } from '../breach/taken.ts'
import { actorAsset, headlineAsset, GUARD_SCENE_LONGEST, guardMeets, guardSceneOf, guardSceneSeconds, stunPose } from '../guardScene.ts'
import { cutYet, cutsOf } from './cuts.ts'
import { cutOff, nightFacts } from '../breach/ending.ts'
import type { NightDoes, Seen } from '../breach/nightBody.ts'
import { containStakes } from '../ratings/stakes.ts'
import * as exact from '../geom/exactMath.ts'
import { cableEntities, cableLamps, carriedEye, ownMoments } from './cableView.ts'
import { isAtIt } from '../breach/dinner.ts'
import { dinnerAbove, dinnerEye, dinnerMoments } from './dinnerView.ts'
import { deckGateEntity, liftBelow, liftEntities, liftJolt, liftLamp, liftMoments, liftSees, skyLit, underEyes, underSeen } from './liftView.ts'
import { seatOf } from '../breach/seat.ts'
import { bigWatches, bitesSeen, footLamp, inTheTrainsLamps, lookedFor, ridesSeat, seatCamera, seatMoments, seatSees, seatSky, springsSeen } from './seatView.ts'
import { rideEye, ridesOn } from './trolleyView.ts'
import { glassGaps, panePose } from './glassNightView.ts'
import { coasterEntities, coasterLamps, coasterMoments, heardFromHigh, lampsFromHigh, seesOver } from './trainView.ts'
import { inTheTrainsRoom } from '../breach/coasters.ts'
import { hearsFar } from '../breach/train.ts'
import { pensOfPacks } from '../breach/animals/alongside.ts'
import { jeepEntities, jeepEye, jeepLamps, jeepMoments, ridesIn } from './jeepView.ts'
import { glassHeads, headTips } from './shutCarView.ts'
import { stationLampAt } from '../breach/wayLamps.ts'
import { hutFacing, onHut } from '../../level/hutTurn.ts'
import { hoistLamp } from './wayInView.ts'
import { houseLamps, houseMoments, houseMovers, houseOutlines, houses, roofsOf, staysByHouses, underRoof } from './builtView.ts'
import { inArea } from '../../level/built.ts'
import { shyPace } from '../breach/animals/gunshy.ts'
import { atItsPlace } from '../breach/animals/atTheWire.ts'
import { paceOf, roundOf } from '../breach/animals/prowlRounds.ts'
import { builtLamps, findEntities, findLamps, findMoments, goesOn, hisByRoad, hisLampsByRoad } from './findsView.ts'

/** Presentation numbers: how things look, never what the rules decide. */
export const LOOK = {
  fovDegrees: 70,
  /**
   * Seconds a hit shakes the camera and the member who took it stays in view. R123 ("the moment holds
   * long enough to see who he was and what took him, about two seconds"): 2, the eye on him (WITNESS) throughout.
   */
  hitShowSeconds: 2,
  /** Metres ahead of the eye where a member appears to take a hit. */
  memberAhead: 1.4,
  /**
   * The muzzle flash at the rifle's muzzle as the fire pose holds it (src/assets/looks/brochure/equipment.ts): metres
   * ahead of the eye, to its right and below it. Round thirteen: the pose fires low and right, off the line of the shot.
   */
  muzzleAhead: 1.23,
  muzzleRight: 0.19,
  muzzleBelow: 0.14,
  /** Height of the rifle's line of fire for tracers and blood, metres. */
  shotHeight: 1.4,
  treesPerForestCell: 3,
  /** Shares of a cell: where a walk lamp stands off the cell centre. */
  lampOffset: WALK_LAMP.offsetShare,
  /** Every n-th walk cell (by x + y parity) carries a lamp. */
  lampEvery: WALK_LAMP.every,
  lampColour: 0xffd7a0,
  stationLampColour: 0x9fd8ff,
  /** An alpha headline is one larger animal (r61). */
  alphaScale: 1.4,
  /** The hands' interact pose while they hold the map up (the opening's, src/core/view/opening.ts). */
  mapHandsTime: 0.6,
  /** Metres from a station's side to its ammunition locker. */
  lockerBeside: 0.9,
  /** Height of the strongpoint's flight deck (building.strongpoint exports STRONGPOINT_DECK_HEIGHT = 8.01). */
  strongpointDeck: 8.01,
  /** A feeding pack's carcass lies this far from its cell centre, metres. */
  carcassOffset: 3,
} as const

// ---------------------------------------------------------------- small builders

const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
/** R339: he comes to this level by road, or it is one: no control room, guard post or airfield of its own to draw. */
const comesByRoad = (level: BreachLevel): boolean => level.road !== undefined || level.byRoad === true
const on = (p: Vec2, y = 0): Vec3 => ({ x: p.x, y, z: p.z })

function entity(key: string, asset: AssetName, at: Vec3, more: Partial<Omit<EntityView, 'key' | 'asset' | 'at'>> = {}): EntityView {
  return { key, asset, at, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none', ...more }
}

/** Entity facing (0 leaves the front at +Z) that turns an asset's front toward `dir`. */
const facingToward = (dir: Vec2): number => exact.atan2(dir.x, dir.z)
/** Entity facing for a heading given as a yaw (0 faces -z, as `forward`). */
const facingOfYaw = (yaw: number): number => facingToward(forward(yaw))

const centreOf = (cell: SiteCell, m: number): Vec2 => ({ x: (cellX(cell) + 0.5) * m, z: (cellY(cell) + 0.5) * m })
const cellsCentre = (cells: readonly SiteCell[], m: number): Vec2 => {
  const xs = cells.map(cellX)
  const ys = cells.map(cellY)
  return { x: ((Math.min(...xs) + Math.max(...xs) + 1) / 2) * m, z: ((Math.min(...ys) + Math.max(...ys) + 1) / 2) * m }
}
const chebyshev = (a: SiteCell, b: SiteCell): number => Math.max(Math.abs(cellX(a) - cellX(b)), Math.abs(cellY(a) - cellY(b)))

/** The clip an asset offers from a preference list, or null when it offers none of them. */
function clipOf(asset: AssetName, ...wanted: ClipName[]): ClipName | null {
  const offered = assetSpec(asset).clips as readonly ClipName[]
  return wanted.find((c) => offered.includes(c)) ?? null
}

// ---------------------------------------------------------------- pens

type Edge = 'north' | 'south' | 'west' | 'east'
/** Entity facing that turns a span's front outward through each edge. */
const EDGE_FACING: Readonly<Record<Edge, number>> = { south: 0, north: Math.PI, west: -Math.PI / 2, east: Math.PI / 2 }

/** The edge of a pen square a cell of its ring lies on, south first (the walk usually runs south). */
/** The fence edge a gate's step crosses: the side of its inside cell its outside cell lies on. */
function edgeOf(gate: Door): Edge {
  if (cellY(gate.outside) > cellY(gate.inside)) return 'south'
  if (cellY(gate.outside) < cellY(gate.inside)) return 'north'
  return cellX(gate.outside) < cellX(gate.inside) ? 'west' : 'east'
}

/**
 * The fence of one pen: spans along its four outer edges, the gate in the middle of the edge its step
 * crosses (`gate`, the rules' gateInside, where its leaves collide). A held pen's fence stands; a loose
 * one (r69) leaves broken bays and an open gate.
 */
function penEntities(pen: PenState, gate: Door, state: 'held' | 'loose', m: number, fenceClip: ClipName | null = null, keepers = false): EntityView[] {
  const side = penSide(pen)
  const x0 = cellX(pen.corner) * m
  const z0 = cellY(pen.corner) * m
  const s = side * m
  const out: EntityView[] = []
  const centre = { x: x0 + s / 2, z: z0 + s / 2 }
  const groundSize = assetSpec('ground.pen').size
  // The number painted on the pen by day is the number on its gate at night (the builder's penNumber).
  out.push(entity(`pen:${pen.id}:ground`, 'ground.pen', on(centre), { length: s, scale: s / groundSize[2], variant: penNumber(pen.id) }))
  const gateEdge = edgeOf(gate)
  const gateAlong = gateEdge === 'north' || gateEdge === 'south' ? (cellX(gate.inside) + 0.5) * m : (cellY(gate.inside) + 0.5) * m
  const gateWidth = assetSpec('gate.pen').size[0]
  const edges: readonly { edge: Edge; from: number; fixed: number; alongX: boolean }[] = [
    { edge: 'north', from: x0, fixed: z0, alongX: true },
    { edge: 'south', from: x0, fixed: z0 + s, alongX: true },
    { edge: 'west', from: z0, fixed: x0, alongX: false },
    { edge: 'east', from: z0, fixed: x0 + s, alongX: false },
  ]
  const point = (alongX: boolean, along: number, fixed: number): Vec3 => (alongX ? v3(along, 0, fixed) : v3(fixed, 0, along))
  const fence = FENCES[pen.tier].asset
  for (const { edge, from, fixed, alongX } of edges) {
    const facing = EDGE_FACING[edge]
    if (state === 'loose') {
      if (edge === gateEdge) {
        out.push(entity(`pen:${pen.id}:debris`, 'prop.debris', point(alongX, gateAlong + gateWidth / 2, fixed), { facing }))
      }
      // Each cell of the edge keeps a displaced bay with its alarm lamp; the rest is down. No collider stands here (r69).
      // art/doors: not the bay across the open gate, which hid it (the stranger's frame 08, a lone post with a hanging red arm).
      for (let i = 0; i < side; i++) {
        if (edge === gateEdge && Math.abs(from + (i + 0.5) * m - gateAlong) < gateWidth / 2) continue
        // Look round twenty-one (stranger P: "circling the same broken '18' post four times with the arrow pointing at it";
        // the numbered broken posts "draw the arrow and the eye and take no E; I lost more time at them than anywhere"):
        // the pen's number stays on its open gate and its ground; its broken bays carry none (GROUND_BREAK.variant).
        out.push(entity(`pen:${pen.id}:broken:${edge}:${i}`, 'fence.broken', point(alongX, from + (i + 0.5) * m, fixed), { facing, variant: GROUND_BREAK.variant }))
      }
      continue
    }
    const pieces: [number, number][] = edge === gateEdge
      ? [[from, gateAlong - gateWidth / 2], [gateAlong + gateWidth / 2, from + s]]
      : [[from, from + s]]
    pieces.forEach(([a, b], i) => {
      if (b - a <= 0) return
      out.push(entity(`pen:${pen.id}:fence:${edge}:${i}`, fence, point(alongX, (a + b) / 2, fixed), { facing, length: b - a, clip: fenceClip }))
      if (pen.tier === 3) out.push(entity(`pen:${pen.id}:moat:${edge}:${i}`, 'ground.moat', point(alongX, (a + b) / 2, fixed), { facing, length: b - a }))
    })
  }
  const gateFixed = edges.find((e) => e.edge === gateEdge)!
  out.push(entity(`pen:${pen.id}:gate`, 'gate.pen', point(gateFixed.alongX, gateAlong, gateFixed.fixed), {
    facing: EDGE_FACING[gateEdge],
    clip: state === 'held' ? 'closed' : 'open',
    // R369: shut on a night with keepers' gates (their wickets, zones.ts), the great gate is its animals' own and chained.
    variant: (keepers && state === 'held' ? PEN_GATE.chainedVariant : PEN_GATE.nightVariant) + penNumber(pen.id),
  }))
  return out
}


function treesIn(cell: SiteCell, m: number, seed: number, trunks: readonly Vec2[]): EntityView[] {
  const kinds = ['plant.sea-almond', 'plant.areca', 'plant.heliconia'] as const satisfies readonly AssetName[]
  const rng = createRng(seed).fork(`trees:${cell}`)
  const spots = trunks.length > 0
    ? trunks
    : Array.from({ length: LOOK.treesPerForestCell }, () => ({ x: (cellX(cell) + 0.15 + 0.7 * rng.next()) * m, z: (cellY(cell) + 0.15 + 0.7 * rng.next()) * m }))
  return spots.map((p, i) => entity(`tree:${cell}:${i}`, kinds[(cell + i) % kinds.length]!, on(p), { facing: rng.next() * 2 * Math.PI }))
}

function siteGround(m: number): EntityView {
  const size = assetSpec('ground.park').size
  return entity('ground:site', 'ground.park', v3((SITE.width * m) / 2, 0, (SITE.height * m) / 2), { length: SITE.width * m, scale: (SITE.height * m) / size[2] })
}

/** `bare`: whether a feeding deck standing there carries no boom (overhead.ts noBoomAt). */
function viewEntities(park: ParkState, m: number, near: (c: SiteCell) => boolean, bare: (at: Vec2) => boolean = () => false): EntityView[] {
  const out: EntityView[] = []
  for (const view of park.views) {
    const pen = park.pens.find((p) => p.id === view.pen)
    if (!pen) continue
    const penCentre = cellsCentre(penCells(pen), m)
    if (view.kind === 'glass') {
      view.cells.forEach((c, i) => {
        if (!near(c)) return
        const next = view.cells[i + 1] ?? view.cells[i - 1] ?? c
        const alongX = cellY(next) === cellY(c)
        out.push(entity(`glass:${view.id}:${i}`, 'tunnel.glass', on(centreOf(c, m)), { facing: alongX ? 0 : Math.PI / 2, length: m }))
      })
      continue
    }
    const cell = view.cells[0]
    if (cell === undefined || !near(cell)) continue
    const at = centreOf(cell, m)
    const facing = facingToward({ x: penCentre.x - at.x, z: penCentre.z - at.z })
    out.push(entity(`view:${view.id}`, view.kind === 'deck' ? 'platform.deck' : 'platform.viewing', on(at), { facing, ...(view.kind === 'deck' && bare(at) ? { variant: FEED_DECK.noBoom } : {}) }))
    const bench = viewBenchSpot(facing)
    out.push(entity(`view:${view.id}:bench`, 'prop.bench', v3(at.x + bench.x, 0, at.z + bench.z), { facing }))
    // R212: off the walk's paving, where its board's body closes no step (geometry.ts exhibitSignSpot).
    const spot = exhibitSignSpot(facing)
    // R221: its board names the animal whose pen it is; without it every board in the night read "Tyrannosaurus", the art's
    // default (lettering.ts speciesLabel), on parks that have none (night-step-52, -53: "It never came. I waited for it all night.").
    out.push(entity(`view:${view.id}:sign`, 'prop.sign.exhibit', v3(at.x + exact.cos(facing) * spot.x + exact.sin(facing) * spot.z, 0, at.z - exact.sin(facing) * spot.x + exact.cos(facing) * spot.z), { facing, variant: SPECIES_IDS.indexOf(pen.species) + 1 }))
  }
  return out
}

function boundsOf(entities: readonly EntityView[], m: number): SceneryView['bounds'] {
  const top = Math.max(0, ...entities.map((e) => e.at.y + assetSpec(e.asset).size[1] * e.scale))
  return { min: v3(0, 0, 0), max: v3(SITE.width * m, top, SITE.height * m) }
}

// ---------------------------------------------------------------- the breach: scenery

/** Walk lamps and the relay each belongs to, memoised per level (a level is immutable). */
interface WalkLamp {
  readonly key: string
  readonly at: Vec3
  /** The relay whose stretch of walk it lights, or null for a station's own lamp (lit while the station is staffed). */
  readonly relay: RelayId | null
  readonly colour: number
  /** A station's own lamp: its station. */
  readonly station?: SiteCell
  /** Its place in its relay's wave (LampView.lead). */
  readonly lead: number
  /** R227: it burns where its banner would hide a place's name, so it has none (WALK_LAMP.bare). */
  readonly bare?: boolean
}
const lampMemo = new WeakMap<BreachLevel, readonly WalkLamp[]>()

function walkLamps(level: BreachLevel, park: ParkState): readonly WalkLamp[] {
  const memo = lampMemo.get(level)
  if (memo) return memo
  const m = level.cellWorldMetres
  const lampTop = assetSpec('prop.lamp').size[1]
  const layout = pavedLayout(level, park)
  const lamps: WalkLamp[] = []
  // R57: the rules say which relay powers each cell's lamp (`relays[i].lamps`).
  const poweredBy = new Map<SiteCell, RelayId>(level.relays.flatMap((r) => r.lamps.map((c) => [c, r.id] as const)))
  for (const [cell, kind] of layout.kind) {
    // A lamp beside every walk cell; a service road's every other.
    if (kind === 'square' || (kind === 'road' && (cellX(cell) + cellY(cell)) % LOOK.lampEvery !== 0)) continue
    // A cell the rules list under no relay (a hand-built level's dressing) goes with the nearest one.
    let relay: RelayId | null = poweredBy.get(cell) ?? null
    let best = relay === null ? Infinity : 0
    for (const r of level.relays) {
      const d = chebyshev(cell, r.cell)
      if (d < best) [relay, best] = [r.id, d]
    }
    const at = lampSpot(layout, cell, m)
    // Map night round four (the coordinating session's ruling O, R208): no walk lamp's post stands in front of the town
    // gate's name under the map's night (night-step-33 read "TOWN G.TE" behind one), but one the cut leaves burning all
    // night (WayLevel.lamps), without which a stretch of walk had no burning lamp in view (optimiser 13 and 37).
    // At the bodies' rejoin (WORDS_CLEAR): nor where its banner or lantern can hide a place's name, with the same exception.
    // The houses' ground has its own lamps, no walk's (src/contract/houses.ts).
    if (inArea(level, at)) continue
    // R227 (the coordinating session's, 2026-12-22): that one stands with no banner, which hid the name (night-step-52).
    const hides = hidesANameHere(level, at)
    if (hides && !(level.way?.lamps ?? []).includes(cell)) continue
    lamps.push({ key: `lamp:${cell}`, at: v3(at.x, lampTop, at.z), relay, colour: LOOK.lampColour, lead: 0, ...(hides ? { bare: true } : {}) })
  }
  // R60, R79: a dark station is a refuge with no light of its own; a lit one's post stands while it is staffed (stationStaffed).
  for (const s of level.stations) {
    if (s.dark) continue
    const c = centreOf(s.cell, m), aside = level.road === undefined ? onHut(c, s.turn, -LOOK.lampOffset * m, LOOK.lampOffset * m) : stationLampAt(level, s.cell)
    // R74: a station waiting for a relay's power lights with that relay (gameplay lane); R79: only while staffed.
    const at = v3(aside.x, lampTop, aside.z)
    lamps.push({ key: `lamp:station:${s.cell}`, at, relay: s.poweredBy ?? null, colour: LOOK.stationLampColour, station: s.cell, lead: 0, ...(hidesANameHere(level, at) ? { bare: true } : {}) })
  }
  const led = withLeads(level, lamps)
  lampMemo.set(level, led)
  return led
}

/** R208 and WORDS_CLEAR: whether a lamp's post with its banner at `at` can hide a place's name under the map's night. */
const hidesANameHere = (level: BreachLevel, at: Vec2): boolean =>
  level.way !== undefined && (beforeTheGatesName(level.way, at) || hidesAName(level.way, 'prop.lamp', at))

/**
 * R212 (ruling S): the walk's lamp posts as the level lays them (`lamp:<cell>`), drawn all night lit or dead, for their
 * bodies (src/core/breach/bodies.ts); a station's own lamp, drawn only while the station is lit, is not among them.
 */
export function walkLampPosts(level: BreachLevel, park: ParkState): readonly { readonly key: string; readonly at: Vec2 }[] {
  return walkLamps(level, park).filter((l) => l.station === undefined).map((l) => ({ key: l.key, at: { x: l.at.x, z: l.at.z } }))
}

/**
 * R95(c), light leads: each relay's lamps in the order they come on, the rules' own (`relay.lamps`, the
 * walk cells from the relay to the station it wakes first, from the relay end, then the rest nearest
 * first). The station's own lamp comes on with the walk lamp nearest it; a lamp the rules list under no
 * relay (a hand-built level's dressing) after the relay's own.
 */
function withLeads(level: BreachLevel, lamps: readonly WalkLamp[]): readonly WalkLamp[] {
  const lead = new Map<string, number>()
  for (const r of level.relays) {
    r.lamps.forEach((cell, i) => lead.set(`lamp:${cell}`, i))
    for (const s of level.stations) {
      if (s.poweredBy !== r.id || s.dark) continue
      const nearest = r.lamps.reduce((best, cell, i) => (best < 0 || chebyshev(cell, s.cell) < chebyshev(r.lamps[best]!, s.cell) ? i : best), -1)
      lead.set(`lamp:station:${s.cell}`, nearest + 0.5)
    }
  }
  return lamps.map((l) => ({ ...l, lead: lead.get(l.key) ?? level.grid.length }))
}

/**
 * Look round twenty-four (R157 (2)): with the rules' lit way (gameplay's Lead.lamps and .marks, under LEAD_WORLD) the
 * path lamps on the way to the lead burn, brighter, in its order nearest you first (LampView.lead, so the wave lights
 * them outward from you when the way changes), and every other path lamp is dark, whatever its relay; a station's own
 * lamp is as before. Where the way leaves the lit paths a lamp stands, WAY_LAMPS.aside to the right of the way. Only the
 * marks past the first path lamp are drawn: the rules count a mark from where you stand, so one in your own stretch
 * off the path would walk with you. Changes `lamps` in place.
 */
function litWayLamps(level: BreachLevel, b: BreachState, lamps: LampView[]): void {
  const lead = leadOf(level, b)
  if (!lead?.lamps) return
  const way = new Map(lead.lamps.map((cell, i) => [`lamp:${cell}`, i]))
  for (const [i, l] of lamps.entries()) {
    if (l.key.startsWith('lamp:station:')) continue
    const at = way.get(l.key)
    lamps[i] = at === undefined ? { ...l, on: false } : { ...l, on: true, lead: at, way: true }
  }
  // In the order walked (litWayOf: a path lamp's cell middle or a mark), the marks after the first path lamp.
  const key = (p: Vec2) => `${p.x},${p.z}`
  const centres = new Set(lead.lamps.map((cell) => key(cellCentreWorld(cell, level.cellWorldMetres))))
  const order = litWayOf(level, b)
  const first = order.findIndex((p) => centres.has(key(p)))
  const marks = first < 0 ? [] : order.slice(first).filter((p) => !centres.has(key(p)))
  const top = assetSpec('prop.lamp').size[1]
  marks.forEach((mk, i) => {
    const ahead = marks[i + 1] ?? lead.at
    const [dx, dz] = [ahead.x - mk.x, ahead.z - mk.z]
    const d = exact.hypot2(dx, dz) || 1
    const at = v3(mk.x - (dz / d) * WAY_LAMPS.aside, top, mk.z + (dx / d) * WAY_LAMPS.aside)
    lamps.push({ key: `lamp:way:${Math.round(mk.x)},${Math.round(mk.z)}`, at, colour: LOOK.lampColour, on: true, lead: lead.lamps!.length + i, way: true })
  })
  const burning = lamps.filter((l) => l.way === true).map((l) => l.at)
  wayFill(level, lead, b.player.at, burning).forEach((f, i) => lamps.push({ key: `lamp:way:${Math.round(f.x)},${Math.round(f.z)}`, at: v3(f.x, top, f.z), colour: LOOK.lampColour, on: true, lead: lead.lamps!.length + marks.length + i, way: true }))
}

/**
 * Look round twenty-eight (WAY_LAMPS.fill): along the lead's way (the rules' walk to its place, the field's descent from where
 * you stand), the points where it has run dark: more than WAY_LAMPS.fill metres from a burning lamp of the way (`burning`,
 * its path lamps and marks), counted back from where the dark ends, WAY_LAMPS.aside to the way's right (fillAlong).
 */
export function wayFill(level: BreachLevel, lead: Pick<Lead, 'at' | 'lamps'>, from: Vec2, burning: readonly Vec2[]): Vec2[] {
  if (!lead.lamps) return []
  const field = fieldTo(level, lead.at, JOB.leadOffWalkCost, [], JOB.leadNarrow)
  const points = wayCells(level, field, from).map((k) => navCellCentre(level, k))
  return fillAlong(points, (p) => burning.some((l) => exact.hypot2(l.x - p.x, l.z - p.z) <= WAY_LAMPS.pool))
}

/**
 * WAY_LAMPS.fill along `points`: each dark run between two lit points (or from the first point, or to the last) gets a point
 * every `fill` metres counted back from its far end, none within half of `fill` of the lit point it starts from; each set
 * WAY_LAMPS.aside to the way's right. Counted from the far end, a run's points stand where they stood as you walk it.
 */
export function fillAlong(points: readonly Vec2[], lit: (p: Vec2) => boolean): Vec2[] {
  const out: Vec2[] = []
  // Metres along the way to each point.
  const along: number[] = []
  points.forEach((p, i) => along.push(i === 0 ? 0 : along[i - 1]! + distance(points[i - 1]!, p)))
  const ends = points.flatMap((p, i) => (lit(p) ? [i] : []))
  const runs: [number, number, boolean][] = []
  let from = 0
  let fromLit = false
  for (const i of [...ends, points.length - 1]) {
    if (i > from) runs.push([from, i, fromLit])
    from = i
    fromLit = true
  }
  for (const [a, z, litStart] of runs) {
    let k = z
    for (let back = WAY_LAMPS.fill; along[z]! - back > along[a]! + (litStart ? WAY_LAMPS.fill / 2 : 0); back += WAY_LAMPS.fill) {
      while (k > a && along[z]! - along[k]! < back) k--
      const p = points[k]!
      const ahead = points[Math.min(k + 1, points.length - 1)]!
      const behind = points[Math.max(k - 1, 0)]!
      const [dx, dz] = [ahead.x - behind.x, ahead.z - behind.z]
      const d = exact.hypot2(dx, dz) || 1
      out.push({ x: p.x - (dz / d) * WAY_LAMPS.aside, z: p.z + (dx / d) * WAY_LAMPS.aside })
    }
  }
  return out
}

/**
 * Look round twenty-four (R157 (4)): the lit way the eye can see (FirstPersonView.litAhead): the way's burning lamps'
 * heads within NIGHT_PRINT.far, and the next job's light at any distance, each with a clear line from the eye (the
 * rules' nav: no wall or building between).
 */
function litAheadOf(level: BreachLevel, eye: Vec3, lamps: readonly LampView[], jobs: readonly JobLight[]): Vec3[] {
  const nav = levelNav(level)
  const top = assetSpec('prop.lamp').size[1]
  const ways = lamps.filter((l) => l.way === true && l.on && exact.hypot2(l.at.x - eye.x, l.at.z - eye.z) <= NIGHT_PRINT.far).map((l) => v3(l.at.x, top, l.at.z))
  const next = jobs.filter((j) => (j.state === 'next' || j.state === 'way') && j.near !== true).map((j) => v3(j.at.x, j.state === 'way' ? WAY_LIGHT.height : JOB_LIGHT.height, j.at.z))
  return [...ways, ...next].filter((p) => clearLine(nav, eye, p))
}

/**
 * R79: each relay's box and beacon turn their front (+Z) to the first lamp the relay powers, and a
 * lead runs on the ground from the box's shoe to that lamp's foot (src/game/scene/cable.ts).
 * Memoised per level.
 */
interface RelayRig {
  readonly facing: number
  readonly cable: readonly Vec3[] | null
}
const rigMemo = new WeakMap<BreachLevel, readonly RelayRig[]>()

function relayRigs(level: BreachLevel, park: ParkState): readonly RelayRig[] {
  const memo = rigMemo.get(level)
  if (memo) return memo
  const m = level.cellWorldMetres
  const lamps = walkLamps(level, park)
  const rigs = level.relays.map((r): RelayRig => {
    // home/rooms (R234): a zone's sensor has no box above the ground, and no cable to one.
    if (r.zone !== undefined) return { facing: 0, cable: null }
    const box = r.box
    const first = lamps.find((l) => l.key === `lamp:${r.lamps[0]}`) ?? lamps.find((l) => l.relay === r.id)
    // Gameplay's round eleven (look's ask of 14:27Z): the level turns the case as it collides (LevelRelay.facing); the box stands so.
    if (!first) return { facing: r.facing ?? 0, cable: null }
    const facing = r.facing ?? exact.atan2(first.at.x - box.x, first.at.z - box.z)
    // The box's frame into the world: three.js turns local +Z toward +X by `facing`.
    const [sx, sy, sz] = CABLE.shoe
    const c = exact.cos(facing)
    const sn = exact.sin(facing)
    const shoe = { x: box.x + sx * c + sz * sn, z: box.z - sx * sn + sz * c }
    // Out along the box's front, then across to the lamp's foot.
    const ahead = (first.at.x - shoe.x) * sn + (first.at.z - shoe.z) * c
    const bend = { x: shoe.x + sn * ahead, z: shoe.z + c * ahead }
    const left = exact.hypot2(first.at.x - bend.x, first.at.z - bend.z)
    const end = left > CABLE.short ? { x: first.at.x + ((bend.x - first.at.x) * CABLE.short) / left, z: first.at.z + ((bend.z - first.at.z) * CABLE.short) / left } : bend
    return { facing, cable: [v3(shoe.x, sy, shoe.z), v3(bend.x, sy, bend.z), v3(end.x, sy, end.z)] }
  })
  rigMemo.set(level, rigs)
  return rigs
}

const penHold = (level: BreachLevel, pen: PenState): 'held' | 'loose' => {
  // lane/room: a pen of the zone stands whole, its gate shut (withRoom's colliders), whatever today's night did to it.
  if (zonePen(level, pen.id)) return 'held'
  const animal = level.animals.find((a) => a.pen === pen.id)
  return animal && animal.state !== 'held' ? 'loose' : 'held'
}

/** R214: the points of a thing the night lays that can stand in the town gate's way: a span's two ends and middle, else its middle within its half size. */
function entityReach(e: EntityView): Vec2[] {
  const size = assetSpec(e.asset).size
  if (assetSpec(e.asset).pivot === 'span' && e.length !== null) {
    const h = e.length / 2
    const u = { x: exact.cos(e.facing), z: -exact.sin(e.facing) }
    return [{ x: e.at.x - u.x * h, z: e.at.z - u.z * h }, { x: e.at.x, z: e.at.z }, { x: e.at.x + u.x * h, z: e.at.z + u.z * h }]
  }
  const r = (Math.max(size[0], size[2]) / 2) * e.scale
  return [{ x: e.at.x, z: e.at.z }, ...[0, 1, 2, 3].map((k) => ({ x: e.at.x + r * exact.cos((k * Math.PI) / 2), z: e.at.z + r * exact.sin((k * Math.PI) / 2) }))]
}

/** R213: a pen's fence by its tier, as FENCES draws it (fence.wire, fence.electric, fence.heavy), for its wire under the cap. */
const FENCE_WIRE = { 1: 'wire', 2: 'electric', 3: 'heavy' } as const

export { HEART_PIECES }
/** A floor lies as it was laid; a building's front faces its side. */
const standFacing = (s: ParkStand): number => (s.walls === 'open' || s.walls === 'rail' ? 0 : { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }[s.turn])

/** A level's scenery as the worker that laid the night worked it out (src/game/app/oneNight.worker.ts): the page takes that. */
const handed = new WeakMap<BreachLevel, SceneryView>()
export const sceneryMade = (level: BreachLevel, scenery: SceneryView): void => void handed.set(level, scenery)

/**
 * Ground tiles by cell kind and terrain, fences of held pens with their gates, broken fences of
 * loose pens, buildings, stations with the regulation sign, glass tunnels, keeper hatches, trees in
 * forest cells, walk lamps, viewing points with exhibit signs. Things that change in the breach
 * (relays, the strongpoint door, animals, people) are in `breachView`.
 */
/** R350: a pen whose look goes out over its walk has its own ground and planting by night as well. */
const withLooks = (pens: NonNullable<SceneryView['pens']>, corners: ParkState['corners']): NonNullable<SceneryView['pens']> =>
  corners === undefined ? pens : pens.map((p) => { const own = corners.pens.find((c) => c.pen === p.pen); return own === undefined ? p : { ...p, look: { ground: own.ground, plants: own.plants } } })

export function breachScenery(level: BreachLevel, park: ParkState, risk?: RiskRecord): SceneryView {
  const had = handed.get(level)
  if (had !== undefined) return had
  const m = level.cellWorldMetres
  const out: EntityView[] = [siteGround(m)]
  for (const c of level.geometry.colliders) {
    if (c.shape.kind === 'box' && (c.id.startsWith('prop.jeep:') || c.id.startsWith('prop.crate:'))) {
      const { min, max } = c.shape
      const jeep = c.id.startsWith('prop.jeep:')
      // A jeep in the breach is a wreck (the clean carrier is the console's by day).
      out.push(entity(c.id, jeep ? 'prop.jeep' : 'prop.crate', v3((min.x + max.x) / 2, 0, (min.z + max.z) / 2), jeep ? { clip: 'wreck' } : {}))
    }
  }
  // At the bodies' rejoin (WORDS_CLEAR): no plant of the verges or the meadow where it can hide a place's name under the
  // map's night (a palm's crown 8 m before exposed's AIRFIELD garbled it from the whole north side); the forests' stand.
  const named = level.way
  // R214: nor anything it lays for the look in the town gate's way (gateWay.ts), the paving and the forest's trees apart.
  const inGatesWay = (e: EntityView): boolean => named !== undefined && !e.asset.startsWith('ground.') && !e.key.startsWith('tree:') && entityReach(e).some((p) => inTheGatesWay(named, p))
  // R438: nor what is thrown about there on his rails.
  const onRails = (e: EntityView): boolean => e.key.startsWith('wreck:') && inTheTrainsRoom(level, e.at, 1, assetSpec(e.asset).size[1])
  out.push(...glassGaps(level, dressLevel(level, park)).filter((e) => !inGatesWay(e) && !onRails(e) && (named === undefined || !e.asset.startsWith('plant.') || e.key.startsWith('tree:') || e.key.startsWith('under:') || !hidesAName(named, e.asset, e.at, e.scale))))
  // Where a pack feeds: its carcass, and at the lab's hatchery or an incident a keeper who did not get out.
  for (const p of level.packs) {
    if (p.behaviour !== 'feeding') continue
    // home/rooms (R235): a pair that lies asleep in its pen, or walks its fence, has no food by it; nor one on a round (R231).
    const keeper = level.rooms === undefined ? undefined : holderOf(level, p.id)
    const habit = roundOf(level, p.id)?.habit
    if ((keeper !== undefined && keeper.hold !== 'feeding') || (habit !== undefined && habit !== 'feeds')) continue
    const c = (keeper === undefined && habit === undefined) || p.at === undefined ? centreOf(p.cell, m) : on(p.at)
    out.push(entity(`carcass:${p.id}`, 'prop.carcass', v3(c.x + LOOK.carcassOffset, 0, c.z), { facing: p.id * 1.3 }))
    // Round twelve (stranger P: "a guard kneeling at a post ... never moved or spoke; I could not tell guards from scenery"):
    // only a pack the level set feeding at the lab's hatchery or an incident (its compys, level/generate.ts) lies by a keeper.
    // The raptors 05's band stands along the way carry the lab's cause too (generate.ts causeOf, "temporary"), which put a
    // crumpled keeper in tan beside every one of them, 19 to 25 a night on the test parks.
    if (p.cause.kind === 'feeding' && p.cause.site !== 'crowd' && p.species === 'compy') {
      out.push(entity(`keeper:${p.id}`, 'person.keeper', v3(c.x + LOOK.carcassOffset + 2, 0, c.z + 1), { facing: p.id * 2.1, clip: 'death', clipTime: 60 }))
    }
  }

  // R341: those who did not get away.
  // One with a dressing in his pack is the frame's own (parkFrame): the cross is off it once it is taken.
  level.lie?.forEach((d, i) => d.aid === true ? undefined : void out.push(entity(`lie:${i}`, d.who === 'keeper' ? 'person.keeper' : 'person.guest', on(d.at), { facing: d.facing, clip: 'death', clipTime: 60, variant: d.who === 'keeper' ? 0 : i })))
  for (const pen of park.pens) {
    // An electric fence changes with its relay, so it is drawn with the breach's moving parts.
    out.push(...glassGaps(level, keeperGaps(level, penEntities(pen, gateInside(park, pen), penHold(level, pen), m, null, level.rooms !== undefined).filter((e) => e.asset !== 'fence.electric'))))
  }

  // Look round twenty-one (R149): an open ground's fence, broken open where its packs came out (groundFence.ts).
  out.push(...groundFences(level, park))

  // R214: a viewing platform the map's night did not build (WayLevel.cleared) is not drawn.
  const cleared = new Set(level.way?.cleared ?? [])
  out.push(...viewEntities(park, m, () => true, (at) => noBoomAt(level, at)).filter((e) => !cleared.has(Number(e.key.split(':')[1]))))
  out.push(...siteEdge(level, park), ...townWallPieces(level))

  const building = (key: string, asset: AssetName, cells: readonly SiteCell[], more: Partial<EntityView> = {}) =>
    out.push(entity(key, asset, on(cellsCentre(cells, m)), more))
  if (level.road !== undefined) out.push(...roadGates(level.road), ...shutEntrances(level.road), ...stubPrints(level))
  // Every yard, the halt and the arches stand as by day (`ParkState.laid`). A park made by hand says nothing of them, and has the visitor center and the laboratory of the first zoos.
  const byDay = level.road === undefined ? park.laid?.houses ?? [] : []
  if (level.road === undefined && park.visitorCenter !== null && !byDay.some((h) => h.what === 'halt')) building('building:visitorCenter', 'building.visitor-center', buildingCells('visitorCenter', park.visitorCenter))
  if (level.road === undefined && !(park.stands !== undefined && byDay.some((h) => h.what === 'yard'))) building('building:lab', 'building.lab', park.lab !== null ? buildingCells('lab', park.lab) : [level.lab])
  for (const h of byDay) out.push(entity(h.what === 'halt' ? 'building:visitorCenter' : `building:${h.key}`, h.what === 'yard' ? 'building.yard' : 'building.heart', v3(h.at.x, 0, h.at.z), { facing: h.facing, scale: h.scale, ...(h.what === 'yard' ? {} : { variant: HEART_PIECES.indexOf(h.what) }) }))
  // home/areas (R253): an area's heart and its resorts, each by its place in HEART_PIECES, its front to the side it faced by day.
  // What it has no piece for (the cliffs' net, R275) is told to whoever raises the hearts, and not drawn.
  const stands = (park.stands ?? []).filter((s) => HEART_PIECES.includes(s.what)).map((s) => entity(`stand:${s.key}`, 'building.heart', v3((s.x + s.w / 2) * m, 0, (s.y + s.d / 2) * m), { facing: standFacing(s), variant: HEART_PIECES.indexOf(s.what) }))
  out.push(...stands)
  // The command center and its door are the opening's set (opening.ts), drawn in each frame.
  // R39: the command centers you did not sit in are drawn each frame (breachView), as their door opens.

  // The station itself is drawn each frame, staffed or empty (breachView, R79).
  for (const s of level.stations) {
    const at = centreOf(s.cell, m)
    const sign = assetSpec('station.security').size[0]
    const by = onHut(at, s.turn, sign, sign / 2)
    out.push(entity(`station:${s.cell}:sign`, 'prop.sign.regulation', v3(by.x, 0, by.z), { facing: hutFacing(s.turn) }))
  }

  for (const t of level.tunnels) {
    const clip = t.open ? 'open' : 'closed'
    out.push(entity(`hatch:pen:${t.pen}`, 'tunnel.keeper.hatch', on(centreOf(t.hatch, m)), { clip }))
    out.push(entity(`hatch:lab:${t.pen}`, 'tunnel.keeper.hatch', on(centreOf(t.labDoor, m)), { clip }))
  }

  // R102: battery-lit banners where the walk would run dark at the night's start (every relay off): a
  // gate's beacons or a station that is not dark count as a pool.
  // Map night round three (R202): and each place's sign under the map's night, so no banner hangs in front of its name
  // (the frames at a sensor's board from 10 m: a banner post 3.6 m out stood over its middle letters on two parks).
  const pools = [...out.filter((e) => e.asset === 'gate.pen').map((e) => e.at), ...level.stations.filter((s) => !s.dark).map((s) => centreOf(s.cell, m)), ...(level.way?.signs ?? []).map((s) => s.at)]
  // Map night round four (R208): nor a banner's post in front of the town gate's name, where it stands elsewhere if it can.
  const way = level.way
  out.push(...bannerPosts(level, park, pools, (p) => way !== undefined && (beforeTheGatesName(way, p, 'banner') || hidesAName(way, 'prop.lamp', p) || inTheGatesWay(way, p))).posts)

  // R51: the command center is the opening's set; nothing of the park stands inside it.
  // Look round twenty-eight, step 5: the water's bank rail (art/night-bodies), from the water's own colliders.
  out.push(...bankRails(level.geometry.colliders))
  // Round eleven (src/contract/houses.ts): the zone's houses, and none of the night's own dressing on the ground they take.
  out.push(...houses(level))
  // R213: a rail that stops no walk does not stand as one that does (WALK_RAIL).
  const kept = [...walkRails(level, tornRails(out.filter((e) => !standsOnTheSet(level, e) && staysByHouses(level, e)), level, park)).map(lowered), ...(comesByRoad(level) ? [] : openingScenery(level))]
  // R42, R56: the map in your hands is the builder's picture of this park.
  // The builder's meadow (art/land) and walk runs, so the map and the night lay the day's flowers and walk life.
  const plan = risk && { site: { width: SITE.width, height: SITE.height, cellWorldMetres: m }, entities: [...[...parkEntities(park, risk), ...stands].filter((e) => staysByHouses(level, e)), ...houses(level)], meadow: level.road === undefined ? meadowOf(park) : besideRoad(level.road, meadowOf(park), m) }
  const rigs = relayRigs(level, park)
  const cables = [...rigs.flatMap((r) => (r.cable ? [r.cable] : [])), ...feedCables(level, park, rigs)]
  // art/exhibits: the pens' records, for the night and the map to lay each pen's exhibit (the builder's day records when its scenery carries them).
  const pens = park.pens.map((p) => ({ pen: p.id, species: p.species, x: cellX(p.corner) * m, z: cellY(p.corner) * m, span: penSide(p) * m }))
  // Look round twenty-six (stranger U: "Fences at night are invisible walls"): a pale cap along what stops the walk.
  // R213: and the fence's own wire under its cap, by each pen's fence as drawn (FENCES).
  const caps = railCaps(level.geometry.colliders, new Map(park.pens.map((p) => [p.id as number, FENCE_WIRE[p.tier]] as const)), level.road?.ends.map((e) => ({ at: e.at, radius: ROAD_LIES.beyond.noFence })))
  // R212 (ruling S): the walk's life as the night leaves it, here where the rules can give it bodies (src/core/breach/bodies.ts).
  // Map night round four (R208): none of it in front of the town gate's names.
  // At the bodies' rejoin (WORDS_CLEAR): nor where it can hide a place's name.
  const life = nightLife({ width: SITE.width, height: SITE.height, cellWorldMetres: m }, plan?.meadow ?? meadowOf(park), kept, level.relays.map((r) => r.box), (p, e) => inArea(level, p) || (way !== undefined && (beforeTheGatesName(way, p) || hidesAName(way, e.asset, p, e.scale) || inTheGatesWay(way, p))))
  return landScenery(level, { key: `breach:${level.seed}:${level.rulesVersion}`, entities: kept, bounds: boundsOf(kept, m), cables, railCaps: caps, gatePosts: level.way === undefined ? [] : gatePosts(level.geometry.colliders), pens: withLooks(pens, park.corners), animals: level.animals, life, ...(park.corners === undefined ? {} : { corners: park.corners }), ...(plan ? { plan } : {}), ...(level.paper === undefined ? {} : { paper: level.paper }), ...(level.houses === undefined ? {} : { roofs: roofsOf(level) }), ...(level.rooms === undefined ? {} : { wells: (level.land?.below?.grates ?? []).map((g) => ({ at: g.at, half: halfOfGrate(g) })) }) })
}

/**
 * art/doors' cable: a station with people in it and no power (R74) has its feed run on the ground from
 * the inlet on its slab (CABLE.inlet), down off the step, along the man's way to the relay that powers
 * it (`routeLeg`) and back to that relay's shoe, so the dark station is seen to wait on that relay.
 */
function feedCables(level: BreachLevel, park: ParkState, rigs: readonly RelayRig[]): Vec3[][] {
  const m = level.cellWorldMetres
  const [ix, iy, iz] = CABLE.inlet
  return level.stations.flatMap((st) => {
    const i = level.relays.findIndex((r) => r.id === st.poweredBy)
    const relay = level.relays[i]
    if (st.dark || !relay) return []
    const c = centreOf(st.cell, m)
    const shoe = rigs[i]?.cable?.[0] ?? on(centreOf(relay.cell, m), CABLE.shoe[1])
    const way = routeLeg(level, park, st.cell, relay.cell).slice(1, -1).map((cell) => on(centreOf(cell, m), CABLE.ground))
    return [[v3(c.x + ix, iy, c.z + iz), v3(c.x + ix, CABLE.ground, c.z + iz + CABLE.offStep), ...way, shoe]]
  })
}

/**
 * art/doors' guest rail: where a loose animal got out, the guest rail nearest its pen's gate is torn
 * through (`fence.light` variant NIGHT_RAIL.torn, its centre clear), one bay, the rest whole; within
 * NIGHT_RAIL.nearGateCells of the gate, or none.
 */
export function tornRails(entities: readonly EntityView[], level: BreachLevel, park: ParkState): EntityView[] {
  const m = level.cellWorldMetres
  const torn = new Set<string>()
  for (const pen of park.pens) {
    if (penHold(level, pen) !== 'loose') continue
    const gate = centreOf(gateInside(park, pen).inside, m)
    let best: EntityView | null = null
    for (const e of entities) {
      if (e.asset !== 'fence.light' || torn.has(e.key)) continue
      const d = exact.hypot2(e.at.x - gate.x, e.at.z - gate.z)
      if (d <= NIGHT_RAIL.nearGateCells * m && (!best || d < exact.hypot2(best.at.x - gate.x, best.at.z - gate.z))) best = e
    }
    if (best) torn.add(best.key)
  }
  return entities.map((e) => (torn.has(e.key) ? { ...e, variant: NIGHT_RAIL.torn } : e))
}

/** R213 (WALK_RAIL): under the map's night the walk's guest rails, which stop no walk, lie torn down between their posts (or are not drawn). */
function walkRails(level: BreachLevel, entities: EntityView[]): EntityView[] {
  if (level.way === undefined || WALK_RAIL.mapNight === 'standing') return entities
  const standing = (e: EntityView): boolean => e.asset === 'fence.light' && e.key.startsWith('rail:') && e.variant !== NIGHT_RAIL.torn
  return WALK_RAIL.mapNight === 'gone' ? entities.filter((e) => !standing(e)) : entities.map((e) => (standing(e) ? { ...e, variant: NIGHT_RAIL.torn } : e))
}

/**
 * art/doors' flowers: at night a heliconia on a verge, under palms or in a meadow clump is Astra's
 * lowered bed (NIGHT_PLANTS.heliconiaLow + its day variant), not the tall red-topped stem that read as
 * a person beside a kiosk (the fourth night). The forest's own trees (`tree:`) keep their high crowns.
 */
function lowered(e: EntityView): EntityView {
  if (e.asset !== 'plant.heliconia' || e.key.startsWith('tree:')) return e
  const day = e.variant ?? 0
  return day >= NIGHT_PLANTS.heliconiaLow ? e : { ...e, variant: NIGHT_PLANTS.heliconiaLow + day }
}

// ---------------------------------------------------------------- the breach: the frame

const MODE_CLIPS: Readonly<Record<ActorMode, readonly ClipName[]>> = {
  feeding: ['eat', 'idle'],
  alert: ['roar', 'idle'],
  stalk: ['walk'],
  crouch: ['attack', 'idle'],
  leap: ['leap', 'run'],
  dead: ['death'],
  wander: ['walk'],
  charge: ['charge', 'run'],
  swing: ['attack'],
  rest: ['idle'],
  home: ['walk'],
  flee: ['run'],
  // R87 (gameplay): searching a relay's platform; look's to draw as a sniffing, head-down search.
  search: ['walk'],
  // R231: one of a prowling pair, whose own clip prowlPose gives.
  prowl: ['walk'],
  // Edited by the gameplay lane, 2026-12-19 (05 rule 3, Addendum 15, asked by actors at 02:00Z): down where a man's shot stunned it.
  stunned: ['stunned', 'idle'],
}
/** home/rooms: what a zone's penned animal does, in the first of these clips it has (a large one asleep lies as one stunned does, breathing). */
const PENNED_CLIPS: Readonly<Record<NonNullable<Actor['penned']>, readonly ClipName[]>> = {
  lies: ['sleep', 'stunHold', 'idle'],
  eats: ['eat', 'idle'],
  walks: ['walk'],
  listens: ['listen', 'idle'],
  guards: ['guardHatch', 'sniff', 'idle'],
  runs: ['run', 'charge', 'walk'],
}
/** On the bars of an iron grate with him under it, its head is down to them. */
const OVER_GRATE: readonly ClipName[] = ['sniff', 'eat', 'listen', 'idle'], overGrate = (a: Actor): boolean => a.above?.until !== undefined && a.above.left === undefined
/** Modes whose clip plays once from the mode's start, so the clip time is the mode's timer. Others loop on the tick. */
const ONCE: ReadonlySet<ActorMode> = new Set(['crouch', 'leap', 'dead', 'charge', 'swing'])


/**
 * Seconds since this warning began, from the rules' clocks: its sight clock past the warning mark,
 * the countdown of the loud act that woke it, or the companion clock past its warning (which all of a companion warning
 * share, so a pack rises together).
 */
function warnedFor(att: ActorAttention, companion: number): number | null {
  if (att.state !== 'warning') return null
  if (att.by === 'sight') return Math.max(0, att.noticed - HUNTER_SIGHT.warnSeconds)
  // R73: any loud act wakes its nearest pack through the same warning a relay's did (R61).
  if (att.by === 'shot' || att.by === 'sprint' || att.by === 'relay') return Math.max(0, TRUCE.wakeWarnSeconds - att.seconds)
  if (att.by === 'companion') return Math.max(0, companion - COMPANION.warnSeconds)
  return null
}

/** Modes that are an attack under way or the end: they play their own clip, warned or not. */
const ATTACKS: ReadonlySet<ActorMode> = new Set(['crouch', 'leap', 'charge', 'swing', 'dead'])

/** Modes in which a warned animal stands its ground: it stops what it was doing and watches you. */
const STANDS: ReadonlySet<ActorMode> = new Set(['feeding', 'rest', 'alert'])

/**
 * Round twelve, step 4 (R150: one that is hit and lives turns and leaves, and looks hurt as it goes): the rules' 'rest' walks a
 * large animal home after its blow or its stun (src/core/breach/animals/step.ts, stepLarge and stepHeld), so until it is
 * home it is drawn walking (hurt when hurt), not gliding in its standing pose.
 */
function homeward(level: BreachLevel, a: Actor): boolean {
  if (a.mode !== 'rest' || a.pen === null) return false
  const home = heldAt(level, a) ? heldHome(level, a.pen) : penCentre(level, a.pen)
  // Home is where the rules' walk ends (walkPoint stops on it); more than a tick's walk from it, it is still going.
  return distance(a.at, home) > LARGE.wanderSpeed / TICK_HZ
}

/** Round twelve, step 4 (R150, WARY): your rifle is on it: you armed, it within `WARY.aimDegrees` of your aim. */
function underTheGun(a: Actor, player: BreachState['player'], armed: boolean): boolean {
  if (!armed) return false
  const to = { x: a.at.x - player.at.x, z: a.at.z - player.at.z }
  const gap = exact.hypot2(to.x, to.z)
  const look = forward(player.yaw)
  return gap > 1e-6 && (look.x * to.x + look.z * to.z) / gap >= exact.cos((WARY.aimDegrees * Math.PI) / 180)
}

/**
 * Whether a warned animal stands where it is: in a standing mode, or shadowing you and come to its spot (the rules' own
 * shadowSpot, where step.ts's shadow stops it within half a metre).
 */
function standsWarned(level: BreachLevel, a: Actor, attention: ActorAttention, player: Vec2): boolean {
  if (STANDS.has(a.mode)) return true
  return a.mode === 'stalk' && distance(a.at, shadowSpot(level, a, attention, player)) <= WARY.stoppedMetres
}

function actorEntity(level: BreachLevel, a: Actor, seconds: number, attention: ActorAttention | undefined, player: BreachState['player'], armed: boolean, companion: number, treads: boolean, mind?: PairMind): EntityView {
  const asset = actorAsset(a)
  let clip = (homeward(level, a) ? clipOf(asset, 'walk') : null) ?? clipOf(asset, ...MODE_CLIPS[a.mode]) ?? clipOf(asset, 'idle')
  // Looping clips run on the breach clock, offset per actor so a pack does not move in step.
  let clipTime = ONCE.has(a.mode) ? Math.abs(a.timer) : seconds + a.id * 0.37
  const warning = attention?.state === 'warning' && !ATTACKS.has(a.mode)
  // R59: a hunter whose sight clock runs has looked up from its food: head up, watching you, before it warns.
  const looking = attention?.state === 'ignoring' && attention.noticed > 0 && a.mode === 'feeding'
  const warn = clipOf(asset, 'warn')
  // Round twelve, step 4 (R150, WARY): standing, it would sooner not fight a rifle: no display at the gun, it stands quiet and
  // half turned away. Moving as it shadows you it keeps its warning (the owner's "shadowing you and hissing a warning", 2026-12-19).
  const wary = warning && standsWarned(level, a, attention, player.at) && underTheGun(a, player, armed)
  if (wary) clip = clipOf(asset, 'idle')
  else if (warning && warn) {
    // R55, R59, R61: a warned animal shows its warning (art/truce) the whole time it warns, standing or
    // shadowing you, from the moment it began; its feet plant when it stops (src/game/render/entities.ts). No meter says so.
    clip = warn
    clipTime = warnedFor(attention, companion) ?? seconds + a.id * 0.37
  } else if (looking || (warning && STANDS.has(a.mode))) clip = clipOf(asset, 'idle')
  // R50: the gentle one's stamp lands as its swing ends: its attack is played across the whole stamp
  // (art/night-life), held at contact on the landing tick.
  // Edited by the actors lane, 2026-12-19 (round eleven; Addendum 15, art/stun): a large animal stunned once goes on hurt, in
  // Astra's hurt gaits (their slower cadence, stunLengths).
  // Round fourteen, step 3 (art/answers, "Wounded retreat"): in Astra's limp and limping run where it has them.
  if (a.damaged === true && (clip === 'walk' || clip === 'run' || clip === 'charge')) clip = (clip === 'walk' ? clipOf(asset, 'limp', 'hurtWalk') : clipOf(asset, 'limpRun', 'hurtRun')) ?? clip
  // Edited by the actors lane, round thirteen: stunned, it falls, lies breathing and rises on the rules' clock (stunPose).
  const stun = a.mode === 'stunned' ? stunPose(a.timer) : null
  if (stun && clipOf(asset, stun.clip)) [clip, clipTime] = [stun.clip, stun.clipTime]
  // home/rooms (R235): an animal of a zone's pen as its night has it: asleep, at its food, on its round, listening, or lying at a hatch.
  if (a.penned !== undefined && !warning && !looking && !stun) [clip, clipTime] = [clipOf(asset, ...(overGrate(a) ? OVER_GRATE : PENNED_CLIPS[a.penned])), seconds + a.id * 0.37]
  if (a.mode === 'swing' && gentle(a)) clipTime = STAMP.clipSeconds * (1 - Math.max(0, a.timer) / LARGE.stampSeconds)
  // Actors round twenty (R182 (1), 08 section 10.1; the owner: "You will hear that before they're going to attack: you hear
  // them growl"): a hunter crouched on its growl (the rules' `toldAt`) turns to you and calls where it stands, in
  // art/night-reads' `turnCall` (the head round by its frame 8, the call open at 11, held breathing) from the growl's tick,
  // facing you, and only in the last GROWL_BODY.coilSeconds sinks into the end of the tell's coil (TELL's clip at its own
  // speed), so the call is what a player turning round finds. One without the clip calls in its warning.
  const call = a.mode === 'crouch' && a.toldAt !== undefined && clip === clipOf(asset, 'attack') ? (clipOf(asset, 'turnCall') ?? warn) : null
  if (call && a.toldAt !== undefined) {
    const left = Math.abs(a.timer)
    if (left > GROWL_BODY.coilSeconds) [clip, clipTime] = [call, Math.max(0, seconds - a.toldAt / TICK_HZ)]
    else clipTime = left
  }
  // art/night-life: a hunter charging without a charge of its own (the tyrant, whose timer stays 0) runs on a moving clock.
  if (a.mode === 'charge' && clip === 'run') clipTime = seconds + a.id * 0.37
  // R54, R59: an animal that has noticed you keeps its eyes on you as it shadows you. One feeding
  // with its sight clock at rest keeps the heading it settled to its food with (the rules' own).
  const toYou = facingToward({ x: player.at.x - a.at.x, z: player.at.z - a.at.z })
  const side = ((a.id % 2 === 0 ? 1 : -1) * WARY.sideDegrees * Math.PI) / 180
  const facing = wary ? toYou + side : warning || looking || call ? toYou : facingOfYaw(a.facing)
  // R231, R232: one of a prowling pair is drawn doing what it does, facing where the rules have it face, whether or not that is you.
  const prowling = mind === undefined ? null : prowlPose(asset, a, mind, seconds, treads)
  // R351: at the glass of his tunnel, or in at a gap of it.
  const pane = panePose(level, asset, a, seconds, clipOf)
  const drawn = pane !== null ? { facing: facingOfYaw(a.facing), ...pane } : prowling ?? { facing, clip, clipTime }
  return entity(`actor:${a.id}`, asset, on(noseClear(level, a, player.at), feetOf(level, a)), drawn)
}

/** How far before its feet a small hunter's nose is, how high, and how near you it is asked, metres. */
const NOSE = { ahead: 1.25, high: 1.2, within: 25 } as const

/**
 * Where a hunter is drawn: where it stands, or as far back from a gate, a fence or a wall it stands at as leaves its head on its own side of it
 * (2026-12-23; playtest one-4, 496: "a pale head at the wire", in front of the gate its body was behind). The rules know only its feet.
 */
export function noseClear(level: BreachLevel, a: Pick<Actor, 'at' | 'feet' | 'facing' | 'kind' | 'mode' | 'lies'>, you: Vec2): Vec2 {
  // Near him the rules lay its whole length clear (animals/standClear.ts).
  if (level.heights === undefined || a.lies !== undefined || a.kind !== 'velociraptor' || a.mode === 'dead' || a.mode === 'leap' || distance(a.at, you) > NOSE.within) return a.at
  const way = forward(a.facing)
  const free = lineReach(level, { x: a.at.x, z: a.at.z, y: feetOf(level, a) + NOSE.high }, way, 0, NOSE.ahead, (c) => c.blocksMove && !isEdge(c), false)
  return free >= NOSE.ahead ? a.at : { x: a.at.x - way.x * (NOSE.ahead - free), z: a.at.z - way.z * (NOSE.ahead - free) }
}

/** R377 (a player behind whose wall one went along, 7032 to 7038: "then it sounds like a machine stuck"): whether it gets on, by where it stood a quarter of a second ago. One that means to walk and is held by something treads no
 *  ground: it stands, and breathes. */
const GETS_ON = 0.15
function getsOn(b: Pick<BreachState, 'shotTrail'>, a: Actor): boolean {
  const was = b.shotTrail?.at(-1)?.[a.id]
  return was === undefined || b.shotTrail!.length < 4 || distance(was.at, a.at) > GETS_ON
}
const TREADS: ReadonlySet<string> = new Set(['walks', 'goes', 'runs'])

/** R232 (PROWL_LOOK): the pose of one of a prowling pair: what it does, or, sure of you, barking and running at you until it is near; null for its strike, drawn as any hunter's. */
function prowlPose(asset: AssetName, a: Actor, mind: PairMind, seconds: number, treads: boolean): { readonly facing: number; readonly clip: ClipName | null; readonly clipTime: number } | null {
  const facing = facingOfYaw(a.facing)
  const since = (t: number): number => Math.max(0, seconds - t / TICK_HZ)
  // On its way down into his tunnel after him, and on the scent there, it goes as one that looks for him.
  if (mind.knows === 'coming' && !(mind.inside !== undefined && a.mode === 'prowl')) {
    // It rises onto you with its bark, then comes at a run, and near you as a hunter that stalks.
    if (a.mode === 'alert') return { facing, clip: clipOf(asset, 'turnCall') ?? clipOf(asset, 'warn'), clipTime: since(mind.since as number) }
    return null
  }
  // Whatever its pair was about when it fell: two shot on their round stood in mid step for the rest of the night (playtest one-2, 354, 364, 660).
  if (a.mode === 'dead') return null
  const p = a.prowl
  if (p === undefined) return { facing, clip: clipOf(asset, a.mode === 'feeding' ? 'eat' : 'walk'), clipTime: seconds + a.id * 0.37 }
  if (!treads && TREADS.has(p.does)) return { facing, clip: clipOf(asset, PROWL_LOOK.clips.listens) ?? clipOf(asset, 'idle'), clipTime: PROWL_LOOK.listensToSeconds }
  const clip = clipOf(asset, PROWL_LOOK.clips[p.does]) ?? clipOf(asset, 'idle')
  const own = p.does === 'calls' ? PROWL_LOOK.callFromSeconds + since(p.since as number) : p.does === 'listens' ? Math.min(PROWL_LOOK.listensToSeconds, since(p.since as number)) : p.does === 'looks' || p.does === 'sniffs' ? since(p.since as number) : seconds + a.id * 0.37
  return { facing, clip, clipTime: own }
}

/** R232: each animal of a prowling pair, by its entity's key, for the screen to draw as the rules have it (src/game/fp/actors.ts). */
function prowlsOf(b: BreachState): Pick<FirstPersonView, 'prowls'> {
  if (b.prowl === undefined) return {}
  const out: Record<string, NightDoes> = {}
  for (const a of b.actors) {
    const does = doesOf(b, a)
    if (does !== undefined) out[`actor:${a.id}`] = does
  }
  return { prowls: out }
}

/** What the pair of one of them knows, for how it is drawn; of one that is away with a round of his in it (R423), that it has done with him. None for one a man's scene holds. */
function mindOf(b: Pick<BreachState, 'prowl'>, a: Actor): PairMind | undefined {
  const away = a.grazed?.away
  if (away !== undefined && b.prowl !== undefined) return { pack: away.pack, knows: 'ending', since: away.since, sure: 0, along: 0 }
  return a.pack === null || a.busy !== undefined ? undefined : b.prowl?.find((m) => m.pack === a.pack)
}

/** What one of a prowling pair does; none for any other, for the dead and for one a man's scene holds. */
function doesOf(b: BreachState, a: Actor): NightDoes | undefined {
  const mind = a.mode === 'dead' ? undefined : mindOf(b, a)
  return mind === undefined ? undefined : mind.knows === 'coming' && !(mind.inside !== undefined && a.mode === 'prowl') ? 'comes' : (a.prowl?.does ?? 'walks')
}

/** R232: the feet of the pairs that walk, look for you or run at you, farther off than a raptor's own (PROWL_LOOK), and those asleep breathing. */
function prowlHeard(level: BreachLevel, b: BreachState, seconds: number): OpeningMoment[] {
  // From a keepers' room the feet over it are heard through its roof (animal.overhead, src/game/sound/below.ts), and nothing else of them.
  if (b.prowl === undefined || b.player.underground !== null) return []
  const out: OpeningMoment[] = []
  const minds = new Map(b.prowl.map((m) => [m.pack, m]))
  // R326: from up on the climb of his coaster farther still.
  const far = b.coasters === undefined ? 1 : hearsFar(level, b.player), S = { walks: PROWLERS.stepsHeardMetres.walks * far, goes: PROWLERS.stepsHeardMetres.goes * far }
  const V = PROWL_VOICES.volume
  for (const a of b.actors) {
    const away = a.grazed?.away !== undefined, mind = a.mode === 'dead' ? undefined : away ? mindOf(b, a) : a.pack === null ? undefined : minds.get(a.pack)
    // R423: one lame on a foot is heard on that (src/game/sound/gait.ts).
    if (mind === undefined || a.busy !== undefined || (a.grazed !== undefined && a.grazed.where !== 'tail' && TREADS.has(a.prowl?.does ?? '') && getsOn(b, a))) continue
    const metres = distance(a.at, b.player.at)
    const beat = (every: number, key: string, sound: OpeningMoment['cue']['sound'], volume: number): void => {
      const t = seconds + a.id * 0.13
      const k = Math.floor(t / every)
      if (t - k * every < Math.min(WARNING.momentWindow, every)) out.push({ key: `${key}:actor:${a.id}:${k}`, cue: { sound, at: on(a.at, feetOf(level, a)), volume: volume * far } })
    }
    if (mind.knows === 'coming' && !(mind.inside !== undefined && a.mode === 'prowl')) {
      // At the wire with no way to him it walks from place to place, and stands: its breath is heard there, and no feet.
      if (a.wire !== undefined && a.mode === 'stalk') atItsPlace(a, a.wire) || !getsOn(b, a) ? beat(PROWLERS.hunt.wire.breathSeconds + (a.id % 5) * 0.31, 'breath', 'animal.breath', V.breath) : beat(PROWL_LOOK.stepMetres.walks / PROWLERS.hunt.wire.pace, 'step', 'animal.step', V.step.goes)
      else if (a.mode === 'stalk' && metres <= S.goes + 8 && getsOn(b, a)) beat(PROWL_LOOK.stepMetres.runs / speedOf(a.kind), 'step', 'animal.step', V.step.runs)
    } else if (TREADS.has(a.prowl?.does ?? '') && !getsOn(b, a)) {
      if (metres <= PROWLERS.ends.breathMetres) beat(PROWLERS.hunt.wire.breathSeconds + (a.id % 5) * 0.31, 'breath', 'animal.breath', V.breath)
    } else if (a.prowl?.does === 'sleeps') {
      if (metres <= PROWL_LOOK.asleep.metres) beat(PROWL_LOOK.asleep.everySeconds + (a.id % 5) * 0.23, 'asleep', 'animal.asleep', V.asleep)
    } else if (a.prowl?.does === 'lies') {
      if (metres <= PROWLERS.ends.breathMetres) beat(PROWLERS.ends.breathSeconds + (a.id % 5) * 0.31, 'breath', 'animal.breath', V.breath)
    } else if (a.prowl?.does === 'walks') {
      if (metres <= S.walks) beat(PROWL_LOOK.stepMetres.walks / (away ? GRAZE.limps.pace : paceOf(roundOf(level, mind)!)),'step', 'animal.step', V.step.walks)
    } else if (a.prowl?.does === 'goes') {
      if (metres <= S.goes) beat(PROWL_LOOK.stepMetres.goes / (mind.knows === 'curious' ? PROWLERS.curious.pace : mind.knows === 'shy' ? shyPace(mind, a, b.tick) : mind.ends?.flits === true ? AGAIN.rings.flits : PROWLERS.search.pace), 'step', 'animal.step', V.step.goes)
    } else if (a.prowl?.does === 'runs') {
      if (metres <= S.goes + 8) beat(PROWL_LOOK.stepMetres.runs / (mind.knows === 'shy' ? shyPace(mind, a, b.tick) : speedOf(a.kind) * (away ? GRAZE.runs.share : 1)),'step', 'animal.step', V.step.runs)
    }
  }
  return out
}

const diff = (a: Vec2, b: Vec2): [number, number] => [a.x - b.x, a.z - b.z]

/** Whoever is in the frame as what he covers of the ground: a box's breadth and length are the widest of him, and his middle is rounder. */
const bodiesOf = (entities: readonly EntityView[]): Lies[] => entities.flatMap((e) => { if (!/^(animal|person)\./.test(e.asset)) return []; const [wide, , long] = assetSpec(e.asset).size; return [{ at: e.at, facing: e.facing, half: [wide * e.scale * 0.5, long * e.scale * 0.42] }] })

/** R50: an animal of a gentle species (the diplodocus). */
const gentle = (a: Actor): boolean => a.kind in SPECIES && SPECIES[a.kind as keyof typeof SPECIES].breach.role.kind === 'gentle'

/** R220: the big one's charge sets its feet down in this share of its walk's time. */
const RUN_FEET = 0.6

/**
 * R50: what walks the night and is heard before it is seen: each footfall of an animal that has its
 * own (FOOTFALLS in src/core/data/look.ts), keyed per step of its walk, out to its reach.
 */
function footfalls(b: BreachState, entities: readonly EntityView[], player: Vec2, seconds: number): OpeningMoment[] {
  const out: OpeningMoment[] = []
  // R215: one of a pair the quiet sent is heard on its feet farther off than it is seen, as it comes and as it goes round
  // (its warning's clip has no footfall of its own). One that has seen you stands still.
  // home/rooms (R235): a sleeper in a pen is heard breathing, so it is known for asleep before it is seen.
  const S = CLEAR_SOUND.sleep
  for (const a of b.actors) {
    if (a.penned !== 'lies' || a.mode === 'dead' || distance(a.at, player) > S.metres) continue
    const t = seconds + a.id * 0.37 * S.everySeconds
    const k = Math.floor(t / S.everySeconds)
    if (t - k * S.everySeconds < WARNING.momentWindow) out.push({ key: `sleep:${a.id}:${k}`, cue: { sound: 'animal.sleep', at: v3(a.at.x, 0, a.at.z), volume: 1, ...(b.player.underground === null ? {} : { over: ROOM.floorDepthMetres }) } })
  }
  const searching = new Set(b.actors.filter((a) => a.sent !== undefined && a.mode === 'search' && b.attention[a.id]?.by !== 'sight').map((a) => `actor:${a.id}`))
  const prowling = new Set(b.prowl === undefined ? [] : b.actors.filter((a) => a.pack !== null && b.prowl!.some((m) => m.pack === a.pack)).map((a) => `actor:${a.id}`))
  for (const e of entities) {
    const steps = (FOOTFALLS as Readonly<Record<string, { everySeconds: number; metres: number; volume: number }>>)[e.asset]
    const sent = searching.has(e.key)
    // R220: the big one coming to a call or about on its errands, and its charge's quicker feet. Going home its feet are the
    // sound's own (gait.ts, `homeward`).
    const big = e.key === 'headline' && b.headline.phase !== 'away' && (e.clip === 'walk' || e.clip === 'run')
    // R232: a prowling pair's feet are prowlHeard's.
    if (prowling.has(e.key)) continue
    if (!steps || (e.clip !== 'walk' && !sent && !big) || !(e.key.startsWith('actor:') || big)) continue
    if (exact.hypot2(e.at.x - player.x, e.at.z - player.z) > (sent ? QUIET_SENDS.stepsHeardMetres : big && b.headline.hunt !== undefined ? BIG_ONE_NIGHT.stepsHeardMetres : steps.metres)) continue
    const every = e.clip === 'run' ? steps.everySeconds * RUN_FEET : steps.everySeconds
    const k = Math.floor(seconds / every)
    if (seconds - k * every < Math.min(WARNING.momentWindow, every)) out.push({ key: `step:${e.key}:${k}`, cue: { sound: 'animal.step', at: e.at, volume: steps.volume } })
  }
  return out
}

/** Its feet on an iron grate ring (`grate.step`), each with the step that is heard of it; one whose feet are too light to be heard on grass is heard there all the same. */
function ironSteps(level: BreachLevel, b: BreachState, entities: readonly EntityView[], seconds: number, steps: readonly OpeningMoment[]): readonly OpeningMoment[] {
  if (level.land?.below === undefined || b.player.underground !== null) return steps
  const rings = steps.filter((m) => m.cue.sound === 'animal.step' && m.cue.at != null && onIron(level, m.cue.at)).map((m): OpeningMoment => ({ key: `iron:${m.key}`, cue: { sound: 'grate.step', at: m.cue.at!, volume: 1 } }))
  const light = entities.flatMap((e): OpeningMoment[] => {
    if (!e.key.startsWith('actor:') || e.asset in FOOTFALLS || (e.clip !== 'walk' && e.clip !== 'run') || !onIron(level, e.at)) return []
    const every = e.clip === 'run' ? 0.24 : 0.42, k = Math.floor(seconds / every)
    return seconds - k * every < WARNING.momentWindow ? [{ key: `iron:step:${e.key}:${k}`, cue: { sound: 'grate.step', at: e.at, volume: 0.8 } }] : []
  })
  return [...steps, ...rings, ...light]
}

/**
 * R54, R55, R59: the eyes of an animal that looks at you, a pair at its head while it faces you
 * within EYES.facingDegrees: pale while a hunter's sight clock runs, red once it warns or comes for
 * you. Feeding with its head down or dead, it shows none. The renderer reads the pair from the
 * animal's own posed head (docs/art/looks/brochure.md, Night life), so the view names only whose.
 */
function eyesOf(e: EntityView, kind: Glint['kind'], player: Vec2, degrees: number = EYES.facingDegrees): Glint[] {
  if (!(e.asset in EYES.assets) || e.clip === 'eat' || e.clip === 'death') return []
  const to = { x: player.x - e.at.x, z: player.z - e.at.z }
  const gap = exact.hypot2(to.x, to.z)
  if (gap > 1e-6 && (exact.sin(e.facing) * to.x + exact.cos(e.facing) * to.z) / gap < exact.cos((degrees * Math.PI) / 180)) return []
  return [{ key: e.key, kind }]
}

/**
 * Look round twenty-six, step 3 (R162 (2), the second fight; pack's 13:19Z: "a follower at 24 m in the dark is a black shape
 * beside a lit sign, with no eyes"): a pair that has turned from you and keeps you in view watches you, so its eyes are on you
 * whatever its sight clock says: pale while it keeps its distance, red once it rises or comes in. It walks abreast of you with
 * its head turned on you (lane/actors), so its eyes show within WATCHING.facingDegrees of its heading, and close past that.
 */
function turnedEyeKind(a: Actor): Glint['kind'] | null {
  // Look round twenty-eight and actors round nineteen, the same mend made twice (R167 (1), lane/pack's 18:32Z): one that
  // has given you up stands with its eyes pale on you ('quit'), then goes with them out ('gone', its attention at rest):
  // neither is coming, so neither is red.
  if (a.turned === undefined || a.turned.phase === 'run' || a.turned.phase === 'gone') return null
  return a.turned.phase === 'keep' || a.turned.phase === 'quit' ? 'look' : 'marked'
}

/** What an actor's attention shows in its eyes: none while it ignores you with its sight clock at rest. */
function eyeKind(att: ActorAttention | undefined): Glint['kind'] | null {
  if (!att) return null
  if (att.state !== 'ignoring') return 'marked'
  return att.noticed > 0 ? 'look' : null
}

/**
 * R55, R59: a warned animal hisses again and again while it shadows you, at its own moment of the
 * breach clock. A pack hisses as one, its warned animals in turn from where each stands, so eight
 * raptors round you are a hiss about every `packHissEverySeconds`, not a wall of them (the sound
 * lane's finding, 2026-12-17). R55: when the companion clock breaks, the nearest of the animals it
 * turned call one after another, from where each stands.
 */
/** A number in [0, 1) from `text`, the same every time (FNV-1a, then murmur's mix so the last character reaches the top bits). */
function unitHash(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193)
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 0x100000000
}

function truceMoments(b: BreachState): OpeningMoment[] {
  const seconds = b.tick / TICK_HZ
  const out: OpeningMoment[] = []
  const groups = new Map<string, number[]>()
  b.actors.forEach((a, id) => {
    if (a.mode === 'dead' || b.attention[id]?.state !== 'warning') return
    const group = a.pack === null ? `actor:${id}` : `pack:${a.pack}`
    groups.set(group, [...(groups.get(group) ?? []), id])
  })
  for (const [group, ids] of groups) {
    const [low, high] = WARNING.beatShare
    const every = (ids.length > 1 ? WARNING.packHissEverySeconds : WARNING.hissEverySeconds) * (low + (high - low) * unitHash(group))
    const offset = ids[0]! * WARNING.hissStagger
    const k = Math.floor((seconds - offset) / every)
    const then = k * every + offset + WARNING.hissJitterSeconds * unitHash(`${group}:${k}`)
    const id = ids[((k % ids.length) + ids.length) % ids.length]!
    if (seconds - then < WARNING.momentWindow) out.push({ key: `hiss:${id}:${k}`, cue: { sound: 'animal.hiss', at: on(b.actors[id]!.at, 0.5), volume: WARNING.hissVolume } })
  }
  const turned = b.actors
    .map((a, id) => ({ a, id, att: b.attention[id] }))
    .filter(({ a, att }) => a.mode !== 'dead' && att?.state === 'hostile' && att.by === 'companion' && COMPANION.hostileSeconds - att.seconds < WARNING.callsAtMost * WARNING.callStagger + WARNING.momentWindow)
    .sort((p, q) => exact.hypot(...diff(p.a.at, b.player.at)) - exact.hypot(...diff(q.a.at, b.player.at)))
    .slice(0, WARNING.callsAtMost)
  const since = (att: ActorAttention) => COMPANION.hostileSeconds - att.seconds
  turned.forEach(({ a, id, att }, i) => {
    const then = i * WARNING.callStagger
    const at = since(att!)
    const start = Math.round((seconds - at) * TICK_HZ)
    if (at >= then && at - then < WARNING.momentWindow) out.push({ key: `call:${id}:${start}`, cue: { sound: i === 0 ? 'animal.roar' : 'animal.call', at: on(a.at, 1), volume: i === 0 ? 0.8 : 0.6 } })
  })
  return out
}

/**
 * R129 (2): the hits of this night. A night lost begins again whole and the hit log runs on for the card, but
 * whoever fell in the night lost is alive again: neither his body nor his scene is this night's (stranger J: two
 * members' bodies from before the restart lay by relay 4, and one who died again stood up on his old body).
 * R436: who had fallen by the thing he woke at is dead, and lies where he fell: of all his falls the last.
 */
const tonight = (b: BreachState): readonly Hit[] => {
  const begun = b.lostNights?.at(-1)
  return begun === undefined ? b.hits : b.hits.filter((h, i) => h.tick > begun || (h.died && h.takenBy !== 'player' && b.dead.includes(h.takenBy) && !b.hits.some((x, k) => k > i && x.died && x.takenBy === h.takenBy)))
}

const lastHit = (b: BreachState): Hit | null => tonight(b).reduce<Hit | null>((last, h) => (h.tick <= b.tick && (!last || h.tick >= last.tick) ? h : last), null)

function hitSecondsAgo(b: BreachState): number | null {
  const hit = lastHit(b)
  if (!hit) return null
  const ago = (b.tick - hit.tick) / TICK_HZ
  return ago <= LOOK.hitShowSeconds ? ago : null
}

/**
 * R123, lane/actors round three: the scene of a life spent for you is the first member's lethal hit
 * whose scene (WITNESS, to the eye's turn back) still runs, and how far into it the night is. A later
 * hit inside it never takes its place: on main a second hit a tick later restarted the eye's turn
 * and a member who lived ended it, so a burst showed each man for one frame (strangers C and D).
 */
function sceneOf(b: BreachState): { readonly hit: Hit; readonly seconds: number } | null {
  // Round twelve, step 3: as long as the longest scene (both down, and WITNESS.outSeconds), the rules' clock too.
  const length = GUARD_SCENE_LONGEST
  let scene: Hit | null = null
  for (const hit of tonight(b)) {
    if (hit.takenBy === 'player' || !hit.died || hit.tick > b.tick) continue
    // One landing inside the scene before it is that scene's: he lies where he fell, unwatched.
    if (scene === null || (hit.tick - scene.tick) / TICK_HZ > length) scene = hit
  }
  if (scene === null) return null
  const seconds = (b.tick - scene.tick) / TICK_HZ
  return seconds <= length ? { hit: scene, seconds } : null
}

/**
 * R139 (look round twenty, wired to gameplay's `tell`): each striker that has told and not yet landed or broken off (the
 * rules keep its tell as `toldAt` from the tell to its hit), where it stands now, and the seconds until its hit may land.
 */
function strikeTellsOf(b: BreachState): NonNullable<HudView['strikeTells']> {
  const left = (toldAt: number): number => Math.max(0, STRIKE_WARNING.tellSeconds - (b.tick - toldAt) / TICK_HZ)
  // A striker on you (its leap ends where you stand, and it is drawn eased out in front of your eye) has no edge.
  const away = (at: Vec2): boolean => exact.hypot2(at.x - b.player.at.x, at.z - b.player.at.z) > STRIKE_MARK.onYouMetres
  const tells = b.actors.filter((a) => a.toldAt !== undefined && a.mode !== 'dead' && away(a.at)).map((a) => ({ at: a.at, inSeconds: left(a.toldAt!) }))
  return b.headline.toldAt === undefined || !away(b.headline.at) ? tells : [...tells, { at: b.headline.at, inSeconds: left(b.headline.toldAt) }]
}

/**
 * art/night-life: the member falling for you now (the scene's, sceneOf) and the animal whose blow it
 * was, the hit's `by` (a save from before it was kept has none).
 */
function interceptOf(b: BreachState): FirstPersonView['intercept'] | null {
  const scene = sceneOf(b)
  if (!scene) return null
  const { hit, seconds } = scene
  const by = hit.cause.kind === 'opening' ? 'opening:raptor' : hit.by === undefined ? null : hit.by === 'headline' ? 'headline' : `actor:${hit.by}`
  return { member: `member:${hit.takenBy}`, by, seconds }
}

/**
 * Actors round twenty (R160, `Hit.seenAt`): FirstPersonView.falls. A man's scene whose body has not stood in your frame
 * since he went down (the rules' `downAt`) is held where its animal meets him (guardMeets); once seen, it plays on from
 * there, so his going down is what you turn to find. One seen as he went down (seenAt is downAt) plays as it came.
 */
function fallsOf(b: BreachState): FirstPersonView['falls'] {
  const out: Record<string, number> = {}
  for (const h of tonight(b)) {
    if (h.takenBy === 'player' || !h.died || h.downAt === undefined || h.fell === undefined || h.scene === undefined) continue
    if (b.tick < h.downAt || h.seenAt === h.downAt) continue
    const scene: GuardScene = { kind: 'pack', fits: true, ...h.scene }
    const seconds = guardMeets(scene) + (h.seenAt === undefined ? 0 : (b.tick - h.seenAt) / TICK_HZ)
    if (seconds < guardSceneSeconds(scene)) out[`member:${h.takenBy}`] = seconds
  }
  return Object.keys(out).length === 0 ? undefined : out
}

const nameOf = (park: ParkState, id: MemberId): string => park.detail.find((d) => d.id === id)?.name ?? `Member ${id}`

function detailRows(act: BreachAct): HudView['detail'] {
  const { breach: b, level, park } = act
  // R116: every living member is with you from the door, a life; nobody waits anywhere to be found. Before
  // the door the rules still keep those not in the dome apart, but they are as alive.
  // R160 (2026-12-19): the row holds the men alive at the night's first frame. The cut's cull is fewer men, never crossed
  // faces: those it took out of your frame are not in it, and the claw's man leaves it uncrossed once it has him unseen.
  // Seen, he is alive in the row until the claw has him (cuts.ts), then crossed.
  const cut = new Set(cutOff(level, b))
  const taken = new Set(cutsOf(level).filter((c) => cutYet(b.opening, c)).map((c) => c.member))
  const room = level.detail.inRoom
  const roomGone = room !== null && level.detail.culled.includes(room) && (taken.has(room) || b.opening === null)
  const unseenYet = (id: MemberId) => id === room && b.grabSeen === undefined && !roomGone
  return park.detail
    .filter((d) => !cut.has(d.id) || unseenYet(d.id))
    .map((d) => ({
      member: d.id,
      name: d.name,
      // Round sixteen (stranger P: the cross came seconds before or after the picture): crossed once both are down.
      state: b.dead.includes(d.id) && seenDown(b, d.id) ? 'dead'
        : d.id === room && roomGone ? 'culled'
        // 05 rule 3 (gameplay twelve): a man the cut cut off waits undrawn at his station; his face waits greyed in the row
        // and lights as he joins (memberJoined, as you come in).
        // In the opening the rules keep those not yet in the dome waiting too, as alive (round ten): not drawn waiting.
        : b.opening === null && !b.withYou.includes(d.id) && b.waiting.some((w) => w.members.includes(d.id)) ? 'waiting'
        : level.detail.injured.includes(d.id) ? 'injured'
        : 'withYou',
    }))
}

/** How long the hold in hand takes in all: its relay's hold, or the headline gate's. */
function holdLength({ breach: b, level }: BreachAct): number {
  const target = b.holding?.target
  return target && 'relay' in target ? holdSecondsOf(level.relays.find((r) => r.id === target.relay) ?? { kind: 'moment' }) : HOLDS.containSeconds
}

export function promptOf(act: BreachAct): Prompt | null {
  const { breach: b, level } = act
  const m = level.cellWorldMetres
  const near = (cell: SiteCell) => {
    const c = centreOf(cell, m)
    return exact.hypot2(c.x - b.player.at.x, c.z - b.player.at.z) <= PLAYER.useRangeMetres
  }
  // Round nineteen, step 5: boarding asks nothing (input is ignored while you climb to the helicopter); R222: nor leaving by the town's gate.
  if (b.boarding !== undefined || b.leaving !== undefined) return null
  if (b.phase === 'atStrongpoint') {
    const options = level.ending.containOffered ? (['contain', 'escape'] as const) : (['escape'] as const)
    const text = level.ending.containOffered ? 'Contain the park, or escape by helicopter' : 'Escape by helicopter'
    // R97: the stakes on the choice's card, as numbers.
    return level.ending.containOffered ? { text, key: 'choose', options, stakes: containStakes(act.park.ipo.valuationM, nightFacts(act)) } : { text, key: 'choose', options }
  }
  if (b.holding) {
    const target = b.holding.target
    const of = holdLength(act)
    const what = 'relay' in b.holding.target ? 'Restoring the relay' : 'Dropping the gate'
    // R115: a relay keeps every second held, so the count is its progress, not this hold's.
    const held = 'relay' in target ? (b.relayProgress[target.relay] ?? 0) : b.holding.seconds
    return { text: `${what}: ${Math.floor(held)} of ${of} s`, key: 'interact', options: [] }
  }
  // R87 (gameplay): the rules' own reach, the box in front of you.
  const relay = relayInReach(level, b)
  if (relay) return { text: 'Hold use to restore the relay', key: 'interact', options: [] }
  if (b.phase === 'contain' && near(level.ending.headlineGate)) return { text: 'Hold use to drop the gate', key: 'interact', options: [] }
  // Edited by gameplay, round twenty (the brief's step 2, "the rack, said without a sentence"): at a rack that holds
  // rounds, what the rifle would take from it (`Prompt.rack`; 0 with the rifle full, and E is then refused). What it
  // has no room for stays in the rack.
  const rack = rackInReach(level, b)
  const holds = rack === null ? 0 : rackAt(level, b, rack)
  if (holds > 0) {
    const takes = Math.min(holds, AMMO.doorRifle.holds - b.rounds)
    return { text: `+${takes}`, key: 'interact', options: [], rack: { holds, takes } }
  }
  // R116: no detail waits at a station's door to be called out ('Wait here', 'Come with me' went with it).
  return null
}

/**
 * R129 (2): the reload of a night lost (nobody left: it begins again at the door, whole), the rules' `nightLost`.
 */
const nightLost = (e: BreachEvent): boolean => e.kind === 'reloaded' && e.nightLost === true
/** R385: in the frame of his death, who took him and where he lies (breach/taken.ts). */
function takenBy(level: BreachLevel, b: BreachState, happened: readonly BreachEvent[]): Pick<FirstPersonView, 'taken'> {
  const e = happened.find((h): h is Extract<BreachEvent, { kind: 'hit' }> => h.kind === 'hit' && h.hit.takenBy === 'player')
  const taken = e === undefined ? (happened.find((h) => h.kind === 'openingTakes')?.taken ?? null) : takenOf(level, b, e)
  return taken === null ? {} : { taken }
}

/** How far the hold under way has gone, 0 to 1: a relay's progress over its hold (R115), or the gate's. */
function holdShare(level: BreachLevel, b: BreachState): number | null {
  if (b.holding === null) return null
  const target = b.holding.target
  if (!('relay' in target)) return Math.min(1, b.holding.seconds / HOLDS.containSeconds)
  const relay = level.relays.find((r) => r.id === target.relay)
  return relay ? Math.min(1, (b.relayProgress[relay.id] ?? 0) / holdSecondsOf(relay)) : null
}

const groundMemo = new WeakMap<BreachLevel, readonly MapGround[]>()

/** The map's ground: the walk and service roads as ways, pens, forest, the river, buildings. */
function mapGround(level: BreachLevel, park: ParkState): readonly MapGround[] {
  const memo = groundMemo.get(level)
  if (memo) return memo
  const layout = pavedLayout(level, park)
  const ground = level.grid.map((kind, i): MapGround => {
    const cell = i as SiteCell
    const paved = layout.kind.get(cell)
    if (paved === 'walk' || paved === 'square') return 'walk'
    if (paved === 'road') return 'road'
    if (kind === 'heldPen' || kind === 'emptyPen' || kind === 'gate') return 'pen'
    if (park.terrain[cell] === 'water') return 'water'
    if (kind === 'forest') return 'forest'
    if (kind === 'blocked') return 'building'
    return 'meadow'
  })
  groundMemo.set(level, ground)
  return ground
}

export function mapOf(act: BreachAct): MapView | null {
  const { breach: b, level, park } = act
  // Actors round twenty (R179 (2)): under the map's night the paper is there before it is yours, on the checkpoint's
  // pinboard, unmarked (no circle, no rings yet), so the screen can draw its face on the wall and in the hands that take it.
  if (level.way !== undefined) return pristineMapOf(act)
  if (b.map === null) return null
  const m = level.cellWorldMetres
  const at = (cell: SiteCell) => ({ x: cellX(cell) + 0.5, y: cellY(cell) + 0.5 })
  // lane/way (08 section 2.4: "The map is of the park in a pristine state"; R179: points of interest off until asked):
  // under the map's night the paper shows the park as built and nothing the night did: no territories, packs, ink,
  // loose pens, wake or refuge; the jobs, the stations and the airstrip come only as `way`'s rings and points.
  // Found by a hand-played night at a6f2f738: the paper showed every job and station from the first raise.
  if (level.way !== undefined) return pristineMapOf(act)
  const markers: MapMarker[] = []
  for (const t of level.territories) for (const c of t.cells) markers.push({ kind: 'territory', ...at(c), label: '' })
  for (const t of level.tunnels) markers.push({ kind: 'tunnel', ...at(t.hatch), label: t.open ? 'Hatch' : 'Hatch (shut)' })
  // Packs are dots without names: the names are what crowded the old map.
  for (const p of level.packs) markers.push({ kind: 'pack', ...at(p.cell), label: '' })
  // R95(a): a relay's mark where its box stands, the thing you walk to (round eight: the dot reaches it at reach).
  const atBox = (r: BreachLevel['relays'][number]) => ({ x: r.box.x / m, y: r.box.z / m })
  const open = doorOpen(level, b.relaysOn)
  level.relays.forEach((r, i) => {
    const done = b.relaysOn[i] ?? false
    // R114 (look's ask of 07:38Z): numbered as the strongpoint's board numbers it; the lead unnumbered.
    const board = boardNumberOf(level, r.id)
    // R159: once the last socket is lit the jobs not done go out on the paper, as their lights in the world (jobLightsOf).
    if (open && board !== null && !done) return
    markers.push({ kind: done ? 'relayOn' : 'relay', ...atBox(r), label: board === null ? '' : String(board), progress: done ? 1 : Math.min(1, (b.relayProgress[i] ?? 0) / holdSecondsOf(r)), ...(board === null ? {} : { board, shape: jobShapeOf(level, r.id) }) })
  })
  // R116: a station hands out nobody, so its mark carries no names.
  for (const s of level.stations) markers.push({ kind: 'station', ...at(s.cell), label: '' })
  markers.push({ kind: 'strongpoint', ...at(level.strongpoint), label: 'Strongpoint' })
  markers.push({ kind: 'player', x: b.player.at.x / m, y: b.player.at.z / m, label: 'You' })
  const pens = park.pens.map((pen) => {
    const animal = level.animals.find((a) => a.pen === pen.id)
    return { x: cellX(pen.corner), y: cellY(pen.corner), side: penSide(pen), loose: animal !== undefined && animal.state !== 'held' }
  })
  const { circle, notes, raisedSeconds } = b.map
  const refuge = calledRefugeOf(act)
  return {
    ground: mapGround(level, park),
    pens,
    markers,
    facing: b.player.yaw,
    raisedSeconds,
    circle: circle && { x: circle.at.x / m, y: circle.at.z / m, radius: circle.radiusMetres / m },
    notes: notes.map((n) => ({ kind: n.kind, ...at(n.at) })),
    route: routeOf(level, park).map((stop) => ({ ...stop, done: stopDone(level, b, stop) })),
    wake: b.save.at === 'door' || b.save.at === level.strongpoint ? null : at(b.save.at),
    supplied: (level.supplied ?? []).map((s) => at(s.cell)),
    leads: leadsOf(act),
    ...(refuge === null ? {} : { refuge: at(refuge) }),
    // Look round seventeen (stranger K: the map's H "read as a helipad"): the shelter is its door with its sockets, as in the corner.
    ...(doorRelaysOf(level).length > 0 ? { shelter: { ...at(level.strongpoint), jobs: jobsOf(act) } } : {}),
  }
}

/** lane/way: the map's night's paper (mapOf): the park as built, its hatches, the bearings' circle and fan, and `way`. */
function pristineMapOf(act: BreachAct): MapView | null {
  const { breach: b, level, park } = act
  const night = mapNightViewOf(act)
  if (night === undefined) return null
  const m = level.cellWorldMetres
  const at = (cell: SiteCell) => ({ x: cellX(cell) + 0.5, y: cellY(cell) + 0.5 })
  const { circle, raisedSeconds } = b.map ?? { circle: null, raisedSeconds: 0 }
  return {
    ground: mapGround(level, park),
    pens: park.pens.map((pen) => ({ x: cellX(pen.corner), y: cellY(pen.corner), side: penSide(pen), loose: false })),
    markers: level.tunnels.map((t) => ({ kind: 'tunnel' as const, ...at(t.hatch), label: 'Hatch' })),
    facing: fanYawOf(act),
    raisedSeconds,
    // Look round thirty, step 3 (r29: "the map raised out of the door carries no pencil circle in the first frames"): the
    // paper still held up from the checkpoint's pickup (the opening's tail, before the rules raise it) carries the bearings'
    // circle about the fan's middle, as the first raise will.
    circle: circle ? { x: circle.at.x / m, y: circle.at.z / m, radius: circle.radiusMetres / m } : b.mapNight !== undefined && mapRaisedFor(b) !== null ? { x: night.fan.x, y: night.fan.y, radius: b.mapNight.bearings.circleMetres / m } : null,
    notes: [],
    route: [],
    wake: null,
    supplied: [],
    leads: [],
    way: night,
  }
}

/** The wall a great gate stands in (breach/townWall.ts), a bay of the moat pens' for each of its lengths, with a white board along both its faces (variant 2). */
const townWallPieces = (level: BreachLevel): EntityView[] => level.geometry.colliders.flatMap((c) => {
  if (!c.id.startsWith('way:wall:') || c.shape.kind !== 'wall') return []
  const { a, b } = c.shape
  return [entity(c.id, 'fence.heavy', v3((a.x + b.x) / 2, 0, (a.z + b.z) / 2), { facing: exact.atan2(-(b.z - a.z), b.x - a.x), length: exact.hypot2(b.x - a.x, b.z - a.z), variant: 2 })]
})

/**
 * Round twelve (R126 (c), "whatever stops a walk is drawn, low and plain, and lit by the torch at arm's length"): the
 * site's edge (geometry.ts's walls site:n, site:s, site:w and site:e) drawn in the night's guest rail
 * (`SITE_EDGE.asset`), one bay a cell along each wall where the cell inside it is land, the rail's inner face
 * `SITE_EDGE.gap` inside the wall's, so the hand meets the rail where the walk stops. Round eleven's blocks
 * check (tools/look/blocks.ts) found 1544, 1524 and 1564 points along it with nothing drawn on the three parks.
 */
function siteEdge(level: BreachLevel, park: ParkState): EntityView[] {
  const m = level.cellWorldMetres
  const [, , deep] = assetSpec(SITE_EDGE.asset).size
  const centre = { x: (SITE.width * m) / 2, z: (SITE.height * m) / 2 }
  const out: EntityView[] = []
  for (const c of level.geometry.colliders) {
    if (!c.id.startsWith('site:') || c.shape.kind !== 'wall') continue
    const { a, b, thickness } = c.shape
    const length = exact.hypot2(b.x - a.x, b.z - a.z)
    const [ux, uz] = [(b.x - a.x) / length, (b.z - a.z) / length]
    // The normal into the site, and how far in the rail's middle stands.
    const toward = Math.sign((centre.x - a.x) * -uz + (centre.z - a.z) * ux) || 1
    const [nx, nz] = [-uz * toward, ux * toward]
    const inset = thickness / 2 + SITE_EDGE.gap - deep / 2
    for (let k = 0; k * m < length - 1e-6; k++) {
      const mid = { x: a.x + ux * (k + 0.5) * m + nx * inset, z: a.z + uz * (k + 0.5) * m + nz * inset }
      const cell = cellAt(Math.floor(mid.x / m + nx * 0.5), Math.floor(mid.z / m + nz * 0.5))
      if (cell === null || park.terrain[cell] === 'water') continue
      const facing = Math.abs(ux) > 0.5 ? 0 : Math.PI / 2, gates = level.road?.ends.filter((e) => distance(e.at, mid) < ROAD_LIES.beyond.noFence + m / 2) ?? []
      if (gates.length === 0) out.push(entity(`${c.id}:${k}`, SITE_EDGE.asset, v3(mid.x, 0, mid.z), { facing, length: m, scale: 1 }))
      // A road goes on past its gates, and no fence stands across it.
      else for (const t of [-1, 0, 1]) {
        const at = { x: mid.x + (ux * t * m) / 3, z: mid.z + (uz * t * m) / 3 }
        if (gates.every((e) => distance(e.at, at) >= ROAD_LIES.beyond.noFence)) out.push(entity(`${c.id}:${k}:${t}`, SITE_EDGE.asset, v3(at.x, 0, at.z), { facing, length: m / 3, scale: 1 }))
      }
    }
  }
  return out
}

/**
 * Round twelve (R126 (a), 12:46Z: "a V over anything is a promise that something happens there"): the place the lead
 * names (MapView.leads), where the rules make something happen. Look round seventeen (05 rule 6; stranger K: "The
 * white edge-arrow points through fences and water: a 45 s loop back to the same rope, a run into the sea"): the lead is
 * the rules' own (gameplay's `leadOf`, src/core/breach/lead.ts): the nearest job not pulled, a rack while the rifle runs
 * low, home once the shelter's door is open, nearest by the walkable way, and `toward` that way's next turn from where
 * you stand. The V stands over a job's lever, a station's middle or the shelter's doorway in its walls.
 */
function leadsOf(act: BreachAct): readonly LeadPlace[] {
  const { breach: b, level } = act
  const rules = leadOf(level, b)
  // Round sixteen: the map at the door is the lead until it is taken; the paper is not in hand then, so none of it is drawn here.
  if (rules === null || rules.kind === 'map') return []
  const eye = b.player.at
  const lead = rules
  // Look round twenty-one (stranger P asks for the V "from twenty metres"; at 20.5 and 22.7 m from compact's jobs it never
  // showed): the rules' straight walk ends at the last open nav cell before a lever, a step or three off the box itself,
  // so it never equalled the place. The place is a straight walk away when that walk ends within the lever's reach.
  const job = lead.kind === 'job' ? level.relays.find((r) => r.id === lead.job) : undefined
  const walked = job ? relayBoxGap(job, lead.toward) <= PLAYER.relayReachMetres : exact.hypot2(lead.toward.x - lead.at.x, lead.toward.z - lead.at.z) < 1e-6
  // Look round twenty-four (gameplay's ask of 10:50Z; S: "the mark was across a barrier", "a post behind a barrier under
  // the mark"): near the place the V stands over it only with nothing solid between.
  const clear = walked || (exact.hypot2(eye.x - lead.at.x, eye.z - lead.at.z) <= WAY.nearMetres && clearLine(levelNav(level), eye, lead.at))
  if (lead.kind === 'job') {
    const here = relayInReach(level, b)?.id === lead.job
    return [{ kind: 'relay', why: 'route', at: lead.at, here, toward: lead.toward, clear, ...(lead.job === undefined ? {} : { relay: lead.job }) }]
  }
  if (lead.kind === 'rack') return [{ kind: 'station', why: 'route', at: lead.at, here: b.player.inside === lead.station, toward: lead.toward, clear }]
  // The doorway: the middle of the shelter's wall toward the step its walls leave open.
  const m = level.cellWorldMetres
  const sp = centreOf(level.strongpoint, m)
  const step = centreOf(level.strongpointStep, m)
  const half = (assetSpec('building.strongpoint').size[0] as number) / 2
  const dir = { x: Math.sign(step.x - sp.x), z: Math.sign(step.z - sp.z) }
  const door = { x: sp.x + dir.x * half, z: sp.z + dir.z * half }
  const here = b.player.inside === level.strongpoint || exact.hypot2(eye.x - door.x, eye.z - door.z) <= PLAYER.useRangeMetres
  return [{ kind: 'goal', why: 'route', at: door, here, toward: clear ? door : lead.toward, clear }]
}

const warmed = new WeakMap<BreachLevel, number>()

/**
 * Look, round thirteen (step 6): the walk to each place the lead can name is a field over the whole nav grid, and the
 * first view with the map in hand made them all at once (a frame of most of a second at the pickup). While the opening
 * plays each view makes a part of the next one not yet made, so the map comes up on fields already there. Round
 * seventeen: the rules' fields (gameplay's way.ts, memoised per level): every job's lever, every rack's station, home.
 * R446: from its first picture, a little at a time. A whole one a picture, from when the door was shut, was ten pictures of
 * 50 to 110 ms just as the look goes round to what is outside, on a night the worker had not laid (one kept, or the test door's).
 */
function warmLeads(act: BreachAct): void {
  if (act.breach.opening === null) return
  const { level } = act, places = leadPlaces(level)
  let done = warmed.get(level) ?? 0, units: number = JOB.warmUnitsPerTick / 2
  while (done < places.length && (units = warmField(level, places[done]!, JOB.leadOffWalkCost, undefined, units)) > 0) done++
  warmed.set(level, done)
}
/** All of them at once, by the worker that lays the night (src/game/app/oneNight.worker.ts), which has the time. */
export const warmAllLeads = (level: BreachLevel): void => leadPlaces(level).forEach((p) => fieldTo(level, p, JOB.leadOffWalkCost))
const leadPlaces = (level: BreachLevel): Vec2[] => [
    ...level.relays.filter((r) => doorRelaysOf(level).includes(r.id)).map((r) => r.box),
    ...level.stations.filter((s) => s.cell !== level.strongpoint).map((s) => cellCentreWorld(s.cell, level.cellWorldMetres)),
    cellCentreWorld(level.strongpoint, level.cellWorldMetres),
]

/**
 * Round eight: a relay of the route that is on, noted on the paper as it happens. Round ten: the station
 * is ticked while it is where you will wake (the map's one tick for a station, `MapView.wake`).
 */
function stopDone(level: BreachLevel, b: BreachState, stop: { readonly kind: 'relay' | 'station' | 'goal'; readonly cell: SiteCell }): boolean {
  if (stop.kind === 'relay') return level.relays.some((r) => r.cell === stop.cell && (b.relaysOn[r.id] ?? false))
  return stop.kind === 'station' && b.save.at === stop.cell
}

type RouteStop = Omit<MapView['route'][number], 'done'> & { readonly cell: SiteCell }
const routeMemo = new WeakMap<BreachLevel, readonly RouteStop[]>()

/** R88 and the careful park's death on the line: the man's route with each leg's bends and the packs it bends round, in site cells. */
function routeOf(level: BreachLevel, park: ParkState): readonly RouteStop[] {
  const memo = routeMemo.get(level)
  if (memo) return memo
  const centre = (cell: SiteCell) => ({ x: cellX(cell) + 0.5, y: cellY(cell) + 0.5 })
  const stops = manRoute(level)
  const route = stops.map((stop, i) => {
    const before = stops[i - 1]
    const way = before ? routeWay(level, park, before.cell, stop.cell) : null
    // A relay's stop is its box (R95 a), off its cell's middle.
    const box = stop.kind === 'relay' ? level.relays.find((r) => r.cell === stop.cell)?.box : undefined
    const place = box ? { x: box.x / level.cellWorldMetres, y: box.z / level.cellWorldMetres } : centre(stop.cell)
    return { kind: stop.kind, cell: stop.cell, ...place, via: way ? way.cells.slice(1, -1).map(centre) : [], shuns: way ? way.shuns.map(centre) : [] }
  })
  routeMemo.set(level, route)
  return route
}

/**
 * The careful park, round six: the man's line was straight and ran over a dilophosaurus pack feeding
 * between the command center and the station's panes. He plans as a careful person walks: along the
 * walk where there is one, across meadow or wood where there is not, never through a pen, a building
 * or water, and bending round where each pack lies when the night starts (`level.packs`) where the
 * way round is not much longer (MAN_ROUTE.detourMax). The cells of the cheapest such way from `from`
 * to `to` (MAN_ROUTE's costs), eight ways from each cell, a
 * diagonal step only between two cells it could also cross; kept to its corners, so the pen draws
 * straight lines that bend where the way bends. From the level alone, the same every time.
 */
export function routeLeg(level: BreachLevel, park: ParkState, from: SiteCell, to: SiteCell): readonly SiteCell[] {
  return routeWay(level, park, from, to).cells
}

/**
 * `routeLeg`'s way and the packs it bends round (round eight: "the line bends round the packs and
 * nothing says why"): each pack the plain way passes within MAN_ROUTE.packReach of that the drawn way
 * keeps farther from, at its cell.
 */
export function routeWay(level: BreachLevel, park: ParkState, from: SiteCell, to: SiteCell): { readonly cells: readonly SiteCell[]; readonly shuns: readonly SiteCell[] } {
  const R = MAN_ROUTE
  const width = SITE.width
  const height = level.grid.length / width
  const step = (c: number): number => {
    if (c === from || c === to) return R.walk
    const kind = level.grid[c]!
    if (kind === 'path' || kind === 'glass') return R.walk
    if (park.terrain[c] === 'water') return Infinity
    if (kind === 'open') return R.open
    if (kind === 'forest') return R.forest
    return Infinity
  }
  // Where the packs lie: their own cell and its ring cost the most, the next ring less. A feeding party
  // of compys is fodder, no danger to walk past (PACKS.compy); a hunting party is.
  const near = new Float64Array(level.grid.length)
  // R89: the truce pack on the way to the first rifle looks and lets you pass: the line goes by it, near enough to see it whole (gameplay, 03:02Z).
  const dangerous = level.packs.filter((p) => p.truce !== true && (p.species !== 'compy' || p.behaviour === 'hunting'))
  for (const p of dangerous) {
    const [px, py] = [cellX(p.cell), cellY(p.cell)]
    for (let dy = -R.packReach; dy <= R.packReach; dy++) {
      for (let dx = -R.packReach; dx <= R.packReach; dx++) {
        const [x, y] = [px + dx, py + dy]
        if (x < 0 || y < 0 || x >= width || y >= height) continue
        const ring = Math.max(Math.abs(dx), Math.abs(dy))
        near[y * width + x] = near[y * width + x]! + (ring <= 1 ? R.packNear : R.packRing)
      }
    }
  }
  /** The cells of the cheapest way, with the packs' cost or without it; null when there is none. */
  const cheapest = (shun: boolean): number[] | null => {
    const cost = new Float64Array(level.grid.length).fill(Infinity)
    const back = new Int32Array(level.grid.length).fill(-1)
    const done = new Uint8Array(level.grid.length)
    cost[from] = 0
    // A grid of a few thousand cells: the cheapest open cell by a plain scan is fast enough, twice per level.
    for (;;) {
      let c = -1
      for (let i = 0; i < cost.length; i++) if (!done[i] && cost[i]! < Infinity && (c < 0 || cost[i]! < cost[c]!)) c = i
      if (c < 0 || c === to) break
      done[c] = 1
      const [x, y] = [c % width, Math.floor(c / width)]
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue
          const [nx, ny] = [x + dx, y + dy]
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
          const n = ny * width + nx
          const own = step(n)
          if (own === Infinity || done[n]) continue
          if (dx !== 0 && dy !== 0 && (step(y * width + nx) === Infinity || step(ny * width + x) === Infinity)) continue
          const next = cost[c]! + (own + (shun ? near[n]! : 0)) * (dx !== 0 && dy !== 0 ? Math.SQRT2 : 1)
          if (next < cost[n]!) {
            cost[n] = next
            back[n] = c
          }
        }
      }
    }
    if (cost[to] === Infinity) return null
    const cells: number[] = []
    for (let c: number = to; c >= 0; c = back[c]!) cells.unshift(c)
    return cells
  }
  const length = (cells: readonly number[]): number => cells.slice(1).reduce((sum, c, i) => sum + exact.hypot2((c % width) - (cells[i]! % width), Math.floor(c / width) - Math.floor(cells[i]! / width)), 0)
  const plain = cheapest(false)
  if (!plain) return { cells: [from, to], shuns: [] }
  const round = cheapest(true)
  // The way round a pack, unless it is more than `detourMax` times as long as the plain way: then he
  // draws the plain way past it, as a careful person who has no other way walks it.
  const cells = round && length(round) <= R.detourMax * length(plain) ? round : plain
  const closest = (way: readonly number[], p: SiteCell) => Math.min(...way.map((c) => chebyshev(c as SiteCell, p)))
  const shuns = cells === plain ? [] : dangerous.filter((p) => closest(plain, p.cell) <= R.packReach && closest(cells, p.cell) > closest(plain, p.cell)).map((p) => p.cell)
  // Its corners: a cell is kept where the way turns.
  const corners = cells.filter((c, i) => {
    const a = cells[i - 1]
    const b = cells[i + 1]
    if (a === undefined || b === undefined) return true
    return (c % width) - (a % width) !== (b % width) - (c % width) || Math.floor(c / width) - Math.floor(a / width) !== Math.floor(b / width) - Math.floor(c / width)
  }) as SiteCell[]
  return { cells: corners, shuns }
}

/**
 * R88: the man's route, as he would plan it from the roster before the night: of the stations with
 * someone on shift, the one reached soonest from the command center's door by way of the relay that
 * powers it (R74), then on to the strongpoint. Each leg's way is `routeLeg`'s. (05 rule 1: R122's lead relay and the
 * first rifle's station it woke are deleted; the rifle is in the hands from the door.)
 */
export function manRoute(level: BreachLevel): readonly { readonly kind: 'relay' | 'station' | 'goal'; readonly cell: SiteCell }[] {
  const apart = (a: SiteCell, b: SiteCell) => exact.hypot2(cellX(a) - cellX(b), cellY(a) - cellY(b))
  const goal = { kind: 'goal' as const, cell: level.strongpoint }
  const legs = level.stations
    .filter((s) => !s.dark && s.waiting.length > 0)
    .map((s) => {
      const relay = s.poweredBy === undefined ? undefined : level.relays.find((r) => r.id === s.poweredBy)
      const stops = relay ? [{ kind: 'relay' as const, cell: relay.cell }, { kind: 'station' as const, cell: s.cell }] : [{ kind: 'station' as const, cell: s.cell }]
      const length = stops.reduce((sum, stop, i) => sum + apart(i === 0 ? level.door : stops[i - 1]!.cell, stop.cell), 0)
      return { stops, length }
    })
    .sort((a, b) => a.length - b.length)
  return [...(legs[0]?.stops ?? []), goal]
}

function captionOf(act: BreachAct, events: readonly BreachEvent[]): string | null {
  const { park } = act
  let caption: string | null = null
  for (const e of events) {
    if (e.kind === 'reloaded') return e.at === 'door' ? 'You died. Back outside the bunker door.' : 'You died. Reloading at the last station.'
    if (e.kind === 'hit' && e.hit.takenBy !== 'player') caption = e.hit.died ? `${nameOf(park, e.hit.takenBy)} died stopping it.` : `${nameOf(park, e.hit.takenBy)} stopped it.`
    else if (e.kind === 'saved') caption ??= 'Saved'
    else if (e.kind === 'refilled') caption ??= `Refilled: ${e.rounds} rounds`
    else if (e.kind === 'relayOn') caption ??= 'Relay restored'
  }
  return caption
}

const breachEvents = (events: readonly GameEvent[]): BreachEvent[] =>
  events.filter((e): e is BreachEvent => BREACH_EVENT_KINDS.has(e.kind))
// Edited by the actors lane, 2026-12-19 (round eleven): every kind of the breach's events, named once per kind, so one added
// to BreachEvent fails the build here instead of being dropped from the frame (the rules' `guardSaves` was, found wiring R140).
const BREACH_EVENT_KIND: Readonly<Record<BreachEvent['kind'], true>> = {
  climbs: true, handSlips: true, trolley: true, dinner: true, chest: true, punched: true, jeep: true, find: true, gateUnder: true, manHeard: true, ofTheirs: true, unasked: true, fed: true, pipeKnocked: true, phoneLifted: true, handled: true, winds: true, gateStill: true, shot: true, dryFire: true, stooped: true, tried: true, nightStirs: true, actorDown: true, packAlerted: true, leap: true, charge: true, windup: true, backedOff: true, flinch: true, grazed: true, hit: true, bottle: true,
  memberJoined: true, clawTear: true, grab: true, raptorDrop: true, doorSlam: true, chomp: true, attention: true, eaten: true, openingTakes: true,
  noise: true, steppedIn: true, scatter: true, memberWaits: true, reloaded: true, animalLooks: true, pairLooks: true,
  saved: true, refilled: true, holdProgress: true, relayOn: true, jobPulled: true, lastSocket: true, doorOpen: true,
  doorBarred: true, stationDead: true, relayAlreadyOn: true, rackEmpty: true, rifleFull: true, armed: true, rollCall: true, headlineCall: true,
  bigOneCalls: true, tell: true, growlsDown: true, hurt: true, mended: true, guardSaves: true, strikeStart: true, strikeEnd: true,
  // Edited by the gameplay lane, 2026-12-20 (round twenty-four): sound's strikeOff; the flare's two (behind FLARE.on).
  strikeOff: true, flareThrown: true, flaresTaken: true,
  footstep: true, ended: true, containFailed: true, blocked: true,
  // lane/pack, 2026-12-19 (actors' yes 13:36Z): the second fight's four.
  packWounded: true, packRuns: true, packFollows: true, packRises: true,
  // Edited by the gameplay lane, 2026-12-19 (round twenty-one, the quiet wait; told look and sound in their asks).
  bigOneLeaves: true,
  // lane/pack, 2026-12-19 (R162 (1); asked of actors in asks/actors.md): the avenging mate's cry and a pair's coming in.
  packCries: true, packComes: true,
  // lane/pack, 2026-12-19 (R167 (1)): a following pair refused at a station's door twice gives you up.
  packGivesUp: true,
  // lane/way, 2026-12-19 (src/contract/way.ts): the map's night's events, sent only under it.
  mapUp: true, mapDown: true, checkpoint: true, rings: true, wrecksFound: true, gateShut: true, gateWarns: true, radio: true, lockdown: true, gateOpens: true, gateUnlocks: true, gatePassed: true, gateCloses: true, gateSlams: true, gateStruck: true, townWindow: true, townLamp: true, townName: true, townOwes: true, way: true, townDoor: true, rifleTaken: true, drawn: true, points: true,
  // lane/room, 2026-12-20 (src/contract/room.ts): the room's events, sent only under it.
  // lane/no-screen, 2026-12-22 (R238): your own hands, and rounds taken from the ground.
  hands: true, roundsTaken: true, binds: true, lamp: true,
  arch: true, wentDown: true, cameUp: true, keeperGate: true, roomEntered: true, wires: true, sensorOut: true,
  // home/rooms: every zone's rooms' own.
  firstTime: true, stirs: true, wakes: true, roomDoor: true, doorPlate: true, watches: true, hallHold: true, hallDone: true, doorBolts: true, lampsSink: true, behind: true, tunnel: true,
  // home/prowl: what a pair does that is seen and heard.
  prowl: true, cable: true, coaster: true, pane: true, fell: true,
  // R334: the opening's.
  deskAsks: true, domeBlow: true, doorBites: true, landed: true, shouldered: true, brink: true, bounds: true,
}
const BREACH_EVENT_KINDS: ReadonlySet<string> = new Set(Object.keys(BREACH_EVENT_KIND))

/**
 * A hunter that bounds over an edge within `metres` is heard each time. Farther off only while the first `seconds` of every `of` run: ten in six minutes, far and all alike, had told one who
 * plays by ear of the first of them and "worn thin" by the last (playtest far-7, 2026-12-26). Past `never` not at all: it was one pair at one wall, three hundred metres off. Undo: `metres` Infinity.
 */
export const FAR_BOUNDS = { metres: 40, seconds: 20, of: 120, never: 130 } as const
const farBound = (e: GameEvent, b: Pick<BreachState, 'tick' | 'player'>): boolean => {
  if (e.kind !== 'bounds') return false
  const off = exact.hypot2(e.at.x - b.player.at.x, e.at.z - b.player.at.z)
  return off > FAR_BOUNDS.never || (off > FAR_BOUNDS.metres && ((b.tick as number) / TICK_HZ) % FAR_BOUNDS.of >= FAR_BOUNDS.seconds)
}

const sounds = (all: readonly GameEvent[], b: BreachState, level: BreachLevel): SoundCue[] => {
  const events = all.filter((e) => !farBound(e, b))
  if (events.length === 0) return []
  const under = zoneBelow(level, b.player)
  const brink = level.land === undefined || b.player.underground !== null ? null : brinkBy(groundOf(level.land), b.player.at, feetOf(level, b.player))
  const near = (actors: readonly Actor[]): Vec2 | null =>
    actors.reduce<Actor | null>((best, a) => (best === null || exact.hypot2(a.at.x - b.player.at.x, a.at.z - b.player.at.z) < exact.hypot2(best.at.x - b.player.at.x, best.at.z - b.player.at.z) ? a : best), null)?.at ?? null
  // Edited by the actors lane, round thirteen (sound's ask, asks/actors.md 08:15Z): the striker's asset, so the ear chooses a
  // man's scene as the eye does (guardSceneOf), a dilophosaurus's included.
  const assetOf = (by: ActorId | 'headline'): string | undefined => (by === 'headline' ? headlineAsset(level) : b.actors[by] && actorAsset(b.actors[by]))
  return soundsFor(events, { actorAt: (id) => b.actors[id]?.at ?? null, packAt: (pack) => near(b.actors.filter((a) => a.pack === pack && a.mode !== 'dead')), armed: b.armed, relayAt: (id) => {
    const r = level.relays.find((x) => x.id === id)
    return r ? r.box : null
  }, ...(doorOpen(level, b.relaysOn) ? {} : { barredStep: level.strongpoint }), assetOf, rounds: b.rounds, headlineAt: b.headline.at, ...(under === undefined ? {} : { below: true as const }), ownWayAt: (at) => { const own = ownWay(level); return own !== null && [own.h.at, own.h.mouth].some((p) => p.x === at.x && p.z === at.z) ? own.way : null }, ...(brink === null ? {} : { brink }) })
}

/**
 * The hands and rifle, in camera space (pivot `eye`): the renderer hangs `eye` assets on the camera. Round sixteen
 * (stranger local-3: "in the red light my own hands on the relay looked like a raptor's claws, and I put four rounds into
 * the box"): through a hold both play the kit's 'hold' at the pull's share, the rifle lowered to the hip in the right
 * hand and the left closed on the handle and down with it. They played the one-shot 'interact' at the hold's seconds,
 * whose reach was over at 1.35 s, so for the rest of a hold an open left hand pawed the air beside a rifle at the ready.
 */
function heldEntities(walked: number, sprinting: boolean, holding: number | null, firing: number | null, gun: 'rifle' | 'pistol' | null, rounds: number, drop = 0): EntityView[] {
  const at = v3(0, 0 - drop, 0)
  const pace = sprinting ? PLAYER.sprint : PLAYER.walk
  const gait = { clip: (sprinting ? 'run' : 'walk') as ClipName, clipTime: walked / pace }
  // The hands play the rifle's clip at the same time, so they kick with the gun.
  const fire = gun !== null && firing !== null ? { clip: 'fire' as ClipName, clipTime: firing } : null
  const pull = holding !== null ? { clip: 'hold' as ClipName, clipTime: holding } : null
  if (gun === 'pistol') {
    // Look round twenty-nine (art/checkpoint, "The checkpoint and the fixed map"): the map's night's pistol in hands variant
    // 4, the two playing one clip: its carry, its shot, and dry its slide held back (variant 1, the open chamber) until
    // refilled. Through a hold the free left hand works the lever and the pistol keeps its carry.
    const pistol = fire ?? (rounds === 0 ? { clip: 'empty' as ClipName, clipTime: 0 } : gait)
    const slide = rounds === 0 ? PISTOL_HELD.slideBack : 0
    // Look round thirty, step 5: lower and further right than the kit's carry (PISTOL_HELD.at), so the eye goes to the dark first.
    // R218: lowered on the long walk by its own restDrop, so it stays in the frame.
    const hung = v3(PISTOL_HELD.at.x, PISTOL_HELD.at.y - Math.min(drop, PISTOL_HELD.restDrop), PISTOL_HELD.at.z)
    return [entity('held:hands', 'fp.hands', hung, { ...(pull ?? pistol), variant: PISTOL_HELD.hands }), entity('held:pistol', 'fp.pistol', hung, { ...pistol, variant: slide })]
  }
  const out = [entity('held:hands', 'fp.hands', at, pull ?? fire ?? gait)]
  if (gun === 'rifle') out.push(entity('held:rifle', 'fp.rifle', at, pull ?? fire ?? gait))
  return out
}

/**
 * Which page of the watch's log lies in a hut: over a whole night's journey (R339) two in each area and one on each road, in the huts he comes to first, and none
 * twice; in the others a bare pad. In a night of more areas than four they lie farther apart, the first at its beginning.
 */
function logAt({ level, journey }: BreachAct, cell: SiteCell): number {
  const m = level.cellWorldMetres, from = level.road?.ends[0]!.at ?? (level.byRoad === true ? level.way!.town.gate.at : level.opening.door)
  const near = (c: SiteCell): number => { const at = cellCentreWorld(c, m); return exact.hypot2(at.x - from.x, at.z - from.z) }
  const k = level.stations.filter((s) => s.dark !== true).map((s) => s.cell).sort((a, b) => near(a) - near(b) || a - b).indexOf(cell), leg = journey?.seen.length ?? 1
  const n = Math.max(4, journey?.areas.length ?? 0), roads = 4, inAreas = STATION_ROOM.logs - roads
  const page = level.road !== undefined ? dealt(roads, n, leg - 1).map((i) => inAreas + 1 + i)[k] : dealt(inAreas, n, leg - 1).map((i) => 1 + i)[k]
  return page ?? STATION_ROOM.logs + 1
}

/** The breach's frame, with the opening scene drawn into it while it plays (src/core/view/opening.ts). */
/**
 * Look, round fourteen (SHOT_READ): where a shot is drawn to go. The rules' round flies level along your yaw to `shot.to`
 * (an animal, a wall, or the rifle's `range`); the drawing ends it on your line of sight at that distance, so it goes
 * where the dot is, or sooner where that line meets the ground. `struck`: the round hit nothing and ended on a wall
 * or the ground, where a spark shows it landed; a round that flies out to its range in the open strikes nothing seen.
 * Look round seventeen (feel's round-sixteen note: the tracer of a hit ended on the eye's line, the blood at 1.4 m):
 * a hit ends on the animal it hit, `body` its drawn height in metres, at the line of sight's height kept within
 * SHOT_READ.bodyShare of it, and the hit's mark is drawn at that end, so the tracer meets the mark on the animal.
 */
export function shotLine(eye: Vec3, pitch: number, shot: { readonly from: Vec2; readonly to: Vec2; readonly hit: unknown }, range: number, body?: number): { end: Vec3; struck: boolean } {
  const dx = shot.to.x - shot.from.x
  const dz = shot.to.z - shot.from.z
  const along = exact.hypot2(dx, dz)
  if (along === 0) return { end: eye, struck: false }
  const slope = exact.tan(pitch)
  if (shot.hit !== null && body !== undefined) {
    const [low, high] = SHOT_READ.bodyShare
    const y = Math.min(body * high, Math.max(body * low, eye.y + slope * along))
    return { end: { x: shot.to.x, y, z: shot.to.z }, struck: false }
  }
  const ground = slope < 0 ? (eye.y - SHOT_READ.groundMetres) / -slope : Infinity
  const reach = Math.min(along, ground)
  const end = { x: eye.x + (dx / along) * reach, y: Math.max(SHOT_READ.groundMetres, eye.y + slope * reach), z: eye.z + (dz / along) * reach }
  const wall = along < range - 1e-6
  return { end, struck: shot.hit === null && (ground < along || wall) }
}

/**
 * Round sixteen (strangers local-3 and local-4 at 35 to 60 frames a second: a miss's tracer "seems to start in the
 * middle of the screen and fly up into the sky", so both thought they aimed high): the tracer is the straight line
 * from the muzzle to where the shot went (shotLine), tilted up or down along it. It was laid level at the end's
 * height, so a shot looking a little up drew a bar metres above the eye from your feet out, and a level one lay
 * along the horizon through the dot. Null when the two points meet.
 */
export function tracerFrom(muzzle: Vec3, end: Vec3): { at: Vec3; facing: number; tilt: number; metres: number } | null {
  const [dx, dy, dz] = [end.x - muzzle.x, end.y - muzzle.y, end.z - muzzle.z]
  const level = exact.hypot2(dx, dz)
  const metres = exact.hypot2(level, dy)
  if (metres === 0) return null
  return { at: v3((muzzle.x + end.x) / 2, (muzzle.y + end.y) / 2, (muzzle.z + end.z) / 2), facing: facingToward({ x: dx, z: dz }), tilt: exact.atan2(dy, level), metres }
}

/** How far the air is open to him over what the mist lets see: past the town's gate, as the tyrannosaurus goes by, and up on the tower by the stables' road (land/stair.ts): over the road, to its lamps and letters. */
function airOf(level: BreachLevel, b: BreachState): number {
  const up = level.road === undefined || b.player.underground !== null || level.land?.stands.some((s) => isStair(s) && distance(s.at, b.player.at) < 5) !== true ? 0 : Math.max(0, Math.min(1, (feetOf(level, b.player) - groundAt(level, b.player.at) - 1.5) / (STAIR_HIGH - 1.5)))
  return Math.max(townAir(level, b), opensFor(level, b), up)
}

export function breachView(act: BreachAct, events: readonly GameEvent[]): FirstPersonView {
  warmLeads(act)
  return frameOf(act, events)
}
/** The view, and no work beside it for views to come. */
export function frameOf(act: BreachAct, events: readonly GameEvent[]): FirstPersonView {
  // lane/no-screen (R237): with your own hands, nothing over the picture; every other night's frame is as it was.
  return throughScope(act, asBorn(act, withoutScreen(act, openingFrame(act, landFrame(act.level, act.breach, parkFrame(act, events), act.park.corners)), events)))
}

/**
 * R79, R116: a station is lit while it has power (the rules' `stationState`, R74's relay on): its rifle
 * on the rack, its post lamp and its locker. Nobody waits in one (R116); one still waiting for its
 * relay's power is shut and dark like an empty one, with its feed on the ground to that relay.
 */
export function stationLit(level: BreachLevel, b: BreachState, cell: SiteCell): boolean {
  return stationState(level, b.relaysOn, cell) === 'staffed'
}

/**
 * R90, art/doors: the strongpoint's variant for the relays the way out needs (`on`, in the order the
 * level names them, at most STRONGPOINT.doorRelaysMax): a lamp each, white once its relay is on.
 */
export function strongpointDoor(on: readonly boolean[]): number {
  const n = Math.min(STRONGPOINT_DOOR.lamps, on.length)
  let mask = 0
  for (let k = 0; k < n; k++) if (on[k]) mask |= 1 << k
  return STRONGPOINT_DOOR.variantPerLamp * n + mask
}

/** One who lies dead with a dressing on him is in the frame from this near, metres. */
const LIES_WITHIN = 45

/**
 * R79, art/left: how a station's shell reads. Lit: its room, no one on watch (R108, R116: nobody of the detail is drawn
 * waiting), and (round sixteen, the kit's night core, "Window") its rack's rounds as brass inside the window,
 * `STATION_ROOM.brass` + n for n up to `STATION_ROOM.brassMost`, the lower eight first; a rack drawn to nothing shows
 * none (R121: "a rack once taken is empty for the rest of the night and looks it"); `STATION_ROOM.aid` more with a dressing in its box (R333). Otherwise shut and dark (round
 * fourteen: no lamp, its door shut), its door swung open (STATION_ROOM.open) only while you are at it (`atDoor`) or inside.
 */
function stationLook(lit: boolean, rounds: number, aid: boolean, atDoor: boolean, log: number): Partial<EntityView> {
  return lit ? { clip: 'staffed', variant: STATION_ROOM.log * log + STATION_ROOM.brass + (aid ? STATION_ROOM.aid : 0) + Math.min(STATION_ROOM.brassMost, Math.max(0, rounds)) } : { clip: 'empty', variant: atDoor ? STATION_ROOM.open : 0 }
}

/**
 * Look round twenty-seven (BOARDING): the eye while you board the helicopter, `(tick - boarding) / HELI_BOARD.seconds` of
 * the way: to the stair's foot, up its flight, then on the deck walking to the helicopter's cabin door. In the shelter's
 * metres turned as the shelter is drawn (+Z out of its door), at the eye's height over what it stands on.
 */
export function boardingEye(level: BreachLevel, b: BreachState): { at: Vec3; yaw: number; pitch: number } {
  const B = BOARDING
  const m = level.cellWorldMetres
  const sp = centreOf(level.strongpoint, m)
  const door = centreOf(level.strongpointStep, m)
  const facing = door.x === sp.x && door.z === sp.z ? 0 : facingToward({ x: door.x - sp.x, z: door.z - sp.z })
  const [c, n] = [exact.cos(facing), exact.sin(facing)]
  // As three turns an object by `facing` about Y; into the shelter (its -Z) is the rules' yaw `facing`.
  const world = (x: number, y: number, z: number): Vec3 => v3(sp.x + x * c + z * n, y, sp.z - x * n + z * c)
  const k = Math.max(0, Math.min(1, ((b.tick - (b.boarding ?? b.tick)) / TICK_HZ) / HELI_BOARD.seconds))
  const ease = (t: number): number => t * t * (3 - 2 * t)
  const [walk, climb] = B.shares
  const eye = PLAYER.eyeHeight
  const foot = world(B.foot[0], B.rise[0] + eye, B.foot[1])
  if (k < walk) {
    const t = ease(k / walk)
    const from = b.player.at
    return { at: v3(from.x + (foot.x - from.x) * t, PLAYER.eyeHeight + (foot.y - PLAYER.eyeHeight) * t, from.z + (foot.z - from.z) * t), yaw: b.player.yaw + exact.atan2(exact.sin(facing - b.player.yaw), exact.cos(facing - b.player.yaw)) * t, pitch: b.player.pitch + (B.pitch - b.player.pitch) * t }
  }
  if (k < climb) {
    const t = (k - walk) / (climb - walk)
    const top = world(B.top[0], B.rise[1] + eye, B.top[1])
    return { at: v3(foot.x + (top.x - foot.x) * t, foot.y + (top.y - foot.y) * t, foot.z + (top.z - foot.z) * t), yaw: facing, pitch: B.pitch }
  }
  const t = ease((k - climb) / (1 - climb))
  const at = (z: number): Vec3 => world(B.deck[0], LOOK.strongpointDeck + eye, z)
  const [from, to] = [at(B.deck[1]), at(HELI_FLIGHT.pad[1] + B.door)]
  return { at: v3(from.x + (to.x - from.x) * t, from.y, from.z + (to.z - from.z) * t), yaw: facing, pitch: 0 }
}

/** Camera at the player's eye, actors with clips, members, relays and lamps, the HUD and roll call. */
const LANDS = HEIGHTS.lands
/** How far down your knees have let you as you land, a share of the most: at once, and slowly up again. */
function landing(b: BreachState): number {
  const l = b.player.landed
  const t = l === undefined ? Infinity : (b.tick - l.at) / TICK_HZ
  if (l === undefined || t >= LANDS.up) return 0
  const deep = Math.min(1, (LANDS.least + LANDS.perMetre * l.metres) / LANDS.most)
  const back = Math.max(0, (t - LANDS.down) / (LANDS.up - LANDS.down))
  return deep * (t < LANDS.down ? t / LANDS.down : 1 - back * back * (3 - 2 * back))
}

const PEERS = HEIGHTS.lip.peers
/** 599: how far he leans out over the edge his foot has found, 0 to 1, slow at either end. */
const peering = (b: BreachState): number => { const t = b.player.peers ?? 0; return t * t * (3 - 2 * t) }

/** The visitor center's round hall and its return arch keep the rain off (a player, 7097 to 7108: "it rains inside under the roof"): `building.visitor-center`'s own measures, metres from its middle. */
const CENTER_ROOF = { hall: { z: -0.3, radius: 5.5 }, arch: { z: -11.7, deep: 1.2, wide: 9.9 } } as const
function underTheCenter(level: BreachLevel, park: BreachAct['park'], p: Vec2): boolean {
  if (level.road !== undefined || park.visitorCenter === null || park.laid?.houses.some((h) => h.what === 'halt') === true) return false
  const c = cellsCentre(buildingCells('visitorCenter', park.visitorCenter), level.cellWorldMetres), x = p.x - c.x, z = p.z - c.z, { hall, arch } = CENTER_ROOF
  return exact.hypot2(x, z - hall.z) <= hall.radius || (Math.abs(z - arch.z) <= arch.deep && Math.abs(x) <= arch.wide)
}

/** One of the night's animals as the frame has it, before the land and its birth are asked. */
const entityOf = (level: BreachLevel, b: BreachState, a: Actor, seconds: number): EntityView => {
  const e = actorEntity(level, a, seconds, b.attention[a.id], b.player, b.armed, b.companion.seconds, getsOn(b, a), mindOf(b, a))
  // One that lies dead lies where there is room for it, on the ground's own slope there (animals/lieDown.ts).
  if (a.mode === 'dead' && a.rests !== undefined) {
    const { at, feet, rises } = a.rests, facing = facingOfYaw(a.rests.facing), [s, c] = [exact.sin(facing), exact.cos(facing)]
    return { ...e, at: v3(at.x, feet, at.z), facing, tilt: exact.atan2(rises.x * s + rises.z * c, 1), roll: exact.atan2(rises.x * c - rises.z * s, 1) }
  }
  return a.lies === undefined && a.grazed === undefined ? e : { ...e, ...(a.lies === undefined ? {} : { lies: facingOfYaw(a.lies) }), ...(a.grazed === undefined || a.mode === 'dead' ? {} : { hurt: a.grazed.where }) }
}

/** R371: where nobody comes to a hall's horns nothing alive is heard, but what is upon him. */
const stillness = (level: BreachLevel, b: BreachState, cues: SoundCue[]): SoundCue[] =>
  b.rooms === undefined || !nobodyHeard(level, b) ? cues : cues.filter((c) => !/^(animal|pack|big)\./.test(c.sound) || c.at === null || (b.player.underground === null && distance(c.at, b.player.at) < SILENCE.nobody.nearMetres))

/** Its eyes, where they are on you. */
function glintsOf(b: BreachState, a: Actor, e: EntityView): Glint[] {
  if (a.mode === 'dead') return []
  const watching = turnedEyeKind(a)
  // Look round twenty-eight (RUN_EYES): the first of a run, its eyes stay on the screen whichever way its head turns.
  const running = a.turned?.phase === 'run' && ((b.tick as number) - (a.turned.since as number)) / TICK_HZ < RUN_EYES.holdSeconds
  const kind = watching ?? eyeKind(b.attention[a.id]) ?? (running ? 'look' : null)
  return kind === null ? [] : eyesOf(e, kind, b.player.at, running ? 180 : watching ? WATCHING.facingDegrees : EYES.facingDegrees)
}

/** One animal as the picture has it this tick, for the round that is fired at it (nightBody.ts roundMeets); `a` may stand where it stood a moment ago. */
export function drawnActor(level: BreachLevel, b: BreachState, a: Actor): Seen {
  const e = entityOf(level, b, a, b.tick / TICK_HZ)
  const [now, was] = [b.actors[a.id], b.shotTrail?.[0]?.[a.id]]
  return { e, looks: glintsOf(b, a, e).length > 0, does: doesOf(b, a), speed: now === undefined || was === undefined ? 0 : distance(now.at, was.at) * TICK_HZ, seconds: b.tick / TICK_HZ }
}

/** The big one where it is drawn: striking, stunned, coming to a horn, about on the map's night, going home and there; null where it is not. */
function bigEntity(level: BreachLevel, b: BreachState, seconds: number): EntityView | null {
  const hl = b.headline
  // R123: a member it took stops its strike and the rules send it away, standing where it struck; for his
  // scene it is drawn there over him, so what took him is seen.
  const struck = sceneOf(b)
  const over = hl.phase === 'away' && struck?.hit.by === 'headline' && struck.hit.fell !== undefined ? struck.hit.fell.at : null
  // Edited by the actors lane, 2026-12-19 (round eleven; Addendum 15): stunned by a man's shot, it lies where it met him
  // through its stun and rise (the man's scene poses it there, src/game/fp/save.ts), not only for his scene's seconds.
  const down = hl.stunned === true && over === null
  // Round twelve, step 3: risen from its stun it walks home hurt (the rules' 'away', damaged), and is drawn doing it, not
  // gone the frame it rises; home, it stands there hurt. Edited by the actors lane, round fourteen, step 3: whole too, out
  // of its pen it is drawn resting and going home (turned by three hits, after a call, after a man), not gone the tick
  // it turns. Round fifteen (round fourteen's frames: walked home whole, it vanished at its pen's middle): home, whole or
  // hurt, it stands there; it is never gone. Round eighteen: turned by three hits (HeadlineState.turnedAt), it limps home.
  const atHome = level.bigOne !== undefined && distance(hl.at, penCentre(level, level.bigOne.pen)) <= REACH.largeMetres
  const limping = hl.phase === 'away' && !down && over === null && level.bigOne !== undefined
  // Home, or held where it stands by the rules' rest (`until`), it stands there rather than walking in place.
  const home = limping && (atHome || (bigByNet(level) && bigHasGone(hl)) || (hl.until !== undefined && b.tick < hl.until))
  // R220: and coming to a horn (05 rule 8), about on the map's night, or searching where it was called, it is drawn too: it
  // was heard and not there until it charged.
  const called = hl.phase === 'called' && level.bigOne !== undefined
  const walks = called && bigOneWalks(hl, b.tick)
  if (hl.phase !== 'striking' && hl.phase !== 'contain' && b.phase !== 'bunker' && over === null && !down && !limping && !called) return null
  const asset = headlineAsset(level)
  // Edited by the actors lane, round thirteen: lying stunned, on the rules' clock (stunPose).
  const stun = down ? stunPose(((hl.until ?? b.tick) - b.tick) / TICK_HZ) : null
  // R220: rearing at you before it runs.
  // R435: at her dinner, her head down in it; and one that has been fed stands and looks before she rears.
  const dines = isAtIt(b), looks = hl.phase === 'striking' && hl.hunt?.rears !== undefined && b.tick < hl.hunt.rears - BIG_ONE_NIGHT.rears.seconds * TICK_HZ
  const rears = !looks && hl.phase === 'striking' && hl.hunt?.rears !== undefined && b.tick < hl.hunt.rears
  const reared = rears ? seconds - (hl.hunt!.rears! / TICK_HZ - BIG_ONE_NIGHT.rears.seconds) : null
  const clip = b.phase === 'bunker' ? clipOf(asset, 'roar', 'attack') : stun ? (clipOf(asset, stun.clip) ?? clipOf(asset, 'stunned', 'idle')) : dines ? clipOf(asset, 'eat', 'idle') : looks ? clipOf(asset, 'listen', 'idle') : rears ? clipOf(asset, 'roar', 'warn', 'idle') : hl.phase === 'striking' ? clipOf(asset, 'run') : over !== null ? clipOf(asset, 'attack', 'eat') : home || (called && !walks) ? clipOf(asset, 'idle') : hl.damaged === true || hl.turnedAt !== undefined ? clipOf(asset, 'limp', 'hurtWalk', 'walk') : clipOf(asset, 'walk')
  const facing = over !== null ? facingToward({ x: over.x - hl.at.x, z: over.z - hl.at.z }) : facingOfYaw(hl.facing)
  return entity('headline', asset, on(hl.at), { facing, clip, clipTime: over !== null ? struck!.seconds : stun && clip === stun.clip ? stun.clipTime : (reared ?? seconds), scale: level.headline.alpha && asset === SPECIES[level.headline.species].asset ? LOOK.alphaScale : 1 })
}

/** The big one as the picture has it; null where it is not drawn. */
export function drawnBigOne(level: BreachLevel, b: BreachState): Seen | null {
  const [seconds, h] = [b.tick / TICK_HZ, b.headline]
  const e = bigEntity(level, b, seconds)
  return e === null ? null : { e: { ...e, at: { ...e.at, y: feetOf(level, h) } }, looks: h.phase === 'striking', speed: 0, seconds }
}

function parkFrame(act: BreachAct, events: readonly GameEvent[]): FirstPersonView {
  const { breach: b, level, park } = act
  const m = level.cellWorldMetres
  const seconds = b.tick / TICK_HZ
  const happened = breachEvents(events)
  // lane/room: below ground under the zone's room the eye stands on its floor.
  // On the ground or the floor you stand on, as low as you hold yourself (src/core/ground/sight.ts).
  const look = forward(b.player.yaw), peers = peering(b)
  const eye = jeepEye(level, b, rideEye(level, b, dinnerEye(b, carriedEye(b, v3(b.player.at.x + look.x * PEERS.out * peers, eyeHeightOf(b.player) + (b.player.underground === null ? feetOf(level, b.player) : 0) + eyeDrop(level, b) - LANDS.most * landing(b) - SHOULDER.down * reeling(b) - FELT.treads.dips * trembles(b) - PEERS.down * peers, b.player.at.z + look.z * PEERS.out * peers)))))
  const ahead = (metres: number, y: number): Vec3 => v3(eye.x + look.x * metres, y, eye.z + look.z * metres)
  const entities: EntityView[] = []

  const glints: Glint[] = []
  // R430: those that look in at him through the glass of his car.
  const heads = glassHeads(level, b, eye)
  for (const a of b.actors) {
    // R431: it is not on this ground.
    if (a.gone !== undefined) continue
    const own = entityOf(level, b, a, seconds), over = heads.get(own.key), e = over === undefined ? own : { ...own, over }
    entities.push(e)
    const eyes = glintsOf(b, a, e)
    // R438: the lamps of his train come back out of the eyes of whatever stands or runs before it.
    glints.push(...(eyes.length === 0 && inTheTrainsLamps(b, a) ? eyesOf(e, 'look', b.player.at, 115) : eyes))
  }

  // 2026-12-23: the small ones that run across where nothing hunts near you (stirs.ts).
  smallOnes(level, b).forEach((s, i) => entities.push(entity(`stir:small:${i}`, 'animal.compy', s.at, { facing: s.facing, clip: 'run', clipTime: s.seconds + i * 0.13 })))

  const hl = b.headline
  const big = bigEntity(level, b, seconds)
  if (big !== null) {
    entities.push(big)
    // Striking, it hunts you: its eyes are on you.
    if (hl.phase === 'striking') glints.push(...eyesOf(big, 'marked', b.player.at))
    else if (bigWatches(b)) glints.push(...eyesOf(big, 'marked', b.player.at, 100))
  }

  // R108: nobody of the detail is drawn following you (the rules' party is empty, rule 139).
  const hit = lastHit(b)
  const ago = hitSecondsAgo(b)
  // R108 (the coordinator's reading): a member who died taking a hit for you lies where he fell
  // (`Hit.fell`, frozen when written) for the rest of the night, the only time you see who was with you,
  // and then the place you pass again. The fall plays in the hit's window and stays at its last pose.
  for (const h of tonight(b)) {
    if (h.takenBy === 'player' || !h.fell || h.tick > b.tick || entities.some((e) => e.key === `member:${h.takenBy}`)) continue
    // `Hit.feet` is how high YOU stood. On ground with heights a body is set on it after (landView.ts), so here only what a floor or a bridge's planks lie over it: with your own height added to
    // the ground's he ran, fought and lay dead five metres up in the air, on every rise (playtest far-7, 2026-12-26: "Spoils the best moment").
    const over = h.feet === undefined ? 0 : level.land === undefined ? h.feet : floorAt(worldOf(level), h.fell.at, h.feet) - groundAt(level, h.fell.at)
    entities.push(entity(`member:${h.takenBy}`, 'person.detail', on(h.fell.at, over), {
      facing: facingOfYaw(h.fell.yaw),
      clip: 'death',
      clipTime: (b.tick - h.tick) / TICK_HZ,
      variant: h.takenBy,
    }))
  }
  // r84: one who takes a hit and lives appears in front of you and stops it, for the hit's window.
  // Lane/actors round six (stranger J: "a standing figure with a flat red square for a head beside relay 2's box"):
  // one who lives it steps in toward what struck him and faces it, firing (R123: he killed it), where the rules
  // stood him (`Hit.fell`, where they write it) or toward the striker; on the screen he stays put once drawn and
  // is not taken away while in view (fp/figures.ts createFigures). Before, he hung `memberAhead` in front of the eye,
  // facing you, wherever you turned, and was gone at the end of the window while you looked at him.
  if (hit && ago !== null && hit.takenBy !== 'player' && !entities.some((e) => e.key === `member:${hit.takenBy}`)) {
    const large = hit.cause.kind === 'headline' || hit.cause.kind === 'fence' || hit.cause.kind === 'stun'
    const struck = hit.by === 'headline' ? hl.at : hit.by === undefined ? null : (b.actors[hit.by]?.at ?? null)
    const gap = struck === null ? 0 : exact.hypot2(struck.x - b.player.at.x, struck.z - b.player.at.z)
    const toward = (metres: number): Vec3 =>
      struck === null || gap < 1e-6 ? ahead(metres, 0) : v3(b.player.at.x + ((struck.x - b.player.at.x) * metres) / gap, 0, b.player.at.z + ((struck.z - b.player.at.z) * metres) / gap)
    const stood = hit.died ? ahead(COMPANION.stepInMetres, 0) : hit.fell ? on(hit.fell.at) : toward(Math.min(LOOK.memberAhead, gap / 2))
    entities.push(entity(`member:${hit.takenBy}`, 'person.detail', stood, {
      facing: !hit.died && struck !== null && exact.hypot2(struck.x - stood.x, struck.z - stood.z) > 1e-6 ? facingToward({ x: struck.x - stood.x, z: struck.z - stood.z }) : facingOfYaw(b.player.yaw + Math.PI),
      clip: hit.died ? 'death' : large ? 'tackle' : 'fire',
      clipTime: ago,
      variant: hit.takenBy,
    }))
  }

  const rigs = relayRigs(level, park)
  const errands = doorRelaysOf(level)
  level.relays.forEach((r, i) => {
    if (r.zone !== undefined) return
    const lit = b.relaysOn[i] ?? false
    const at = on(r.box)
    const facing = rigs[i]?.facing ?? 0
    // R114: the beacon carries the relay's board number as its variant (0: the lead, on no board).
    const variant = boardNumberOf(level, r.id) ?? 0
    // Round sixteen (the kit's night core, docs/art/looks/brochure.md "Lever"): the box is the lever, its red lenses lit
    // from the left one for each pack in a job's earshot, the horn's call read before you pull; the lead shows none.
    // Round seventeen: the rules' count (leverLenses), and a pulled lever keeps the lenses its horn called.
    const packs = !errands.includes(r.id) ? 0 : leverLenses(b, r)
    entities.push(entity(`relay:${r.id}`, 'relay.box', at, { clip: lit ? 'on' : 'dead', facing, variant: LEVER.variant + packs }))
    // Look round thirty, step 3 (r29's compact-wrecks-30: "a cyan lightning ring on a lamp post near the airfield"): the job's
    // badge on its mast is a lead; under the map's night a job is found by its ring on the paper (08 section 2.4). Round
    // thirty-one (R191 (1), R182 (5)): the mast and its lamp stay, without the badge (BEACON_PLAIN), the job's own light.
    entities.push(entity(`beacon:${r.id}`, 'marker.relay', at, { clip: lit ? 'on' : 'dead', tint: lit ? 'highlight' : 'none', facing, variant: level.way === undefined ? variant : BEACON_PLAIN }))
  })
  // An electric pen fence is dead until a relay of its pen is on (the scenery holds the other fences).
  for (const pen of park.pens) {
    if (FENCES[pen.tier].asset !== 'fence.electric' || penHold(level, pen) === 'loose') continue
    const live = level.relays.some((r, i) => r.pen === pen.id && (b.relaysOn[i] ?? false))
    entities.push(...glassGaps(level, keeperGaps(level, penEntities(pen, gateInside(park, pen), 'held', m, live ? 'on' : 'dead').filter((e) => e.asset === 'fence.electric'))))
  }
  // R39, art/doors: a command center you did not sit in stands shut and dark, its front toward its
  // door (a refuge that saves); its doors slide open while you are at them or inside, so the dark room
  // you walked into is a room round you (a stranger's park: inside one, the eye saw the open night
  // through its walls and walked into them).
  for (const c of level.closedCenters ?? []) {
    const cells = buildingCells('bunker', c.corner)
    const centre = cellsCentre(cells, m)
    const door = centreOf(c.step, m)
    const doorCell = centreOf(c.door, m)
    const gap = { x: (doorCell.x + door.x) / 2, z: (doorCell.z + door.z) / 2 }
    const inside = b.player.inside !== null && cells.includes(b.player.inside)
    const atDoor = exact.hypot2(b.player.at.x - gap.x, b.player.at.z - gap.z) <= SPARE_CENTER.openMetres
    entities.push(entity(`building:closed:${c.corner}`, 'building.bunker', on(centre), { clip: inside || atDoor ? 'open' : 'closed', facing: exact.atan2(door.x - centre.x, door.z - centre.z) }))
  }
  // R90 (gameplay): the door opens when the relays the way out needs are on; a lamp for each of them,
  // red to white, and its bar, facing its doorway.
  const allOn = level.relays.length > 0 && doorOpen(level, b.relaysOn)
  const sp = centreOf(level.strongpoint, m)
  // Its door is where the rules, the map and the airfield have it. It was read off the walls about it, of which the one night's ground keeps none, so there it was
  // always drawn to the south, and its bar stood on another side than the one that answers a hand (playtest new-1, 361 to 368; locked.ts).
  const spDoor = centreOf(level.strongpointStep, m)
  if (!comesByRoad(level) && level.noShelter !== true) entities.push(entity('building:strongpoint', 'building.strongpoint', on(sp), {
    clip: allOn ? 'open' : 'closed',
    // Round sixteen: the kit's sockets on the door (shelterVariant); its lamps only where a job's shape is not the kit's.
    // Look round twenty-nine (08 section 2.1): under the map's night the door counts nothing (its sockets are the corner sign's count): a plain door.
    variant: level.way !== undefined ? SHELTER_PLAIN : shelterVariant(jobsOf(act)) ?? strongpointDoor(doorRelaysOf(level).map((id) => b.relaysOn[id] ?? false)),
    facing: spDoor.x === sp.x && spDoor.z === sp.z ? 0 : facingToward({ x: spDoor.x - sp.x, z: spDoor.z - sp.z }),
  }))
  // On the strongpoint's flight deck, not inside its walls: at night it waits on the lit pad once every
  // relay is on (art/ingame; by day the pad is empty), and takes off in the escape.
  // Look round twenty-nine (08 section 2.1, R175 (3): "No helicopter comes"): under the map's night none stands or flies in.
  if (level.way === undefined && (b.ending?.kind === 'escape' || allOn)) {
    entities.push(entity('helicopter', 'vehicle.helicopter', on(centreOf(level.strongpoint, m), LOOK.strongpointDeck), b.ending?.kind === 'escape' ? { clip: 'takeoff', clipTime: 0 } : { clip: 'idle', clipTime: seconds }))
  }
  // Look round twenty-nine, step 4 (art/checkpoint's placement): the map's night's own places where the level puts them.
  // The booth at the tunnel's door (its staffed lamp is the asset's own fixture), the two wrecks on the airstrip's
  // apron (variant 0 rolled, 1 nose down), and the town's gate across the road, its static pose shut until it is open.
  const way = wayViewOf(act)
  const { road } = level
  const beacons: LampView[] = []
  const warned = (key: string, gate: { readonly at: Vec2; readonly yaw: number }, turns: number | null): void => { const l = gateLamps(key, { town: { cell: 0 as never, at: gate.at, gate } }, turns); entities.push(...l.entities); beacons.push(...l.lamps) }
  if (way !== undefined && road !== undefined && !road.ends.some((e) => e.to === 'town')) {
    entities.push(...shutLeaves(road, way))
    road.ends.forEach((e, i) => { if (e.to !== null) warned(`road:gate:${i}`, e, way.shutting?.to === e.to ? (way.warns ?? null) : null) })
  }
  else if (way !== undefined) {
    if (!comesByRoad(level)) entities.push(entity('way:checkpoint', 'station.checkpoint', on(way.checkpoint.at), { facing: facingOfYaw(way.checkpoint.facing) }))
    way.wrecks.forEach((w, i) => entities.push(entity(`way:wreck:${i}`, 'vehicle.helicopter-wreck', on(w.at), { facing: facingOfYaw(w.facing), variant: i % 2 })))
    // Look round thirty-two (R194, ruling A): the names the paper prints stand at the places, lit: the airfield's on its
    // board on two posts (prop.sign.place), the town's on its gate's lintel; the name goes to the art as the variant.
    const named = (place: 'airfield' | 'town') => way.signs.find((s) => s.place === place)
    const town = named('town')
    // R355: he is out, and behind him nothing burns: the names over it are the park's.
    const outOfIt = level.road?.town !== undefined && b.leaving !== undefined
    // Over an area's own gate stand its tall letters (roadView.ts nameOverGate): the lintel under them does not say it again (`beside`; playtest far-7, 2026-12-26: "looks doubled").
    // R222: at a large one's blow the lamps under its lintel go out for an instant with its closed pose.
    entities.push(entity('way:gate', 'gate.containment', on(way.gate.at), { facing: facingOfYaw(way.gate.facing), clip: (way.gate.open >= 1 || (TOWN_GATE.comes.on && b.hands !== undefined && way.gate.open > 0)) && way.leaving?.dark !== true && way.shutting?.open !== 0 ? 'open' : 'closed', ...(town && !outOfIt ? { variant: placeVariant(town.name, { beside: level.onward === true }) } : {}) }))
    // R222 (GATE_LEAVE): out through it, its two leaves slide shut behind you and give at the blow: each its own entity, for the art's
    // two poses stand still. The gate keeps its open pose, whose lamps under the lintel light them.
    // R335: and as they part before you.
    // R339: and an area's on the journey, as they come together behind him.
    const parted = way.leaving?.open ?? way.shutting?.open ?? (TOWN_GATE.comes.on && b.hands !== undefined && way.gate.open > 0 ? way.gate.open : null)
    if (parted !== null && level.way !== undefined) entities.push(...leavesOf('way:gate', level.way.town.gate, parted, way.leaving?.give ?? 0))
    if (level.way !== undefined) warned('way:gate', level.way.town.gate, way.warns ?? null)
    const airfield = named('airfield')
    if (airfield) entities.push(entity('way:sign:airfield', 'prop.sign.place', on(airfield.at), { facing: facingOfYaw(airfield.facing), variant: placeVariant(airfield.name, { beside: airfield.beside === true }) }))
    // Map night round three (R202, ruling I): each sensor's name on the airfield's board and letters, rising from its box
    // over the job's mast, dark until the lockdown's moment lights it (WayView.signs[].lit).
    for (const s of way.signs) {
      if (s.place !== 'sensor') continue
      entities.push(entity(`way:sign:sensor:${s.job}`, 'prop.sign.place', on(s.at), { facing: facingOfYaw(s.facing), variant: placeVariant(s.name, { dark: !s.lit, overBox: true, beside: s.beside === true }) }))
    }
    // Look round thirty: the radio a press of E answers (R178) is drawn where the rules hear it, out from the shelter's step,
    // so its key has a thing to stand on (keycaps.ts).
    // Look round thirty-one, step 5: on a crate (WAY_RADIO.crate), so it reads as a set on a box and not a gun held up.
    const crate = assetSpec('prop.crate').size[1] * WAY_RADIO.crate
    if (!comesByRoad(level)) entities.push(entity('way:radio:crate', 'prop.crate', on(way.radio), { scale: WAY_RADIO.crate }), entity('way:radio', 'prop.radio', on(way.radio, crate), { scale: WAY_RADIO.scale }))
  }

  const { guardSave: save } = guardSaveOf(act, happened)
  happened.forEach((e, i) => {
    const key = `fx:${b.tick}:${i}`
    if (e.kind === 'shot') {
      // The muzzle as the fire pose holds it, turned with the eye's pitch (round fourteen: it stood level ahead, so a
      // shot looking down at a compy flashed above the rifle).
      const cos = exact.cos(b.player.pitch)
      const sin = exact.sin(b.player.pitch)
      const out = LOOK.muzzleAhead * cos + LOOK.muzzleBelow * sin
      const at = v3(eye.x + look.x * out - look.z * LOOK.muzzleRight, eye.y + LOOK.muzzleAhead * sin - LOOK.muzzleBelow * cos, eye.z + look.z * out + look.x * LOOK.muzzleRight)
      // Look round twenty-nine (art/checkpoint): the pistol's flash and eye spill are its own fire clip's; no fx.muzzle with it.
      if (way?.gun !== 'pistol') entities.push(entity(`${key}:muzzle`, 'fx.muzzle', at, { facing: facingOfYaw(b.player.yaw), clip: 'fire', scale: SHOT_READ.flashScale }))
      const struck = e.hit === null ? undefined : b.actors[e.hit]
      const line = shotLine(eye, b.player.pitch, e, AMMO.rangeCells * level.cellWorldMetres, struck && assetSpec(actorAsset(struck)).size[1])
      const tracer = tracerFrom(at, line.end)
      if (tracer) entities.push(entity(`${key}:tracer`, 'fx.tracer', tracer.at, { facing: tracer.facing, tilt: tracer.tilt, clip: 'fire', scale: tracer.metres / assetSpec('fx.tracer').size[2] }))
      // On the one night what it goes into shows it, where it goes (FirstPersonView.flights).
      if (line.struck && e.ends === undefined) entities.push(entity(`${key}:spark`, 'fx.spark', line.end, { clip: 'on', scale: SHOT_READ.sparkScale }))
      if (e.hit !== null) entities.push(entity(`${key}:blood`, 'fx.blood', struck ? line.end : on(e.to, LOOK.shotHeight), { clip: 'attack' }))
    } else if (e.kind === 'hit' && !(save !== undefined && save.member === `member:${e.hit.takenBy}`)) {
      // Look round twenty (05 rule 3): a man's scene shows his hit itself, from the side; nothing lands before your eye.
      entities.push(entity(`${key}:blood`, 'fx.blood', ahead(LOOK.memberAhead, LOOK.shotHeight), { clip: 'attack' }))
    } else if (e.kind === 'relayOn' || e.kind === 'jobPulled') {
      const id = e.kind === 'relayOn' ? e.relay : e.job
      const r = level.relays.find((x) => x.id === id)
      if (r) entities.push(entity(`${key}:spark`, 'fx.spark', on(r.box, assetSpec('relay.box').size[1]), { clip: 'on' }))
    } else if (e.kind === 'charge') {
      const a = b.actors.find((x) => x.id === e.actor)
      if (a) entities.push(entity(`${key}:dust`, 'fx.dust', on(a.at, assetSpec('fx.dust').size[1] / 2), { clip: 'charge' }))
    }
  })

  const cooldownSeconds = b.player.cooldown / TICK_HZ
  const firing = b.player.cooldown > 0 ? AMMO.fireSeconds - cooldownSeconds : null
  const raised = b.map !== null && b.map.raisedSeconds > 0 ? b.map.raisedSeconds : null
  // R123: while a life is spent for you nothing in your hands stands between you and him: the map hangs as when knocked.
  const scene = sceneOf(b)
  if (raised !== null && scene === null) {
    // R42, R56: the map up in both hands; the rifle is put away while it is.
    // Look round twenty-nine (08 section 2.2): under the map's night the paper fills the lower two thirds and the top third
    // shows the world (MAP_FACE.way): the art's night sheet, its grips its own; today's night holds it where it was.
    if (level.way === undefined) entities.push(entity('held:hands', 'fp.hands', v3(0, 0, 0), { clip: 'interact', clipTime: LOOK.mapHandsTime }), entity('held:map', 'fp.map', v3(0, MAP_FACE.lift, 0), { clip: 'idle', clipTime: raised }))
    else {
      entities.push(entity('held:map', 'fp.map', v3(0, MAP_FACE.way.lift, MAP_FACE.way.toward), { clip: 'idle', clipTime: raised, variant: MAP_FACE.way.variant }))
      // Look round thirty, step 3 (the packet's `lower`): raised with the pistol in hand, the pistol and its hand go down out of
      // the frame beside the rising paper, and are gone once lowered.
      if (b.armed && way?.gun === 'pistol' && raised < PISTOL_HELD.lowerGone) {
        const lower = { clip: 'lower' as ClipName, clipTime: Math.min(PISTOL_HELD.lowerSeconds, Math.max(0, raised - PISTOL_HELD.lowerFrom)) }
        const hung = v3(PISTOL_HELD.at.x, PISTOL_HELD.at.y, PISTOL_HELD.at.z)
        entities.push(entity('held:hands', 'fp.hands', hung, { ...lower, variant: PISTOL_HELD.hands }), entity('held:pistol', 'fp.pistol', hung, { ...lower, variant: b.rounds === 0 ? PISTOL_HELD.slideBack : 0 }))
      }
    }
  } else if (level.way !== undefined && (b.map?.knocked === true || raised !== null)) {
    // Under the map's night the night sheet hangs at the bottom of the frame, in its own grips: knocked down (R183 (1): by a
    // hurt; a warning no longer knocks it) or, look round thirty-one, step 2 (mapfix's .audit/hand2/004-tap2-down.jpg),
    // held up through a man's scene (R123), where it fell to today's branch below and hung today's sheet in the hands.
    entities.push(entity('held:map', 'fp.map', v3(0, MAP_FACE.way.lift - MAP_FACE.way.knockedDrop, MAP_FACE.way.toward), { clip: 'idle', clipTime: MAP_FACE.upClipSeconds, variant: MAP_FACE.way.variant }))
  } else if (b.map?.knocked === true || raised !== null) {
    // R81: a warning near you knocked it down; it hangs at the bottom of the frame, in your hands, until you let go of the key.
    const down = v3(0, MAP_FACE.lift - MAP_FACE.knockedDrop, 0)
    entities.push(entity('held:hands', 'fp.hands', v3(0, -MAP_FACE.knockedDrop, 0), { clip: 'interact', clipTime: LOOK.mapHandsTime }), entity('held:map', 'fp.map', down, { clip: 'idle', clipTime: MAP_FACE.upClipSeconds }))
  } else if (level.way !== undefined && paperGoingDown(b) !== null && b.armed && way?.gun === 'pistol') {
    // R206 (ruling M): control back from the checkpoint's scene, the paper it put in the hands goes down (its rise played
    // back) and the pistol comes up (its `lower` played back), the raise's own pair the other way round.
    const down = paperGoingDown(b)!
    const hung = v3(PISTOL_HELD.at.x, PISTOL_HELD.at.y, PISTOL_HELD.at.z)
    const lower = { clip: 'lower' as ClipName, clipTime: Math.max(0, PISTOL_HELD.lowerSeconds - down) }
    entities.push(
      entity('held:map:down', 'fp.map', v3(0, MAP_FACE.way.lift, MAP_FACE.way.toward), { clip: 'idle', clipTime: Math.max(0, CHECKPOINT_EYE.mapIdleFrom - down), variant: MAP_FACE.way.variant }),
      entity('held:hands', 'fp.hands', hung, { ...lower, variant: PISTOL_HELD.hands }),
      entity('held:pistol', 'fp.pistol', hung, { ...lower, variant: b.rounds === 0 ? PISTOL_HELD.slideBack : 0 }),
    )
  } else {
    // Round eight: lowered on the long walk, so the frame is the park; up the moment something is near or you act.
    const near = (a: Actor) => a.mode !== 'dead' && !gentle(a) && exact.hypot2(a.at.x - b.player.at.x, a.at.z - b.player.at.z) <= HANDS.nearMetres
    const ready = firing !== null || b.holding !== null || bigOneNear(b) || b.attention.some((a) => a.state !== 'ignoring') || b.actors.some(near)
    // The owner, 2026-12-19 (Addendum 14, "the guard who saves you": the scene plays with your hands in the frame; art/guard
    // 952d9935: "Keep the player's normal ready carry ... bypass the defended HANDS.drop"): a man taking a hit for you no
    // longer lowers your hands; they stay as they are, at the ready with the animal near, and yours to use.
    const held = heldEntities(b.player.walkedMetres, b.player.stance === 'sprint', b.holding === null ? null : (holdShare(level, b) ?? 0), firing, b.armed ? (way?.gun ?? 'rifle') : null, b.rounds, ready ? 0 : HANDS.drop)
    entities.push(...held)
  }

  // R79: a lit station (its panes, its post and its ammunition locker outside) while it has power, else
  // shut (shutters, a bench, a dim bar over the door). Look round twenty-three (stranger Q, finding 8: "rack.empty
  // sounded twice and showed nothing"): the locker stands open, lit and its rounds showing, while its rack holds
  // any, and shut with its red stop-lamp once emptied, so an emptied rack reads as one from the walk (it stood
  // open only within reach, shut alike full or empty from further off), and it faces the way the station does (it
  // faced the station's own side wall, half a metre off, so its front was never seen).
  level.lie?.forEach((d, i) => { if (d.aid === true && exact.hypot2(d.at.x - b.player.at.x, d.at.z - b.player.at.z) < LIES_WITHIN) entities.push(entity(`lie:${i}`, 'person.keeper', on(d.at), { facing: d.facing, clip: 'death', clipTime: 60, variant: packHolds(level, b, i) ? 1 : 0 })) })
  const mends: Vec3[] = []
  // Look round twenty-seven (stranger W: "six green first-aid crosses popped up hanging in the air all over the field"; three
  // or four over the watchers' heads in look's own frames): one cross, the nearest lit station's, and none while an animal
  // minds you (the rules' mindedNow, the quiet that mends you counts from its end): it is for after the fight.
  const quiet = hurtOf(level, b).hurt !== undefined && !mindedNow(b)
  const nearestLit = quiet ? level.stations.filter((st) => stationLit(level, b, st.cell)).map((st) => st.cell).sort((x, y) => {
    const [a, c] = [centreOf(x, m), centreOf(y, m)]
    return exact.hypot2(a.x - b.player.at.x, a.z - b.player.at.z) - exact.hypot2(c.x - b.player.at.x, c.z - b.player.at.z)
  })[0] : undefined
  for (const st of level.stations) {
    const c = centreOf(st.cell, m)
    const lit = stationLit(level, b, st.cell)
    const [w, tall, l] = assetSpec('station.security').size
    // The doorway: the front's left bay (station.security faces +z; its door hangs at x -2.64 to -1.16).
    const door = onHut(c, st.turn, -w / 4, l / 2)
    // Look round twenty-four (MEND_SIGN): hurt, a lit station's first-aid sign over its doorway.
    if (st.cell === nearestLit) mends.push(v3(door.x, tall + MEND_SIGN.above, door.z))
    const atDoor = b.player.inside === st.cell || exact.hypot2(door.x - b.player.at.x, door.z - b.player.at.z) <= STATION_ROOM.openMetres
    entities.push(entity(`station:${st.cell}`, 'station.security', on(c), { facing: hutFacing(st.turn), ...stationLook(lit, rackAt(level, b, st.cell), aidAt(level, b, st.cell), atDoor, logAt(act, st.cell)) }))
    if (!lit) continue
    // Edited by gameplay, round nineteen (RACK): the locker where the rules have it, where use takes its rounds.
    const locker = rackPoint(level, st.cell)
    // Round twenty: `variant`, the rounds it holds, for the locker to show that many (asks/look.md).
    const holds = rackAt(level, b, st.cell)
    entities.push(entity(`station:${st.cell}:ammo`, 'station.ammo', v3(locker.x, 0, locker.z), { facing: hutFacing(st.turn), clip: holds > 0 ? 'open' : 'closed', variant: holds }))
  }

  // lane/way (R182 (5)): under the map's night the walk lamps the cut leaves burning all night (WayLevel.lamps) burn from the start.
  const allNight = new Set((level.way?.lamps ?? []).map((c) => `lamp:${c}`))
  const lamps: LampView[] = walkLamps(level, park)
    // R333: a hut with nothing left in it is a dark house, its lamp too.
    .filter((l) => l.station === undefined || (stationLit(level, b, l.station) && stationHolds(level, b, l.station)))
    .map((l) => ({ key: l.key, at: l.at, colour: l.colour, on: l.relay === null || (b.relaysOn[l.relay] ?? false) || allNight.has(l.key), lead: l.lead }))
  // lane/way (08 section 2.1): under the map's night no lamp burns brighter to lead the way; every lamp as built.
  if (level.way === undefined) litWayLamps(level, b, lamps)
  const bare = new Set(walkLamps(level, park).filter((l) => l.bare === true).map((l) => l.key))
  for (const lamp of lamps) entities.push(entity(lamp.key, 'prop.lamp', v3(lamp.at.x, 0, lamp.at.z), { clip: lamp.on ? 'on' : 'dead', ...(bare.has(lamp.key) ? { variant: WALK_LAMP.bare } : {}) }))
  // lane/room: the zone's hatches, keeper's gates and lever, and below ground the room's own lamps (no lamp post: they hang in its ceiling).
  entities.push(...roomEntities(level, b, act.journey), ...(b.player.underground === null ? archBars(level, b) : []))
  lamps.push(...roomLamps(level, b), ...tunnelLamps(level, b), ...beacons)
  // R435: the trap her dinner comes up by.
  if (!belowRoom(level, b)) entities.push(...dinnerAbove(level, b))
  // R294: his gondolas; below ground nothing of them shows.
  if (b.cables !== undefined && b.player.underground === null) {
    entities.push(...cableEntities(level, b), ...liftEntities(level, b, level.own?.coasters?.length ?? 0), ...deckGateEntity(level, b))
    entities.splice(0, entities.length, ...underSeen(level, b, entities))
    lamps.push(...cableLamps(level, b))
  } else if (b.cables !== undefined && belowRoom(level, b)) {
    // R402: but the shaft over the high land's hall, and the cabin that comes down it.
    entities.push(...liftBelow(level, b, level.own?.coasters?.length ?? 0))
    lamps.push(...liftLamp(level, b))
  }
  // R340: the road's jeeps.
  if (b.jeeps !== undefined) {
    entities.push(...jeepEntities(level, b))
    lamps.push(...jeepLamps(level, b))
  }
  if (level.skyline !== undefined) lamps.push(...skylineLamps(level, yourEye(level, b.player)))
  // R381: and whoever of his comes to a shut gate of his.
  if (level.road?.shut !== undefined) entities.push(...dearEntities(level, b))
  // R434: what the open land has.
  if (level.road?.field !== undefined) entities.push(...fieldEntities(level, b))
  // R389: and whoever of his has its pen here.
  if (level.loved !== undefined && b.player.underground === null) entities.push(...homeEntities(level, b))
  level.stiles?.forEach((s, i) => { if (b.player.underground === null && exact.hypot2(s.at.x - b.player.at.x, s.at.z - b.player.at.z) < 70) entities.push(entity(`stile:${i}`, 'prop.stile', v3(s.at.x, s.y - stileHigh(s.within, s.without), s.at.z), { facing: s.facing, variant: 100 * s.within + s.without })) })
  // And what he can do here for an animal, unasked.
  if (level.unasked !== undefined && (level.unasked.zone !== undefined) === belowRoom(level, b)) entities.push(...unaskedEntities(level, b))
  if (b.player.underground !== null) entities.push(...pipeEntities(level, b))
  if (level.own !== undefined && b.player.underground === null) lamps.push(...builtLamps(level))
  if (level.finds !== undefined && b.player.underground === null) {
    entities.push(...findEntities(level, b))
    lamps.push(...findLamps(level, b))
    // R432: and what he had set there by day.
    if (level.road?.things !== undefined) { entities.push(...hisByRoad(level)); lamps.push(...hisLampsByRoad(level)) }
  }
  // R418: what there is to see from under a lid.
  if (level.tide !== undefined && !belowRoom(level, b)) entities.push(...tideEntities(level, b))
  if (b.coasters !== undefined && b.player.underground === null) {
    if (seatOf(b) !== null) entities.splice(0, entities.length, ...lookedFor(level, b, bitesSeen(level, b, springsSeen(level, b, entities))))
    entities.push(...coasterEntities(level, b))
    const foot = footLamp(level, b)
    lamps.push(...coasterLamps(level, b), ...(foot === null ? [] : [foot]))
  }
  // The houses' lamps hang in them, no post of their own; below ground none of them shows.
  if (level.houses !== undefined && !belowRoom(level, b)) {
    lamps.push(...houseLamps(level, b.tick), ...hoistLamp(level))
    entities.push(...houseOutlines(level, b), ...houseMovers(level, b))
  }
  // R222 (GATE_LEAVE.lamps): the town's own lamps, coming on ahead of you as you come out through its gate, no banner of the park's on them.
  // R335: and on down the road as the gate parts, so that what stands open is a way to somewhere.
  const lit = b.leaving !== undefined ? townLampsLit(b.leaving, leavingFor(b, b.leaving)) : TOWN_GATE.comes.on && b.hands !== undefined && b.mapNight?.gateOpens !== undefined ? Math.floor(((b.tick - b.mapNight.gateOpens) / TICK_HZ - 1) / 0.8) : 0
  // R355: where the town itself lies beyond, its own (townView.ts).
  if (level.road?.town !== undefined) {
    const town = townFrame(level, b)
    entities.push(...town.entities)
    lamps.push(...town.lamps)
  } else if (level.way !== undefined && (lit > 0 || b.leaving !== undefined)) {
    for (const [i, [across, out]] of GATE_LEAVE.lamps.along.entries()) {
      const p = fromGateFrame(level.way, across, out)
      const key = `way:town:lamp:${i}`
      // Its post stands whether or not it burns: with the light gone the whole lamp was gone (new-2, 2884 to 2895).
      entities.push(entity(key, 'prop.lamp', v3(p.x, 0, p.z), { clip: i < lit ? 'on' : 'dead', variant: WALK_LAMP.bare }))
      if (i < lit) lamps.push({ key, at: v3(p.x, assetSpec('prop.lamp').size[1], p.z), colour: LOOK.lampColour, on: true })
    }
  }
  // Round ten (gameplay's 09:10Z, R114): the jobs are the errands the way out needs (`errands`); the silent lead is none of them.
  const intercept = interceptOf(b)
  const falls = fallsOf(b)
  const hud: HudView = {
    // R53: no rifle and no count of rounds until the first station gives it.
    rounds: b.armed ? b.rounds : 0,
    // Look round seventeen (gameplay twelve's 21:00Z (6)): what the rifle holds is the rules' (12 with 05's rifle at the door, decision 8).
    // lane/way (08 section 3.3): under the map's night, what the gun in your hands holds (the pistol's, until a rack's rifle).
    roundsMax: b.armed ? gunHolds(b) : 0,
    // R207: the slung gun's rounds beside them.
    ...(b.armed && b.mapNight?.holstered !== undefined ? { holstered: { ...b.mapNight.holstered, max: gunHolds({ ...(b.hands === undefined ? {} : { hands: b.hands }), mapNight: { ...b.mapNight, gun: b.mapNight.holstered.gun } }) } } : {}),
    detail: detailRows(act),
    prompt: promptOf(act),
    // A hold's share as a bar under the crosshair: the gate's, and (look's ask of 2026-12-18 07:48Z, both
    // strangers let go thinking it broken) a relay's, its progress kept across holds (R115).
    hold: holdShare(level, b) ?? roomHoldShare(level, b),
    headlineNear: bigOneNear(b),
    // Look round twenty (05 rule 3): during a man's scene nothing of your own hit shows, its warning included.
    strikeTells: intercept === null ? strikeTellsOf(b) : [],
    // Look round twenty-nine (08 section 2.2): under the map's night the gun is lowered with the map up, and no sight stands over the paper.
    crosshair: b.armed && b.phase !== 'ended' && b.leaving === undefined && !(level.way !== undefined && raised !== null),
    map: mapOf(act),
    caption: captionOf(act, happened),
    reloads: b.reloads,
    // Round fifteen (05 section 2): the shelter's door and its sockets.
    ...(errands.length > 0 && level.way === undefined ? { jobs: jobsOf(act) } : {}),
  }

  // Round sixteen (R132 (2), actors' 20:53Z: "the only shake a player ever feels is a member's: it says 'I was hit'"): the
  // camera shakes for a hit you take, never for one a man takes for you.
  const hurt = hurtOf(level, b)
  const roofed = inTunnel(level, b) || underRoof(level, b) || underTheCenter(level, act.park, b.player.at)
  // R438: in the front seat of his coaster his eye goes with the car, its nose and half its lean.
  const seat = seatCamera(level, b, eye)
  const breathing = townBreath(level, b), rides = seat !== null ? { ...ridesSeat(level, b)!, seat: seat.seat } : (ridesIn(b) ?? ridesOn(level, b))
  return {
    ...(rides === undefined ? {} : { rides }),
    ...(b.boarding === undefined ? {} : { boarding: { seconds: (b.tick - b.boarding) / TICK_HZ, of: HELI_BOARD.seconds } }),
    camera: { at: eye, yaw: b.player.yaw, ...((roll) => (roll === 0 ? {} : { roll }))(headTips(b).roll), pitch: b.player.pitch + headTips(b).pitch - LANDS.pitch * landing(b) - SHOULDER.pitch * reeling(b) - Math.min(PEERS.pitch, Math.max(0, b.player.pitch + PEERS.pitch * 2)) * peers + (b.cables === undefined ? 0 : liftJolt(level, b)), fovDegrees: LOOK.fovDegrees, walked: b.player.walkedMetres, hitSecondsAgo: lastHit(b)?.takenBy === 'player' ? hitSecondsAgo(b) : null, ...(b.boarding === undefined ? {} : boardingEye(level, b)), ...(seat === null ? {} : { at: seat.at, yaw: seat.yaw, pitch: seat.pitch, roll: seat.roll }) },
    // Round nineteen (05 rule 3, art/stun): hurt, the hands and the rifle wear the kit's blood (HURT_HELD.variant).
    // Look round twenty-nine: the pistol's hands hurt are their own variant on from the pistol's (art/checkpoint: 4, hurt 6).
    entities: hurt.hurt ? entities.map((e) => (e.key === 'held:hands' || e.key === 'held:rifle' ? { ...e, variant: (e.variant === PISTOL_HELD.hands ? PISTOL_HELD.hands : 0) + HURT_HELD.variant } : e)) : entities,
    lamps: b.coasters === undefined && b.cables === undefined ? lamps : lampsFromHigh(level, b, lamps),
    ...((goes) => (goes.length ? { goes } : {}))(goesOn(level, b)),
    lighting: 'breachNight',
    rain: !belowRoom(level, b) && !roofed && underGate(level, b) === null,
    ...(!belowRoom(level, b) && (roofed || underGate(level, b) !== null) ? { roofed: true as const } : {}),
    ...(inTunnel(level, b) ? { covered: true as const } : {}),
    ...((grates) => (grates.length === 0 ? {} : { grates }))(gratesNear(level, b, bodiesOf(entities), act.visit !== 'calm')),
    hud,
    sounds: stillness(level, b, b.coasters === undefined ? sounds(events, b, level) : heardFromHigh(level, b, sounds(events, b, level))),
    moments: [...truceMoments(b), ...liftMoments(level, b, seconds), ...dinnerMoments(level, b, seconds), ...seatMoments(level, b), ...dearMoments(level, b), ...fieldMoments(level, b, seconds),...homeMoments(level, b), ...unaskedMoments(level, b), ...pipeMoments(level, b), ...callMoments(level, b), ...ironSteps(level, b, entities, seconds, [...footfalls(b, entities, b.player.at, seconds), ...prowlHeard(level, b, seconds)]), ...roomMoments(level, b, seconds), ...jeepMoments(level, b, seconds), ...findMoments(level, b, seconds), ...(level.houses === undefined || belowRoom(level, b) ? [] : houseMoments(level, b)), ...ownMoments(level, b, seconds), ...coasterMoments(level, b, seconds), ...townMoments(level, b), ...feltMoments(level, b), ...tideMoments(level, b), ...passingMoments(level, b)],
    ...((b.cables === undefined && b.coasters === undefined) || b.player.underground !== null ? (airOf(level, b) > 0 ? { over: airOf(level, b) } : {}) : { over: seatSees(b, Math.max(liftSees(level, b) ?? seesOver(level, b), airOf(level, b))) }),
    ...((sky) => (sky > 0 ? { sky } : {}))(Math.max(b.cables === undefined ? 0 : skyLit(level, b), b.coasters === undefined ? 0 : seatSky(b))),
    ...((moon) => (moon === null || belowRoom(level, b) ? {} : { moon }))(moonNow(b)),
    ...(level.road?.town === undefined ? {} : { town: townViewOf(level, b)! }),
    ...(b.glass === undefined ? {} : { glass: b.glass }),
    glints: b.cables === undefined ? glints : underEyes(level, b, glints),
    opening: null,
    ...(happened.some(nightLost) ? { again: true as const } : {}),
    ...takenBy(level, b, happened),
    holds: level.relays.flatMap((r, i) => {
      const share = Math.min(1, (b.relayProgress[i] ?? 0) / holdSecondsOf(r))
      return b.relaysOn[i] || share <= 0 ? [] : [{ key: `relay:${r.id}`, at: on(r.box, assetSpec('relay.box').size[1] + RELAY_LOOK.pipsAbove), share }]
    }),
    keycaps: keycapsOf(act),
    ...(foldedMapOf(act) ? { foldedMap: true as const } : {}),
    ...(errands.length > 0 && level.way === undefined ? { jobLights: jobLightsOf(act), litAhead: litAheadOf(level, eye, lamps, jobLightsOf(act)) } : {}),
    ...(mends.length > 0 ? { mends } : {}),
    ...(intercept === null ? {} : { intercept }),
    ...(falls === undefined ? {} : { falls }),
    ...(save === undefined ? {} : { guardSave: save }),
    ...struckOf(happened),
    ...thrownOf(level, b, happened),
    ...coatsOf(act),
    ...prowlsOf(b),
    ...turnedOf(b),
    // lane/way (src/contract/way.ts, WayView): the map's night's things and moments; absent on today's night.
    ...wayFrameOf(act),
    ...roomFrameOf(act),
    ...hurt,
    ...refusedOf(act, happened),
    ...(breathing === undefined ? {} : { breathing }),
  }
}

/**
 * Look round nineteen (05 rule 3, Addendum 15: two states and no bar, his side's reading): how long you have been hurt.
 * Staged: the rules' `BreachState.hurt` ({ at: Tick, by }) is lane/gameplay 424d5efe's, not yet on main, so it is read
 * by that shape until it lands. Gone when the rules mend you (their `mended` event): in a lit station at once, or after
 * their quiet stretch.
 */
function hurtOf(level: BreachLevel, b: BreachState): Pick<FirstPersonView, 'hurt'> {
  const hurt = (b as BreachState & { readonly hurt?: { readonly at: number } }).hurt
  // R181 (3): the rules' tick of the save's first hurt (lane/gameplay 133b5e0f, BreachState.hurtTold), told while that hurt lasts.
  const told = (b as BreachState & { readonly hurtTold?: number }).hurtTold
  if (hurt === undefined) return {}
  const seconds = Math.max(0, (b.tick - hurt.at) / TICK_HZ)
  const near = b.hands !== undefined && heartUp(level, b) ? { near: true as const } : {}
  return { hurt: told === hurt.at ? { seconds, toldSeconds: seconds, ...near } : { seconds, ...near } }
}

/**
 * R95(d): a use press the rules refused in these events: at the barred strongpoint door (R90), the
 * door's relays still dead, for the map to pulse their places the next time it is raised.
 */
/**
 * Edited by the actors lane, 2026-12-19 (round eleven; 05 rule 3, R140): the man's scene begins with the rules' `guardSaves`,
 * which chooses Astra's sequence (src/core/guardScene.ts) by its side and ground, against the animal that struck.
 */
function guardSaveOf(act: BreachAct, happened: readonly BreachEvent[]): Pick<FirstPersonView, 'guardSave'> {
  const save = happened.find((e) => e.kind === 'guardSaves')
  if (save === undefined) return {}
  const striker = typeof save.by === 'string' ? undefined : act.breach.actors[save.by]
  const asset = save.by === 'headline' ? headlineAsset(act.level) : striker && actorAsset(striker)
  const scene = asset === undefined ? null : guardSceneOf(save, asset)
  // Round fifteen: and where the striker stood (gameplay's `striker`), for a scene whose animal was not drawn the frame before.
  const stood = save.striker === undefined ? {} : { striker: on(save.striker.at) }
  return scene === null ? {} : { guardSave: { member: `member:${save.member}`, by: save.by === 'headline' ? 'headline' : `actor:${save.by}`, scene, ...stood } }
}

/**
 * Edited by the actors lane, round fifteen, step 6 (R150; core's LevelAnimal.coat): the coat each animal was painted by day,
 * by entity key: every actor of a painted pen (held, loose or gone out of it) and the big one, from its level animal.
 */
/**
 * Lane/actors round sixteen (the second fight, lane/pack's Actor.turned): each living pack hunter whose pair has turned, by its
 * entity key, for the screen to draw it hurt and leaving, watching, crying over its mate or rising (src/game/fp/actors.ts).
 */
function turnedOf(b: BreachState): Pick<FirstPersonView, 'turned'> {
  const turned: Record<string, TurnedView> = {}
  for (const a of b.actors) {
    const t = a.turned
    if (t === undefined || a.mode === 'dead') continue
    // lane/pack's round two names the dead mate (Turned.avenges, its ActorId); read so until that is on main.
    const mate = 'avenges' in t && typeof t.avenges === 'number' ? t.avenges : undefined
    turned[`actor:${a.id}`] = { phase: t.phase, seconds: ((b.tick as number) - (t.since as number)) / TICK_HZ, hurt: a.damaged === true, ...(mate === undefined ? {} : { mourns: `actor:${mate}` }) }
  }
  return Object.keys(turned).length === 0 ? {} : { turned }
}

function coatsOf(act: BreachAct): Pick<FirstPersonView, 'coats'> {
  const { level, breach: b } = act
  const coats: Record<string, string> = {}
  const coatOf = (pen: PenId | null): string | undefined => (pen === null ? undefined : level.animals.find((a) => a.pen === pen)?.coat)
  // Those of a pen whose animal was bred, and their packs (kinOf); what follows is for the painted ones nobody bred.
  const kin = kinOf(act)
  // A loose pack hunter's pen became packs (r78): the first of them out of a painted pen is the animal painted.
  const worn = new Set<PenId>()
  for (const a of b.actors) {
    // R427: where they are told apart each has its own, and whoever has none is as they come.
    const his = whoIs(level, a)
    if (his !== undefined) { if (his?.coat !== undefined) coats[`actor:${a.id}`] = his.coat; continue }
    const of = kin.get(a.id)
    if (of) {
      // The rest of a bred one's pack are of its blood (bornOf): its colour is down their backs.
      const his = coatOf(of.pen), its = of.itself ? his : coatText({ body: null, back: coatParts(his).body })
      if (its !== undefined) coats[`actor:${a.id}`] = its
      continue
    }
    const pack = packOf(a), cause = pack === null ? undefined : level.packs.find((p) => p.id === pack)?.cause
    const pen = a.pen ?? (cause?.kind === 'fence' && !worn.has(cause.pen) ? cause.pen : null)
    const coat = coatOf(pen)
    if (coat === undefined) continue
    coats[`actor:${a.id}`] = coat
    if (a.pen === null && pen !== null) worn.add(pen)
  }
  const big = level.bigOne === undefined ? level.animals.find((a) => a.state === 'headline')?.coat : coatOf(level.bigOne.pen)
  // R221: and so it does in the opening, the same animal (the owner, 2026-12-19: "that painted dinosaur should show up a lot").
  if (big !== undefined) coats.headline = coats['opening:large'] = big
  Object.assign(coats, dearCoats(level, b), fieldCoats(level), homeCoats(level, b))
  // R433: the young one of the player's own yard, in the hatchery's hall (hallView.ts has its key).
  if (level.yard?.coat !== undefined) level.rooms?.forEach((r, z) => { if (hallKind(r) === 'hatchery') coats[`zone${z}:room:young`] = level.yard!.coat! })
  return Object.keys(coats).length === 0 ? {} : { coats }
}

/**
 * Every animal out of a pen whose animal was bred (R307), and whether it is that animal or one of the pack it leads. A pack
 * is led by its pen's own, and each pack strewn over the park is of one of the pens of its kind (alongside.ts pensOfPacks).
 */
function kinOf({ level, breach: b }: BreachAct): ReadonlyMap<number, { readonly pen: PenId; readonly itself: boolean }> {
  const bred = level.animals.filter((x) => x.genes), out = new Map<number, { pen: PenId; itself: boolean }>()
  if (!bred.length) return out
  const packs = pensOfPacks(level), led = new Set<number>()
  for (const a of b.actors) {
    if (whoIs(level, a) !== undefined) continue
    const pack = packOf(a), pen = a.pen ?? (pack === null ? null : packs.get(pack) ?? null)
    if (pen === null || !bred.some((x) => x.pen === pen)) continue
    const itself = pack === null || !led.has(pack)
    if (pack !== null) led.add(pack)
    out.set(a.id, { pen, itself })
  }
  return out
}

/**
 * What each animal shows of what it was born with (R307), by entity key: the one the player bred as it is by day, and the rest
 * of its pack with a little of all of it, as its young would have: he knows whose they are before he sees which is his.
 */
function bornOf(act: BreachAct): ReadonlyMap<string, Look> {
  const { level } = act, out = new Map<string, Look>()
  const of = (pen: PenId): { readonly species: SpeciesId; readonly genes: Genes } | null => { const a = level.animals.find((x) => x.pen === pen); return a?.genes ? { species: a.species, genes: a.genes } : null }
  for (const a of act.breach.actors) { const his = whoIs(level, a); if (his?.genes !== undefined) out.set(`actor:${a.id}`, lookOf(a.kind as SpeciesId, his.genes)) }
  for (const [id, { pen, itself }] of kinOf(act)) {
    const a = of(pen)
    if (a) out.set(`actor:${id}`, itself ? lookOf(a.species, a.genes) : aLittle(lookOf(a.species, a.genes)))
  }
  const big = level.bigOne === undefined ? level.animals.find((a) => a.state === 'headline') : level.animals.find((a) => a.pen === level.bigOne!.pen)
  if (big?.genes) for (const key of ['headline', 'opening:large']) out.set(key, lookOf(big.species, big.genes))
  return out
}
/** The frame with what each animal was born with on it, the opening's too, whose kill is staged to the metre and stays as large as it is staged. */
function asBorn(act: BreachAct, view: FirstPersonView): FirstPersonView {
  if (!act.level.animals.some((a) => a.genes) && !act.level.packs.some((p) => p.who?.some((h) => h?.genes))) return view
  const born = bornOf(act)
  return { ...view, entities: view.entities.map((e) => {
    const traits = born.get(e.key)
    if (!traits || !e.asset.startsWith('animal.')) return e
    return { ...e, traits, ...(e.key.startsWith('opening:') ? {} : { scale: e.scale * bornScale(traits) }) }
  }) }
}

/** No steeper than something lies without rolling. */
const steep = (rise: number): number => Math.max(-0.8, Math.min(0.8, rise))

/**
 * 523 (playtest far-10, 2026-12-27, 2999 to 3066: "the dead raptor was gone from the lit passage"): it is drawn thrown back by the shot, and one shot a step
 * before a wall of boards lay on the wall's other side for the rest of the night.
 */
function thrownOf(level: BreachLevel, b: BreachState, happened: readonly BreachEvent[]): Pick<FirstPersonView, 'thrown' | 'lands'> {
  const thrown: Record<string, number> = {}, lands: Record<string, { readonly up: number; readonly slope: Vec2 }> = {}
  for (const e of happened) {
    const a = e.kind === 'shot' && e.hit !== null ? b.actors[e.hit] : undefined
    if (e.kind !== 'shot' || a?.mode !== 'dead' || a.rests !== undefined) continue
    const out = sub(a.at, e.from), metres = exact.hypot2(out.x, out.z), way = metres > 0 ? { x: out.x / metres, z: out.z / metres } : forward(a.facing)
    const free = lineReach(level, { x: a.at.x, z: a.at.z, y: feetOf(level, a) + HIT_READ.bodyHigh }, way, 0, HIT_READ.throwMetres + HIT_READ.bodyHalf, (c) => c.blocksMove && !isEdge(c), false)
    const back = Math.max(0, Math.min(HIT_READ.throwMetres, free - HIT_READ.bodyHalf)), stood = feetOf(level, a)
    thrown[`actor:${a.id}`] = back
    // 572 (far-11, 2026-12-27, 2250 to 2256: "the dead raptor was gone half a second later"): thrown back at the height it had stood at, it lay in the bank that rose behind it.
    const at = { x: a.at.x + way.x * back, z: a.at.z + way.z * back }, h = HIT_READ.bodyHalf, high = (x: number, z: number): number => groundAt(level, { x: at.x + x, z: at.z + z })
    if (b.player.underground === null && Math.abs(stood - groundAt(level, a.at)) < 0.2) lands[`actor:${a.id}`] = { up: high(0, 0) - stood, slope: { x: steep((high(h, 0) - high(-h, 0)) / (2 * h)), z: steep((high(0, h) - high(0, -h)) / (2 * h)) } }
  }
  return Object.keys(thrown).length === 0 ? {} : { thrown, ...(Object.keys(lands).length === 0 ? {} : { lands }) }
}

/** Edited by the actors lane, round thirteen: the animals this frame's rounds hit (FirstPersonView.struck). */
function struckOf(happened: readonly BreachEvent[]): Pick<FirstPersonView, 'struck' | 'flights'> {
  const struck = happened.flatMap((e) => (e.kind !== 'shot' ? [] : e.bigOne ? ['headline'] : e.hit === null ? [] : [`actor:${e.hit}`]))
  const flights = happened.flatMap((e) => (e.kind === 'shot' && e.ends !== undefined ? [e.ends] : []))
  return { ...(struck.length === 0 ? {} : { struck }), ...(flights.length === 0 ? {} : { flights }) }
}

function refusedOf(act: BreachAct, happened: readonly BreachEvent[]): Pick<FirstPersonView, 'refused'> {
  const { breach: b, level } = act
  const boxOf = (id: RelayId) => level.relays.filter((r) => r.id === id).map((r) => ({ x: r.box.x / level.cellWorldMetres, y: r.box.z / level.cellWorldMetres }))
  // R95(d): a station without power: its dead lamp blinks and the relay it waits for pulses on the map.
  const dead = happened.find((e) => e.kind === 'stationDead')
  if (dead?.kind === 'stationDead') {
    const station = { x: cellX(dead.station) + 0.5, y: cellY(dead.station) + 0.5 }
    return { refused: { waitingFor: dead.relay === null ? [] : boxOf(dead.relay), lamp: `lamp:station:${dead.station}`, station } }
  }
  if (!happened.some((e) => e.kind === 'doorBarred')) return {}
  return { refused: { waitingFor: doorRelaysOf(level).filter((id) => !(b.relaysOn[id] ?? false)).flatMap(boxOf) } }
}

/** lane/way: FirstPersonView.way under the map's night, as one spread; nothing on today's night. */
/** The zone's room as the frame carries it (src/contract/room.ts, RoomView); absent but on the one night. */
function roomFrameOf(act: BreachAct): { readonly room?: RoomView } {
  const room = roomViewOf(act.level, act.breach)
  return room === undefined ? {} : { room }
}

function wayFrameOf(act: BreachAct): { readonly way?: WayView } {
  const way = wayViewOf(act)
  return way === undefined ? {} : { way }
}
