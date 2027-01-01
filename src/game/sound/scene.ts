/**
 * Unit `shell`. What the beds and the tune need to know about the moment, read from the game and the
 * frame's view: which half you are in, how grown the park is, how many guests are on the walk, which
 * animals are where and what you are standing on. Pure: the same state hears the same scene.
 */
import type { Surface } from './voices.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Below } from './below.ts'
import type { Under } from './underEarth.ts'
import type { Actor, ActorAttention, BreachState, Framed } from '../../contract/breach.ts'
import type { BreachAct, GameState } from '../../contract/game.ts'
import type { Breathing, GroundBox, GroundOutline, ScreenView } from '../../contract/view.ts'
import { FODDER, HUNTER_SIGHT, REACH, STRIKE_WARNING } from '../../core/data/animals.ts'
import { SPECIES } from '../../core/data/species.ts'
import { penCentre, speedOf } from '../../core/breach/animals/spawn.ts'
import { distance, type Vec2 } from '../../core/geom/vec2.ts'
import { OPENING, OPENING_PLAN } from '../../core/data/opening.ts'
import { openingPoint } from '../../core/breach/opening.ts'
import { eaterAt } from '../../core/breach/outThere.ts'
import { breakerOf } from '../../core/breach/shutters.ts'
import { SHUTTERS, TEARS, WINDOW } from '../../core/data/openingNight.ts'
import { townBreath } from '../../core/breach/townRoad.ts'
import { heartUp } from '../../core/breach/aid.ts'
import { nobodyHeard } from '../../core/breach/silences.ts'
import { SILENCE } from '../../core/data/silences.ts'
import { faced } from '../../core/breach/nightFace.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { TUNNEL_SOUND, COMING_SOUND, DAY_BED, GROWTH, HOMEWARD, RAIN, WALLED } from '../../core/data/sound.ts'
import { SHUT_CAR } from '../../core/data/shutCar.ts'
import { isBehindGlass } from '../../core/view/shutCarView.ts'
import { lineOfSight } from '../../core/geom/ray.ts'
import { youSee } from '../../core/ground/sight.ts'
import { feetOf } from '../../core/ground/world.ts'
import { footingOf, rings } from '../../core/ground/ways.ts'
import { levelColliders } from '../../level/geometry.ts'
import { cellCentreWorld, cellOfWorld, cellX, cellY } from '../../core/ids.ts'
import { doorOpen, holdSecondsOf } from '../../core/breach/power.ts'
import { HOLDS, SAVE } from '../../core/data/breach.ts'
import { centsOf } from '../../core/data/genes.ts'
import { TICK_HZ } from '../../core/data/scale.ts'
import type { Eating } from './feeding.ts'
import type { Flight } from './wayOut.ts'
import { padOf } from '../fp/flight.ts'
import type { AnimalKind } from './voices.ts'
import { inATunnel } from '../../core/breach/aloft.ts'
import { onIron } from '../../core/view/staffTunnelView.ts'
import { LAND } from '../../core/data/land.ts'
import { tunnelAt } from '../../core/land/place/below.ts'
import type { LandBelow } from '../../contract/land.ts'

