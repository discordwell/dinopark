// Loaded by tools/actors/framed.ts under Vite's module runner (the art gathers its assets with import.meta.glob).
// Round thirteen, step 2 (the owner: "there's a sudden gunshot and the guard runs in. The dinosaur turns and jumps on him
// instead. Both die"; R154: the animal that hurt you stands in your frame when it strikes): is the man's scene seen? Plays each
// reference park's night with the scripted players and keeps its saves (the rules' `guardSaves`), then plays each save on the
// game's clock with the player's hand still from the hit (as R154 leaves the look) and with the look turned 30 degrees either
// way just after his shot (a startled player's), posing the real rigs as the screen does (actors.ts: the scene placed from the
// camera and kept to it until GUARD_SCENE.followSeconds, its animal begun where it was drawn the frame before; save.ts
// playSave). Each tick it draws the man's and the animal's triangles on the night's print and counts, from the hit until both
// are down, the seconds each covers SEEN_ROWS rows or more of the print not under the held rifle and hands (look's
// hands-mask-draw.ts), the HUD's corners or anything sight-blocking (the rules' colliders); and whether his fall is seen (from
// FALL_SECONDS before he is down until he is, SEEN_PIXELS of him or more on the print at every tick).
import * as T from 'three'
import { IDLE_INPUT, type BreachEvent, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { FirstPersonView, GuardScene } from '../../src/contract/view.ts'
import { assetSpec, type AssetName } from '../../src/contract/asset-names.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { GUARD_SCENE, NIGHT_PRINT } from '../../src/core/data/look.ts'
import { SPECIES } from '../../src/core/data/species.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { lineOfSight } from '../../src/core/geom/ray.ts'
import { actorAsset, guardDown, guardSceneOf } from '../../src/core/guardScene.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { placeOf, playSave, type Save } from '../../src/game/fp/save.ts'
import { getAsset } from '../../src/assets/registry.ts'
import { levelColliders } from '../../src/level/geometry.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { handsMask, W, H } from '../look/hands-mask-draw.ts'

// The measure's own thresholds (a tool's, not the game's).
/** The brief's: on screen at 12 print pixels or taller. */
const SEEN_ROWS = 12
/** "More than a handful" of the print's pixels (seen.ts SEEN_PIXELS): a lying body seen. */
const SEEN_PIXELS = 12
/** His fall: the last this many seconds before he is down. */
const FALL_SECONDS = 0.5
/** A state this long before the save is kept, for the page to play it from (framed.ts --states). */
const EARLIER_SECONDS = 1.5
/** The startled player's turn: this long after his shot, this far, at this rate (a quick flick of the mouse). */
const TURN = { afterShot: 0.2, degrees: 30, perSecond: 300 }
/**
 * The HUD's corners as shares of the window (the strangers' 1280 x 800 frames, notes/play/breach-s 010, 083): the row of
 * faces, the door's sign of relays (top right) and the rounds (bottom left).
 */
const HUD = [
  { u0: 0, u1: 0.4, v0: 0, v1: 0.095 },
  { u0: 0.695, u1: 1, v0: 0, v1: 0.14 },
  { u0: 0, u1: 0.29, v0: 0.875, v1: 1 },
]
/** Windows measured: the bots' 16:9 (the whole 320 x 180 print) and the strangers' 16:10 (its middle 288 columns). */
const WINDOWS = [
  { name: '16:9', u0: 0, u1: W },
  { name: '16:10', u0: (W - H * 1.6) / 2, u1: W - (W - H * 1.6) / 2 },
]

type Saves = Extract<BreachEvent, { kind: 'guardSaves' }>
export interface Found { park: string; profile: string; before: BreachAct; earlier: BreachAct; input: FirstPersonInput; save: Saves; asset: string; bearing: number; metres: number }
export type Look = 'still' | 'left' | 'right'
export type Side = 'rules' | 'near' | 'far'
export interface Row {
  park: string; profile: string; at: number; asset: string; bearing: number; metres: number; side: Side; from: string; scene: string; look: Look
  seconds: number; lies: { u: number; v: number; pixels: number } | null; man: Record<string, number>; animal: Record<string, number>; fall: Record<string, boolean>; jump: number
  /**
   * Round fifteen (stranger T, "the man stands right on my dot: did my round hit him?"): the least metres between his body and
   * the line a round would take while it could leave before the animal has turned to him (from the hit to the clip's `leap`
   * after his shot): `sight` the line from your eye along your look (where you hold the rifle), `onIt` the line from your eye
   * to the animal's middle (where you would hold it to shoot the animal). Negative: he is nearer than that, between.
   */
  sight: number; onIt: number
  /** Each tick: seconds, his and the animal's columns on the print as shares [left, right] (null: not on it), and his metres to the sight's line. */
  trace: [number, number[] | null, number[] | null, number][]
  /**
   * Round fifteen, step 5 (the bodies at the cut): metres between where the scene lays each body as both are down and where
   * the rules lay it (the view's `member:` entity at Hit.fell, the striker's at its rules place): what a page drawing the
   * night without the scene (a reload, the page opened again) moves them by.
   */
  cut: { man: number; animal: number }
  /**
   * Round seventeen, step 1 (R160; stranger W, night 612: "the third portrait got a red X; I never saw a guard run in or
   * fall"): the seconds the man had been held by the frame (SEEN_ROWS rows or more of the 16:10 window, clear of the hands
   * and the HUD) when his face crossed in the row (the view's `hud.detail`), or null when it did not cross by his down.
   */
  heldAtCross: number | null
}

/** Seconds until `found`'s save lands when its earlier state is played with nobody at the keys (the page's frames), or null. */
export function idleSave(found: Found): number | null {
  let state: GameState = found.earlier
  for (let tick = 1; tick <= 3 * EARLIER_SECONDS * TICK_HZ && state.act === 'breach'; tick++) {
    const r = advanceGame(state, { act: 'breach', input: IDLE_INPUT })
    if (!r.ok) return null
    if (r.events.some((e) => e.kind === 'guardSaves')) return tick / TICK_HZ
    state = r.state
  }
  return null
}

const deg = (r: number): number => (r * 180) / Math.PI
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

/** Up to `each` saves a park by each player, within `minutes` of night. */
export function findSaves(park: ReferenceParkName, profiles: readonly BreachProfile[], minutes: number, each: number): Found[] {
  const out: Found[] = []
  const start = cutAt(buildReferencePark(park)).act
  for (const profile of profiles) {
    let state: GameState = start
    let mind: BotMind = FRESH_MIND
    let n = 0
    const back: BreachAct[] = []
    for (let tick = 0; state.act === 'breach' && tick < minutes * 60 * TICK_HZ && n < each; tick++) {
      const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
      mind = step.mind
      if (state.act === 'breach') back.push(state)
      if (back.length > EARLIER_SECONDS * TICK_HZ) back.shift()
      const next = advanceGame(state, { act: 'breach', input: step.input })
      if (!next.ok) throw new Error(JSON.stringify(next.refusal))
      const save = next.events.find((e): e is Saves => e.kind === 'guardSaves')
      const hit = next.events.find((e) => e.kind === 'hit')
      if (save && hit?.kind === 'hit' && state.act === 'breach') {
        const b = state.breach
        const striker = save.by === 'headline' ? null : b.actors[save.by as number]
        const asset = save.by === 'headline' ? SPECIES[state.level.headline.species].asset : striker ? actorAsset(striker) : null
        if (asset !== null) {
          const dx = hit.at.x - b.player.at.x
          const dz = hit.at.z - b.player.at.z
          out.push({ park, profile, before: state, earlier: back[0]!, input: step.input, save, asset, bearing: deg(wrap(Math.atan2(-dx, -dz) - b.player.yaw)), metres: Math.hypot(dx, dz) })
          n++
        }
      }
      state = next.state
    }
  }
  return out
}

const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, W / H, NIGHT_PRINT.near, NIGHT_PRINT.far)

