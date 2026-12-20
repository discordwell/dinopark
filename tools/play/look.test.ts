// What the native night says is what the page shows (tools/play/README.md). A check of the harness found the look
// telling a strike's seconds to the tenth while the page drew no mark, and the map inking what the page's map does not.
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../src/contract/game.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { RED_WASH, WAKE_LINES } from '../../src/core/data/look.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { shapeBounds } from '../../src/core/geom/shapes.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { strikeMarks, tellBearings } from '../../src/core/view/screenMarks.ts'
import { nightAtTheDoor, parseAct } from './night.ts'
import { actionsOf, createNightPlay } from './nightPlay.ts'
import { mapText } from './nightText.ts'
import { FRAME_ASPECT, perceive } from './perceive.ts'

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
})
