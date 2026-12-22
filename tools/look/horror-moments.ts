// Usage: node tools/look/horror-moments.ts <out dir> [--looks today,a,b] [--only control,door] [--park compact] [--strip] [--cost]
// The night's look (docs/design/round-12/night-look.md): the same eight moments of the map's night, photographed on the
// built page under each look: today's, and `&look=horror` in either direction (`&hand=a|b`). The moments are staged from
// one scripted night on a test park, so a look is judged against the same second of the same night:
//   control  the raptor in the control room            door   the door swung shut on it
//   kill     the large one's kill outside the door     rain   two raptors 20 m off in the rain
//   close    one 5 m off, about to come                hit    an animal a round has just met
//   past     an animal seen from behind as it walks    empty  the zone with nothing in it
// Writes <out>/<moment>-<look>.png (1280 x 720, the print at 4x). `--strip` also writes four frames a third of a second apart
// (<moment>-<look>-<n>.png); `--lit` lights everything evenly, to look a body over; `--cost` prints each frame's draw calls, triangles and milliseconds.
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import type { Actor, ActorAttention, FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { openingPoint } from '../../src/core/breach/opening.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { HUNTER_SIGHT } from '../../src/core/data/animals.ts'
import { COMPANION } from '../../src/core/data/breach.ts'
import { advanceGame } from '../../src/core/game.ts'
import { forward } from '../../src/core/geom/vec2.ts'
import { actorId, packId } from '../../src/core/ids.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { driveBuild, root } from '../drive.ts'
import { buildReferencePark } from '../test-door/parks.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
if (!args[0] || args[0].startsWith('--')) throw new Error('usage: node tools/look/horror-moments.ts <out dir> [--looks today,a,b] [--only ...]')
const out = resolve(args[0])
const looks = (flag('--looks') ?? 'today,a,b').split(',')
const only = flag('--only')?.split(',') ?? null
const park = (flag('--park') ?? 'compact') as ReferenceParkName
/** Where the field's moments stand, by park: `lamp`, a lit lamp and a banner a few metres off; `cover`, something to stand behind. */
const FIELD: Readonly<Record<ReferenceParkName, { readonly lamp: Place; readonly cover: Place }>> = {
  compact: { lamp: { x: 372, z: 118, yaw: (200 * Math.PI) / 180 }, cover: { x: 238.6, z: 97.4, yaw: -1.57 } },
  sprawling: { lamp: { x: 138, z: 72, yaw: 0 }, cover: { x: 504, z: 48, yaw: 0.6 } },
  exposed: { lamp: { x: 13, z: 52, yaw: 0 }, cover: { x: 288, z: 196, yaw: 0 } },
}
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
}

