// Usage: node tools/look/cross-timing.ts [--parks compact,sprawling,exposed] [--players firstTimer,skilled] [--minutes 30]
//        node tools/look/cross-timing.ts --stage <breach state> [--yaws 0,90,180,270]
// Look round twenty-three, step 3 (stranger Q's finding 7: "the X came 10 to 30 seconds after the death sounds"): plays
// the reference parks' nights with the scripted night players and, each tick, the night's view and the HUD's face row as
// src/game/fp/hud.ts draws it (inScene over the scenes the view hands it, then createMarks). For every man's scene (the
// rules' guardSaves) it prints when he is down in the scene (guardDown) and when his face first shows crossed, in
// seconds after the save, and the difference. A face crossed before he is down, or long after, is the finding.
// --stage: since R154 the scripted nights hurt nobody, so a save is staged on a saved state instead: you hurt, a raptor
// 1.4 m ahead, and the rules' own resolveHits landing it (the man who has been with you longest steps in), once a man with
// you, the player turned to each --yaws; then the night runs on idle for 12 s.
import type { GameState } from '../../src/contract/game.ts'
import type { GuardScene } from '../../src/contract/view.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { guardDown } from '../../src/core/guardScene.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { REFERENCE_PARK_NAMES, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { createMarks, inScene } from '../../src/game/fp/hud.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { readFileSync } from 'node:fs'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct, GameEvent } from '../../src/contract/game.ts'
import { resolveHits } from '../../src/core/breach/hits.ts'
import { forward } from '../../src/core/geom/vec2.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const parks = (flag('--parks')?.split(',') ?? REFERENCE_PARK_NAMES) as ReferenceParkName[]
const players = (flag('--players')?.split(',') ?? ['firstTimer', 'skilled']) as BreachProfile[]
const ticksMax = Number(flag('--minutes') ?? 30) * 60 * TICK_HZ
const dt = 1 / TICK_HZ

let worst = 0
let saves = 0

/** One night's watch of the face row: `next` gives each tick's state and events, or null when the night is done. */
function watch(label: string, first: { state: GameState; events: readonly GameEvent[] }, next: (state: GameState) => { state: GameState; events: readonly GameEvent[] } | null): void {
  let state = first.state
  let events = first.events
  const scenes = new Map<string, GuardScene>()
  const marks = createMarks()
  const open = new Map<number, { at: number; down: number | null; scene: boolean }>()
  for (;;) {
    if (state.act !== 'breach') break
    {
      const now = state.breach.tick / TICK_HZ
      for (const e of events) if (e.kind === 'guardSaves') open.set(Number(e.member), { at: now, down: null, scene: false })
      const view = breachView(state, events)
      if (view.guardSave) scenes.set(view.guardSave.member, view.guardSave.scene)
      const detail = inScene(view, scenes)
      const row = marks.frame({ ...view, hud: { ...view.hud, detail } }, dt)
      const states = new Map(detail.map((d) => [d.member as number, row.held.get(d.member as number) ?? d.state]))
      for (const [member, s] of open) {
        const key = view.intercept && Number(view.intercept.member.slice(view.intercept.member.lastIndexOf(':') + 1)) === member ? view.intercept.member : null
        const kept = key === null ? undefined : scenes.get(key)
        if (kept !== undefined) {
          s.scene = true
          s.down ??= s.at + guardDown(kept)
        }
        const lost = states.get(member) === 'dead' || states.get(member) === 'culled'
        if (!lost) continue
        const crossed = now - s.at
        const down = s.down === null ? null : s.down - s.at
        const off = down === null ? crossed : crossed - down
        worst = Math.max(worst, Math.abs(off))
        saves++
        console.log(`${label} man ${member}: save at ${s.at.toFixed(1)} s, down ${down === null ? '(no scene drawn)' : `+${down.toFixed(2)} s`}, face crossed +${crossed.toFixed(2)} s, ${off >= 0 ? 'late' : 'early'} by ${Math.abs(off).toFixed(2)} s`)
        open.delete(member)
      }
    }
    const after = next(state)
    if (after === null) break
    state = after.state
    events = after.events
  }
  for (const [member, s] of open) console.log(`${label} man ${member}: save at ${s.at.toFixed(1)} s, face never crossed`)
}

const stage = flag('--stage')
if (stage !== null) {
  const base = JSON.parse(readFileSync(stage, 'utf8')) as BreachAct
  for (const deg of (flag('--yaws') ?? '0,90,180,270').split(',').map(Number)) {
    const b0 = base.breach
    const yaw = b0.player.yaw + (deg * Math.PI) / 180
    const f = forward(yaw)
    const at = { x: b0.player.at.x + f.x * 1.4, z: b0.player.at.z + f.z * 1.4 }
    const raptor = { id: 0, kind: 'velociraptor', at, facing: yaw + Math.PI, mode: 'leap', timer: 0, rounds: 1, pack: null, pen: null, cause: { kind: 'scatter' } }
    const b = { ...b0, player: { ...b0.player, yaw }, actors: [raptor], attention: [{ state: 'hostile', seconds: 30, by: 'sight', noticed: 3 }], hurt: { at: b0.tick, by: 0 } } as unknown as BreachAct['breach']
    const landed = resolveHits(b, base.level, [{ by: 0 as never, at, cause: { kind: 'scatter' }, large: false }])
    const end = b0.tick + 12 * TICK_HZ
    watch(`staged, turned ${deg} deg:`, { state: { ...base, breach: landed.state }, events: landed.events }, (st) => {
      if (st.act !== 'breach' || st.breach.tick >= end) return null
      const n = advanceGame(st, { act: 'breach', input: IDLE_INPUT })
      if (!n.ok) throw new Error(`refused: ${JSON.stringify(n.refusal)}`)
      return { state: n.state, events: n.events }
    })
  }
} else {
  for (const name of parks) {
    for (const profile of players) {
      let mind: BotMind = FRESH_MIND
      let ticks = 0
      watch(`${name} ${profile}`, { state: cutAt(buildReferencePark(name)).act, events: [] }, (st) => {
        if (st.act !== 'breach' || ticks++ >= ticksMax) return null
        const step = nextBreachStep(st, NIGHT_PLAYERS[profile], 'escape', profile, mind)
        mind = step.mind
        const n = advanceGame(st, { act: 'breach', input: step.input })
        if (!n.ok) throw new Error(`refused: ${JSON.stringify(n.refusal)}`)
        return { state: n.state, events: n.events }
      })
    }
  }
}
console.log(`${saves} saves; the face crossed at most ${worst.toFixed(2)} s off his fall`)
