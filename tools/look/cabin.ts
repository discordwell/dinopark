// Usage: node tools/look/cabin.ts <out dir> --kept <file> [--only stairs,door,...] [--size 480x270]
// 628 to 634, the cabin of the high land's own way as one gets into it, in a player's own kept night (`SAVE{...}END`, a night that stands in the high land), through his own eyes on the built page:
//   stairs  at the head of its stair; back: before its back, the crank over the side; door: before its open side; sill: on the sill; in: just got in, his hand out to the brake; crank: he looks to the crank, folded and strapped, and where his hand is then
//   brake   the lever in his hand; hangs, strap: in the dip, the strap falling, and off; coaster: his own coaster by lightning from the highest of the towers; post: the broken post of the pen that is empty; map: the paper map with its key
// DRIVE_NO_BUILD=1 serves the dist/ already built.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { outOfCabin } from '../../src/core/breach/cabin.ts'
import { cabinNow } from '../../src/core/breach/cableways.ts'
import { handAt, isLift, type LiftLine } from '../../src/core/breach/chair.ts'
import { onRails } from '../../src/core/breach/coasters.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'
import { journeyIn, openNight } from '../../src/core/keep/nightKeep.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2), flag = (name: string, or = ''): string => { const i = args.indexOf(name); return i >= 0 ? (args[i + 1] ?? or) : or }
const out = args[0] ?? 'shots/cabin', [width, height] = flag('--size', '480x270').split('x').map(Number) as [number, number]
const text = readFileSync(flag('--kept'), 'utf8'), all = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as Record<string, string>, { stands } = JSON.parse(all['dinopark.game']!) as { stands: { isle: string; night: string } }
const { isle } = openIsle(stands.isle)!.run, act: BreachAct = openNight(stands.night, layLeg(isle, journeyIn(stands.night, isle)!))!
const { level } = act, line = level.own!.lines!.findIndex(isLift), c = level.own!.lines![line] as LiftLine, { lift } = c, station = c.stations[lift.station]!
const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z)), turn = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from))
const { jeep: _j, up: _u, ...you } = act.breach.player
const calm: BreachAct = { ...act, breach: { ...act.breach, opening: null, phase: 'crossing', armed: true, useHeld: false, headline: { ...act.breach.headline, phase: 'away' }, actors: act.breach.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const })), player: you } }
const pose = cabinNow(c, calm.breach.cables![line]!, 0)
const at = (p: Vec2, to: Vec2, pitch: number, feet: number, a: BreachAct = calm): BreachAct => ({ ...a, breach: { ...a.breach, player: { ...a.breach.player, at: p, yaw: yawTo(p, to), pitch, feet, inside: null, underground: null, stance: 'walk', stoop: 0 } } })
const goes = (from: BreachAct, seconds: number, how: (a: BreachAct) => Partial<FirstPersonInput>, till: (a: BreachAct) => boolean = () => false): BreachAct => {
  let a = from
  for (let i = 0; i < seconds * TICK_HZ && !till(a); i++) { const r = advanceBreach(a, { ...IDLE_INPUT, ...how(a) }); if (!r.ok || r.state.act !== 'breach') throw new Error('the night is over'); a = r.state }
  return a
}
const chair = (a: BreachAct) => a.breach.cables![line]!.chair!
const looks = (a: BreachAct, to: Vec2, pitch: number): BreachAct => ({ ...a, breach: { ...a.breach, player: { ...a.breach.player, yaw: yawTo(a.breach.player.at, to), pitch } } })
const inCabin = (x: number, z: number): Vec2 => outOfCabin(pose, { x, z })

