/**
 * Sound seven, 05 rule 3 (the owner, 2026-12-19: "yes you can take a hit yourself."; "there's a sudden gunshot and the
 * guard runs in. The dinosaur turns and jumps on him instead. Both die"; "Larger threats are stunned and damaged but not
 * killed."). By ear: "I am hurt", "that shot was one of mine", "it is down but not dead".
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent, GameState } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { SoundCue } from '../../contract/view.ts'
import { advanceBreach } from '../../core/acts/breach.ts'
import { resolveHits } from '../../core/breach/hits.ts'
import { startBreach } from '../../core/breach/start.ts'
import { YOU_HURT } from '../../core/data/breach.ts'
import { TICK_HZ } from '../../core/data/scale.ts'
import { HURT, SAVE_SOUND, STUN_SOUND } from '../../core/data/sound.ts'
import { actorId, memberId, seedOf, tickOf } from '../../core/ids.ts'
import { breachView } from '../../core/view/firstPersonView.ts'
import { saveSceneOf, soundsFor } from '../../core/view/sounds.ts'
import { guardDown } from '../../core/guardScene.ts'
import { GUARD_SCENE } from '../../core/data/look.ts'
import { corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { playOpening } from '../../testing/opening.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { hearCue } from './engine.ts'
import { easeOf } from './hurt.ts'
import { sceneOf } from './scene.ts'
import { stirOf } from './stun.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const corridor = corridorLevel()
const level: BreachLevel = { ...corridor, packs: corridor.packs.map((p) => ({ ...p, species: 'velociraptor' as const })) }
const start = (): BreachAct => {
  const a = playOpening({ version: 1, seed: seedOf(941131843), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }).act
  return { ...a, breach: { ...a.breach, withYou: [memberId(0), memberId(2)], waiting: a.breach.waiting.map((w) => ({ ...w, members: [] })) } }
}
const east = (a: BreachAct): FirstPersonInput => ({ ...IDLE_INPUT, moveZ: 1, yawDelta: -Math.PI / 2 - a.breach.player.yaw })
/**
 * Edited by gameplay, round sixteen (R139 as the owner's: a hit lands only after its striker has stood a second in your
 * frame): east, but turned to face the nearest raptor coming within 15 m, as one who hears it.
 */
const eastFacing = (a: BreachAct): FirstPersonInput => {
  const p = a.breach.player
  const gap = (x: { at: { x: number; z: number } }): number => Math.hypot(x.at.x - p.at.x, x.at.z - p.at.z)
  const near = a.breach.actors.filter((x) => x.mode !== 'dead' && x.mode !== 'feeding' && gap(x) < 15).sort((x, y) => gap(x) - gap(y))[0]
  if (near === undefined) return east(a)
  const want = Math.atan2(-(near.at.x - p.at.x), -(near.at.z - p.at.z))
  return { ...IDLE_INPUT, yawDelta: Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw)) }
}

/** Each tick walking east into the corridor's raptors with two men: its state, events and the cues the view starts. */
function walkIn(seconds: number): { readonly state: BreachAct; readonly before: BreachAct; readonly events: readonly GameEvent[]; readonly cues: readonly SoundCue[] }[] {
  const out: { state: BreachAct; before: BreachAct; events: GameEvent[]; cues: SoundCue[] }[] = []
  let state: GameState = start()
  for (let i = 0; i < seconds * TICK_HZ && state.act === 'breach'; i++) {
    const before: BreachAct = state
    const next = advanceBreach(state, eastFacing(state))
    if (!next.ok || next.state.act !== 'breach') break
    out.push({ state: next.state, before, events: [...next.events], cues: [...breachView(next.state, next.events).sounds] })
    state = next.state
    if (next.events.some((e) => e.kind === 'reloaded')) break
  }
  return out
}

const names = (cues: readonly SoundCue[]): string[] => cues.map((c) => c.sound)

