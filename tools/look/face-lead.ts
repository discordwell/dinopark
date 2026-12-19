// Usage: node tools/look/face-lead.ts <state.json> <out.json>
// Look round eighteen: the saved state turned to face the lead's way (the view's first lead's `toward`, the walk's next
// point), level, so live.ts frames the lead as it reads straight ahead.
import { readFileSync, writeFileSync } from 'node:fs'
import type { BreachAct } from '../../src/contract/game.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'

const [src, dst] = process.argv.slice(2)
if (!src || !dst) throw new Error('usage: node tools/look/face-lead.ts <state.json> <out.json>')
const act = JSON.parse(readFileSync(src, 'utf8')) as BreachAct
const lead = breachView(act, []).hud.map?.leads?.[0]
if (!lead) throw new Error('no lead')
const p = act.breach.player
const yaw = Math.atan2(-(lead.toward.x - p.at.x), -(lead.toward.z - p.at.z))
writeFileSync(dst, JSON.stringify({ ...act, breach: { ...act.breach, player: { ...p, yaw, pitch: 0 } } }))
console.log(`${src}: toward ${lead.toward.x.toFixed(1)},${lead.toward.z.toFixed(1)} (${Math.hypot(lead.toward.x - p.at.x, lead.toward.z - p.at.z).toFixed(1)} m), clear ${lead.clear}, yaw ${yaw.toFixed(2)}`)
