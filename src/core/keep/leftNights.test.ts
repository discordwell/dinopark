/**
 * Nights left under 305, 307, 309, 311 and 313, each made and kept by that version's own code: in a trench, in a court, on a ladder, under a lid, in the hall, at its wires, on the trolley, on the road. Nothing of the ground they were on is there any
 * more (R465, 2026-12-30), and the owner may have one standing: it goes on, with his place, his hands, his hurts and what he has done, and from where he is put he gets away.
 * And under 322, about the arch of a tunnel whose ramp came up against the end of the land and lies on the other side of its square now: at its foot, on it, at its head, and inside at its bars.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { offTheGround, underGround } from '../breach/aloft.ts'
import { inTheRoom, waysIn, wayOf, zoneBelow } from '../breach/roomPlace.ts'
import { walksOf } from '../breach/wayThrough.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { feetOf, fitsAt, spotOf, worldOf } from '../ground/world.ts'
import { netOf, nodeNear } from '../ground/ways.ts'
import { tunnelMetres } from '../ground/tunnelNet.ts'
import { layLeg } from '../journey/legs.ts'
import { roomsStep, type RoomsMind } from '../scripted/roomsBot.ts'
import { stepNight } from '../testing/oneNight.ts'
import { HEIGHTS } from '../data/ground.ts'
import { PLAYER } from '../data/breach.ts'
import { openIsle } from './isleKeep.ts'
import { journeyIn, openNight } from './nightKeep.ts'

interface Left { readonly version: string; readonly seed: number; readonly name: string; readonly place: string; readonly text: string; readonly at: Vec2; readonly rounds: number; readonly dead: readonly number[]; readonly thrown: number | null }
interface File { readonly version: string; readonly isles: Readonly<Record<string, string>>; readonly nights: readonly Left[] }
const HERE = new URL('./left/', import.meta.url), files = readdirSync(HERE).filter((f) => f.endsWith('.json.gz')).sort().map((f): File => JSON.parse(gunzipSync(readFileSync(new URL(f, HERE))).toString()) as File)
const BELOW = ['on a ladder', 'under a lid', 'in the hall', 'at the wires', 'its wires out', 'on the trolley', 'in a long tunnel', "in the area's own way"]

describe.each(files.map((f) => [f.version, f] as const))('nights left under %s', (_, { isles, nights }) => {
  const isle = new Map(Object.entries(isles).map(([seed, text]) => [Number(seed), openIsle(text)!.run.isle]))
  it.each(nights.map((n) => [`${n.seed} ${n.name}, ${n.place}`, n] as const))('%s', (_name, n) => {
    const on = isle.get(n.seed)!, j = journeyIn(n.text, on)!, laid = layLeg(on, j), back = openNight(n.text, laid)!
    expect(back, 'it opens').not.toBeNull()
    const { level, breach: b } = back
    // What he has and has done.
    expect([b.rounds, b.hands!.loose, b.hurt !== undefined, b.tick]).toEqual([n.rounds, 5, true, JSON.parse(n.text).breach.tick])
    for (const id of n.dead) expect(b.actors[id]?.mode ?? 'dead', `animal ${id} is dead`).toBe('dead')
    if (n.thrown !== null) expect(b.rooms!.zones[0]!.thrownAt).toBe(n.thrown)
    // Where he is.
    if (BELOW.includes(n.place)) {
      expect(wayOf(level, b.player.underground), 'below, by a way there is').not.toBeNull()
      const room = zoneBelow(level, b.player)!
      expect(inTheRoom(room, b.player.at) || room.ways.some((w) => w.own !== undefined && w.id === b.player.underground)).toBe(true)
    } else {
      expect(b.player.underground).toBeNull()
      expect(distance(b.player.at, n.at), 'near where he stood').toBeLessThan(31)
      expect(fitsAt(worldOf(level), b.player.at, feetOf(level, b.player), PLAYER.radius, HEIGHTS.you.crouch)).toBe(true)
    }
    // And he gets away: by the net where he stands on the ground, along his keepers' tunnels to an arch, or up out of the hall on his own feet.
    const home = (a: BreachAct): boolean => { const k = nodeNear(netOf(level), 'person', spotOf(level, a.breach.player), 1.5); return k !== -1 && walksOf(level).home[k] === 1 }
    if (b.player.underground === null) {
      if (underGround(level, b.player)) expect(Math.min(...level.land!.below!.mouths.map((m) => tunnelMetres(level, b.player.at, add(m.at, scale(m.out, -1)))))).toBeLessThan(5000)
      else expect(home(back), `from ${b.player.at.x.toFixed(1)},${b.player.at.z.toFixed(1)}`).toBe(true)
      return
    }
    let act: BreachAct = { ...back, breach: { ...b, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }, mind: RoomsMind | undefined
    const out = (): boolean => act.breach.player.underground === null && act.breach.rooms!.move === undefined && !offTheGround(level, act.breach.player)
    for (let i = 0; i < 420 * TICK_HZ && !out(); i++) { const s = roomsStep(level, act.breach, mind, null, 'any', false); mind = s.mind; act = stepNight(act, s.input ?? IDLE_INPUT).act }
    expect(out(), `out again, at ${act.breach.player.at.x.toFixed(1)},${act.breach.player.at.z.toFixed(1)}, ${waysIn(level).length} ways`).toBe(true)
    expect(home(act)).toBe(true)
  }, 240_000)
})
