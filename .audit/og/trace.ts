// node .audit/og/trace.ts SEED MINUTE N : the sneak's night to MINUTE, then N ticks one by one
import type { BreachAct } from '../../src/contract/game.ts'
import { FRESH_SNEAK, nextSneakStep } from '../../src/core/scripted/sneakBot.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { nightAtTheDoor } from '../../tools/play/night.ts'
import { actionsOf, createNightPlay } from '../../tools/play/nightPlay.ts'
import { onwardTo, netOf, walksStraight, PERSON } from '../../src/core/ground/ways.ts'
import { nextBreachStep } from '../../src/core/scripted/breachBot.ts'
import { groundAt, feetOf } from '../../src/core/ground/world.ts'
const [seed, minute, n] = process.argv.slice(2).map(Number) as [number, number, number]
const { act } = nightAtTheDoor('landing@22', seed, { way: 'map', night: 'one' })
const night = createNightPlay({ start: act, park: 'landing@22', seed, reactionMs: 0 })
const from = act.breach.tick
let mind = FRESH_SNEAK
const step = (say: boolean): void => {
  const s = night.state as BreachAct
  const r = nextSneakStep(s, NIGHT_PLAYERS.firstTimer, mind)
  mind = r.mind
  if (say && (Math.abs(r.input.yawDelta) > 0.02 || night.tick % 15 === 0)) {
    const b = s.breach, p = b.player
    const m = (mind as never as { bot?: { rooms?: { zone: number; hatch: number } } }).bot?.rooms
    const h = m && m.hatch >= 0 && m.zone >= 0 ? s.level.rooms![m.zone]!.hatches[m.hatch] : undefined
    const y = feetOf(s.level, p)
    const w = h ? [h.at, h.gate.inside, h.gate.outside].map((q) => { const o = onwardTo(s.level, { ...p.at, y }, { ...q, y: groundAt(s.level, q) }); return o ? `${o.metres.toFixed(0)}m via ${o.aim.x.toFixed(2)},${o.aim.z.toFixed(2)},${o.aim.y.toFixed(1)}` : 'none' }) : []
    const i = r.input
    console.log(b.tick, `${p.at.x.toFixed(2)},${p.at.z.toFixed(2)},${y.toFixed(2)} yaw ${p.yaw.toFixed(2)} turn ${i.yawDelta.toFixed(2)} move ${i.moveX},${i.moveZ} crouch ${i.crouch} use ${i.use}`, 'hatch', h?.pen, h?.hold, w.join(' | '), 'base', JSON.stringify(((x) => ({ y: +x.input.yawDelta.toFixed(2), z: x.input.moveZ, c: x.input.crouch, m: x.input.map }))(nextBreachStep(s, NIGHT_PLAYERS.firstTimer, 'escape', 'firstTimer', mind.bot))), 'prowl', b.prowl?.filter((q) => q.knows !== 'unaware').map((q) => q.pack + q.knows).join(','), 'ups', JSON.stringify(b.rooms).slice(0, 300), 'stopped', p.stoppedMetres?.toFixed(2), JSON.stringify(m), 'actors', b.actors.filter((a) => Math.hypot(a.at.x - p.at.x, a.at.z - p.at.z) < 12).map((a) => `${a.kind.slice(0,5)}:${a.mode}/${(a as any).prowl?.does}@${a.at.x.toFixed(1)},${a.at.z.toFixed(1)}`).join(' '))
  }
  night.act(actionsOf(r.input), 1)
}
while (!night.over && night.tick < act.breach.tick - from + minute * 1800) step(false)
for (let k = 0; k < n && !night.over; k++) step(true)
void netOf; void walksStraight; void PERSON
