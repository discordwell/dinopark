/**
 * 05 rule 3 as the owner ruled it on 2026-12-19 (notes/owner-notes.md, "The guard who saves you"), one state machine:
 * well, hurt, a man's scene, well again. The owner, 2026-12-19: "yes you can take a hit yourself." A hit on you well
 * hurts you and spends no man; its striker and pack hold off YOU_HURT.spellSeconds. The owner, 2026-12-19: "there's a
 * sudden gunshot and the guard runs in. The dinosaur turns and jumps on him instead. Both die". A hit on you hurt is a
 * man's scene (`guardSaves`), nothing else landing for SAVE.sceneSeconds, and you are well after. The owner,
 * 2026-12-19: "Larger threats are stunned and damaged but not killed." With no man left, the night begins again.
 * Hurt mends in a lit station at once or after YOU_HURT.mendQuietSeconds with nothing landing.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachState, type FirstPersonInput, type HeadlineState } from '../../contract/breach.ts'
import type { BreachAct, GameEvent, GameState } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { ANIMAL_UNSEEN, LARGE } from '../data/animals.ts'
import { SAVE, SCENE_HOLD, YOU_HURT } from '../data/breach.ts'
import { GUARD_SCENE } from '../data/look.ts'
import { GUARD_SCENE_LONGEST, guardDown, guardSceneOf, guardSceneSeconds, saveDownAt, stunDownAt } from '../guardScene.ts'
import { TICK_HZ } from '../data/scale.ts'
import { actorId, memberId, packId, seedOf, tickOf } from '../ids.ts'
import { distance } from '../geom/vec2.ts'
import { advanceBreach } from '../acts/breach.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { playOpening } from '../../testing/opening.ts'
import { stepAnimals } from './animals/step.ts'
import { atTheDoorAgain, followScene, landingNow, mend, nightLost, resolveHits, seenDown, seeTheFallen } from './hits.ts'
import { startBreach } from './start.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const corridor = corridorLevel()
// The corridor's relay pack made raptors, feeding on the walk two cells short of the strongpoint.
const level: BreachLevel = { ...corridor, packs: corridor.packs.map((p) => ({ ...p, species: 'velociraptor' as const })) }
const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)
// Two of the detail with you (05 rule 3 leaves Dana at her station until you come in).
const start = (): BreachAct => {
  const a = playOpening({ version: 1, seed: seedOf(941131843), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }).act
  return { ...a, breach: { ...a.breach, withYou: [memberId(0), memberId(2)], waiting: a.breach.waiting.map((w) => ({ ...w, members: [] })) } }
}
const east = (a: BreachAct): FirstPersonInput => ({ ...IDLE_INPUT, moveZ: 1, yawDelta: -Math.PI / 2 - a.breach.player.yaw })
/**
 * Round sixteen (R139 as the owner's: a hit lands only after its striker has stood a second in your frame): east, but
 * turned to face the nearest raptor coming at you within 15 m, as a person does who hears it.
 */
const eastFacing = (a: BreachAct): FirstPersonInput => {
  const p = a.breach.player
  const near = a.breach.actors
    .filter((x) => x.mode !== 'dead' && x.mode !== 'feeding' && distance(x.at, p.at) < 15)
    .sort((x, y) => distance(x.at, p.at) - distance(y.at, p.at))[0]
  if (near === undefined) return east(a)
  const want = Math.atan2(-(near.at.x - p.at.x), -(near.at.z - p.at.z))
  return { ...IDLE_INPUT, yawDelta: Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw)) }
}

/** Each tick's state and events, `input` given each tick, until `seconds` pass or the night begins again. */
function play(act: BreachAct, input: (a: BreachAct) => FirstPersonInput, seconds: number): { states: BreachAct[]; events: GameEvent[][] } {
  const states: BreachAct[] = []
  const events: GameEvent[][] = []
  let state: GameState = act
  for (let i = 0; i < seconds * TICK_HZ && state.act === 'breach'; i++) {
    const next = advanceBreach(state, input(state))
    if (!next.ok) throw new Error('refused')
    if (next.state.act !== 'breach') break
    states.push(next.state)
    events.push([...next.events])
    state = next.state
    if (next.events.some((e) => e.kind === 'reloaded')) break
  }
  return { states, events }
}

