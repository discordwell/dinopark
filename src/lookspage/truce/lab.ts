import type { BreachAct } from '../../contract/game.ts'
import { breachScenery, breachView } from '../../core/view/firstPersonView.ts'
import { COMPANION } from '../../core/data/breach.ts'
import { mountFirstPerson } from '../../game/fp/fpScreen.ts'
import { createStage } from '../../gfx/stage.ts'

// Keep the game's lamp slots, held rifle, eye pass and actor positions.
// On the old kit take the view's original pose and eye coordinates.
export async function lab(warn: boolean) {
  const act: BreachAct = await (await fetch('truce-lab.json')).json()
  const stage = createStage()
  const overlay = document.createElement('div')
  document.body.append(overlay)
  const screen = mountFirstPerson({
    stage, overlay, act() { throw Error('Still') }, hold() {}, console() {}, setUi() {},
  }, breachScenery(act.level, act.park, act.risk))
  const frame = breachView(act, [])
  const { actors, attention, companion } = act.breach
  const entities = frame.entities.map(e => {
    if (!warn || e.asset !== 'animal.compy') return e
    const a = actors.find(a => e.key === 'actor:' + a.id)
    if (!a || attention[a.id]?.state !== 'warning') return e
    return { ...e, clip: 'warn' as const, clipTime: companion.seconds - COMPANION.warnSeconds }
  })
  // The only glints at this beat belong to the two lab packs.
  const glints = warn ? entities.flatMap(e => {
    if (e.clip !== 'warn') return []
    const c = Math.cos(e.facing), s = Math.sin(e.facing)
    return [-0.05, 0.05].map(x => ({ kind: 'marked' as const, at: {
      x: e.at.x + c * x + s * 0.06, y: 0.63, z: e.at.z - s * x + c * 0.06,
    } }))
  }) : frame.glints
  screen.draw({ ...frame, entities, glints }, 8)
  stage.render()
  window.__viewerReady = true
}