/** The print's pixels `root`'s visible triangles cover, seen from the view's eye (frame.ts `project`'s camera). */
function cover(root: T.Object3D, view: FirstPersonView): Uint8Array {
  const c = view.camera
  camera.position.set(c.at.x, c.at.y, c.at.z)
  camera.rotation.set(c.pitch, c.yaw, 0, 'YXZ')
  camera.updateMatrixWorld(true)
  camera.updateProjectionMatrix()
  const inverse = camera.matrixWorldInverse
  const mask = new Uint8Array(W * H)
  const edge = (p: number[], q: number[], x: number, y: number) => (q[0]! - p[0]!) * (y - p[1]!) - (q[1]! - p[1]!) * (x - p[0]!)
  root.updateMatrixWorld(true)
  const v = new T.Vector3()
  root.traverse((n) => {
    if (!(n instanceof T.Mesh)) return
    for (let q: T.Object3D | null = n; q; q = q.parent) if (!q.visible) return
    const pos = n.geometry.getAttribute('position')
    const index = n.geometry.index
    const copies = n instanceof T.InstancedMesh ? n.count : 1
    const im = new T.Matrix4()
    const m = new T.Matrix4()
    for (let k = 0; k < copies; k++) {
      if (n instanceof T.InstancedMesh) m.multiplyMatrices(n.matrixWorld, (n.getMatrixAt(k, im), im))
      else m.copy(n.matrixWorld)
      const at = (i: number): number[] | null => {
        v.fromBufferAttribute(pos, index ? index.getX(i) : i).applyMatrix4(m).applyMatrix4(inverse)
        if (v.z > -NIGHT_PRINT.near) return null
        v.applyMatrix4(camera.projectionMatrix)
        return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]
      }
      const corners = index ? index.count : pos.count
      for (let i = 0; i < corners; i += 3) {
        const P = [at(i), at(i + 1), at(i + 2)]
        if (P.some((p) => p === null)) continue
        const [a, b, d] = P as number[][]
        const x0 = Math.max(0, Math.floor(Math.min(a![0]!, b![0]!, d![0]!)))
        const x1 = Math.min(W - 1, Math.ceil(Math.max(a![0]!, b![0]!, d![0]!)))
        const y0 = Math.max(0, Math.floor(Math.min(a![1]!, b![1]!, d![1]!)))
        const y1 = Math.min(H - 1, Math.ceil(Math.max(a![1]!, b![1]!, d![1]!)))
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const s0 = edge(a!, b!, x + 0.5, y + 0.5), s1 = edge(b!, d!, x + 0.5, y + 0.5), s2 = edge(d!, a!, x + 0.5, y + 0.5)
            if ((s0 >= 0 && s1 >= 0 && s2 >= 0) || (s0 <= 0 && s1 <= 0 && s2 <= 0)) mask[y * W + x] = 1
          }
      }
    }
  })
  return mask
}

