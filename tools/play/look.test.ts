// What the native night says is what the page shows (tools/play/README.md). A check of the harness found the look
// telling a strike's seconds to the tenth while the page drew no mark, and the map inking what the page's map does not.
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../src/contract/game.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { RED_WASH, WAKE_LINES } from '../../src/core/data/look.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { NATIVE_LOOK } from '../../src/core/data/bot.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { lineOfSight } from '../../src/core/geom/ray.ts'
import { rayHit, shapeBounds, type Collider } from '../../src/core/geom/shapes.ts'
import { cellCentreWorld, cellX, cellY } from '../../src/core/ids.ts'
import { blockerKindOf, levelColliders } from '../../src/level/geometry.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { strikeMarks, tellBearings } from '../../src/core/view/screenMarks.ts'
import { nightAtTheDoor, parseAct } from './night.ts'
import { actionsOf, createNightPlay } from './nightPlay.ts'
import { mapText } from './nightText.ts'
import { FRAME_ASPECT, perceive, sceneryOf, sightClear, wayAhead } from './perceive.ts'

const sceneryOfAct = (act: BreachAct) => sceneryOf(act).entities

/** The words of the view's captions (captionOf in src/core/view/firstPersonView.ts), which the page never draws. */
const CAPTIONS = /died stopping it\.|stopped it\.|"Saved"|Refilled: \d+ rounds|Relay restored|You died\./

