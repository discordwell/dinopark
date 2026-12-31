/**
 * The airfield's radio, whose exchange is the owner's own (R178): of every night that has one, whether he comes to it and presses it.
 *
 *   node tools/play/radios.ts isles 1-50 [--prints]     the landings of islands 1 to 50, by four players and three purses, in month 18 to 24 and in month 6
 *   node tools/play/radios.ts zoos 1-40 [--prints]      the zoos by themselves (the test page's `day=run`), two players, plain and with lines, each furnished too
 *
 * A line for each night in which something is amiss: `SHUT` he comes nowhere from where he begins; `HELD` ground he gets on to and not off; `LOST` the radio is not come to; `MUTE` it is, and his hand does not press it; `HIDDEN` leaves stand
 * between it and more than three of seven places eight metres before it, on the side the step lies on from the pad.
 * `--prints`: in place of that every night's radio and ground, and the prints of what is laid along his ways, one line each, for two versions to be held against each other; `BARE`: the thicket gave way to it.
 */
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { usableOf } from '../../src/core/breach/usable.ts'
import { shutOff, walksOf } from '../../src/core/breach/wayThrough.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import { lineStop } from '../../src/core/ground/sight.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { printOf } from '../../src/core/save.ts'
import { nodeCentre, netOf } from '../../src/core/ground/ways.ts'
import { cutJourney, layingOf } from '../../src/core/journey/legs.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { furnished } from '../../src/core/testing/ownZoo.ts'
import { stoodAt, turnTo } from './getsOff.ts'
import { player } from './ways.ts'