/** An animal the night can hear, where it stands. */
export interface HeardAnimal {
  readonly at: Vec2
  readonly kind: AnimalKind
  readonly hunts: boolean
  /** Which animal (`actor:<id>`), so a sound it starts can follow it from frame to frame; absent for the pens and the opening's. */
  readonly key?: string
  /** 0 to 1, the same for a whole pack all night: its own voice, a little higher or lower, rougher or smoother than another pack's. */
  readonly voice?: number
  /** Cents its own voice is bent by, as it was born (genes.ts voiceCents). */
  readonly cents?: number
  /**
   * Round three: what has stirred it against you, while it warns or comes: `found` you by its own
   * sight (R59), or `roused` by a loud act (a shot, a horn, a sprint: R61, R73). R153: a flare's `lured` went with flares.
   */
  readonly stirred?: 'found' | 'roused'
  /** R267: one of a prowling pair that is not coming (yet): `about` you, looking or searching for you, or `round`, on its own business. A line waits for either (SPEECH_SOUND.yields). */
  readonly prowls?: 'about' | 'round'
  /** Round three: crouched to leap (FODDER.crouchSeconds), the last moment before it strikes. */
  readonly crouching?: boolean
  /** The seconds it still will (Actor.timer): its warning lasts as long, and its snap is the spring (tells.ts). */
  readonly coiled?: number
  /** Round six (05 rule 6): its pack called by a job's horn (attention by 'relay'), awake or not before it. */
  readonly called?: boolean
  /** Sound seven (05 rule 3, Addendum 15): a large animal a man's shot stunned, the seconds until it is on its feet (the rules' clock). */
  readonly stunned?: number
  /**
   * Sound eight, R150 (the owner: "Exhibit dinosaurs are individual"): an animal with no pack (a large one, the big one),
   * heard as one voice: no other of a pack answers its warning.
   */
  readonly alone?: true
  /**
   * Sound nine (R139 read strictly, R154; stranger R: "No sound at all came before any of the seven catches."): coming at
   * you and in your frame now. Sound ten: within COMING_SOUND.leadSeconds of its strike (strikeIn), the share of that
   * lead gone, 0 to 1. Absent: not in your frame, not coming at you, or farther than that from its strike.
   */
  readonly coming?: number
  /** Sound nine (gameplay, 09:26Z): a large animal stunned once, walking home to rest (`rest` and `damaged`): its steps limp. Sound eleven: any animal hurt (`damaged`), the big one too: gait.ts. */
  readonly limping?: true
  /**
   * Sound eleven, the second fight (lane/pack: `Actor.turned.phase` 'keep'): it follows you at its distance, in view, and
   * is heard now and then where it stands (follow.ts), never as coming.
   */
  readonly following?: true
  /**
   * Sound thirteen, a far wound (PACK_WOUND.flight): running from you, its pair turned by your round (`Actor.turned.phase`
   * 'run'): its feet heard far, even, or on its limp when it is the one hurt (gait.ts).
   */
  readonly fleeing?: true
  /**
   * Sound fourteen (gameplay's bigOneLeaves, round twenty-one): the big one walking home, having given up its search or
   * its wait at the shelter's door: heard where it goes, its feet even (gait.ts), hunting no one, until it is home.
   */
  readonly homeward?: true
  /** Sound fourteen: loose in a zone of the island, a herd or pack of this many; absent for a pen's animal. */
  readonly herd?: number
  /** Sound fifteen (WALLED): something that blocks sight stands between it and you, within WALLED.metres: heard round it, duller and quieter. */
  readonly walled?: true
}

/** The parts of the day's and the night's beds, for the sounds page to hear one alone (`solo`); the game never sets it. */
/** `park` is the day's bed whole without the tune. */
export type DayPart = 'tune' | 'breeze' | 'birds' | 'crowd' | 'calls' | 'events' | 'shore' | 'river' | 'turnstiles' | 'hammers' | 'park'
export type NightPart = 'floor' | 'wind' | 'insects' | 'calls' | 'feeding'
/** Sound fourteen: the island's bed's parts; `island` is the bed whole. */
export type IslandPart = 'sea' | 'palms' | 'town' | 'birds' | 'pens' | 'herds' | 'guests' | 'island'