describe('sound seven: hurt, a man\'s scene and well again, through the rules', () => {
  const ticks = walkIn(120)
  const hurtAt = ticks.findIndex((t) => t.events.some((e) => e.kind === 'hurt'))
  const saveAt = ticks.findIndex((t) => t.events.some((e) => e.kind === 'guardSaves'))

  it('the first hit of your own is the blow at you, and no death; the breath is the scene\'s for exactly as long as you are hurt', () => {
    expect(hurtAt, 'the corridor\'s raptors hurt you').toBeGreaterThanOrEqual(0)
    const blow = ticks[hurtAt]!
    expect(names(blow.cues)).toContain('player.hurt')
    expect(names(blow.cues)).not.toContain('player.die')
    expect(names(blow.cues)).not.toContain('member.die')
    for (const t of ticks) {
      const scene = sceneOf(t.state, null)
      if (scene.kind !== 'night') continue
      expect(scene.hurt !== undefined, `tick ${t.state.breach.tick}`).toBe(t.state.breach.hurt !== undefined)
    }
  })

  it('the man\'s scene opens with his rifle, not yours, from where he stands out of the frame, and nothing in it is your death', () => {
    expect(saveAt, 'a second hit brings a man').toBeGreaterThan(hurtAt)
    const { cues, before, events } = ticks[saveAt]!
    const save = events.find((e): e is Extract<GameEvent, { kind: 'guardSaves' }> => e.kind === 'guardSaves')!
    const scene = cues.filter((c) => c.after !== undefined)
    const first = [...scene].sort((a, b) => a.after! - b.after!)[0]!
    expect(first.sound).toBe('member.rifle')
    expect(first.after).toBe(GUARD_SCENE.windUp)
    // As far off as the rules placed his shot, on the side the drawn scene shows him coming from (actors' round twelve: from
    // your right wherever it is open, whatever side the rules heard), and never ahead, where you look.
    const you = before.breach.player
    const drawnScene = breachView(ticks[saveAt]!.state, events).guardSave?.scene
    if (!drawnScene) throw new Error('the view draws no scene for the save')
    expect(Math.hypot(first.at!.x - you.at.x, first.at!.z - you.at.z)).toBeCloseTo(Math.hypot(save.shotFrom.x - you.at.x, save.shotFrom.z - you.at.z), 5)
    const heard = hearCue(first, { x: you.at.x, y: 0, z: you.at.z, yaw: you.yaw })
    expect(Math.abs(heard.pan) > 0.5 || heard.ahead < 0, `pan ${heard.pan.toFixed(2)} ahead ${heard.ahead.toFixed(2)}`).toBe(true)
    if (Math.abs(heard.pan) > 0.05) expect(heard.pan > 0, `pan ${heard.pan.toFixed(2)}, the scene mirrored ${drawnScene.mirror}`).toBe(drawnScene.mirror)
    // Your own rifle and your death are not in it; the hit itself is the scene's.
    expect(names(cues)).not.toContain('rifle.shot')
    expect(names(cues)).not.toContain('player.die')
    expect(names(cues)).not.toContain('player.hurt')
    // It fits the scene drawn: everything of it by both down, and you well just after. Sound eight (actors' ask of 07:05Z:
    // member.die landed 0.6 s after the drawn fall or 0.75 s before it in 18 of 18 saves, the ear choosing its sequence by
    // roster place): the ear's both-down is the screen's, the scene the view draws for this very save.
    const drawn = breachView(ticks[saveAt]!.state, events).guardSave?.scene
    if (!drawn) throw new Error('the view draws no scene for the save')
    const down = guardDown(drawn)
    expect(Math.max(...scene.map((c) => c.after!))).toBeCloseTo(down + SAVE_SOUND.wellAfter, 5)
    expect(scene.find((c) => c.sound === 'player.mend.quiet')?.after).toBeCloseTo(down + SAVE_SOUND.wellAfter, 5)
    expect(scene.filter((c) => c.sound === 'animal.die' || c.sound === 'member.die').map((c) => c.after)).toEqual([down, down])
  })

  // Found playing (sound fifteen, tools/sound/ears.ts): the raptor died where it struck from, with no animal there, while
  // the rules and the screen lay it where the scene leaves it (saveDownAt).
  it("the raptor that dies with him is heard dying where the rules lay it (R182 (2): every animal sound comes from an animal)", () => {
    const { cues, state, events } = ticks[saveAt]!
    const save = events.find((e): e is Extract<GameEvent, { kind: 'guardSaves' }> => e.kind === 'guardSaves')!
    if (save.by === 'headline') throw new Error('the corridor has no big one')
    const lies = state.breach.actors[save.by as number]!.at
    const died = cues.find((c) => c.sound === 'animal.die')
    expect(died?.at).toBeDefined()
    expect(Math.hypot(died!.at!.x - lies.x, died!.at!.z - lies.z)).toBeLessThan(0.01)
  })

  // Round six played a man's kill as his rifle and the death when the rules dropped the animal (actorDown by 'member');
  // in his scene that comes as the scene ends, after both are down, and would be a third shot from nowhere.
  it('the raptor that died with him is not heard dying a second time when the rules drop it', () => {
    const later = ticks.slice(saveAt + 1).filter((t) => t.events.some((e) => e.kind === 'actorDown' && e.by === 'member'))
    expect(later.length, 'the raptor drops as the scene ends').toBeGreaterThan(0)
    for (const t of later) expect(names(t.cues).filter((n) => n === 'rifle.shot' || n === 'member.rifle' || n === 'animal.die')).toEqual([])
  })
})