const raptorHit = (b: BreachState, by = 0) => ({ by: actorId(by), at: { x: b.player.at.x + 1.5, z: b.player.at.z }, cause: { kind: 'feeding' as const, site: 'lab' as const, view: null }, large: false })
const raptor = (b: BreachState): Actor => ({ id: actorId(0), kind: 'velociraptor', at: { x: b.player.at.x + 1.5, z: b.player.at.z }, facing: 0, mode: 'leap', timer: 0.1, rounds: 1, pack: packId(0), pen: null, cause: { kind: 'feeding', site: 'lab', view: null } })

describe('05 rule 3, the state machine: well, hurt, a man\'s scene, well', () => {
  it('walking into a raptor pack with two men: hurt first, then a man\'s scene, and well again after it', () => {
    const { states, events } = play(start(), eastFacing, 120)
    const all = events.flat()
    const kinds = all.filter((e) => e.kind === 'hurt' || e.kind === 'guardSaves' || e.kind === 'mended').map((e) => e.kind)
    expect(kinds[0]).toBe('hurt')
    expect(kinds).toContain('guardSaves')
    // Every scene comes after a hurt that nothing mended, and leaves you well.
    let hurt = false
    for (const [i, es] of events.entries()) {
      for (const e of es) {
        if (e.kind === 'hurt') {
          expect(hurt).toBe(false)
          hurt = true
        } else if (e.kind === 'guardSaves' || e.kind === 'mended') {
          if (e.kind === 'guardSaves') expect(hurt).toBe(true)
          hurt = false
          expect(states[i]?.breach.hurt).toBeUndefined()
        }
      }
    }
    // A man is spent only in a scene, one scene at a time.
    const men = (states.at(-1)?.breach.hits ?? []).filter((h) => h.takenBy !== 'player')
    expect(men.length).toBe(all.filter((e) => e.kind === 'guardSaves').length)
    for (let i = 1; i < men.length; i++) expect((men[i]?.tick ?? 0) - (men[i - 1]?.tick ?? 0)).toBeGreaterThanOrEqual(ticks(GUARD_SCENE_LONGEST))
  }, 60_000)

  // Round twenty-two (actors' 17:22Z, stranger W n612: a round fired just after a save "killed" the striker the man's
  // scene had just taken; it flashed white over his run-in, then stood again to jump him): a round passes it.
  it('a round fired the tick after a man\'s scene starts passes its striker, where it stands and where it stood', () => {
    const b0 = corridorBreachState(level)
    const b: BreachState = { ...b0, player: { ...b0.player, yaw: -Math.PI / 2, pitch: 0, cooldown: 0 }, actors: [raptor(b0)], hurt: { at: tickOf(0), by: actorId(0) }, withYou: [memberId(0), memberId(2)] }
    const r = resolveHits(b, level, [raptorHit(b)])
    const save = r.events.find((e) => e.kind === 'guardSaves')
    if (save?.kind !== 'guardSaves') throw new Error('no scene')
    expect(r.state.actors[0]!.busy?.dies).toBe(true)
    // The quarter second's trail holds it where it stood when it leapt, in the middle of the sight.
    const after: BreachState = { ...r.state, armed: true, rounds: 6, shotTrail: [b.actors] }
    const next = advanceBreach({ version: 1, seed: seedOf(7), act: 'breach', park, risk, level, breach: after }, { ...IDLE_INPUT, fire: true })
    if (!next.ok) throw new Error('refused')
    const shot = next.events.find((e) => e.kind === 'shot')
    expect(shot?.kind === 'shot' && shot.hit).toBe(null)
    expect(next.events.filter((e) => e.kind === 'actorDown' && e.actor === save.by)).toEqual([])
    // The same round with nobody's scene on it drops it: the test aims true.
    const free: BreachState = { ...after, actors: [b.actors[0]!], shotTrail: [] }
    const once = advanceBreach({ version: 1, seed: seedOf(7), act: 'breach', park, risk, level, breach: free }, { ...IDLE_INPUT, fire: true })
    if (!once.ok) throw new Error('refused')
    expect(once.events.some((e) => e.kind === 'shot' && e.hit === actorId(0))).toBe(true)
  })

  // Gameplay round twenty-four, R191 (4) (Addendum 33 item 4: "a man died every time the player was hurt", four in 80 s; the
  // owner: "you shouldn't be losing guard very often"): under the map's night a hurt, and a man's scene, end the fight with
  // that pack, not with the rest.
  // Under the map's night only (level.way): the corridor stands in for its ground; nothing here reads the way itself.
  const mapNightLevel: BreachLevel = { ...level, way: {} as NonNullable<BreachLevel['way']> }
  const pack = (b0: BreachState): Actor[] => {
    const mate = (id: number, mode: Actor['mode'], of = 0): Actor => ({ ...raptor(b0), id: actorId(id), at: { x: b0.player.at.x + 4 + id, z: b0.player.at.z }, mode, timer: 0, pack: packId(of), toldAt: tickOf(0) })
    return [raptor(b0), mate(1, 'stalk'), mate(2, 'crouch'), mate(3, 'stalk', 1)]
  }
  const fed = (a: Actor, seconds: number): void => {
    expect(a.mode).toBe('feeding')
    expect(a.standoff).toBe(-seconds)
    expect(a.toldAt).toBeUndefined()
  }
  it('a man\'s scene sends his killer\'s pack back to its food for SAVE.packLetsBeSeconds, and no other pack', () => {
    const b0 = corridorBreachState(level)
    const b: BreachState = { ...b0, actors: pack(b0), hurt: { at: tickOf(0), by: actorId(0) }, withYou: [memberId(0), memberId(2)] }
    const r = resolveHits(b, mapNightLevel, [raptorHit(b)])
    expect(r.events.map((e) => (e.kind === 'strikeOff' ? `${e.kind}:${e.by}` : e.kind))).toEqual(['hit', 'guardSaves', 'strikeOff:1', 'strikeOff:2'])
    for (const id of [1, 2]) fed(r.state.actors[id]!, SAVE.packLetsBeSeconds)
    expect(r.state.actors[3]).toEqual(b.actors[3])
    // Today's night is as it was.
    expect(resolveHits(b, level, [raptorHit(b)]).state.actors[1]).toEqual(b.actors[1])
  })

  it('a hurt sends the pack that drew it, striker and all, back to its food for YOU_HURT.packLetsBeSeconds', () => {
    const b0 = corridorBreachState(level)
    const b: BreachState = { ...b0, actors: pack(b0), withYou: [memberId(0), memberId(2)] }
    const r = resolveHits(b, mapNightLevel, [raptorHit(b)])
    // Its others' growls end with no bite of their own (sound's strikeOff).
    expect(r.events.map((e) => (e.kind === 'strikeOff' ? `${e.kind}:${e.by}` : e.kind))).toEqual(['hurt', 'strikeOff:1', 'strikeOff:2'])
    for (const id of [0, 1, 2]) fed(r.state.actors[id]!, YOU_HURT.packLetsBeSeconds)
    expect(r.state.actors[3]).toEqual(b.actors[3])
    expect(landingNow(level, r.state)).toBe('saves')
  })

  it('well: a hit hurts you, spends no man, and the raptor springs back and comes again', () => {
    const b = { ...corridorBreachState(level), actors: [raptor(corridorBreachState(level))] }
    const r = resolveHits(b, level, [raptorHit(b)])
    expect(r.events).toEqual([{ kind: 'hurt', by: actorId(0), at: raptorHit(b).at, first: true }])
    expect(r.state.hurt).toEqual({ at: b.tick, by: actorId(0) })
    expect(r.state.withYou).toEqual(b.withYou)
    expect(r.state.hits).toEqual(b.hits)
    expect(r.state.spell).toEqual({ by: actorId(0), pack: packId(0), until: tickOf(b.tick + ticks(YOU_HURT.spellSeconds)) })
    const back = r.state.actors[0]!
    expect(back.mode).toBe('stalk')
    expect(distance(back.at, b.player.at)).toBeGreaterThan(distance(b.actors[0]!.at, b.player.at))
    expect(landingNow(level, r.state)).toBe('saves')
  })

  // R181 (3), R182 (6): the first hurt of a save is named once, and the save remembers it through a lost night; each hurt
  // says whether the map was up.
  it('the first hurt of the save is told once, kept through a lost night, and each hurt says whether the map was up', () => {
    const b = { ...corridorBreachState(level), actors: [raptor(corridorBreachState(level))] }
    const first = resolveHits(b, level, [raptorHit(b)])
    expect(first.events).toEqual([{ kind: 'hurt', by: actorId(0), at: raptorHit(b).at, first: true }])
    expect(first.state.hurtTold).toBe(b.tick)
    const { hurt: _mended, ...well } = first.state
    const later = { ...well, tick: tickOf(b.tick + 900), map: { raisedSeconds: 2, circle: null, notes: [] } }
    const second = resolveHits(later, level, [raptorHit(later)])
    expect(second.events).toEqual([{ kind: 'hurt', by: actorId(0), at: raptorHit(later).at, mapUp: true }])
    expect(second.state.hurtTold).toBe(b.tick)
    expect(atTheDoorAgain(second.state, level).hurtTold).toBe(b.tick)
    expect(nightLost(second.state, level).hurtTold).toBe(b.tick)
  })

  it('Addendum 15\'s spell: the striker\'s pack lands nothing on you while it lasts', () => {
    const b = corridorBreachState(level)
    const at = { x: b.player.at.x + 1, z: b.player.at.z }
    // R182 (1): it growled out of your view the seconds that asks before.
    const leaping: Actor = { ...raptor(b), at, facing: Math.PI / 2, framed: { seconds: 1, at: tickOf(b.tick + 100) }, toldAt: tickOf(b.tick + 100 - ANIMAL_UNSEEN.growlUnseenSeconds * TICK_HZ) }
    const input = { tick: tickOf(b.tick + 100), player: b.player, shotFrom: null, shotHit: null, noises: [], actors: [leaping], attention: [{ state: 'hostile' as const, seconds: 30, by: 'shot' as const, noticed: 0 }], headline: b.headline, walkedCells: 0, doorGrace: false, lit: false }
    expect(stepAnimals(level, input).hits).toHaveLength(1)
    expect(stepAnimals(level, { ...input, spell: { by: actorId(5), pack: packId(0), until: tickOf(b.tick + 110) } }).hits).toEqual([])
  })

  // Round twenty (actors' 14:38Z, their frames save-sprawling-0/038 and 046: a second dilophosaurus of the pack stood
  // warning 1 to 2 m off on your right through the man's scene, reading as the next hit): while it plays the striker's
  // pack stands off, out of the middle of your look, facing him; after it, it comes on.
  it('round twenty: through a man\'s scene the striker\'s pack stands off, out of the middle of your look, facing him', () => {
    const b = corridorBreachState(level)
    const yaw = b.player.yaw
    const ahead = { x: b.player.at.x - Math.sin(yaw) * 1.5, z: b.player.at.z - Math.cos(yaw) * 1.5 }
    const man = { x: b.player.at.x - Math.sin(yaw) * 5 + Math.cos(yaw) * -1, z: b.player.at.z - Math.cos(yaw) * 5 - Math.sin(yaw) * -1 }
    const second: Actor = { ...raptor(b), at: ahead, mode: 'crouch', timer: 0.05, framed: { seconds: 2, at: b.tick } }
    const hostile = { state: 'hostile' as const, seconds: 30, by: 'shot' as const, noticed: 0 }
    let input = { tick: b.tick, player: b.player, shotFrom: null, shotHit: null, noises: [], actors: [second], attention: [hostile, hostile], headline: b.headline, walkedCells: 0, doorGrace: false, lit: false, shielded: true, scene: { man, pack: packId(0) } }
    for (let i = 0; i < ticks(1.5); i++) {
      const r = stepAnimals(level, { ...input, tick: tickOf(b.tick + i) })
      expect(r.hits).toEqual([])
      input = { ...input, actors: r.actors as Actor[], attention: r.attention as typeof input.attention }
    }
    const a = input.actors[0]!
    expect(['stalk', 'alert']).toContain(a.mode)
    expect(distance(a.at, b.player.at)).toBeGreaterThanOrEqual(SCENE_HOLD.standMetres - 0.05)
    const bearing = Math.atan2(Math.cos(yaw) * (a.at.x - b.player.at.x) - Math.sin(yaw) * (a.at.z - b.player.at.z), -Math.sin(yaw) * (a.at.x - b.player.at.x) - Math.cos(yaw) * (a.at.z - b.player.at.z))
    expect(Math.abs(bearing)).toBeGreaterThanOrEqual((SCENE_HOLD.middleDegrees * Math.PI) / 180 - 0.01)
    expect(a.facing).toBeCloseTo(Math.atan2(-(man.x - a.at.x), -(man.z - a.at.z)), 6)
    // A hunter of another pack far off is left alone.
    const far: Actor = { ...raptor(b), pack: packId(7), at: { x: b.player.at.x + 20, z: b.player.at.z }, mode: 'stalk', timer: 0 }
    const r = stepAnimals(level, { ...input, actors: [far] })
    expect(r.actors[0]!.facing).not.toBeCloseTo(Math.atan2(-(man.x - far.at.x), -(man.z - far.at.z)), 3)
  })

  it('hurt: a man steps in, the raptor dies with him where the scene lays it, and you are well', () => {
    const base = corridorBreachState(level)
    const b: BreachState = { ...base, actors: [raptor(base)], hurt: { at: tickOf(0), by: actorId(0) }, withYou: [memberId(0), memberId(2)] }
    const r = resolveHits(b, level, [raptorHit(b)])
    const save = r.events.find((e) => e.kind === 'guardSaves')
    if (save?.kind !== 'guardSaves') throw new Error('no scene')
    // Round twelve, step 3: its clock is its scene's, as the screen and the ear choose it (guardScene.ts).
    const scene = guardSceneOf(save, 'animal.velociraptor')!
    expect(save).toMatchObject({ member: memberId(0), by: actorId(0), downInSeconds: guardDown(scene), sceneSeconds: guardSceneSeconds(scene) })
    expect(save.stunSeconds).toBeUndefined()
    // Round eighteen (stranger S: a man "barely seen", "bookkeeping, not loss"): the scene starts at the striker, which
    // R154 has in your frame: where it stands and its bearing off your look (here 1.5 m to the east, the look's yaw).
    const yaw = b.player.yaw
    const right = Math.cos(yaw) * 1.5
    const ahead = -Math.sin(yaw) * 1.5
    expect(save.striker?.at).toEqual(raptorHit(b).at)
    expect(save.striker?.bearingDegrees).toBeCloseTo((Math.atan2(right, ahead) * 180) / Math.PI, 6)
    expect(['left', 'right', 'behind']).toContain(save.from)
    for (const m of Object.values(save.clear)) expect(m).toBeGreaterThanOrEqual(0)
    expect(r.state.hurt).toBeUndefined()
    expect(r.state.withYou).toEqual([memberId(2)])
    expect(r.state.dead).toEqual([memberId(0)])
    const hit = r.state.hits.at(-1)
    expect(hit).toMatchObject({ takenBy: memberId(0), died: true, by: actorId(0) })
    expect(save.at).toEqual(hit?.fell?.at)
    // Both bodies stay, where the scene leaves them (round twenty, actors' 13:58Z (1): saveDownAt): on him until his
    // scene ends, then down.
    const body = r.state.actors[0]!
    expect(body.busy).toEqual({ seconds: save.sceneSeconds, dies: true })
    if (scene.kind !== 'pack') throw new Error('a raptor plays a pack scene')
    const laid = saveDownAt(scene, b.player.at, b.player.yaw)
    expect(hit?.fell).toEqual({ at: laid.man.at, yaw: laid.man.facing })
    expect(hit?.scene).toEqual({ clip: scene.clip, mirror: scene.mirror, hunter: 'animal.velociraptor' })
    expect(body.at).toEqual(laid.animal.at)
    expect(body.facing).toBe(laid.animal.facing)
  })

  // Round twenty (actors' 13:58Z (1), lane/actors framed.ts: the rules laid him 4.0 to 8.8 m from where his scene left
  // him, so a page drawing the night without the scene moved both): the scene follows your eye for
  // GUARD_SCENE.followSeconds, and so does where the rules lay him and the raptor; after it, they stay put.
  it('round twenty: he and the raptor lie where the scene leaves them, laid from your eye as it follows, then fixed', () => {
    const base = corridorBreachState(level)
    const b: BreachState = { ...base, actors: [raptor(base)], hurt: { at: tickOf(0), by: actorId(0) }, withYou: [memberId(0), memberId(2)] }
    const r = resolveHits(b, level, [raptorHit(b)])
    const hit = r.state.hits.at(-1)!
    const scene = { kind: 'pack' as const, fits: true, ...hit.scene! }
    const follow = ticks(GUARD_SCENE.followSeconds)
    // You turn and step during the follow: at its last tick he is laid from where you stand and look then.
    const turned = { ...r.state.player, at: { x: r.state.player.at.x + 0.4, z: r.state.player.at.z }, yaw: r.state.player.yaw + 0.5 }
    const at = followScene({ ...r.state, tick: tickOf(b.tick + follow), player: turned })
    const laid = saveDownAt(scene, turned.at, turned.yaw)
    expect(at.hits.at(-1)!.fell).toEqual({ at: laid.man.at, yaw: laid.man.facing })
    expect(at.actors[0]!.at).toEqual(laid.animal.at)
    // After it, turning moves nothing.
    const later = { ...turned, yaw: turned.yaw + 1 }
    const after = followScene({ ...at, tick: tickOf(b.tick + follow + 1), player: later })
    expect(after).toEqual({ ...at, tick: tickOf(b.tick + follow + 1), player: later })
    // In the night itself, the hit's tick to the end of the scene: Hit.fell is what the scene drew at followSeconds.
    expect(distance(laid.man.at, turned.at)).toBeLessThan(9)
  })

  // Round sixteen (stranger P, notes/play/breach-p: "the cross on his portrait came some seconds after the die sound";
  // "only once did I see the guard arrive before he died"): he comes from a side when one is open, the right first,
  // and his face is crossed when both are down, not at the hit.
  it('round sixteen: he comes in from the right when it is open, and is crossed only when both are down', () => {
    const base = corridorBreachState(level)
    const b: BreachState = { ...base, actors: [raptor(base)], hurt: { at: tickOf(0), by: actorId(0) }, withYou: [memberId(0), memberId(2)] }
    const r = resolveHits(b, level, [raptorHit(b)])
    const save = r.events.find((e) => e.kind === 'guardSaves')
    if (save?.kind !== 'guardSaves') throw new Error('no scene')
    if (save.clear.right >= SAVE.runMetres - SAVE.nearerMetres) expect(save.from).toBe('right')
    else if (save.clear.left >= SAVE.runMetres - SAVE.nearerMetres) expect(save.from).toBe('left')
    // A second save later in the night, from the same ground, comes the same way (no turn to behind your shoulder).
    const again = resolveHits({ ...r.state, hurt: { at: r.state.tick, by: actorId(0) }, actors: [raptor(base)] }, level, [raptorHit(b)])
    expect(again.events.find((e) => e.kind === 'guardSaves')).toMatchObject({ from: save.from })
    const hit = r.state.hits.at(-1)!
    expect(hit.downAt).toBe(tickOf(b.tick + ticks(save.downInSeconds)))
    expect(seenDown({ ...r.state, tick: tickOf(hit.downAt! - 1) }, memberId(0))).toBe(false)
    // R160: down, and seen so once his body stands in your frame (he falls in it, and you have not turned).
    expect(seenDown({ ...r.state, tick: hit.downAt! }, memberId(0))).toBe(false)
    expect(seenDown(seeTheFallen({ ...r.state, tick: hit.downAt! }, level), memberId(0))).toBe(true)
    // Turned away from him as he went down, he is not seen down until you look his way.
    const away = { ...r.state, tick: hit.downAt!, player: { ...r.state.player, yaw: r.state.player.yaw + Math.PI } }
    expect(seenDown(seeTheFallen(away, level), memberId(0))).toBe(false)
  })

  it('hurt with no man left: the hit lands on you and the night begins again, well', () => {
    const base = corridorBreachState(level)
    const b: BreachState = { ...base, actors: [raptor(base)], hurt: { at: tickOf(0), by: actorId(0) }, withYou: [] }
    expect(landingNow(level, b)).toBe('kills')
    const r = resolveHits(b, level, [raptorHit(b)])
    expect(r.state.hits.at(-1)).toMatchObject({ takenBy: 'player', died: true })
  })

  it('the owner, 2026-12-19: "Larger threats are stunned and damaged but not killed." The big one lies stunned where it met him', () => {
    const big: BreachLevel = { ...level, bigOne: { pen: level.headline.pen, species: 'tyrannosaurus' } }
    const base = corridorBreachState(big)
    const headline: HeadlineState = { ...base.headline, phase: 'away', at: { x: base.player.at.x + 3, z: base.player.at.z }, until: tickOf(9999) }
    const b: BreachState = { ...base, headline, hurt: { at: tickOf(0), by: 'headline' } }
    const r = resolveHits(b, big, [{ by: 'headline', at: headline.at, cause: { kind: 'headline' }, large: true }])
    const save = r.events.find((e) => e.kind === 'guardSaves')
    if (save?.kind !== 'guardSaves') throw new Error('no scene')
    const scene = guardSceneOf(save, 'animal.apex')
    if (scene?.kind !== 'stun') throw new Error('the apex is stunned')
    expect(save).toMatchObject({ by: 'headline', stunSeconds: GUARD_SCENE.stunSeconds, downInSeconds: guardDown(scene) })
    expect(r.state.headline).toMatchObject({ phase: 'away', stunned: true, damaged: true, until: tickOf(b.tick + ticks(GUARD_SCENE.stunSeconds + GUARD_SCENE.riseSeconds)) })
    // Round twelve, step 3: it lies where its scene lays it, so it rises there (stunDownAt).
    const lies = stunDownAt(b.player.at, b.player.yaw, 'animal.apex', scene.mirror)
    expect(distance(r.state.headline.at, lies.at)).toBeLessThan(1e-6)
    expect(r.state.headline.facing).toBeCloseTo(lies.facing, 9)
    // His side's reading: the man is still lost to it.
    expect(r.state.dead).toEqual([memberId(0)])
  })

  // Found in round fifteen (wander seed 1, a park with no big one): a man's save on the contain walk sent the headline
  // 'away', where a park with no big one never stepped it again, so it lay stunned all night and no contain came.
  it('r93: on the contain walk a man\'s shot stuns the headline where it met him; it rises and comes for the gate again', () => {
    const base = corridorBreachState(level)
    const headline: HeadlineState = { ...base.headline, phase: 'contain', at: { x: base.player.at.x + 3, z: base.player.at.z } }
    const b: BreachState = { ...base, phase: 'contain', headline, hurt: { at: tickOf(0), by: 'headline' } }
    const r = resolveHits(b, level, [{ by: 'headline', at: headline.at, cause: { kind: 'headline' }, large: true }])
    expect(r.state.headline).toMatchObject({ phase: 'contain', stunned: true })
    const lain = r.state.headline.at
    const up = tickOf(b.tick + ticks(GUARD_SCENE.stunSeconds + GUARD_SCENE.riseSeconds))
    const input = { tick: tickOf(up - 1), player: b.player, shotFrom: null, shotHit: null, noises: [], actors: [], attention: [], headline: r.state.headline, walkedCells: 0, doorGrace: false, lit: false }
    expect(stepAnimals(level, input).headline).toMatchObject({ at: lain, stunned: true })
    const risen = stepAnimals(level, { ...input, tick: up }).headline
    expect(risen.phase).toBe('contain')
    expect(risen.stunned).toBeUndefined()
    expect(risen.at).not.toEqual(lain)
  })

  it('a large animal a man\'s shot stunned stays down, rises, and is slower after', () => {
    const base = corridorBreachState(level)
    const tri: Actor = { id: actorId(0), kind: 'triceratops', at: corridorPoint(12, 10), facing: 0, mode: 'charge', timer: 1, rounds: -1, pack: null, pen: null, cause: { kind: 'fence', pen: level.headline.pen } }
    const b: BreachState = { ...base, actors: [tri], hurt: { at: tickOf(0), by: actorId(0) } }
    const r = resolveHits(b, level, [{ by: actorId(0), at: tri.at, cause: { kind: 'fence', pen: level.headline.pen }, large: true }])
    const down = r.state.actors[0]!
    expect(down).toMatchObject({ mode: 'stunned', damaged: true, timer: GUARD_SCENE.stunSeconds + GUARD_SCENE.riseSeconds })
    // Round eleven's ask, round twelve's step 3: it lies where the scene lays it, not where it struck, so it rises there.
    const save = r.events.find((e) => e.kind === 'guardSaves')
    if (save?.kind !== 'guardSaves') throw new Error('no scene')
    const scene = guardSceneOf(save, 'animal.triceratops')
    if (scene?.kind !== 'stun') throw new Error('the triceratops is stunned')
    const lies = stunDownAt(b.player.at, b.player.yaw, 'animal.triceratops', scene.mirror)
    expect(distance(down.at, lies.at)).toBeLessThan(1e-6)
    const input = { tick: b.tick, player: b.player, shotFrom: null, shotHit: null, noises: [], actors: [down], attention: [], headline: b.headline, walkedCells: 0, doorGrace: false, lit: false }
    expect(stepAnimals(level, input).actors[0]).toMatchObject({ mode: 'stunned', at: down.at })
    expect(stepAnimals(level, { ...input, actors: [{ ...down, timer: 0.01 }] }).actors[0]).toMatchObject({ mode: 'rest', timer: LARGE.restWalkCells })
  })

  // Round nineteen, step 4 (stranger T: "the blood ring mends in about 55 s. Being hurt cost me nothing lasting"): the
  // quiet that mends counts from the last tick an animal minded you, so a hurt carried through a fight is still there
  // at the next.
  it('hurt mends only after YOU_HURT.mendQuietSeconds with no animal minding you', () => {
    const base = corridorBreachState(level)
    let b: BreachState = { ...base, tick: tickOf(0), hurt: { at: tickOf(0), by: actorId(0) } }
    // Minded for the whole quiet minute: still hurt at its end.
    for (let t = 0; t <= ticks(YOU_HURT.mendQuietSeconds); t += 10) b = mend({ ...b, tick: tickOf(t) }, false, true).state
    expect(b.hurt).toBeDefined()
    const last = b.tick
    // Quiet, nearly the minute: hurt; the whole minute: mended.
    expect(mend({ ...b, tick: tickOf(last + ticks(YOU_HURT.mendQuietSeconds) - 1) }, false).state.hurt).toBeDefined()
    expect(mend({ ...b, tick: tickOf(last + ticks(YOU_HURT.mendQuietSeconds)) }, false)).toMatchObject({ events: [{ kind: 'mended', why: 'quiet' }] })
  })

  // Round twenty-four (R190's doorway): a hurt taken at a station's door and carried in the next tick mended there and
  // then, so the hurt screen could show for one frame.
  it('hurt mends in a lit station, no sooner than YOU_HURT.leastSeconds after it, or after YOU_HURT.mendQuietSeconds with nothing landing', () => {
    const base = corridorBreachState(level)
    const atDoor: BreachState = { ...base, tick: tickOf(101), hurt: { at: tickOf(100), by: actorId(0) } }
    expect(mend(atDoor, true).events).toEqual([])
    expect(mend({ ...atDoor, tick: tickOf(100 + ticks(YOU_HURT.leastSeconds) - 1) }, true).state.hurt).toBeDefined()
    const hurt: BreachState = { ...base, tick: tickOf(100 + ticks(YOU_HURT.leastSeconds)), hurt: { at: tickOf(100), by: actorId(0) } }
    expect(mend(hurt, false).events).toEqual([])
    expect(mend(hurt, true)).toMatchObject({ events: [{ kind: 'mended', why: 'station' }] })
    expect(mend(hurt, true).state.hurt).toBeUndefined()
    const later = { ...hurt, tick: tickOf(100 + ticks(YOU_HURT.mendQuietSeconds)) }
    expect(mend(later, false)).toMatchObject({ events: [{ kind: 'mended', why: 'quiet' }] })
    // In play: walking into the corridor's lit station mends.
    const a = start()
    const inside = play({ ...a, breach: { ...a.breach, hurt: { at: a.breach.tick, by: actorId(0) } } }, east, 60)
    const i = inside.states.findIndex((s) => s.breach.player.inside === cell(10, 10))
    expect(i).toBeGreaterThan(0)
    expect(inside.events[i]).toContainEqual({ kind: 'mended', why: 'station' })
  }, 60_000)

  // R132 (1) (2026-12-18), over R123's let-go: two strangers, "Every 'member.hit' broke the hold".
  it('R132 (1): a relay hold runs on through a man\'s scene; only letting go ends it', () => {
    const act = start()
    const relay = level.relays[0]
    if (relay === undefined) throw new Error('fixture changed')
    const atBox = { ...act, breach: { ...act.breach, hurt: { at: act.breach.tick, by: actorId(0) }, player: { ...act.breach.player, at: { x: relay.box.x - 1, z: relay.box.z } }, doorSince: null } }
    const face = (a: BreachAct) => ({ ...IDLE_INPUT, yawDelta: -Math.PI / 2 - a.breach.player.yaw })
    const struck = play(atBox, face, 60).states.findIndex((s) => s.breach.hits.some((h) => h.takenBy !== 'player'))
    if (struck < 1) throw new Error('nothing struck at the relay')
    const { states } = play(atBox, (a) => ({ ...face(a), use: a.breach.tick - atBox.breach.tick >= struck - 45 }), 60)
    const i = states.findIndex((s) => s.breach.hits.some((h) => h.takenBy !== 'player'))
    expect(i).toBe(struck)
    const before = states[i - 1]?.breach
    const after = states[i + 1]?.breach
    expect(before?.holding).not.toBeNull()
    if (!(after?.relaysOn[relay.id] ?? false)) expect(after?.holding).not.toBeNull()
    expect(after?.relayProgress[relay.id]).toBeGreaterThan(before?.relayProgress[relay.id] ?? 0)
  }, 60_000)
})