export type SoundScene =
  /**
   * The first half: the park by day. `growth` 0 to 1 brings the tune's layers in; `guests` on the
   * walk make the crowd; `pens` are where a far call can come from, about `centre` across `span` metres.
   */
  | {
      readonly kind: 'day'
      readonly growth: number
      readonly guests: number
      readonly pens: readonly HeardAnimal[]
      readonly centre: Vec2
      readonly span: number
      /** How near the view is to the island's shore, 0 to 1: the waves are heard as much. */
      readonly coast: number
      readonly solo?: DayPart
      /** Round five (dayScene.ts): the tune plays (absent: it does); the river's points; a day's guests coming through the turnstiles, 0 to 1; pens mending; the morning after. */
      readonly tune?: boolean
      readonly water?: readonly Vec2[]
      readonly turnstiles?: number
      readonly mending?: readonly Vec2[]
      readonly morning?: boolean
    }
  /**
   * Sound fourteen: the island by day (islandSound.ts), its own bed (beds.ts createIslandBed). What the screen's camera
   * frames (`centre`, `span` across); how near that is to the coast, 0 to 1; where the town stands; the animals penned and
   * loose (a herd or pack carries `herd`, how many); the guests in each zone's resorts.
   */
  | {
      readonly kind: 'island'
      readonly centre: Vec2
      readonly span: number
      readonly coast: number
      readonly town: Vec2
      readonly animals: readonly HeardAnimal[]
      readonly guests: readonly { readonly at: Vec2; readonly n: number }[]
      readonly solo?: IslandPart
    }
  /**
   * The cut's first second: the dome before the claw. Whatever was playing goes on (the tune, mid-phrase). Sound fifteen
   * (R182 (2)): `animals`, the claw's animal at the dome where it will tear through, so its blow on the dome is its own.
   */
  | { readonly kind: 'hold'; readonly animals?: readonly HeardAnimal[] }
  /** The dome and the tunnel after the claw: the claw's animal and the raptor, where they are. */
  | { readonly kind: 'room'; readonly animals: readonly HeardAnimal[]; readonly breathing?: Breathing; readonly speaks?: true }
  /** Outside at night. */
  | {
      readonly kind: 'night'
      /**
       * Sound sixteen (Addendum 32 (3)): the rules' tick, so a voice picked for an event is picked from the event's own
       * numbers (engine.ts eventDice) and two replays of a night name the same voices. Absent off the rules (the sounds page).
       */
      readonly tick?: number
      /** Sound sixteen (ROOM_SOUND, below.ts): below ground under prototype 1's room: in the room or a tunnel. */
      readonly below?: Below
      /** He is in one of his keepers' tunnels: how the ground over it is heard there (underEarth.ts). */
      readonly tunnel?: Under
      /** Sound sixteen (RAIN): it rains (the storm night); set only while RAIN.on. */
      readonly rain?: boolean
      readonly player: Vec2
      readonly surface: Surface
      readonly animals: readonly HeardAnimal[]
      /** The nearest living hunter, in metres (Infinity with none). */
      readonly hunterMetres: number
      /** R371: after the last sensor: nothing that lives is heard, and the wind is down (RoomView.still). */
      readonly still?: true
      readonly visitorCenter: Vec2 | null
      /** The dead lamps' posts within `POSTS_METRES` of you, for the drowned speaker (hush.ts). */
      readonly posts?: readonly Vec2[]
      /** The animals that have fallen, so a death is heard in the voice of the one that died. */
      readonly fallen?: readonly HeardAnimal[]
      /** R89, R91: the animals eating with their heads down, a pack as one (feeding.ts). */
      readonly feeding?: readonly Eating[]
      /** Round three, R115: a hold counting (a relay's, or the headline's gate), where its box is and the share held (hold.ts). */
      readonly hold?: { readonly at: Vec2; readonly share: number }
      /** Round six: the jobs pulled so far, so a hold that stops as one more is pulled is heard pulled home, not let go. */
      readonly jobs?: number
      /** Sound seven (05 rule 3): the seconds you have been hurt (BreachState.hurt), while you are; absent well. */
      readonly hurt?: number
      /** R377: and he knows of something by him: his heart is loud again (hurt.ts). */
      readonly hurtNear?: true
      /** R224: your breathing as you run and as you get your breath back (winded.ts); absent at ease. */
      readonly breathing?: Breathing
      /** R264: the night with a face (nightFace.ts): its recordings are fetched as it begins (R239, speech.ts), and it says less (R244, hush.ts). Absent: today's night. */
      readonly speaks?: true
      /** Sound eight, R152: the way out from the frame every door relay is on; sound nine: the helicopter's flight in (wayOut.ts). */
      readonly wayOut?: Flight
      readonly solo?: NightPart
    }
  /** The ending card, or nothing to hear; the sounds page's samples name the space and the animal they are heard in. */
  | {
      readonly kind: 'quiet'
      readonly space?: 'day' | 'room' | 'night'
      readonly animals?: readonly HeardAnimal[]
      readonly surface?: 'paving' | 'grass'
      /** The game's ending card: the bed the night ended in plays on under it (FB_SOUND.cardShare). */
      readonly card?: true
    }

const PAVED = new Set(['path', 'gate', 'station', 'strongpoint', 'bunker', 'glass'])
const HUNTERS: ReadonlySet<string> = new Set(HUNTER_SIGHT.hunters)

const animal = (at: Vec2, kind: AnimalKind): HeardAnimal => ({ at, kind, hunts: HUNTERS.has(kind) })

/** How far the park has grown, for the tune's layers: by the round, the pens and the guests. */
export function growthOf(act: GameState['act'], pens: number, guests: number): number {
  const g = GROWTH.acts[act as keyof typeof GROWTH.acts] ?? GROWTH.acts.seed
  return Math.min(1, g.base + Math.min(g.pens, pens * g.perPen) + g.guests * Math.min(1, guests / GROWTH.fullGuests))
}

/** The guests the frame shows on the walk: the console's, or the builder's once its walk comes back round. */
function guestsOf(view: ScreenView | null): number {
  if (!view) return 0
  if (view.screen === 'console') return view.view.guests.length
  if (view.screen === 'card') return view.view.card === 'ipo' ? GROWTH.bellGuests : 0
  if (view.screen !== 'builder') return 0
  const { route, act } = view.view
  if (act === 'seed' || act === 'build' || route.length <= 3) return 0
  const [first, last] = [route[0]!, route[route.length - 1]!]
  const looped = Math.abs(cellX(first) - cellX(last)) + Math.abs(cellY(first) - cellY(last)) <= 1
  return looped ? Math.round(route.length * PLAN_LOOK.guestsPerWalkCell) : 0
}

/** The box round the ground a view opens on, given as a box or as an outline's corners. */
function boundsOf(ground: GroundBox | GroundOutline): GroundBox {
  if (!Array.isArray(ground)) return ground as GroundBox
  const corners = ground as GroundOutline
  const xs = corners.map((p) => p.x)
  const zs = corners.map((p) => p.z)
  return { min: { x: Math.min(...xs), z: Math.min(...zs) }, max: { x: Math.max(...xs), z: Math.max(...zs) } }
}