describe('the look says only what the page shows', () => {
  it('speaks of a strike only where the page draws its claw, of the red wash where it shows, and of no caption', () => {
    // The scripted player that turns its back on what hunts it, on exposed: struck at from in the frame and out of it.
    const profile: BreachProfile = 'backTurner'
    const { act, seed } = nightAtTheDoor('exposed')
    const night = createNightPlay({ start: act, park: 'exposed', seed, reactionMs: 0, out: null })
    let mind: BotMind = FRESH_MIND
    const seen = { tellInFrame: 0, claw: 0, wash: 0 }
    let woke = 0
    while (!night.over && night.tick < 45 * 60 * TICK_HZ) {
      if (night.tick % 10 === 0) {
        const look = night.look()
        if (look.view) {
          const tells = look.view.hud.strikeTells ?? []
          const claws = strikeMarks(look.view, FRAME_ASPECT, 0)
          const wash = claws.length > 0 ? [] : tellBearings(look.view, FRAME_ASPECT)
          if (tells.length > 0 && claws.length === 0) seen.tellInFrame++
          if (claws.length > 0) seen.claw++
          if (wash.length > 0) seen.wash++
          expect(look.text.includes('claw'), look.text).toBe(claws.length > 0)
          expect(look.text.includes('red glow'), look.text).toBe(wash.length > 0)
          expect(look.text).not.toMatch(/strike in \d/)
          expect(look.text).not.toMatch(CAPTIONS)
          if (Object.values(WAKE_LINES).some((line) => look.text.includes(line))) woke++
        }
      }
      const step = nextBreachStep(night.state as BreachAct, NIGHT_PLAYERS[profile], 'escape', profile, mind)
      mind = step.mind
      night.act(actionsOf(step.input), 1)
    }
    expect(seen.tellInFrame).toBeGreaterThan(0)
    // Edited by look, round thirty-one, step 3 (2026-12-20, the growl published in 5d24a513, so RED_WASH.today is
    // false): today's night draws neither the claw nor the red glow, and the look must then say neither.
    expect(seen.claw > 0).toBe(RED_WASH.today)
    expect(seen.wash > 0).toBe(RED_WASH.today)
    if (night.summary().deaths > 0) expect(woke).toBeGreaterThan(0)
  }, 240_000)

  it('reads on the map only what the page inks: no blue ink, route, wake, men, packs, territory or broken pens', () => {
    const { act, seed } = nightAtTheDoor('compact')
    const night = createNightPlay({ start: act, park: 'compact', seed, out: null })
    night.act([], 4 * TICK_HZ)
    const { actions, ticks } = parseAct(new URLSearchParams('do=raise&ms=1500'))
    night.act(actions, ticks)
    const state = night.state as BreachAct
    const text = mapText(state, breachView(state, []).hud.map)
    const grid = text.split('\n').filter((line) => /^[ \d]\d /.test(line)).map((line) => line.slice(3))
    expect(grid.length).toBeGreaterThan(10)
    expect(grid.join('').replace(/[.=\-^~,#PSHRrV@]/g, '')).toBe('')
    expect(text).not.toMatch(/blue ink|route|wake|pack|territory|broken/i)
  })

  it("sees a station over the jeep parked beside it", () => {
    // A check, 2026-12-20: a lit station dropped out of sight at 67 m and came back at 6 m. Its own jeep stood on the
    // line to the middle of its near side and hid all of it, though the station stands more than twice the jeep's height.
    const { act } = nightAtTheDoor('exposed')
    const view = breachView(act, [])
    const jeeps = act.level.geometry.colliders.filter((c) => c.id.startsWith('prop.jeep:'))
    let tried = 0
    for (const station of view.entities.filter((e) => e.asset === 'station.security')) {
      const jeep = jeeps.find((c) => c.id === `prop.jeep:${station.key.split(':')[1]}`)
      if (!jeep) continue
      const b = shapeBounds(jeep.shape)
      const [jx, jz] = [(b.min.x + b.max.x) / 2 - station.at.x, (b.min.z + b.max.z) / 2 - station.at.z]
      const n = Math.hypot(jx, jz)
      for (const metres of [20, 50]) {
        const at = { x: station.at.x + (jx / n) * metres, y: view.camera.at.y, z: station.at.z + (jz / n) * metres }
        // The rules' yaw: 0 faces north (-z), and the eye looks along (-sin yaw, -cos yaw).
        const yaw = Math.atan2(at.x - station.at.x, at.z - station.at.z)
        const seen = perceive(act, { ...view, camera: { ...view.camera, at, yaw } }).built.map((t) => t.key)
        expect(seen, `${station.key} from its jeep's side at ${metres} m`).toContain(station.key)
        tried++
      }
    }
    expect(tried).toBeGreaterThan(0)
  })

  // His checker, 2026-12-20: "walls, fences and pen edges are not in the look", so they walked into things (once losing
  // 20 s); "fences, trees and walls carry no height, so they hide everything behind them"; the shelter's door side and
  // which water stops you were not said.
  it("sees by the rules' own line of sight, each blocker as tall as it is drawn", () => {
    const { act } = nightAtTheDoor('compact')
    const colliders = levelColliders(act.level)
    // Heights only ever let a person see more than the rules' line: where the rules see, so does the look.
    let s = 7
    const rnd = (): number => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648)
    const size = act.level.cellWorldMetres * 30
    let blocked = 0
    for (let i = 0; i < 4000; i++) {
      const eye = { x: rnd() * size, z: rnd() * size * 0.66 }
      const to = { x: eye.x + (rnd() - 0.5) * 120, z: eye.z + (rnd() - 0.5) * 120 }
      if (lineOfSight(colliders, eye, to)) expect(sightClear(colliders, eye, to, 0.5)).toBe(true)
      else blocked++
    }
    expect(blocked).toBeGreaterThan(100)

    // A fence hides nothing: through the middle of a pen's fence, 6 m each side, the rules and the look both see.
    const fence = act.level.geometry.colliders.find((c) => /^fence:\d+:\d+:\d+$/.test(c.id) && c.shape.kind === 'wall')!
    if (fence.shape.kind !== 'wall') throw new Error('a fence is a wall')
    const { a, b } = fence.shape
    const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }
    const n = { x: -(b.z - a.z) / Math.hypot(b.x - a.x, b.z - a.z), z: (b.x - a.x) / Math.hypot(b.x - a.x, b.z - a.z) }
    const [near, far] = [{ x: mid.x - n.x * 6, z: mid.z - n.z * 6 }, { x: mid.x + n.x * 6, z: mid.z + n.z * 6 }]
    expect(rayHit(fence.shape, near, { x: far.x - near.x, z: far.z - near.z }, 1)).not.toBeNull()
    expect(fence.blocksSight).toBe(false)
    expect(sightClear(colliders, near, far, assetSpec('animal.velociraptor').size[1])).toBe(lineOfSight(colliders, near, far))

    // A trunk hides a raptor behind it, but not a relay's beacon, which stands over the treeline.
    const trunks = act.level.geometry.colliders.filter((c) => c.id.startsWith('trunk:'))
    let tried = 0
    for (const trunk of trunks) {
      if (trunk.shape.kind !== 'circle') continue
      const c = trunk.shape.center
      for (let k = 0; k < 16 && tried < 3; k++) {
        const u = { x: Math.cos((k * Math.PI) / 8), z: Math.sin((k * Math.PI) / 8) }
        const eye = { x: c.x - u.x * 30, z: c.z - u.z * 30 }
        const to = { x: c.x + u.x * 3, z: c.z + u.z * 3 }
        const span = { min: { x: Math.min(eye.x, to.x), z: Math.min(eye.z, to.z) }, max: { x: Math.max(eye.x, to.x), z: Math.max(eye.z, to.z) } }
        const between = collidersIn(colliders, span, (x: Collider) => x.blocksSight).filter((x) => rayHit(x.shape, eye, { x: to.x - eye.x, z: to.z - eye.z }, 1) !== null)
        if (between.length !== 1 || between[0]!.id !== trunk.id) continue
        expect(lineOfSight(colliders, eye, to)).toBe(false)
        expect(sightClear(colliders, eye, to, assetSpec('animal.velociraptor').size[1])).toBe(false)
        expect(sightClear(colliders, eye, to, assetSpec('marker.relay').size[1])).toBe(true)
        tried++
      }
    }
    expect(tried).toBe(3)
  })

  it('names the fence ahead that a walk then stops at, and nothing behind you', () => {
    const { act, seed } = nightAtTheDoor('compact')
    const fence = act.level.geometry.colliders.find((c) => /^fence:\d+:\d+:\d+$/.test(c.id) && c.shape.kind === 'wall')!
    if (fence.shape.kind !== 'wall') throw new Error('a fence is a wall')
    const { a, b } = fence.shape
    const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }
    const len = Math.hypot(b.x - a.x, b.z - a.z)
    // Stand 5 m from the fence's middle on the side away from its pen, facing it.
    const pen = act.park.pens.find((p) => fence.id.startsWith(`fence:${p.id}:`))!
    const inside = cellCentreWorld(Number(fence.id.split(':')[2]) as never, act.level.cellWorldMetres)
    let n = { x: -(b.z - a.z) / len, z: (b.x - a.x) / len }
    if (n.x * (inside.x - mid.x) + n.z * (inside.z - mid.z) > 0) n = { x: -n.x, z: -n.z }
    const at = { x: mid.x + n.x * 5, z: mid.z + n.z * 5 }
    const yaw = Math.atan2(n.x, n.z) // forward(yaw) = (-sin, -cos): back along n, toward the fence
    const ahead = wayAhead(act, at, yaw)
    const named = ahead.find((w) => w.key === `pen:${pen.id}`)
    expect(named, JSON.stringify(ahead)).toBeDefined()
    expect(named!.what).toContain('pen fence')
    expect(named!.bearing.metres).toBeGreaterThan(4)
    expect(named!.bearing.metres).toBeLessThan(5)
    expect(named!.bearing.clock).toBe(12)
    expect(ahead.every((w) => w.bearing.metres <= NATIVE_LOOK.wayMetres)).toBe(true)
    expect(wayAhead(act, at, yaw + Math.PI).some((w) => w.key === `pen:${pen.id}`)).toBe(false)
    // The look says it, and three seconds of walking ahead stop at it.
    const start = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at, yaw } } }
    const night = createNightPlay({ start, park: 'compact', seed, reactionMs: 0, out: null })
    expect(night.look().text).toMatch(/In your way within 10 m:\n {2}a pen fence/)
    night.act(parseAct(new URLSearchParams('do=walk&dir=forward&ms=3000')).actions, 3 * TICK_HZ)
    const after = (night.state as BreachAct).breach.player.at
    const gone = (after.x - at.x) * -n.x + (after.z - at.z) * -n.z
    expect(gone).toBeGreaterThan(3)
    expect(gone).toBeLessThan(5)
  })

  it("names the side of the shelter's door, as the level has it", () => {
    const { act } = nightAtTheDoor('compact')
    const view = breachView(act, [])
    const shelter = sceneryEntity(act, 'building.strongpoint')
    const m = act.level.cellWorldMetres
    const out = { x: cellX(act.level.strongpointStep) - cellX(act.level.strongpoint), z: cellY(act.level.strongpointStep) - cellY(act.level.strongpoint) }
    const compass = out.x > 0 ? 'east' : out.x < 0 ? 'west' : out.z > 0 ? 'south' : 'north'
    const centre = cellCentreWorld(act.level.strongpoint, m)
    for (const [side, words] of [[1, 'facing you'], [-1, 'on the far side']] as const) {
      const at = { x: centre.x + out.x * side * 40, y: view.camera.at.y, z: centre.z + out.z * side * 40 }
      const yaw = Math.atan2(at.x - centre.x, at.z - centre.z)
      const seen = perceive(act, { ...view, camera: { ...view.camera, at, yaw } }).built.find((t) => t.key === shelter)
      expect(seen?.door, `${words} from ${JSON.stringify(at)}`).toEqual({ compass, fromYou: words })
    }
  })

  it('marks on the map the water that stops you, and only that', () => {
    const { act, seed } = nightAtTheDoor('compact')
    const night = createNightPlay({ start: act, park: 'compact', seed, out: null })
    night.act([], 4 * TICK_HZ)
    const { actions, ticks } = parseAct(new URLSearchParams('do=raise&ms=1500'))
    night.act(actions, ticks)
    const state = night.state as BreachAct
    const text = mapText(state, breachView(state, []).hud.map)
    expect(text).toContain('~ water (all of it stops you')
    const grid = text.split('\n').filter((line) => /^[ \d]\d /.test(line)).map((line) => line.slice(3))
    const m = act.level.cellWorldMetres
    const stops = (x: number, y: number): boolean =>
      act.level.geometry.colliders.some((c) => blockerKindOf(c)?.kind === 'water' && rayHit(c.shape, { x: (x + 0.5) * m, z: (y + 0.5) * m - 0.01 }, { x: 0, z: 0.02 }, 1) !== null)
    let wet = 0
    grid.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '~') {
        wet++
        expect(stops(x, y), `(${x}, ${y})`).toBe(true)
      } else if (/[.=\-^,#P]/.test(ch)) expect(stops(x, y), `(${x}, ${y}) ${ch}`).toBe(false)
    }))
    expect(wet).toBeGreaterThan(10)
  })
})

/** The key of the scenery's one entity of this asset. */
function sceneryEntity(act: BreachAct, asset: string): string {
  return [...breachView(act, []).entities, ...sceneryOfAct(act)].find((e) => e.asset === asset)!.key
}