/**
 * The least metres from `root`'s visible vertices to the line from `o` along unit `d` (as far as `length`; Infinity: a ray),
 * counting only points in front of `o`.
 */
function nearest(root: T.Object3D, o: T.Vector3, d: T.Vector3, length: number): number {
  let best = Infinity
  const v = new T.Vector3()
  const im = new T.Matrix4()
  const m = new T.Matrix4()
  root.updateMatrixWorld(true)
  root.traverse((n) => {
    if (!(n instanceof T.Mesh)) return
    for (let q: T.Object3D | null = n; q; q = q.parent) if (!q.visible) return
    const pos = n.geometry.getAttribute('position')
    const copies = n instanceof T.InstancedMesh ? n.count : 1
    for (let k = 0; k < copies; k++) {
      if (n instanceof T.InstancedMesh) m.multiplyMatrices(n.matrixWorld, (n.getMatrixAt(k, im), im))
      else m.copy(n.matrixWorld)
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m).sub(o)
        const along = v.dot(d)
        if (along <= 0 || along > length) continue
        best = Math.min(best, Math.sqrt(Math.max(0, v.lengthSq() - along * along)))
      }
    }
  })
  return best
}

/** The middle of `root`'s visible box. */
const middleOf = (root: T.Object3D): T.Vector3 => new T.Box3().setFromObject(root, true).getCenter(new T.Vector3())