/**
 * The ground the screen shows, and how near it is to the island's shore. Until the builder's view
 * carries its camera, the ground it opens on (BuilderView.opening, what the camera frames); the shore
 * is near as that ground comes to the site's edge, where the coast begins.
 */
function framed(view: ScreenView | null, pens: readonly HeardAnimal[]): { readonly centre: Vec2; readonly span: number; readonly coast: number } {
  if (view?.screen !== 'builder') {
    // The console and the cards: the park's pens, all of them in view.
    if (!pens.length) return { centre: { x: 0, z: 0 }, span: DAY_BED.view.fullSpanMetres, coast: DAY_BED.shore.guess }
    const xs = pens.map((p) => p.at.x)
    const zs = pens.map((p) => p.at.z)
    const span = Math.max(DAY_BED.view.fullSpanMetres, Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) * 1.2
    return { centre: { x: (Math.max(...xs) + Math.min(...xs)) / 2, z: (Math.max(...zs) + Math.min(...zs)) / 2 }, span, coast: DAY_BED.shore.guess }
  }
  const { opening, site } = view.view
  const box = boundsOf(opening)
  const span = Math.max(1, box.max.x - box.min.x, box.max.z - box.min.z)
  const [w, h] = [site.width * site.cellWorldMetres, site.height * site.cellWorldMetres]
  const gap = Math.max(0, Math.min(box.min.x, box.min.z, w - box.max.x, h - box.max.z))
  return { centre: { x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2 }, span, coast: Math.max(DAY_BED.shore.nearest, Math.min(1, 1 - gap / span)) }
}

/** R224: your breathing, for the scene that is heard. */
const breathOfYou = (level: BreachLevel, b: BreachState): { readonly breathing?: Breathing } => {
  const breathing = townBreath(level, b)
  return breathing === undefined ? {} : { breathing }
}

/** What your steps sound on: over ground with heights its own footing, else the flat night's cell. */
function underfoot(level: BreachLevel, { player: you, rooms }: Pick<BreachState, 'player' | 'rooms'>): Surface {
  if (level.heights === undefined) {
    const cell = cellOfWorld(you.at, level.cellWorldMetres)
    return cell !== null && PAVED.has(level.grid[cell] ?? 'open') ? 'paving' : 'grass'
  }
  if (inATunnel(level, you)) return 'paving'
  // His own boot on the bars over one rings as an animal's does.
  if (onIron(level, rooms, you.at)) return 'grille'
  const on = footingOf(level, you.at, feetOf(level, you))
  return on === 'water' ? 'water' : rings(on) ? 'paving' : 'grass'
}

export function sceneOf(game: GameState, view: ScreenView | null): SoundScene {
  const placed = asPlaced(game, view), scene = game.act === 'breach' && game.visit === 'calm' && placed.kind === 'night' ? atPeace(placed) : placed
  if (scene.kind !== 'night' && scene.kind !== 'room') return scene
  // R307: one that was bred has its own voice in the dark as in its pen; what it was born with is on the frame's drawing of it.
  const born = new Map(view?.screen === 'firstPerson' ? view.view.entities.flatMap((e) => (e.traits ? [[e.key, centsOf(e.traits)] as const] : [])) : [])
  return born.size ? { ...scene, animals: scene.animals.map((a) => { const cents = born.get(a.key ?? ''); return cents ? { ...a, cents } : a }) } : scene
}

/** R444, a calm night: it is dry, the crickets sing whoever is near, for nobody hunts, and nothing broken makes itself heard. */
function atPeace({ rain: _rain, posts: _posts, speaks: _speaks, ...night }: Extract<SoundScene, { readonly kind: 'night' }>): SoundScene {
  return { ...night, animals: night.animals.map((a) => ({ ...a, hunts: false })), hunterMetres: Infinity, visitorCenter: null }
}