const [, , mode, range] = process.argv as string[], [from, to] = range!.split('-').map(Number) as [number, number]
const sum = { nights: 0, shut: 0, held: 0, lost: 0, mute: 0, hidden: 0 }, PRINTS = process.argv.includes('--prints')
/** The night as he has it once he is through his first scene: paper and pistol in his hands. */
function armed(from: BreachAct): BreachAct {
  const plays = player('never')
  let a = from
  for (let t = 0; t < 90 * 30 && (a.breach.map === null || a.breach.mapNight?.armedAt === undefined || a.breach.opening !== null); t++) { const r = advanceBreach(a, plays(a)); if (!r.ok || r.state.act !== 'breach') throw new Error('over before it began'); a = r.state }
  if (a.breach.map === null || a.breach.mapNight?.armedAt === undefined) throw new Error(`not armed: map ${a.breach.map === null ? 'none' : 'there'}, phase ${a.breach.phase}`)
  return a
}
/** From how many of seven places before the radio leaves hide it. */
function inLeaves(level: BreachAct['level']): number {
  const { radio, at: pad } = level.way!.airfield, step = cellCentreWorld(level.strongpointStep, level.cellWorldMetres), out = Math.atan2(step.z - pad.z, step.x - pad.x)
  return [-45, -30, -15, 0, 15, 30, 45].map((a) => out + (a * Math.PI) / 180).filter((a) => {
    const d = { x: -Math.cos(a), z: -Math.sin(a) }, from = { x: radio.x - 8 * d.x, z: radio.z - 8 * d.z }, eye = { ...from, y: groundAt(level, from) + PLAYER.eyeHeight }
    return lineStop(level, eye, d, (groundAt(level, radio) + 1 - eye.y) / 8, 8, (c) => c.soft !== undefined, false).by !== null
  }).length
}
function ask(name: string, laid: BreachAct): void {
  if (PRINTS) { const { x, z } = laid.level.way!.airfield.radio; const { finds, tide, passing, land } = laid.level, of = (thing: unknown): string => printOf(thing).slice(0, 8); console.log(`${name}: radio ${x.toFixed(2)},${z.toFixed(2)} ground ${laid.ground} finds ${of(finds)} tide ${of(tide)} passing ${of(passing)} lamps ${of(land?.lamps)} leaves ${inLeaves(laid.level)} of 7${laid.level.way!.airfield.bare === true ? ' BARE' : ''}`); return }
  // Shut in where he begins he gets through no first scene either.
  const { seen: from } = walksOf(laid.level), ground = from.reduce((n, x) => n + x, 0)
  if (ground < 2000) { sum.nights++; sum.shut++; console.log(`SHUT ${name}: he comes to ${(ground / 4).toFixed(0)} m2 from where he begins`); return }
  const act = armed(laid), { level } = act, radio = level.way!.airfield.radio, shut = shutOff(level), lost = shut.lost.some((g) => g.name === 'the radio')
  sum.nights++
  const leaves = inLeaves(level)
  if (leaves > 3) { sum.hidden++; console.log(`HIDDEN ${name}: radio ${radio.x.toFixed(0)},${radio.z.toFixed(0)}, by leaves from ${leaves} of 7`) }
  if (shut.held.length > 0) { sum.held++; console.log(`HELD ${name}: ${shut.held.map((h) => `${h.square.toFixed(1)} m2 at ${h.at.x.toFixed(0)},${h.at.z.toFixed(0)}: ${h.through()}`).join('; ')}`) }
  // His hand on it: from the nearest places he comes to, turned to it, E.
  const net = netOf(level), { seen } = walksOf(level), near: { d: number; at: Vec2 & { y: number } }[] = []
  for (let n = 0; n < seen.length; n++) if (seen[n] === 1) { const at = nodeCentre(net, n), d = distance(at, radio); if (d < 3) near.push({ d, at }) }
  let said = false, by = 0
  for (const { at } of near.sort((a, b) => a.d - b.d).filter((_, i) => i % 5 === 0).slice(0, 12)) {
    const s = stoodAt(act, at, 0, at.y), p = s.breach.player, a: BreachAct = { ...s, breach: { ...s.breach, mapNight: { ...s.breach.mapNight!, armedAt: s.breach.mapNight!.armedAt ?? s.breach.tick }, player: { ...p, yaw: turnTo(p.at, 0, radio) } } }
    if (usableOf(level, a.breach)?.kind !== 'radio') continue
    by++
    let now = a
    for (let t = 0; t < 40 && !said; t++) { const r = advanceBreach(now, { ...IDLE_INPUT, use: t % 10 < 5 }); if (!r.ok || r.state.act !== 'breach') break; said = r.events.some((e) => e.kind === 'radio'); now = r.state }
    if (said) break
  }
  if (lost || !said) {
    if (lost) sum.lost++
    if (!said) sum.mute++
    const solid = level.geometry.colliders.filter((c) => c.blocksMove).map((c) => ({ id: c.id, d: signedDistance(c.shape, radio).distance })).sort((x, y) => x.d - y.d)[0]
    console.log(`${lost ? 'LOST' : 'MUTE'} ${name}: radio ${radio.x.toFixed(0)},${radio.z.toFixed(0)}, pressed ${said} (hand on it from ${by}); in ${solid?.id} ${solid?.d.toFixed(1)}; strongpoint ${level.strongpoint} bunker ${level.bunker} step ${level.strongpointStep}, shelter ${level.noShelter !== true}`)
  }
}
const players: IslePlayer[] = ['squares', 'zoos', 'breeder', 'hasty'] as never, purses = [1, 0.8, 1.3], days = [18, 20, 22, 24]
for (let s = from; s <= to; s++) {
  try {
    if (mode === 'isles') {
      // As the census has them, and the same island early on, while it is small.
      for (const [d, k] of [[days[Math.floor(s / 12) % 4]!, s], [6, s + 1]] as const) {
        const zoo = landingZoo(s), player = players[k % 4]!, purse = purses[Math.floor(k / 4) % 3]!, isle = playIsle(s, { ...zoo, cashM: zoo.cashM * purse }, player, d, { desk: 'good' }).isle, cut = cutJourney(isle)
        if (cut === null) { console.log(`NONE isle ${s}:${d}`); continue }
        ask(`isle ${s}:${d}:${player}:${purse}`, { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! })
      }
    } else for (const player of ['careful', 'optimiser'] as const) for (const [way, options] of [['plain', { days: 9, leaves: true }], ['lines', { days: 9, leaves: true, lines: 'good', answers: 'closed' }]] as const) {
      const { park } = playRunning(s, player, options).run
      ask(`zoo ${player}:${s} ${way}`, withOneNight(atTheDoor(nightOf(park, s as Seed).act)))
      ask(`zoo ${player}:${s} ${way} furnished`, withOneNight(atTheDoor(nightOf(furnished(park), s as Seed).act)))
    }
  } catch (e) { console.log(`ERR ${s}: ${(e as Error).message.slice(0, 160)}`) }
}
console.log(`sum ${mode} ${range}: ${JSON.stringify(sum)}`)