let held: Uint8Array | null = null
/** What of `mask` shows in `window`: not under the hands or the HUD. Its rows and its pixels. */
function shows(mask: Uint8Array, window: (typeof WINDOWS)[number]): { rows: number; pixels: number } {
  held ??= handsMask(['fp.rifle', 'fp.hands'])
  const width = window.u1 - window.u0
  let top = H
  let bottom = -1
  let pixels = 0
  for (let y = 0; y < H; y++)
    for (let x = Math.ceil(window.u0); x < window.u1; x++) {
      const i = y * W + x
      if (!mask[i] || held[i]) continue
      const u = (x - window.u0) / width
      const v = y / H
      if (HUD.some((r) => u >= r.u0 && u < r.u1 && v >= r.v0 && v < r.v1)) continue
      pixels++
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
  return { rows: bottom < 0 ? 0 : bottom - top + 1, pixels }
}

const make = (name: AssetName, variant = 0) => getAsset(name, assetSpec(name).size, variant, 'breach')

/**
 * Plays `found` with the man from `side` and the player's `look`; the scene and the rigs as the screen poses them. `fireAfter`:
 * the player fires one round where they look this many ticks after the save landed (W's n612: a round into the striker the
 * scene has just taken, which meets it where it stood, R135 (2)).
 */
export function play(found: Found, side: Side, look: Look, fireAfter?: number): Row | null {
  const near = found.bearing >= 0 ? 'left' : 'right'
  const from = side === 'rules' ? found.save.from : side === 'near' ? near : near === 'left' ? 'right' : 'left'
  const save = { ...found.save, from }
  const chosen: GuardScene | null = guardSceneOf(save, found.asset)
  if (chosen === null) return null
  // The rules' side is the scene's (guardScene.ts); another side is the mirrored scene, as arrive.ts plays it.
  const scene = side === 'rules' ? chosen : { ...chosen, mirror: from === 'right' }
  const before = found.before
  const colliders = levelColliders(before.level)
  const landed = advanceGame(before, { act: 'breach', input: found.input })
  if (!landed.ok || landed.state.act !== 'breach') throw new Error('the save did not land')
  let state: BreachAct = landed.state
  const byKey = save.by === 'headline' ? 'headline' : `actor:${save.by}`
  // Where the striker was drawn the frame before (actors.ts keeps it): the rules' place and heading the tick before.
  const was = breachView(before, []).entities.find((e) => e.key === byKey)
  const view0 = breachView(state, landed.events)
  const ground = view0.entities.find((e) => e.key === `member:${save.member}`)?.at.y ?? 0
  const guard = make('person.detail', Number(save.member))
  const animal = make(found.asset as AssetName)
  const s: Save = { member: `member:${save.member}`, by: byKey, scene, ...placeOf(scene, view0.camera.at, ground, view0.camera.yaw), start: 0, guard, animal, struck: was ? { x: was.at.x, y: was.at.y, z: was.at.z, yaw: was.facing } : null }
  const down = guardDown(scene)
  const dt = 1 / TICK_HZ
  const sign = look === 'left' ? 1 : -1
  const man: Record<string, number> = Object.fromEntries(WINDOWS.map((w) => [w.name, 0]))
  const beast: Record<string, number> = Object.fromEntries(WINDOWS.map((w) => [w.name, 0]))
  const fall: Record<string, boolean> = Object.fromEntries(WINDOWS.map((w) => [w.name, true]))
  let turned = 0
  // The animal's first drawn place against where it was the frame before: a jump at the scene's start.
  let jump = 0
  let seconds = 0
  let lies: Row['lies'] = null
  const trace: Row['trace'] = []
  const columns = (mask: Uint8Array | null): number[] | null => {
    if (!mask) return null
    let a = W, b = -1
    for (let i = 0; i < mask.length; i++) if (mask[i]) ((a = Math.min(a, i % W)), (b = Math.max(b, i % W)))
    return b < 0 ? null : [+(a / W).toFixed(2), +(b / W).toFixed(2)]
  }
  let sight = Infinity
  let onIt = Infinity
  let held = 0
  let heldAtCross: number | null = null
  const member = save.member
  const turns = GUARD_SCENE.windUp + (scene.kind === 'pack' ? GUARD_SCENE.beats[scene.clip].leap : GUARD_SCENE.beats.saveApex.leap)
  for (let tick = 0; tick * dt <= down + 1e-9; tick++) {
    const t = tick * dt
    seconds += dt
    const view = tick === 0 ? view0 : breachView(state, [])
    if (t < GUARD_SCENE.followSeconds) Object.assign(s, placeOf(scene, view.camera.at, ground, view.camera.yaw))
    if (tick === 0 && was) {
      // Astra's first place, as drawn before round thirteen: how far the animal jumped as its scene began.
      playSave({ ...s, struck: null }, t)
      jump = Math.hypot(animal.root.position.x - was.at.x, animal.root.position.z - was.at.z)
    }
    playSave(s, t)
    const c = view.camera
    const eye = new T.Vector3(c.at.x, c.at.y, c.at.z)
    const along = new T.Vector3(0, 0, -1).applyEuler(new T.Euler(c.pitch, c.yaw, 0, 'YXZ'))
    const toSight = nearest(guard.root, eye, along, Infinity)
    if (t <= turns + 1e-9) {
      sight = Math.min(sight, toSight)
      const it = middleOf(animal.root).sub(eye)
      const far = it.length()
      onIt = Math.min(onIt, nearest(guard.root, eye, it.normalize(), far))
    }
    const sees = (o: T.Object3D) => lineOfSight(colliders, state.breach.player.at, { x: o.position.x, z: o.position.z })
    const his = sees(guard.root) ? cover(guard.root, view) : null
    const its = sees(animal.root) ? cover(animal.root, view) : null
    if (t + dt > down + 1e-9 && his) {
      // Where he lies on the print, whatever covers him (the middle of his pixels, as shares) and how many show (16:9).
      let n = 0, u = 0, v = 0
      for (let i = 0; i < his.length; i++) if (his[i]) (n++, (u += (i % W) / W), (v += Math.floor(i / W) / H))
      lies = n === 0 ? null : { u: u / n, v: v / n, pixels: shows(his, WINDOWS[0]!).pixels }
    }
    trace.push([+t.toFixed(2), columns(his), columns(its), +toSight.toFixed(2)])
    if (heldAtCross === null && view.hud.detail.some((d) => d.member === member && d.state === 'dead')) heldAtCross = held
    for (const w of WINDOWS) {
      const h = his ? shows(his, w) : { rows: 0, pixels: 0 }
      if (w.name === '16:10' && h.rows >= SEEN_ROWS) held += dt
      const a = its ? shows(its, w) : { rows: 0, pixels: 0 }
      if (h.rows >= SEEN_ROWS) man[w.name]! += dt
      if (a.rows >= SEEN_ROWS) beast[w.name]! += dt
      if (t >= down - FALL_SECONDS - 1e-9 && h.pixels < SEEN_PIXELS) fall[w.name] = false
    }
    let next: FirstPersonInput = fireAfter !== undefined && tick + 1 === fireAfter ? { ...IDLE_INPUT, fire: true } : IDLE_INPUT
    if (look !== 'still' && t >= GUARD_SCENE.windUp + TURN.afterShot && turned < TURN.degrees) {
      const step = Math.min(TURN.perSecond * dt, TURN.degrees - turned)
      turned += step
      next = { ...next, yawDelta: (sign * step * Math.PI) / 180 }
    }
    const r = advanceGame(state, { act: 'breach', input: next })
    if (!r.ok || r.state.act !== 'breach') break
    state = r.state
  }
  // His face may cross a tick after the scene's down (the rules round his down to their tick): he is down, held no longer.
  for (let tick = 0; heldAtCross === null && tick < TICK_HZ; tick++) {
    if (breachView(state, []).hud.detail.some((d) => d.member === member && d.state === 'dead')) heldAtCross = held
    const r = advanceGame(state, { act: 'breach', input: IDLE_INPUT })
    if (!r.ok || r.state.act !== 'breach') break
    state = r.state
  }
  const after = breachView(state, [])
  const ruled = (key: string, o: T.Object3D) => {
    const e = after.entities.find((x) => x.key === key)
    return e ? Math.hypot(e.at.x - o.position.x, e.at.z - o.position.z) : NaN
  }
  const cut = { man: ruled(`member:${save.member}`, guard.root), animal: ruled(byKey, animal.root) }
  guard.dispose()
  animal.dispose()
  const name = scene.kind === 'pack' ? scene.clip : `stun ${scene.species.slice(7)}`
  return {
    park: found.park, profile: found.profile, at: before.breach.tick / TICK_HZ, asset: found.asset, bearing: found.bearing, metres: found.metres, side, from, scene: `${name}${scene.mirror ? '-r' : ''}`, look,
    seconds, lies, man, animal: beast, fall, jump, sight, onIt, trace, cut, heldAtCross,
  }
}