function asPlaced(game: GameState, view: ScreenView | null): SoundScene {
  if (game.act === 'ending') return { kind: 'quiet', card: true }
  if (game.act !== 'breach') {
    const pens = game.park.pens.map((p) => {
      const m = view?.screen === 'builder' || view?.screen === 'console' ? view.view.pens.find((v) => v.pen === p.id) : undefined
      return animal(m ? { x: m.x + m.span / 2, z: m.z + m.span / 2 } : { x: 0, z: 0 }, p.species)
    })
    const guests = guestsOf(view)
    return { kind: 'day', growth: growthOf(game.act, pens.length, guests), guests, pens, ...framed(view, pens) }
  }
  const { breach: b, level } = game
  const o = b.opening
  // Sound fifteen (R182 (2)): before its claw is in, the claw's animal is at the dome where it tears through (the thump
  // and the tear are its own), not at its place in the rules' park; ears.ts --strays heard both from no animal.
  // R446: on the one night it is at the window's shutters, and through them, at the tunnel's mouth.
  const shut = o?.shutters, tear = !o ? null : shut === undefined ? openingPoint(level, OPENING_PLAN.hole) : openingPoint(level, { u: 0, v: shut.through === undefined ? WINDOW.v + 1.5 : SHUTTERS.mouth.at + 1 })
  const breaker = shut === undefined ? level.headline.species : breakerOf(level)
  if (o && tear && o.beat === 'dome' && o.sinceCut < (shut === undefined ? OPENING.clawSeconds : TEARS.down)) return { kind: 'hold', animals: [animal(tear, breaker)] }
  if (o && (o.beat === 'dome' || o.beat === 'tunnel' || o.beat === 'door')) {
    const inside = [animal(shut === undefined ? o.claw?.at ?? b.headline.at : tear!, breaker)]
    // Sound nine: the opening's raptor catches you only after a second in your frame (R139); that second is heard.
    if (o.raptor) {
      const coming = o.raptorFramed === undefined ? undefined : comingOf(Math.max(0, distance(o.raptor.at, b.player.at) - OPENING.raptorReachMetres) / OPENING.raptorSpeed, o.raptorFramed)
      inside.push({ ...animal(o.raptor.at, o.raptor.kind), key: 'opening:raptor', ...(coming !== undefined ? { coming } : {}) })
    }
    return { kind: 'room', animals: inside, ...breathOfYou(level, b), ...(faced(b) ? { speaks: true as const } : {}) }
  }
  // R446: the one that eats the man out there is heard where it is seen, and not in its place of the rules' as well.
  const out = o?.out === undefined ? undefined : level.opening.out, eater = out === undefined ? null : eaterAt(out, o!.out!)
  const animals: HeardAnimal[] = b.actors.filter((a) => a.mode !== 'dead' && a.pen !== out?.eater.pen).map((a) => {
    const knows = a.pack === null ? undefined : b.prowl?.find((m) => m.pack === a.pack)?.knows
    const prowls = knows === undefined || knows === 'coming' || a.prowl?.does === 'sleeps' ? undefined : knows === 'curious' || knows === 'searching' || knows === 'guarding' || knows === 'following' || knows === 'shy' || knows === 'ending' ? ('about' as const) : ('round' as const)
    return { ...actorHeard(a, b.attention[a.id], b.tick, b.player.at), ...(prowls === undefined ? {} : { prowls }) }
  })
  if (eater !== null) animals.push({ ...animal(eater.at, out!.eater.species), key: 'opening:eater', hunts: false })
  const fallen: HeardAnimal[] = b.actors.filter((a) => a.mode === 'dead' && a.gone === undefined).map((a) => animal(a.at, a.kind))
  const hl = b.headline
  // Sound seven: the big one stunned lies 'away' where a man's shot put it down, and is heard there until it is up.
  const hlStunned = hl.stunned && hl.until !== undefined && hl.until > b.tick ? (hl.until - b.tick) / TICK_HZ : undefined
  // R221: in the big one's own voice: on a park whose headline is a pack hunter it is another animal.
  const bigKind = level.bigOne?.species ?? level.headline.species
  const big = SPECIES[bigKind as keyof typeof SPECIES].breach.speedWorld * (hl.damaged === true ? SAVE.damagedPace : 1)
  const hlComing = hl.phase === 'striking' ? framedNow(hl.framed, b.tick, Math.max(0, distance(hl.at, b.player.at) - REACH.largeMetres) / big) : undefined
  // R220: hunting the walk to the gate it is awake to you: near, and standing or looking round, it is heard breathing where it
  // is (PROWL), so one in a refuge knows it is outside and hears it go. And whatever its kind, it hunts.
  const after = hl.phase === 'called' && ['cuts', 'stands', 'comes', 'looks'].includes(hl.hunt?.leg ?? '')
  if ((hl.phase !== 'away' || o || hlStunned !== undefined) && out?.eater.round !== true) animals.push({ ...animal(hl.at, bigKind), key: 'headline', alone: true, ...(after ? { hunts: true, stirred: 'roused' as const } : {}), ...(hlStunned !== undefined ? { stunned: hlStunned } : {}), ...(hlComing !== undefined ? { coming: hlComing } : {}), ...(hl.damaged === true ? { limping: true as const } : {}) })
  // Sound eleven: the big one hurt, going home: its limp is heard (gait.ts), and it hunts no one as it goes.
  else if (hl.damaged === true) animals.push({ ...animal(hl.at, bigKind), key: 'headline', alone: true, hunts: false, limping: true })
  // Sound fourteen (gameplay's bigOneLeaves): whole and going home, not yet at its pen's middle, it is heard walking there.
  else if (level.bigOne && hl.until === undefined && distance(hl.at, penCentre(level, level.bigOne.pen)) > HOMEWARD.homeMetres) {
    animals.push({ ...animal(hl.at, bigKind), key: 'headline', alone: true, hunts: false, homeward: true })
  }
  // Sound fifteen: the pair heard where the view stages them (both at the bite's mark), so the lunge and the bite are
  // voiced as theirs; at the rules' places they stood 7 to 8 m off and the cry fell to the default animal's voice.
  const bite = view?.screen === 'firstPerson' ? view.view.opening?.bite : undefined
  if (o?.pair) animals.push(animal(bite?.mark ?? o.pair.large.at, o.pair.large.kind), animal(bite?.mark ?? o.pair.small.at, o.pair.small.kind))
  // Sound fifteen (R182 (2)): the door shut on it, the opening's raptor is still there, hitting the door behind you; its
  // blow on the door is its own (ears.ts --strays heard it from no animal, the nearest 17 m off). It can reach no one.
  if (o?.raptor && o.beat !== 'dome' && o.beat !== 'tunnel' && o.beat !== 'door') animals.push({ ...animal(o.raptor.at, o.raptor.kind), key: 'opening:raptor', hunts: false })
  const p = b.player.at
  const tunnel = tunnelOf(level, b, view)
  // Sound fifteen (WALLED): each animal near enough to matter with something that blocks sight between it and you.
  const colliders = levelColliders(level)
  for (const [i, a] of animals.entries()) {
    // Under the ground it is the earth and the grates that say how one up there is heard, and not what stands between them on it.
    if (tunnel !== undefined) { if (!nearGrate(tunnel, a.at)) animals[i] = { ...a, walled: true } }
    else if (Math.hypot(a.at.x - p.x, a.at.z - p.z) <= WALLED.metres && !(level.heights === undefined ? lineOfSight(colliders, p, a.at) : youSee(level, b.player, a))) animals[i] = { ...a, walled: true }
  }
  // R430: behind the shut door of a car what is about outside is dulled, but for what has its nose at the glass.
  if (isBehindGlass(b)) for (const [i, a] of animals.entries()) if (Math.hypot(a.at.x - p.x, a.at.z - p.z) > SHUT_CAR.near) animals[i] = { ...a, walled: true }
  // R371: where nobody comes to a hall's horns nothing alive is heard, but what is upon him.
  if (b.rooms !== undefined && nobodyHeard(level, b)) animals.splice(0, animals.length, ...animals.filter((a) => a.coming !== undefined || (b.player.underground === null && Math.hypot(a.at.x - p.x, a.at.z - p.z) < SILENCE.nobody.nearMetres)))
  const hunterMetres = animals.reduce((near, a) => (a.hunts ? Math.min(near, Math.hypot(a.at.x - p.x, a.at.z - p.z)) : near), Infinity)
  const eating = new Map<string, Eating & { readonly metres: number }>()
  b.actors.forEach((a, id) => {
    // home/rooms (R235): a pen's animal asleep, on its round or lying at a hatch is in the mode of one at its food, and is not.
    if (!eatingNow(a.mode, b.attention[id]) || (a.penned !== undefined && a.penned !== 'eats')) return
    const key = a.pack === null ? `actor:${id}` : `pack:${a.pack}`
    const metres = Math.hypot(a.at.x - p.x, a.at.z - p.z)
    const best = eating.get(key)
    if (!best || metres < best.metres) eating.set(key, { key, at: a.at, kind: a.kind, metres })
  })
  const under = view?.screen === 'firstPerson' && view.view.room?.below === true ? view.view.room : undefined
  return {
    kind: 'night',
    tick: b.tick as number,
    ...(faced(b) ? { speaks: true as const } : {}),
    ...(RAIN.on ? { rain: true } : {}),
    ...(tunnel === undefined ? {} : { tunnel }),
    player: p,
    // Branch home/room-art: under the ground, the steel walk of a tunnel and the room's concrete.
    surface: under !== undefined ? (under.inRoom ? 'paving' : 'grille') : underfoot(level, b),
    animals,
    hunterMetres,
    ...(view?.screen === 'firstPerson' && view.view.room?.still === true ? { still: true as const } : {}),
    visitorCenter: cellCentreWorld(game.park.visitorCenter, level.cellWorldMetres),
    ...postsNear(view, p),
    fallen,
    // Six metres of earth lie over the keepers' way: no chewing is heard down there; in his own tunnels it is by a grate.
    feeding: under !== undefined ? [] : [...eating.values()].filter(({ at }) => tunnel === undefined || nearGrate(tunnel, at)).map(({ key, at, kind }) => ({ key, at, kind })),
    ...holdOf(game),
    jobs: b.relaysOn.filter(Boolean).length,
    // home/rooms: below, its hum and the feet overhead (below.ts).
    ...(under !== undefined ? { below: { inRoom: under.inRoom, ...(under.own === true || under.still === true ? { quiet: true as const } : {}), ...(under.still === true ? { still: true as const } : {}) } } : {}),
    ...(b.hurt ? { hurt: (b.tick - b.hurt.at) / TICK_HZ, ...(b.hands !== undefined && heartUp(level, b) ? { hurtNear: true as const } : {}) } : {}),
    ...breathOfYou(level, b),
    // Sound thirteen (round nineteen's HELI_BOARD): and the seconds since you began to board it.
    ...(level.relays.length > 0 && doorOpen(level, b.relaysOn) ? { wayOut: { ...wayOutOf(cellCentreWorld(level.strongpoint, level.cellWorldMetres), view), ...(b.boarding !== undefined ? { boarding: (b.tick - b.boarding) / TICK_HZ } : {}) } } : {}),
  }
}

