// Usage: node tools/look/horror-moments.ts <out dir> [--looks today,face] [--only control,door] [--park compact] [--more] [--coats] [--strip] [--cost]
// The night's look (notes/design/round-12/night-look.md, round-13/night-face.md): the same eight moments of the map's night,
// photographed on the built page as today's night draws them and with its face on (`&face=one`, nightFace.ts). The moments are
// staged from one scripted night on a test park, so a look is judged against the same second of the same night:
//   control  the raptor in the control room            door   the door swung shut on it
//   kill     the large one's kill outside the door     rain   two raptors 20 m off in the rain
//   close    one 5 m off, about to come                hit    an animal a round has just met
//   past     an animal seen from behind as it walks    empty  the zone with nothing in it
// `--more`: every other animal by the same lamp, what the hunters do besides, and the map and the guns in the hands.
// `--coats`: the player's own painted plant-eaters (R257) at 4, 10 and 20 m, under a lamp and away from one.
// Writes <out>/<moment>-<look>.png (1280 x 720, the print at 4x). `--strip` also writes four frames a third of a second apart
// (<moment>-<look>-<n>.png); `--lit` lights everything evenly, to look a body over; `--cost` prints each frame's draw calls, triangles and milliseconds.
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import type { Actor, ActorAttention, FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { openingPoint } from '../../src/core/breach/opening.ts'
import { freshHands } from '../../src/core/breach/ownHands.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { withFace } from '../../src/core/breach/nightFace.ts'
import { HUNTER_SIGHT } from '../../src/core/data/animals.ts'
import { COMPANION } from '../../src/core/data/breach.ts'
import { advanceGame } from '../../src/core/game.ts'
import { forward } from '../../src/core/geom/vec2.ts'
import { actorId, cellCentreWorld, packId } from '../../src/core/ids.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { breachScenery, breachView } from '../../src/core/view/firstPersonView.ts'
import { checkpointSceneOf } from '../../src/core/view/wayView.ts'
import { referencePark, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { driveBuild, root } from '../drive.ts'
import { buildReferencePark } from '../test-door/parks.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
if (!args[0] || args[0].startsWith('--')) throw new Error('usage: node tools/look/horror-moments.ts <out dir> [--looks today,a,b] [--only ...]')
const out = resolve(args[0])
type Look = 'today' | 'face'
const looks = (flag('--looks') ?? 'today,face').split(',') as Look[]
const only = flag('--only')?.split(',') ?? null
const park = (flag('--park') ?? 'compact') as ReferenceParkName
/** Where the field's moments stand, by park: `lamp`, a lit lamp and a banner a few metres off; `cover`, something to stand behind. */
const FIELD: Readonly<Record<ReferenceParkName, { readonly lamp: Place; readonly cover: Place }>> = {
  compact: { lamp: { x: 372, z: 118, yaw: (200 * Math.PI) / 180 }, cover: { x: 238.6, z: 97.4, yaw: -1.57 } },
  sprawling: { lamp: { x: 138, z: 72, yaw: 0 }, cover: { x: 504, z: 48, yaw: 0.6 } },
  exposed: { lamp: { x: 13, z: 52, yaw: 0 }, cover: { x: 288, z: 196, yaw: 0 } },
}
/** Open ground by park with no lamp near it, for what is seen by your own light. */
const DARK: Readonly<Record<ReferenceParkName, { readonly x: number; readonly z: number }>> = { compact: { x: 330, z: 330 }, sprawling: { x: 300, z: 420 }, exposed: { x: 400, z: 380 } }
interface Place { readonly x: number; readonly z: number; readonly yaw: number }

interface Moment {
  readonly name: string
  readonly state: BreachAct
  /** Game seconds the page runs before the frame, so every eased pose and clock has settled as in play. */
  readonly run: number
  /** Pull the trigger this many seconds before the frame. */
  readonly shot?: number
  readonly eye?: { x: number; y: number; z: number; yaw: number; pitch: number }
  /** Metres a second its first animal is carried on, tick by tick: the rules leave one that wanders outside a pen on the spot. */
  readonly carry?: { readonly x: number; readonly z: number }
  /** Held from the first tick: the map, the gun at the eye, the cylinder out. */
  readonly hold?: Partial<FirstPersonInput>
  /** The map brought to the face, the eyes on this cell of the site (held.ts). */
  readonly face?: { readonly x: number; readonly y: number; readonly lean?: number }
}

/** One scripted night: its states tick by tick to the end of the opening, and one in the field with control back. */
function night(look: Look): { opening: BreachAct[]; field: BreachAct } {
  const cut = withWay(cutAt(buildReferencePark(park)).act, 'map')
  let s = look === 'face' ? withFace(cut, referencePark(park).park) : cut
  let mind: BotMind = FRESH_MIND
  const opening: BreachAct[] = []
  for (let tick = 0; tick < 1200; tick++) {
    if (s.breach.opening) opening.push(s)
    const step = nextBreachStep(s, 0.3, 'escape', 'screen', mind)
    mind = step.mind
    const next = advanceGame(s, { act: 'breach', input: step.input })
    if (!next.ok || next.state.act !== 'breach') throw new Error('the scripted night stopped in the opening')
    s = next.state
  }
  return { opening, field: s }
}

/** The cut watched without a step: the raptor comes in and waits in front of you. */
function watching(from: BreachAct, seconds: number): BreachAct {
  let s = from
  const still: FirstPersonInput = { moveX: 0, moveZ: 0, yawDelta: 0, pitchDelta: 0, sprint: false, crouch: false, use: false, fire: false, choose: null }
  for (let t = 0; t < seconds * 30; t++) {
    const next = advanceGame(s, { act: 'breach', input: still })
    if (!next.ok || next.state.act !== 'breach') throw new Error('the cut stopped')
    s = next.state
  }
  return s
}

/** `facing.from`: turned so many radians to the left of the way you look. */
type Placed = { kind: Actor['kind']; coat?: string; metres: number; bearing: number; facing: 'you' | 'left' | 'right' | { readonly from: number }; mode: Actor['mode']; state: 'ignoring' | 'warning' | 'hostile'; timer?: number }

function staged(field: BreachAct, at: { x: number; z: number; yaw: number }, animals: readonly Placed[], crouched = false): BreachAct {
  const actors: Actor[] = []
  const attention: ActorAttention[] = []
  const coats = new Map<number, string>()
  animals.forEach((a, i) => {
    const turn = at.yaw - (a.bearing * Math.PI) / 180
    const f = forward(turn)
    const p = { x: at.x + f.x * a.metres, z: at.z + f.z * a.metres }
    const toYou = Math.atan2(-(at.x - p.x), -(at.z - p.z))
    const facing = typeof a.facing === 'string' ? toYou + { you: 0, left: Math.PI / 2, right: -Math.PI / 2 }[a.facing] : at.yaw + a.facing.from
    // One of the park's own where it has one: a large animal needs its pen.
    const own = field.breach.actors.find((o) => o.kind === a.kind && o.pen !== null)
    // Painted: some pen of the park's is its own, and that pen's animal wore the coat.
    const pen = own?.pen ?? (a.coat === undefined ? null : (field.level.animals[i]?.pen ?? null))
    if (a.coat !== undefined && pen !== null) coats.set(pen, a.coat)
    actors.push({ ...own, id: actorId(i), kind: a.kind, at: p, facing, mode: a.mode, timer: a.timer ?? 0, rounds: 3, pack: own ? own.pack : packId(0), pen, cause: null } as Actor)
    attention.push(a.state === 'ignoring' ? { state: 'ignoring', seconds: 0, by: null, noticed: 0 } : ({ state: a.state, seconds: a.state === 'hostile' ? HUNTER_SIGHT.hostileForSeconds : 0, by: 'companion', noticed: 0 } as ActorAttention))
  })
  const b = field.breach
  const warned = attention.some((a) => a.state === 'warning')
  return {
    ...field,
    ...(coats.size === 0 ? {} : { level: { ...field.level, animals: field.level.animals.map((a) => (coats.has(a.pen) ? { ...a, coat: coats.get(a.pen)! } : a)) } }),
    breach: {
      ...b,
      ...(b.hands === undefined ? {} : { hands: { ...freshHands(), taken: b.hands.taken }, rounds: 6 }),
      player: { ...b.player, at: { x: at.x, z: at.z }, yaw: at.yaw, pitch: 0, ...(crouched ? { crouched: true } : {}) },
      actors,
      attention,
      headline: { ...b.headline, at: { x: at.x + 300, z: at.z + 300 } },
      party: [],
      withYou: [],
      map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null, knocked: false },
      companion: warned ? { ...b.companion, seconds: COMPANION.warnSeconds + 1, stage: 'warning' } : b.companion,
    } as BreachAct['breach'],
  }
}

function lying(act: BreachAct, at: Place, metres: number, pitch: number): BreachAct {
  const [b, f] = [act.breach, forward(at.yaw + 0.1)]
  const fell = { at: { x: at.x + f.x * metres, z: at.z + f.z * metres }, yaw: at.yaw + 1.1 }
  const hit = { takenBy: 4, died: true, tick: (b.tick as number) - 600, cause: { kind: 'pack' }, fell } as unknown as BreachAct['breach']['hits'][number]
  return { ...act, breach: { ...b, hits: [hit], player: { ...b.player, pitch } } }
}

function moments(look: Look): Moment[] {
  const { opening, field } = night(look)
  // The scripted runner is quick to the door; a person's raptor is five metres behind (his film's 0066).
  const quick = opening.find((s) => s.breach.opening!.doorShut >= 0.2)!
  const o = quick.breach.opening!
  const shut: BreachAct = { ...quick, breach: { ...quick.breach, opening: { ...o, raptor: { ...o.raptor!, at: openingPoint(quick.level, { u: 0.2, v: 7 }) } } } }
  const outside = opening.find((s) => s.breach.opening!.beat === 'outside')!
  const { lamp: found, cover } = FIELD[park]
  // `--lamp x,z,degrees` tries another place for the moments by a lamp.
  const other = flag('--lamp')?.split(',').map(Number)
  const lamp = other ? { x: other[0]!, z: other[1]!, yaw: (other[2]! * Math.PI) / 180 } : found
  // It has come past your cover and goes on, its back to you: it has not seen you.
  const goes = 0.42
  const walk = forward(cover.yaw + goes)
  const walking = staged(field, cover, [{ kind: 'velociraptor', metres: 2.3, bearing: -4, facing: { from: goes }, mode: 'wander', state: 'ignoring' }], true)
  return [
    { name: 'control', state: watching(opening[0]!, 5.4), run: 1.2 },
    { name: 'door', state: shut, run: 0.3 },
    { name: 'kill', state: outside, run: 3.75 },
    { name: 'rain', state: staged(field, lamp, [
      { kind: 'velociraptor', metres: 20, bearing: 9, facing: 'you', mode: 'feeding', state: 'warning' },
      { kind: 'velociraptor', metres: 19, bearing: 15, facing: 'you', mode: 'feeding', state: 'warning' },
    ]), run: 1 },
    { name: 'close', state: staged(field, cover, [{ kind: 'velociraptor', metres: 5, bearing: -7, facing: 'you', mode: 'crouch', state: 'hostile', timer: 0.9 }]), run: 0.45 },
    { name: 'hit', state: staged(field, lamp, [{ kind: 'velociraptor', metres: 8, bearing: 0, facing: 'you', mode: 'stalk', state: 'hostile' }]), run: 0.3, shot: 0.23 },
    { name: 'past', state: walking, run: 1.1, eye: { x: cover.x, y: 1.1, z: cover.z, yaw: cover.yaw, pitch: -0.08 }, carry: { x: 1.3 * walk.x, z: 1.3 * walk.z } },
    { name: 'empty', state: staged(field, lamp, []), run: 1 },
    ...(only === null && !args.includes('--more') ? [] : more(field, lamp, cover, opening)),
    ...(only === null && !args.includes('--coats') ? [] : painted(field, lamp)),
  ]
}

/** Every other animal of the night by the same lamp, and what a hunter does besides (`--more`, or by name in `--only`). */
function more(field: BreachAct, lamp: Place, cover: Place, opening?: readonly BreachAct[]): Moment[] {
  const side = (kind: Actor['kind'], metres: number, bearing: number, facing: Placed['facing'] = 'left', mode: Actor['mode'] = 'feeding', timer = 0): Placed => ({ kind, metres, bearing, facing, mode, state: 'ignoring', timer })
  return [
    { name: 'frill', state: staged(field, lamp, [{ kind: 'dilophosaurus', metres: 7, bearing: -8, facing: 'you', mode: 'feeding', state: 'warning' }]), run: 1 },
    { name: 'frillSide', state: staged(field, lamp, [side('dilophosaurus', 8, -10, 'left', 'search', 20)]), run: 0.4 },
    { name: 'feed', state: staged(field, lamp, [side('velociraptor', 6, -10, 'left'), side('velociraptor', 7.2, -2, 'you')]), run: 1.6 },
    { name: 'spring', state: staged(field, cover, [{ kind: 'velociraptor', metres: 4, bearing: 2, facing: 'you', mode: 'leap', state: 'hostile', timer: 0.4 }]), run: 0.12 },
    { name: 'springNear', state: staged(field, cover, [{ kind: 'velociraptor', metres: 2.4, bearing: 2, facing: 'you', mode: 'leap', state: 'hostile', timer: 0.24 }]), run: 0.07 },
    { name: 'dead', state: staged(field, lamp, [side('velociraptor', 5, -8, 'left', 'dead')]), run: 1.6 },
    // A man who died for you, four metres off, at your feet, and away from any lamp.
    ...([['man', lamp, 4.2, -0.12], ['manAtFeet', lamp, 1.9, -0.62], ['manDark', { ...DARK[park], yaw: 0 }, 2.3, -0.5]] as const).map(([name, at, metres, pitch]) => ({ name, state: lying(staged(field, at, []), at, metres, pitch), run: 0.4 })),
    { name: 'compys', state: staged(field, lamp, [-14, -10, -7, -3, 1, 4].map((b, i) => side('compy', 4 + (i % 3), b, i % 2 ? 'you' : 'left', 'wander'))), run: 0.7 },
    { name: 'horned', state: staged(field, lamp, [side('triceratops', 11, -10, 'left', 'wander')]), run: 1 },
    { name: 'plated', state: staged(field, lamp, [side('stegosaurus', 12, -10, 'left', 'wander')]), run: 1 },
    { name: 'gentle', state: staged(field, lamp, [side('diplodocus', 17, -6, 'left', 'wander')]), run: 1 },
    // What is in the hands, by the lamp and away from it.
    ...([['Lamp', lamp], ['Dark', { ...DARK[park], yaw: 0 }]] as const).flatMap(([where, at]) => [
      { name: `map${where}`, state: staged(field, at, []), run: 2, hold: { map: true } },
      { name: `near${where}`, state: staged(field, at, []), run: 2, hold: { map: true }, face: { x: 8, y: 5 } },
      { name: `aim${where}`, state: staged(field, at, []), run: 1.2, hold: { aim: true } },
      { name: `shot${where}`, state: staged(field, at, []), run: 1.3, shot: 0.04, hold: { aim: true } },
      { name: `open${where}`, state: staged(field, at, []), run: 0.9, hold: { open: true } },
      { name: `hip${where}`, state: staged(field, at, []), run: 0.6 },
    ]),
    ...plated(field),
    // Under a station's roof, from its back wall to the door: no rain in here, and rain outside.
    ...field.level.stations.slice(0, 1).flatMap(({ cell }) => {
      const at = cellCentreWorld(cell, field.level.cellWorldMetres)
      return ([['hut', 0], ['hutDoor', Math.PI]] as const).map(([name, yaw]) => ({ name, state: staged(field, { ...at, z: at.z + (yaw === 0 ? 1 : -1), yaw }, []), run: 0.6 }))
    }),
    // One that keeps its distance as you come on: it turns and goes.
    { name: 'gives', state: staged(field, cover, [{ kind: 'velociraptor', metres: 7, bearing: 3, facing: 'you', mode: 'stalk', state: 'hostile', timer: 3 }]), run: 1.2, hold: { moveZ: 1, sprint: true } },
    // The guard post's scene (R271), by its own seconds.
    ...(opening ?? []).flatMap((s, i, all) => {
      const at = checkpointSceneOf(s)?.seconds
      const was = i === 0 ? undefined : checkpointSceneOf(all[i - 1]!)?.seconds
      const mark = [0.9, 2, 2.4, 2.7, 3.1, 4.1, 5.2, 5.7, 6.4, 7, 7.6, 8.4].find((m) => at !== undefined && at >= m && (was ?? 0) < m)
      return mark === undefined ? [] : [{ name: `post${String(mark).replace('.', '-')}`, state: all[Math.max(0, i - 24)]!, run: 0.8 }]
    }),
    { name: 'large', state: large(staged(field, lamp, []), lamp, 17, -9), run: 1 },
  ]
}

/** A pen's board and its gate, each from where a player reads it: whose pen it is, and what he called what lived there (R257). */
function plated(field: BreachAct): Moment[] {
  const scenery = breachScenery(field.level, field.park, field.risk).entities
  const at = (name: string, key: RegExp, metres: number, aside: number): Moment[] => {
    const e = scenery.find((x) => key.test(x.key) && (x.asset === 'prop.sign.exhibit' || x.asset === 'gate.pen'))
    if (!e) return []
    const out = { x: Math.sin(e.facing), z: Math.cos(e.facing) }
    const eye = { x: e.at.x + out.x * metres + out.z * aside, z: e.at.z + out.z * metres - out.x * aside }
    return [{ name, state: staged(field, { ...eye, yaw: Math.atan2(-(e.at.x - eye.x), -(e.at.z - eye.z)) }, []), run: 0.6 }]
  }
  return [...at('board', /:sign$/, 4.5, 0.8), ...at('boardBack', /:sign$/, -4.5, 0.8), ...at('gate', /^pen:\d+:gate$/, 11, 2)]
}

/** His own painted plant-eaters (R257): by a lamp in the rain, and off in the dark, at three distances. */
function painted(field: BreachAct, near: Place): Moment[] {
  const lamps = breachView(field, []).lamps.filter((l) => l.on && l.at.y > 3).sort((a, b) => Math.hypot(a.at.x - near.x, a.at.z - near.z) - Math.hypot(b.at.x - near.x, b.at.z - near.z))
  const at = lamps[0]!.at
  const f = forward(near.yaw)
  const out: Moment[] = []
  for (const [name, kind, coat] of [['plum', 'stegosaurus', 'slate'], ['bee', 'triceratops', 'ochre'], ['red', 'gallimimus', 'rust'], ['grey', 'diplodocus', undefined], ['mine', 'velociraptor', 'moss']] as const)
    for (const metres of kind === 'diplodocus' ? [12, 20] : [4, 10, 20])
      for (const place of ['Lamp', 'Dark'] as const) {
        // Under the lamp it stands a step to one side of the post; in the dark, as far off with no lamp in 30 m.
        const spot = place === 'Lamp' ? { x: at.x - f.x * 1.2 + f.z * 1.4, z: at.z - f.z * 1.2 - f.x * 1.4 } : { x: DARK[park].x, z: DARK[park].z }
        const eye: Place = { x: spot.x - f.x * metres, z: spot.z - f.z * metres, yaw: near.yaw }
        out.push({ name: `${name}${metres}${place}`, state: staged(field, eye, [{ kind, ...(coat === undefined ? {} : { coat }), metres, bearing: 0, facing: metres > 10 ? 'left' : { from: 0.9 }, mode: 'wander', state: 'ignoring' }]), run: kind === 'gallimimus' ? 0.2 : 1 })
      }
  return out
}

/** The night's large one put where you see it, going the way it goes. */
function large(s: BreachAct, at: Place, metres: number, bearing: number): BreachAct {
  const f = forward(at.yaw - (bearing * Math.PI) / 180)
  return { ...s, breach: { ...s.breach, headline: { ...s.breach.headline, at: { x: at.x + f.x * metres, z: at.z + f.z * metres } } } }
}

const wanted = looks.flatMap((look) => moments(look).filter((m) => only === null || only.some((o) => m.name === o || (o.endsWith('*') && m.name.startsWith(o.slice(0, -1))))).map((m) => ({ ...m, look })))
await mkdir(out, { recursive: true })
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  // The frames before the one photographed run whole but for the drawing itself, which in software is nearly all of their time
  // (as tools/proof/stepClock.ts does for a play-test's steps).
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype as unknown as Record<string, (...args: number[]) => void>
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
      const draw = gl[name]!
      gl[name] = function (...args) {
        if (!(window as unknown as { __blind?: boolean }).__blind) draw.apply(this, args)
      }
    }
  })
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const m of wanted) await writeFile(join(served, `horror-${m.name}-${m.look}.json`), JSON.stringify(m.state))
  for (const m of wanted) {
    const { look } = m
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/horror-${m.name}-${look}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    if (m.eye) await page.evaluate((eye) => ((window as unknown as { __fpEye?: unknown }).__fpEye = eye), m.eye)
    const step = (s: number) => page.evaluate(({ n, carry }) => {
      for (let i = 0; i < n; i++) {
        ;(window as unknown as { __blind?: boolean }).__blind = i < n - 1
        const { game } = window.__dino!.state()
        if (carry && game.act === 'breach') {
          const at = game.breach.actors[0]!.at as { x: number; z: number }
          at.x += carry.x / 30
          at.z += carry.z / 30
        }
        window.__dino!.step(1 / 30)
      }
    }, { n: Math.round(s * 30), carry: m.carry ?? null })
    if (look === 'face') await page.waitForFunction(() => (window as unknown as { __paperLook?: unknown }).__paperLook !== undefined, undefined, { timeout: 0 })
    if (args.includes('--lit')) await page.evaluate(() => ((window as unknown as { __fpLit?: boolean }).__fpLit = true))
    if (m.hold) await page.evaluate((hold) => window.__dino!.act({ hold }), m.hold)
    await page.evaluate(() => window.__dino!.step(0))
    await step(m.run - (m.shot ?? 0))
    if (m.shot !== undefined) {
      await page.evaluate(() => {
        window.__dino!.act({ hold: { fire: true } })
        window.__dino!.step(1 / 30)
        window.__dino!.act({ hold: { fire: false } })
      })
      await step(m.shot)
    }
    if (m.face && look === 'face') {
      await page.evaluate((cell) => (window as unknown as { __paperLook: (c: unknown) => void }).__paperLook(cell), m.face)
      await step(0.7)
    }
    const shoot = (tag: string) => page.screenshot({ path: join(out, `${m.name}-${look}${tag}.png`), timeout: 300_000 })
    await shoot('')
    if (args.includes('--strip')) for (let i = 1; i <= 4; i++) {
      await step(1 / 3)
      await shoot(`-${i}`)
    }
    let cost = ''
    if (args.includes('--cost'))
      cost = await page.evaluate(() => {
        const c = (window as unknown as { __fpCost?: () => { calls: number; triangles: number } }).__fpCost?.()
        const gl = document.querySelector<HTMLCanvasElement>('body > canvas')!.getContext('webgl2')!
        const pixel = new Uint8Array(4)
        const one = () => (window.__dino!.step(0), gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel))
        one()
        const t0 = performance.now()
        for (let i = 0; i < 10; i++) one()
        return ` calls ${c?.calls} triangles ${c?.triangles} ${((performance.now() - t0) / 10).toFixed(0)} ms a frame here`
      })
    console.log(`${m.name}-${look}${cost}`)
  }
})
