// Usage: node tools/actors/arrive.ts [--parks compact,sprawling,exposed] [--players frightened,firstTimer,screen,idle] [--verbose] [--states dir]
// Round twelve, step 1 (stranger P: "four guards died for me, and only once did I see the guard arrive before he died"; the
// owner's "The guard who saves you"): is the man of a scene seen before he falls? Plays each reference park's night with the
// scripted players until the rules' first `guardSaves` on a pack hunter, then plays that save six ways on the game's clock
// (the man from the left and from the right, and the player looking ahead, turning to the side, or running), placing the
// two exactly as the screen does (actors.ts places a Save from the camera of the frame the event arrives in; save.ts poses
// it with the art's stageSave) and reading the night's 320 x 180 print (frame.ts project) every tick. For each:
//   before  seconds his chest was in the frame, nothing sight-blocking between, before the animal turned from you to him
//   fall    whether he was in the frame as he lay down (the clip's `down`), and clear of your rifle and fist there
//   row     seconds from the hit his face goes out (look's hud.ts inScene: guardDown), and the drawn down
//   ear     seconds from the hit sound places member.die (sounds.ts saveCues, by its own choice of clip)
// A man is "seen arriving" when `before` is at least ARRIVE_SECONDS.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Object3D } from 'three'
import type { AssetInstance } from '../../src/contract/assets.ts'
import { IDLE_INPUT, type BreachEvent, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { GuardScene } from '../../src/contract/view.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { GUARD_SCENE } from '../../src/core/data/look.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { lineOfSight } from '../../src/core/geom/ray.ts'
import { guardDown, guardSceneOf } from '../../src/core/guardScene.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { REFERENCE_PARK_NAMES, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { saveBeatsOf } from '../../src/core/view/sounds.ts'
import { SAVE_SOUND } from '../../src/core/data/sound.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { stageSave } from '../../src/assets/looks/brochure/save.ts'
import { levelColliders } from '../../src/level/geometry.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { H, W, project } from './frame.ts'
import { placeOf } from '../../src/game/fp/save.ts'

// The measure's own thresholds (a tool's, not the game's).
const ARRIVE_SECONDS = 0.4
const NIGHT_SECONDS_MAX = 40 * 60
/** His chest and the lying body's height above his feet. */
const CHEST = 1.2
const LYING = 0.25
/** The player who turns to the side: after this long, this far, at this rate (a quick flick of the mouse). */
const TURN = { after: 0.2, degrees: 60, perSecond: 300 }
/** Where the rifle (right of the middle, low) and the left fist cover the print, as shares of it (the frames of round twelve). */
const inHands = (u: number, v: number): boolean => (u > 0.47 && v > 0.6) || (u < 0.33 && v > 0.68)

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const parks = (flag('--parks')?.split(',') ?? REFERENCE_PARK_NAMES) as ReferenceParkName[]
const players = (flag('--players')?.split(',') ?? ['frightened', 'firstTimer', 'screen', 'idle']) as BreachProfile[]
const verbose = args.includes('--verbose')
/** --states <dir>: also write each park's state before its save there (for save-stage.ts and rise-frames.ts to draw). */
const statesDir = flag('--states')

type Saves = Extract<BreachEvent, { kind: 'guardSaves' }>
interface Found { park: string; profile: string; before: BreachAct; input: FirstPersonInput; save: Saves }

/** The night's first save on a pack hunter: the state before its tick and the input that landed it. */
function firstSave(park: ReferenceParkName): Found | null {
  const start = cutAt(buildReferencePark(park)).act
  // Each player as scripted, then each again standing still once hurt (a park whose packs seldom land twice).
  for (const [profile, standHurt] of [...players.map((p) => [p, false] as const), ...players.map((p) => [p, true] as const)]) {
    let state: GameState = start
    let mind: BotMind = FRESH_MIND
    let hurt = false
    for (let tick = 0; state.act === 'breach' && tick < NIGHT_SECONDS_MAX * TICK_HZ; tick++) {
      // 'idle': nobody at the keys (the night comes to the door).
      const step = profile === ('idle' as BreachProfile) || (standHurt && hurt) ? { input: IDLE_INPUT, mind } : nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
      mind = step.mind
      const next = advanceGame(state, { act: 'breach', input: step.input })
      if (!next.ok) throw new Error(JSON.stringify(next.refusal))
      hurt ||= next.events.some((e) => e.kind === 'hurt')
      const save = next.events.find((e): e is Saves => e.kind === 'guardSaves')
      if (save && save.by !== 'headline' && state.act === 'breach') {
        const kind = state.breach.actors[save.by]?.kind
        if (kind === 'velociraptor' || kind === 'dilophosaurus') return { park, profile: `${profile}${standHurt ? ', standing once hurt' : ''}`, before: state, input: step.input, save }
      }
      state = next.state
    }
  }
  return null
}

const fake = (): AssetInstance => ({ root: new Object3D(), clips: [], setPose: () => {}, clipLength: () => 0, dispose: () => {} })

/** Seconds from the hit at which the animal turns from you to him: the first of its keys off its heading at the hit. */
function turnsAt(scene: Extract<GuardScene, { kind: 'pack' }>): number {
  const animal = fake()
  const guard = fake()
  const yaw0 = (() => {
    stageSave(guard, animal, scene.hunter, scene.clip, { x: 0, y: 0, z: 0 }, 0, -GUARD_SCENE.windUp, false)
    return animal.root.rotation.y
  })()
  for (let t = -GUARD_SCENE.windUp; t < 3; t += 0.01) {
    stageSave(guard, animal, scene.hunter, scene.clip, { x: 0, y: 0, z: 0 }, 0, t, false)
    if (Math.abs(animal.root.rotation.y - yaw0) > 0.3) return t + GUARD_SCENE.windUp
  }
  return Infinity
}

type Way = 'ahead' | 'side' | 'running'
interface Row { park: string; from: string; way: Way; clip: string; before: number; firstSeen: number; turn: number; fall: boolean; clearOfHands: boolean; down: number; row: number; ear: number }

function play(found: Found, from: 'left' | 'right', way: Way): Row {
  const { before, input } = found
  const save = { ...found.save, from }
  const asset = `animal.${before.breach.actors[save.by as number]!.kind}`
  const chosen = guardSceneOf(save, asset)
  if (chosen === null || chosen.kind !== 'pack') throw new Error(`no pack scene for ${asset}`)
  // Both sides, whatever the choice: from the right is the mirrored scene.
  const scene = { ...chosen, mirror: from === 'right' }
  const colliders = levelColliders(before.level)
  // The tick the event lands: the player as the bot had it (running keeps running from here).
  const landed = advanceGame(before, { act: 'breach', input: way === 'running' ? { ...input, moveZ: 1, moveX: 0, sprint: true } : input })
  if (!landed.ok || landed.state.act !== 'breach') throw new Error('the save did not land')
  let state: BreachAct = landed.state
  const view0 = breachView(state, landed.events)
  // actors.ts: the Save is placed from the camera of the frame the event arrives in, and kept to it until followSeconds.
  const ground = view0.entities.find((e) => e.key === `member:${save.member}`)?.at.y ?? 0
  let { mark, yaw } = placeOf(scene, view0.camera.at, ground, view0.camera.yaw)
  const guard = fake()
  const animal = fake()
  const turn = turnsAt(scene)
  const down = guardDown(scene)
  // Positive yawDelta turns left: turn away from his side, to something else, the worst case for the eye.
  const turnSign = from === 'left' ? -1 : 1
  let firstSeen = Infinity
  let seenBefore = 0
  let fall = false
  let clearOfHands = false
  let turned = 0
  const dt = 1 / TICK_HZ
  for (let tick = 0; tick * dt <= down + 0.05; tick++) {
    const t = tick * dt
    const view = tick === 0 ? view0 : breachView(state, [])
    if (t < GUARD_SCENE.followSeconds) ({ mark, yaw } = placeOf(scene, view.camera.at, ground, view.camera.yaw))
    stageSave(guard, animal, scene.hunter, scene.clip, mark, yaw, t - GUARD_SCENE.windUp, scene.mirror)
    const p = guard.root.position
    const seen = (height: number): boolean => project(view, p.x, p.y + height, p.z) !== null && lineOfSight(colliders, state.breach.player.at, { x: p.x, z: p.z })
    if (t < turn && seen(CHEST)) {
      seenBefore += dt
      firstSeen = Math.min(firstSeen, t)
    }
    if (Math.abs(t - down) < dt / 2 + 1e-9) {
      fall = seen(LYING) || seen(CHEST)
      const lying = project(view, p.x, p.y + LYING, p.z)
      clearOfHands = fall && lying !== null && !inHands(lying.u / W, lying.v / H)
    }
    // The player's hand from the hit on.
    let next: FirstPersonInput = IDLE_INPUT
    if (way === 'running') next = { ...IDLE_INPUT, moveZ: 1, sprint: true }
    if (way === 'side' && t >= TURN.after && turned < TURN.degrees) {
      const step = Math.min(TURN.perSecond * dt, TURN.degrees - turned)
      turned += step
      next = { ...IDLE_INPUT, yawDelta: (turnSign * step * Math.PI) / 180 }
    }
    const r = advanceGame(state, { act: 'breach', input: next })
    if (!r.ok || r.state.act !== 'breach') break
    state = r.state
  }
  const ear = SAVE_SOUND.windUp + saveBeatsOf(save).down
  return { park: found.park, from, way, clip: `${scene.clip}${scene.mirror ? '-r' : ''}`, before: seenBefore, firstSeen, turn, fall, clearOfHands, down, row: down, ear }
}

const rows: Row[] = []
for (const park of parks) {
  const found = firstSave(park)
  if (!found) {
    console.log(`${park}: no save on a pack hunter by ${players.join(', ')}`)
    continue
  }
  const b = found.before.breach
  if (statesDir) {
    mkdirSync(statesDir, { recursive: true })
    writeFileSync(join(statesDir, `arrive-${park}.json`), JSON.stringify(found.before))
  }
  console.log(`${park}: ${found.profile} at ${(b.tick / TICK_HZ).toFixed(1)} s, member ${found.save.member}, rules' side ${found.save.from}, clear ${JSON.stringify(found.save.clear)}`)
  for (const from of ['left', 'right'] as const) for (const way of ['ahead', 'side', 'running'] as const) rows.push(play(found, from, way))
}
for (const r of rows) {
  const arrived = r.before >= ARRIVE_SECONDS
  console.log(
    `  ${r.park.padEnd(9)} ${r.from.padEnd(5)} ${r.way.padEnd(7)} ${r.clip.padEnd(14)} in frame before the turn (${r.turn.toFixed(2)} s): ${r.before.toFixed(2)} s${Number.isFinite(r.firstSeen) ? ` from ${r.firstSeen.toFixed(2)} s` : ''}${arrived ? ' ARRIVES' : ''}; fall in frame: ${r.fall ? (r.clearOfHands ? 'yes, clear of the hands' : 'yes, behind the hands') : 'no'}; drawn down ${r.down.toFixed(2)} s, row ${r.row.toFixed(2)} s, ear's die ${r.ear.toFixed(2)} s`,
  )
  if (verbose) console.log(JSON.stringify(r))
}
console.log(`seen arriving: ${rows.filter((r) => r.before >= ARRIVE_SECONDS).length} of ${rows.length}; fall in frame: ${rows.filter((r) => r.fall).length} of ${rows.length}, clear of the hands ${rows.filter((r) => r.clearOfHands).length}; ear's die off the drawn down by more than 0.1 s: ${rows.filter((r) => Math.abs(r.ear - r.down) > 0.1).length} of ${rows.length}`)