/**
 * Sound nine: the view turns the shelter (its building's facing), which turns the helicopter's pad. Sound ten: the pad is
 * read off where the view stands the helicopter (flight.ts padOf, as the screen reads it); with no view, the shelter's
 * middle, unturned.
 */
function wayOutOf(shelter: Vec2, view: ScreenView | null): Flight {
  const entities = view?.screen === 'firstPerson' ? view.view.entities : []
  const heli = entities.find((e) => e.asset === 'vehicle.helicopter')
  return padOf(heli?.at ?? { x: shelter.x, y: 0, z: shelter.z }, entities.find((e) => e.asset === 'building.strongpoint')?.facing ?? 0)
}

/** Whether what goes on at a place over him comes down to him by a grate. */
const nearGrate = (tunnel: Under, at: Vec2): boolean => tunnel.within.some((w) => distance(w, at) < 0.1) || tunnel.grates.some((g) => distance(g.at, at) < LAND.tunnel.heard.grate)

/** Whether somebody is before an end of a tunnel that is open to the ear: on the ramp of an arch, whose bars stop no sound, and at its head, or before a round door that stands open. What goes on there comes in to him by that end, and not through the earth. */
export function atAnEnd(dug: LandBelow, p: Vec2): boolean {
  const before = (at: Vec2, out: Vec2, far: number, wide: number): boolean => { const x = p.x - at.x, z = p.z - at.z, along = x * out.x + z * out.z; return along > -1 && along < far && Math.abs(x * out.z - z * out.x) < wide }
  return dug.mouths.some((m) => before(m.at, m.out, m.long + 2.5, m.half + 1.2)) || dug.doors.some((d) => d.open === true && before(d.at, d.out, 4, 2))
}