/** One scripted night: its states tick by tick to the end of the opening, and one in the field with control back. */
function night(): { opening: BreachAct[]; field: BreachAct } {
  let s = withWay(cutAt(buildReferencePark(park)).act, 'map')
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
type Placed = { kind: Actor['kind']; metres: number; bearing: number; facing: 'you' | 'left' | 'right' | { readonly from: number }; mode: Actor['mode']; state: 'ignoring' | 'warning' | 'hostile'; timer?: number }

function staged(field: BreachAct, at: { x: number; z: number; yaw: number }, animals: readonly Placed[], crouched = false): BreachAct {
  const actors: Actor[] = []
  const attention: ActorAttention[] = []
  animals.forEach((a, i) => {
    const turn = at.yaw - (a.bearing * Math.PI) / 180
    const f = forward(turn)
    const p = { x: at.x + f.x * a.metres, z: at.z + f.z * a.metres }
    const toYou = Math.atan2(-(at.x - p.x), -(at.z - p.z))
    const facing = typeof a.facing === 'string' ? toYou + { you: 0, left: Math.PI / 2, right: -Math.PI / 2 }[a.facing] : at.yaw + a.facing.from
    // One of the park's own where it has one: a large animal needs its pen.
    const own = field.breach.actors.find((o) => o.kind === a.kind && o.pen !== null)
    actors.push({ ...own, id: actorId(i), kind: a.kind, at: p, facing, mode: a.mode, timer: a.timer ?? 0, rounds: 3, pack: own ? own.pack : packId(0), pen: own?.pen ?? null, cause: null } as Actor)
    attention.push(a.state === 'ignoring' ? { state: 'ignoring', seconds: 0, by: null, noticed: 0 } : ({ state: a.state, seconds: a.state === 'hostile' ? HUNTER_SIGHT.hostileForSeconds : 0, by: 'companion', noticed: 0 } as ActorAttention))
  })
  const b = field.breach
  const warned = attention.some((a) => a.state === 'warning')
  return {
    ...field,
    breach: {
      ...b,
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

function moments(): Moment[] {
  const { opening, field } = night()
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
    ...(only === null && !args.includes('--more') ? [] : more(field, lamp, cover)),
  ]
}

/** Every other animal of the night by the same lamp, and what a hunter does besides (`--more`, or by name in `--only`). */
function more(field: BreachAct, lamp: Place, cover: Place): Moment[] {
  const side = (kind: Actor['kind'], metres: number, bearing: number, facing: Placed['facing'] = 'left', mode: Actor['mode'] = 'feeding', timer = 0): Placed => ({ kind, metres, bearing, facing, mode, state: 'ignoring', timer })
  return [
    { name: 'frill', state: staged(field, lamp, [{ kind: 'dilophosaurus', metres: 7, bearing: -8, facing: 'you', mode: 'feeding', state: 'warning' }]), run: 1 },
    { name: 'frillSide', state: staged(field, lamp, [side('dilophosaurus', 8, -10, 'left', 'search', 20)]), run: 0.4 },
    { name: 'feed', state: staged(field, lamp, [side('velociraptor', 6, -10, 'left'), side('velociraptor', 7.2, -2, 'you')]), run: 1.6 },
    { name: 'spring', state: staged(field, cover, [{ kind: 'velociraptor', metres: 4, bearing: 2, facing: 'you', mode: 'leap', state: 'hostile', timer: 0.4 }]), run: 0.12 },
    { name: 'springNear', state: staged(field, cover, [{ kind: 'velociraptor', metres: 2.4, bearing: 2, facing: 'you', mode: 'leap', state: 'hostile', timer: 0.24 }]), run: 0.07 },
    { name: 'dead', state: staged(field, lamp, [side('velociraptor', 5, -8, 'left', 'dead')]), run: 1.6 },
    { name: 'compys', state: staged(field, lamp, [-14, -10, -7, -3, 1, 4].map((b, i) => side('compy', 4 + (i % 3), b, i % 2 ? 'you' : 'left', 'wander'))), run: 0.7 },
    { name: 'horned', state: staged(field, lamp, [side('triceratops', 11, -10, 'left', 'wander')]), run: 1 },
    { name: 'plated', state: staged(field, lamp, [side('stegosaurus', 12, -10, 'left', 'wander')]), run: 1 },
    { name: 'gentle', state: staged(field, lamp, [side('diplodocus', 17, -6, 'left', 'wander')]), run: 1 },
    { name: 'large', state: large(staged(field, lamp, []), lamp, 17, -9), run: 1 },
  ]
}

/** The night's large one put where you see it, going the way it goes. */
function large(s: BreachAct, at: Place, metres: number, bearing: number): BreachAct {
  const f = forward(at.yaw - (bearing * Math.PI) / 180)
  return { ...s, breach: { ...s.breach, headline: { ...s.breach.headline, at: { x: at.x + f.x * metres, z: at.z + f.z * metres } } } }
}

const wanted = moments().filter((m) => only === null || only.includes(m.name))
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
  for (const m of wanted) await writeFile(join(served, `horror-${m.name}.json`), JSON.stringify(m.state))
  for (const m of wanted)
    for (const look of looks) {
      const query = look === 'today' ? '' : `&look=horror&hand=${look}${args.includes('--lit') ? '&lit=1' : ''}`
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/horror-${m.name}.json${query}`))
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
      await page.evaluate(() => window.__dino!.step(0))
      await step(m.run - (m.shot ?? 0))
      if (m.shot !== undefined) {
        await page.evaluate(() => {
          window.__dino!.act({ hold: { fire: true } })
          window.__dino!.step(1 / 30)
          window.__dino!.act({ hold: {} })
        })
        await step(m.shot)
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