describe('sound seven: the events, one at a time', () => {
  const one = (e: object): SoundCue[] => soundsFor([e] as unknown as GameEvent[], { actorAt: () => null, packAt: () => null, armed: true })

  it('mends differently in a lit station (at once) and after the quiet stretch', () => {
    expect(names(one({ kind: 'mended', why: 'station' }))).toEqual(['player.mend.station'])
    expect(names(one({ kind: 'mended', why: 'quiet' }))).toEqual(['player.mend.quiet'])
  })

  it("R139, R177 (1): a striker's growl is heard from where it is, rising over its seconds to the bite", () => {
    expect(one({ kind: 'tell', by: 3, at: { x: 4, z: -2 }, inSeconds: 1.5 })).toEqual([{ sound: 'animal.growl', at: { x: 4, y: 0, z: -2 }, volume: 1, lead: 1.5 }])
  })

  it('plays each of the three pack scenes and the large animals\' on its own clock, as the view chooses them', () => {
    const open = { left: 20, right: 20, ahead: 20, behind: 20 }
    const clip = (member: number, from: 'left' | 'right' | 'behind', clear: typeof open = open) => {
      const s = saveSceneOf({ member: memberId(member), from, clear })
      return s.kind === 'pack' ? s.clip : s.kind
    }
    // Actors' round twelve: he enters from a side wherever one is open, the roster place choosing; past your shoulder only
    // when neither side holds a sequence.
    expect(clip(0, 'left')).toBe('saveSide')
    expect(clip(1, 'left')).toBe('saveAhead')
    expect(clip(0, 'behind')).toBe('saveSide')
    expect(clip(0, 'behind', { left: 0, right: 0, ahead: 20, behind: 20 })).toBe('saveShoulder')
    expect(saveSceneOf({ member: memberId(1), from: 'left', clear: open, stunSeconds: 20 }).kind).toBe('stun')
    // A large animal falls stunned at its down beat; it does not die.
    const cues = soundsFor([{ kind: 'guardSaves', member: memberId(0), by: actorId(2), at: { x: 0, z: -4 }, from: 'left', shotFrom: { x: -9, z: 0 }, clear: { left: 9, right: 9, ahead: 9, behind: 9 }, downInSeconds: 2.65, sceneSeconds: 3.25, stunSeconds: 20 }] as GameEvent[])
    expect(names(cues)).toContain('animal.fall')
    expect(names(cues)).not.toContain('animal.die')
    expect(cues.find((c) => c.sound === 'animal.fall')?.after).toBe(GUARD_SCENE.windUp + GUARD_SCENE.beats.saveApex.down)
  })

  it('the breath eases only in the last stretch before a quiet mend, and a stunned animal stirs only in its last seconds', () => {
    expect(easeOf(1)).toBe(0)
    expect(easeOf(YOU_HURT.mendQuietSeconds - HURT.ease.seconds)).toBe(0)
    expect(easeOf(YOU_HURT.mendQuietSeconds)).toBe(1)
    expect(stirOf(GUARD_SCENE.stunSeconds + GUARD_SCENE.riseSeconds)).toBe(0)
    expect(stirOf(GUARD_SCENE.riseSeconds + STUN_SOUND.stir.seconds)).toBe(0)
    expect(stirOf(GUARD_SCENE.riseSeconds)).toBe(1)
  })

  it("sound fifteen (R181 (2)): while hurt the heart beats on the blood's held pulse, and the mend's one exhale carries its last beat", () => {
    // art/blood 9313c287: bloodPeriod = 120 / 104 s, a swell takes two beats, the first at 0.35 s with no beat clock.
    const bloodPeriod = 120 / 104
    expect((2 * 60) / HURT.heart.bpm).toBeCloseTo(bloodPeriod, 6)
    expect(HURT.heart.startSeconds).toBe(0.35)
    // The exhale fills the blood's one-second withdrawal, and the last beat is one beat on, inside it.
    const q = HURT.quiet
    expect(q.outAt + q.outSeconds).toBeGreaterThanOrEqual(1)
    expect(q.outAt + q.outSeconds).toBeLessThan(1.5)
    expect(q.beats).toEqual([[60 / HURT.heart.bpm, expect.any(Number)]].map(([t, g]) => [expect.closeTo(t as number, 2), g]))
    expect(easeOf(YOU_HURT.mendQuietSeconds)).toBe(1)
  })
})