/** His place in a tunnel as the sound needs it: the frame's grates, and the nearest opening of all, a grate or an arch. */
function tunnelOf(level: BreachLevel, b: BreachState, view: ScreenView | null): Under | undefined {
  const dug = level.land?.below, you = b.player
  if (dug === undefined || !inATunnel(level, you)) return undefined
  const near = view?.screen === 'firstPerson' ? (view.view.grates ?? []) : [], opening = Math.min(...[...dug.grates, ...dug.mouths].map((o) => distance(o.at, you.at)))
  const over = tunnelAt(dug, you.at.x, you.at.z, feetOf(level, you))?.tunnel.over
  return {
    grates: near.map(({ at, shut }) => ({ at, shut })), rain: near.some((g) => g.rain), open: Math.max(0, 1 - opening / TUNNEL_SOUND.bed.metres), thick: over === 'walk' || over === 'house',
    within: b.actors.filter((a) => a.mode !== 'dead' && (tunnelAt(dug, a.at.x, a.at.z, feetOf(level, a)) !== null || atAnEnd(dug, a.at))).map((a) => a.at),
  }
}

const POSTS_METRES = 24
/** The dead lamps near you, from the frame's lamps; nothing with none, or with no frame. */
function postsNear(view: ScreenView | null, player: Vec2): { readonly posts?: readonly Vec2[] } {
  if (view?.screen !== 'firstPerson') return {}
  const posts = view.view.lamps.filter((l) => !l.on && Math.abs(l.at.x - player.x) < POSTS_METRES && Math.abs(l.at.z - player.z) < POSTS_METRES).map((l) => ({ x: l.at.x, z: l.at.z }))
  return posts.length > 0 ? { posts } : {}
}

/** Round three, R115: the hold counting this tick, if any: at a relay its box and its progress over its whole hold. */
function holdOf(game: BreachAct): { readonly hold?: { readonly at: Vec2; readonly share: number } } {
  const { breach: b, level } = game
  const h = b.holding
  if (!h) return {}
  if ('relay' in h.target) {
    const relay = level.relays[h.target.relay]
    return relay ? { hold: { at: relay.box, share: Math.min(1, h.seconds / holdSecondsOf(relay)) } } : {}
  }
  return { hold: { at: cellCentreWorld(h.target.gate, level.cellWorldMetres), share: Math.min(1, h.seconds / HOLDS.containSeconds) } }
}

