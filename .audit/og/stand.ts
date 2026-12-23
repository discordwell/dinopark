// node .audit/og/stand.ts POLICY SEEDS [place]: plays each night; where it did not end, says where the last minutes went
import type { BreachAct } from '../../src/contract/game.ts'
import { FRESH_SNEAK, nextSneakStep } from '../../src/core/scripted/sneakBot.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { policyNamed } from '../../tools/play/batch.ts'
import { nightAtTheDoor } from '../../tools/play/night.ts'
import { actionsOf, createNightPlay } from '../../tools/play/nightPlay.ts'
const [who = 'sneak', list = '7', place = 'landing@22'] = process.argv.slice(2)
const [a, b] = list.split('-').map(Number)
for (let seed = a!; seed <= (b ?? a!); seed++) {
  const { act } = nightAtTheDoor(place, seed, { way: 'map', night: 'one' })
  const night = createNightPlay({ start: act, park: place, seed, reactionMs: 0 })
  const most = act.breach.tick + 45 * 1800
  const log: string[] = []
  let mind = FRESH_SNEAK, lastLog = 0
  const note = (m: unknown): void => {
    const s = night.state
    if (s.act !== 'breach' || s.breach.tick - lastLog < 300) return
    lastLog = s.breach.tick
    const { player: p, rooms, rounds, actors, phase } = s.breach
    const near = actors.filter((x) => x.mode !== 'dead' && Math.hypot(x.at.x - p.at.x, x.at.z - p.at.z) < 30).map((x) => `${x.kind.slice(0, 5)}:${x.mode}@${x.at.x.toFixed(0)},${x.at.z.toFixed(0)}`)
    log.push(`${((s.breach.tick) / 1800).toFixed(1)} ${phase} ${p.at.x.toFixed(1)},${p.at.z.toFixed(1)},${(p.feet ?? 0).toFixed(1)} ${p.stance} under ${p.underground} r${rounds} done ${rooms?.zones.map((z) => (z.thrownAt ? 1 : 0)).join('')} near ${near.join(' ')} ${JSON.stringify(m).slice(0, 420)}`)
  }
  if (who === 'sneak') while (!night.over && night.tick < most) {
    const step = nextSneakStep(night.state as BreachAct, NIGHT_PLAYERS.firstTimer, mind)
    mind = step.mind
    night.act(actionsOf(step.input), 1)
    note(mind)
  }
  else { const p = await policyNamed(who); const chunk = night.act.bind(night); const w = { ...night, get state() { return night.state }, get over() { return night.over }, get tick() { return night.tick }, act: (x: never, n: never) => { const r = chunk(x, n); note({}); return r } }; p.play(w as never, most) }
  const s = night.state
  console.log(`seed ${seed} ${who}: ${s.act === 'breach' ? 'NOT OUT' : 'out'} at ${(night.tick / 1800).toFixed(1)}`)
  if (s.act === 'breach') {
    console.log(`  zones ${s.level.rooms!.map((r, i) => `${i}:mast ${r.mast.at.x.toFixed(0)},${r.mast.at.z.toFixed(0)} hatches ${r.hatches.map((h) => `${h.pen}${h.stall ? 'S' : ''}/${h.hold}/${h.fence} gate ${h.gate.at.x.toFixed(0)},${h.gate.at.z.toFixed(0)} at ${h.at.x.toFixed(0)},${h.at.z.toFixed(0)}`).join('; ')}`).join('\n        ')}`)
    console.log(log.slice(-14).map((l) => `  ${l}`).join('\n')); console.log('  every 2 min: ' + log.filter((_, i) => i % 12 === 0).map((l) => l.split(' ').slice(0, 3).join(' ')).join(' | '))
  }
}