describe('sound seven: a large animal stunned is heard where it lies, on the rules\' clock', () => {
  it('a stunned triceratops carries its seconds to its feet into the scene, and the big one stunned is heard though it is "away"', () => {
    const a = start()
    const b0: BreachState = { ...a.breach, hurt: { at: tickOf(0), by: actorId(0) } }
    const tri: Actor = { id: actorId(0), kind: 'triceratops', at: corridorPoint(12, 10), facing: 0, mode: 'charge', timer: 1, rounds: -1, pack: null, pen: null, cause: { kind: 'fence', pen: level.headline.pen } }
    const r = resolveHits({ ...b0, actors: [tri] }, level, [{ by: actorId(0), at: tri.at, cause: { kind: 'fence', pen: level.headline.pen }, large: true }])
    const scene = sceneOf({ ...a, breach: r.state }, null)
    if (scene.kind !== 'night') throw new Error('no night')
    expect(scene.animals.find((x) => x.kind === 'triceratops')?.stunned).toBe(GUARD_SCENE.stunSeconds + GUARD_SCENE.riseSeconds)
    const big: BreachLevel = { ...level, bigOne: { pen: level.headline.pen, species: 'tyrannosaurus' } }
    const headline = { ...b0.headline, phase: 'away' as const, at: { x: b0.player.at.x + 3, z: b0.player.at.z }, until: tickOf(9999) }
    const h = resolveHits({ ...b0, headline, hurt: { at: tickOf(0), by: 'headline' } }, big, [{ by: 'headline', at: headline.at, cause: { kind: 'headline' }, large: true }])
    const s2 = sceneOf({ ...a, level: big, breach: h.state }, null)
    if (s2.kind !== 'night') throw new Error('no night')
    expect(s2.animals.find((x) => x.key === 'headline')?.stunned).toBeCloseTo(GUARD_SCENE.stunSeconds + GUARD_SCENE.riseSeconds, 1)
  })
})