/** A number from 0 to 1 fixed by `n`, the same every night (a hash, not the dice). */
export const voiceOf = (n: number): number => (Math.imul(n + 1, 0x9e3779b1) >>> 0) / 4294967296

const ROUSED: ReadonlySet<ActorAttention['by']> = new Set(['shot', 'sprint', 'relay'])

/** What has stirred an animal against you, if anything (HeardAnimal.stirred). */
export function stirredBy(attention: ActorAttention | undefined): HeardAnimal['stirred'] {
  if (!attention || attention.state === 'ignoring') return undefined
  return ROUSED.has(attention.by) ? 'roused' : 'found'
}

/**
 * Sound ten: how near its strike is, as the share of COMING_SOUND.leadSeconds gone (none farther off): `seconds` by its
 * own clocks, and no sooner than R139 lets it land, once it has stood `framed` seconds of STRIKE_WARNING.framedSeconds in
 * your frame.
 */
function comingOf(seconds: number, framed: number): number | undefined {
  const left = Math.max(seconds, STRIKE_WARNING.framedSeconds - framed)
  return left > COMING_SOUND.leadSeconds + 1e-9 ? undefined : 1 - left / COMING_SOUND.leadSeconds
}

/**
 * Sound ten: the seconds until an actor's strike by its own clocks, in the modes that end in one (the rules' ATTACKING,
 * less `stalk` and the show, which come before a crouch, and a large animal's planted `alert`, which warns): a crouch's
 * hold and its leap's flight to its reach, a charge's run to its reach, a swing's hold.
 */
function strikeIn(a: Actor, player: Vec2): number | undefined {
  const metres = distance(a.at, player)
  switch (a.mode) {
    case 'crouch':
      return a.timer + Math.max(0, metres - REACH.fodderMetres) / FODDER.leapSpeed
    case 'leap':
      return Math.max(0, metres - REACH.fodderMetres) / FODDER.leapSpeed
    case 'charge':
      return Math.max(0, metres - REACH.largeMetres) / (speedOf(a.kind) * (a.damaged === true ? SAVE.damagedPace : 1))
    case 'swing':
      return a.timer
    default:
      return undefined
  }
}

/** Sound nine: coming while it stands in your frame this tick or the last (Framed.at), else not; sound ten: and near its strike. */
function framedNow(framed: Framed | undefined, tick: number, seconds: number | undefined): number | undefined {
  return framed !== undefined && seconds !== undefined && (framed.at as number) >= tick - 1 ? comingOf(seconds, framed.seconds) : undefined
}

/** An actor as the night hears it: its voice (its pack's), what stirred it, whether it crouches to leap, whether it is coming in your frame. */
function actorHeard(a: Actor, attention: ActorAttention | undefined, tick: number, player: Vec2): HeardAnimal {
  const stirred = stirredBy(attention)
  const coming = framedNow(a.framed, tick, strikeIn(a, player))
  return {
    ...animal(a.at, a.kind),
    key: `actor:${a.id}`,
    voice: voiceOf(a.grazed?.away?.pack ?? (a.pack === null ? 1000 + a.id : a.pack)),
    ...(stirred ? { stirred } : {}),
    ...(a.mode === 'crouch' ? { crouching: true, coiled: a.timer } : {}),
    ...(attention?.by === 'relay' && attention.state !== 'ignoring' ? { called: true } : {}),
    ...(a.mode === 'stunned' ? { stunned: a.timer } : {}),
    ...(a.pack === null ? { alone: true as const } : {}),
    ...(coming !== undefined ? { coming } : {}),
    // Sound eleven: hurt and going, in any mode (the view draws a damaged walk and run as Astra's limp): gait.ts hears it.
    // R423: and one with a round of his in a foot.
    ...(a.damaged || (a.grazed !== undefined && a.grazed.where !== 'tail' && a.mode === 'prowl') ? { limping: true as const } : {}),
    // Sound twelve, the second fight (lane/pack 13:19Z): it follows exactly while its pair keeps its distance.
    ...(a.turned?.phase === 'keep' ? { following: true as const } : {}),
    // Sound thirteen: and runs from you, the pair your round turned.
    ...(a.turned?.phase === 'run' ? { fleeing: true as const } : {}),
  }
}

/**
 * R89: whether an animal is eating with its head down: feeding, and its sight clock at rest (above
 * 0 it has looked up at you, firstPersonView.ts shows it so). R91's feeding on your death left the rules in round five.
 */
export function eatingNow(mode: Actor['mode'], attention: ActorAttention | undefined): boolean {
  if (attention && (attention.state !== 'ignoring' || attention.noticed > 0)) return false
  return mode === 'feeding'
}