/** Each moment: the night as it begins, and how long the page goes on with it, E held or not. */
const moments = new Map<string, readonly [BreachAct, seconds: number, use?: boolean]>()
const steps = goes(at(inCabin(2.4, 0), pose, -0.1, station.deck), 3, () => ({ moveZ: 1 }), (a) => a.breach.player.up?.on === 'cabin')
const aboard = goes(steps, 0.35, () => ({ moveZ: 1 }))
moments.set('stairs', [at(station.stair.head, pose, -0.06, station.deck), 0.5])
moments.set('back', [at(inCabin(0.5, -2.6), inCabin(-0.1, 0), -0.22, station.deck), 0.5])
moments.set('door', [at(inCabin(2.9, -0.3), pose, -0.2, station.deck), 0.5])
moments.set('sill', [at(inCabin(1.75, 0.1), pose, -0.85, station.deck), 0.4])
moments.set('in', [aboard, 0.6])
moments.set('crank', [looks(aboard, inCabin(0, -1.2), -0.35), 0.8])
moments.set('brake', [looks(aboard, inCabin(0.42, 1.18), -0.4), 0.8, true])
const gone = goes(aboard, 1.2, () => ({ use: true }), (a) => chair(a).does === 'goes')
const hangs = goes(gone, 150, (a) => { const p = a.breach.player, now = cabinNow(c, a.breach.cables![line]!, 0); return { yawDelta: Math.max(-0.1, Math.min(0.1, turn(p.yaw, yawTo(p.at, handAt(now, 'crank'))))) } }, (a) => chair(a).does === 'hangs')
moments.set('hangs', [looks(hangs, handAt(cabinNow(c, hangs.breach.cables![line]!, 0), 'crank'), -0.35), 0.85])
moments.set('strap', [looks(hangs, handAt(cabinNow(c, hangs.breach.cables![line]!, 0), 'crank'), -0.35), 1.9])
// From its highest place, the piece of his coaster nearest to 80 m off that stands highest over the ground, the sky lit.
{
  let high = gone, best = -Infinity
  goes(gone, 60, (a) => { const p = a.breach.player, up = (p.feet ?? 0) - groundAt(level, p.at); if (up > best) { best = up; high = a } return {} }, (a) => chair(a).does !== 'goes')
  for (const [n, coaster] of (level.own!.coasters ?? []).entries()) {
    const p = high.breach.player, spots = Array.from({ length: Math.floor(coaster.long / 6) }, (_, k) => onRails(coaster, k * 6)).map((r) => ({ r, off: distance(r, p.at), up: r.y - groundAt(level, r) })).filter((q) => q.off > 40 && q.off < 130).sort((a, b) => b.up - a.up || a.off - b.off)
    ;[0, Math.floor(spots.length / 3)].forEach((k, i) => {
      const spot = spots[k]
      if (spot === undefined) return
      const a = looks(high, spot.r, Math.atan2(spot.r.y - 4 - (p.feet ?? 0) - 1.6, spot.off)), b = a.breach
      moments.set(`coaster${n}${i === 0 ? '' : 'b'}`, [{ ...a, breach: { ...b, cables: b.cables!.map((m, q) => (q === line ? { ...m, chair: { ...m.chair!, sky: b.tick as Tick } } : m)) } }, 0.5])
      console.log(`coaster ${coaster.of.name}: ${spot.up.toFixed(0)} m up, ${spot.off.toFixed(0)} m off; ${coaster.bents.length} stand under it, ${coaster.girders.length} girders`)
    })
  }
}
// The broken post of the fence it went out through, from five metres.
{
  const pen = level.bigOne?.pen, cells = level.animals.find((a) => a.pen === pen)?.cells ?? [], m = level.cellWorldMetres, hatch = level.rooms?.flatMap((r) => r.pens).find((h) => h.pen === pen)
  if (hatch !== undefined && cells.length > 0) { const post = { x: 492 + 3.62, z: 288 }, from = { x: post.x + 1, z: post.z + (hatch.gate.inside.z > post.z ? 5 : -5) }; moments.set('post', [at(from, post, -0.18, groundAt(level, from)), 0.5]); void m }
}
moments.set('map', [at(act.breach.player.at, { x: act.breach.player.at.x, z: act.breach.player.at.z - 9 }, -0.1, groundAt(level, act.breach.player.at)), 0])

mkdirSync(out, { recursive: true })
const only = flag('--only') === '' ? null : flag('--only').split(',')
await driveBuild(3710, async (page, url) => {
  await page.setViewportSize({ width, height })
  mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })
  for (const [name, [state, seconds, use]] of moments) {
    if (only !== null && !only.includes(name)) continue
    writeFileSync(join(root, 'dist', 'look-states', 'cabin.json'), JSON.stringify(state))
    if (name === 'map') await page.setViewportSize({ width: 1600, height: 900 })
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/cabin.json&n=${name}`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.addStyleTag({ content: '.bare-hud{display:none!important}' })
    await page.evaluate(([s, u, map]) => {
      const act = (hold: object): void => { window.__dino!.act({ hold: { moveX: 0, moveZ: 0, use: false, map: false, ...hold } } as never) }
      if (map === true) { act({ map: true }); window.__dino!.step(1 / 30); act({}); for (let i = 0; i < 40; i++) window.__dino!.step(1 / 30); return }
      for (let i = 0; i < Math.max(2, Math.round((s as number) * 30)); i++) { act({ use: u === true }); window.__dino!.step(1 / 30) }
    }, [seconds, use === true, name === 'map'] as const)
    await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 86, timeout: 300_000 })
    console.log(name)
    if (name === 'map') await page.setViewportSize({ width, height })
  }
})
