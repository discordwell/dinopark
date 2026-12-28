/**
 * The people who sit by the island's roads of an evening, as they are seen (R432; core/areas/campsOut.ts says who is out). Small, life size grown with the view as every guest is, each with what the night will find there: the kettle and
 * its two mugs, the two dancers in the lid, the picture on the easel, the kite. A press on one of them and he looks up; now and then one of them has a line. Set a bench for them and whoever would like to sit gets up and goes over.
 * No mark, no tip, nothing at the foot of the page. Metres of the island. No page in it.
 */
import { CAMP_DAY } from '../../assets/looks/brochure/assets/camp.day.ts'
import { CAMPERS, type Camper } from '../../assets/looks/brochure/assets/person.camp.ts'
import { KEEPER_SIX } from '../../assets/looks/brochure/assets/person.keeper.ts'
import type { AssetName, ClipName } from '../../contract/asset-names.ts'
import { STILL_KINDS, type CampKind, type Goal } from '../../contract/journey.ts'
import type { EntityView, SoundCue } from '../../contract/view.ts'
import { CAMP_SOUND, campCount, phraseSeconds } from '../../core/data/campSound.ts'
import type { CampOut } from '../../core/areas/campsOut.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { campSays, thirdSays } from '../../core/view/campWords.ts'
import type { Light } from '../running/dusk.ts'
import { seatOn } from './roadHand.ts'

/** They face whoever looks at them, as what is on the page does. */
const TO_VIEW = Math.PI / 4
/** From higher up they would be a point or two. */
const SEEN_TO = 420
/** Pixels round one that are him at the most, how high he has to be on the page to be pressed, seconds he looks up and his line stands, metres of ground their lamp lights. */
const PICK = 24, TALL = 9, LOOKS = 2.6, SAYS = 6, LIT = 13
/** Metres he walks in a second, life size. */
const PACE = 1.5
/** Seconds: those who dance or paint sit on their bench for so long out of so many. */
const RESTS = { of: 22, for: 9 } as const

/** A place in a camp's own frame: metres to the right on the page, and toward whoever looks. */
interface Spot { readonly x: number; readonly z: number; readonly turn?: number; readonly up?: number }
interface Person extends Spot { readonly who: Camper | 'third'; readonly clip: ClipName; /** Seconds he is behind the others in what he does. */ readonly after?: number; /** He sits on the bench that was set for them, so far along it, and not in the camp's own frame. */ readonly bench?: number }
interface Thing extends Spot { readonly key: string; readonly asset: AssetName; readonly variant: number }
interface Scene { readonly people: readonly Person[]; readonly things: readonly Thing[] }

const still = (kind: CampKind, x = 0, z = 0): Thing => ({ key: 'still', asset: 'prop.still', variant: 2 * STILL_KINDS.indexOf(kind), x, z })
const day = (key: string, variant: number, at: Spot): Thing => ({ key, asset: 'camp.day', variant, ...at })
/** The battery lamp the night finds by it (core/view/findsView.ts), a step farther out while there are people whose feet it would stand on. */
const LAMP: Thing = { key: 'lamp', asset: 'prop.handlamp', variant: 0, x: 1.95, z: 0.45, turn: -2.4 }

const hasBench = (c: CampOut): boolean => c.has?.includes('bench') === true
/** One turn of the two who dance round each other, seconds; how far each is from the middle. */
const ROUND = 13, APART = 0.33
/** On the bench he set for them (R432): this far along it from its middle, metres of the island. */
const onBench = (bench: number): Pick<Person, 'x' | 'z' | 'clip' | 'bench'> => ({ x: 0, z: 0, clip: 'sit', bench })
/** One of the two at the kettle and whoever holds the coat have the bench, where there is one; those who dance or paint have it now and then (`rests`). */
function sceneOf(camp: CampOut, time: number, rests: boolean): Scene {
  const { kind, after, third } = camp, bench = hasBench(camp)
  switch (kind) {
    case 'kettle': return {
      // In the order of core/view/campWords.ts.
      people: [{ who: 'her', clip: 'sit', x: 1.06, z: -0.14, turn: -0.95, after: 1.9 }, { who: 'him', clip: 'sit', x: -1.02, z: -0.1, turn: 0.95, ...(bench ? { ...onBench(1.2), turn: 0.2 } : {}) }, ...(third ? [{ who: 'third', clip: 'sit', x: 0.1, z: -0.98, turn: 0.05, after: 3.1 } as const] : [])],
      things: [
        still('kettle'), day('stool:0', CAMP_DAY.stool, { x: -1.02, z: -0.14, turn: 0.95 }), day('stool:1', CAMP_DAY.stool, { x: 1.06, z: -0.18, turn: -0.95 }),
        ...(third ? [day('stool:2', CAMP_DAY.stool, { x: 0.1, z: -1.02, turn: 0.05 }), day('mug', CAMP_DAY.mug, { x: 0.4, z: -0.16, up: 0.312 })] : []),
      ],
    }
    case 'gramophone': {
      const a = (time / ROUND) * 2 * Math.PI, x = 0.85, z = 0.1, [dx, dz] = [Math.sin(a) * APART, Math.cos(a) * APART]
      return {
        people: rests ? [{ who: 'leads', ...onBench(-1.1), turn: 0.3 }, { who: 'follows', ...onBench(1.1), turn: -0.3, after: 1.4 }] : [{ who: 'leads', clip: 'dance', x: x - dx, z: z - dz, turn: a }, { who: 'follows', clip: 'dance', x: x + dx, z: z + dz, turn: a + Math.PI }],
        things: [after ? day('still', CAMP_DAY.newRecord, { x: -0.75, z: -0.1 }) : still('gramophone', -0.75, -0.1)],
      }
    }
    case 'easel': {
      // He steps back now and then, and looks.
      const t = time % 17, back = t > 12
      return { people: [rests ? { who: 'painter', ...onBench(0) } : { who: 'painter', clip: back ? 'idle' : 'paint', x: back ? -1.15 : -0.82, z: back ? 0.95 : 0.42, turn: back ? 2.3 : 1.95 }], things: [day('still', CAMP_DAY.easel + (camp.picture ?? 0), { x: 0.1, z: 0 })] }
    }
    case 'kite': return { people: [{ who: 'child', clip: 'fly', x: 0, z: 0, turn: 1.1 }, { who: 'coat', clip: 'hold', x: -1.05, z: -0.2, turn: 0.9, ...(bench ? onBench(0.4) : {}) }], things: [day('still', CAMP_DAY.kite, { x: 0.2, z: 0.1, up: 0.78 })] }
  }
}

/** From what he is doing to whoever looks at him, where he stands or sits. Who sits turns half way: straight from before a man on a stool seems to stand (looked at, 2026-12-27). */
const looksUp = (p: Person): Person => (p.clip === 'sit' ? { ...p, turn: (p.turn ?? 0) * 0.45 } : { ...p, turn: 0, clip: 'idle' })

export interface Camps {
  /** Those who are out, the seconds of the player's since the last frame and how many of them the island lived, and half the view's height. `gone`: they have run, and what they had stands there. */
  frame(out: readonly CampOut[], seconds: number, moves: number, half: number, gone: boolean): void
  views(): readonly EntityView[]
  /** Before whose gate he is who stands under a point of the page: he looks up, and says his line if he has one (two who dance go on). Null: there is nobody. */
  press(p: { readonly x: number; readonly y: number }, page: (x: number, z: number, y: number) => { readonly x: number; readonly y: number } | null): Goal | null
  says(): { readonly text: string; readonly at: { readonly x: number; readonly z: number; readonly y: number } } | null
  /** What begins to be heard of them in this frame, for a view on this place of the island: from close by alone, and low. */
  heard(view: { readonly x: number; readonly z: number }): readonly SoundCue[]
  /** Their lamps, for the evening's light. */
  lights(): readonly Light[]
  /** Which of the men who came home sits with them, by his name: he is not at his post meanwhile (crewWalk.ts). */
  man(): string | null
  /** Where each is, for whoever plays the page by script. */
  where(): readonly { readonly who: Camper | 'third'; readonly x: number; readonly z: number }[]
}

/** `sizeAt`: how many times life size people are drawn in a view so many metres half-high. */
export function createCamps(sizeAt: (half: number) => number): Camps {
  let time = 0, before = 0, high = Infinity, size = 1, shown: readonly CampOut[] = [], empty = false, talk: { readonly key: string; readonly text: string | null; for: number } | null = null
  const [cos, sin] = [Math.cos(TO_VIEW), Math.sin(TO_VIEW)]
  type At = { readonly x: number; readonly z: number }
  const placed = (c: CampOut, s: Spot & Pick<Person, 'bench'>): At => (s.bench !== undefined ? seatOn(c.bench ?? c.at, s.bench) : { x: c.at.x + (s.x * cos + s.z * sin) * size, z: c.at.z + (s.z * cos - s.x * sin) * size })
  const entity = (key: string, asset: AssetName, at: At, s: Spot, variant: number, clip: ClipName | null, clipTime: number): EntityView =>
    ({ key, asset, variant, at: { x: at.x, y: 0.12 + (s.up ?? 0) * size, z: at.z }, facing: TO_VIEW + (s.turn ?? 0), clip, clipTime, scale: size, length: null, tint: 'none' })
  /** Since when a camp has its bench, on this clock: those who dance or paint sit down as it is set, and dance first where it stood there before they came. */
  const benches = new Map<CampKind, number>()
  const rests = ({ kind }: CampOut): boolean => { const since = benches.get(kind); return since !== undefined && (time - since) % RESTS.of < RESTS.for }
  /** Where each is or is going, and from where and how far he has come, while he is on his way between his own place and the bench. */
  const ways = new Map<string, { to: Person; from: Person | null; gone: number }>()
  const keyOf = (c: CampOut, p: Person): string => `camp:${c.kind}:${p.who}`
  function walk(moves: number, was: readonly CampOut[]): void {
    for (const c of shown) if (!hasBench(c)) benches.delete(c.kind); else if (!benches.has(c.kind)) benches.set(c.kind, was.some((w) => w.kind === c.kind) ? time : time - RESTS.for)
    for (const kind of [...benches.keys()]) if (!shown.some((c) => c.kind === kind)) benches.delete(kind)
    const here = new Set<string>()
    for (const c of shown) for (const p of sceneOf(c, time, rests(c)).people) {
      const key = keyOf(c, p), w = ways.get(key)
      here.add(key)
      if (!w) { ways.set(key, { to: p, from: null, gone: 0 }); continue }
      const long = (): number => { const a = placed(c, w.from!), b = placed(c, w.to); return Math.hypot(a.x - b.x, a.z - b.z) }
      if ((w.to.bench === undefined) !== (p.bench === undefined)) { const left = w.from ? Math.max(0, long() - w.gone) : 0; w.from = w.to; w.gone = left }
      w.to = p
      if (w.from && (w.gone += moves * PACE * size) >= long()) w.from = null
    }
    for (const key of [...ways.keys()]) if (!here.has(key)) ways.delete(key)
  }
  const people = (): { readonly key: string; readonly camp: CampOut; readonly nth: number; readonly p: Person; readonly x: number; readonly z: number }[] =>
    empty ? [] : shown.flatMap((camp) => sceneOf(camp, time, rests(camp)).people.map((p, nth) => {
      const key = keyOf(camp, p), at = placed(camp, p), w = ways.get(key)
      if (w?.from) {
        const from = placed(camp, w.from), dx = at.x - from.x, dz = at.z - from.z, t = Math.min(1, w.gone / Math.max(0.01, Math.hypot(dx, dz)))
        return { key, camp, nth, p: { ...p, clip: 'walk' as const, turn: Math.atan2(dx, dz) - TO_VIEW }, x: from.x + dx * t, z: from.z + dz * t }
      }
      return { key, camp, nth, p: talk?.key === key && talk.for < LOOKS && p.clip !== 'dance' ? looksUp(p) : p, ...at }
    }))
  const tall = (): number => 1.75 * size
  return {
    frame(out, seconds, moves, half, gone) {
      const was = shown
      before = time
      time += moves
      high = half
      size = sizeAt(half)
      shown = half <= SEEN_TO ? out : []
      empty = gone
      walk(moves, was)
      if (talk && ((talk.for += seconds) >= SAYS || !people().some((p) => p.key === talk!.key))) talk = null
    },
    views: () => [
      ...people().map((one) => { const { key, camp, p } = one; return p.who === 'third' ? entity(key, 'person.keeper', one, p, KEEPER_SIX + Math.max(0, ROSTER.indexOf(camp.third!.man)), p.clip, time + p.after!) : entity(key, 'person.camp', one, p, CAMPERS.indexOf(p.who), p.clip, time + (p.after ?? 0)) }),
      ...shown.flatMap((c) => [...sceneOf(c, time, false).things, LAMP].map((t) => entity(`camp:${c.kind}:${t.key}`, t.asset, placed(c, t), t, t.variant, t.asset === 'prop.handlamp' || t.variant === CAMP_DAY.stool && t.asset === 'camp.day' ? null : 'on', time))),
    ],
    press(p, page) {
      const was = talk?.key
      talk = null
      const hit = people().flatMap((one) => {
        const foot = page(one.x, one.z, 0), head = page(one.x, one.z, tall())
        if (!foot || !head) return []
        const high = Math.hypot(head.x - foot.x, head.y - foot.y), d = Math.hypot(p.x - (foot.x + head.x) / 2, p.y - (foot.y + head.y) / 2)
        return high >= TALL && d < Math.min(PICK, Math.max(TALL, high * 0.7)) ? [{ one, d }] : []
      }).sort((a, b) => a.d - b.d)
      // Two who dance are one before the other: pressed again, it is the other who answers.
      const best = (hit.find((h) => h.one.key !== was) ?? hit[0])?.one ?? null
      if (best) {
        const { third, kind, nth, after } = best.camp, line = campSays(kind, best.nth, nth, after)
        talk = { key: best.key, text: best.p.who === 'third' && third ? `${third.man}: “${thirdSays(third.of)}”` : line && `“${line}”`, for: 0 }
      }
      return best?.camp.by ?? null
    },
    says() {
      const one = talk && people().find((p) => p.key === talk!.key)
      return one && talk?.text ? { text: talk.text, at: { x: one.x, z: one.z, y: tall() + 0.4 } } : null
    },
    heard: (view) => shown.flatMap(({ kind, at, after }): SoundCue[] => {
      const { halfM, off, volume: [low, loud] } = CAMP_SOUND.near, near = Math.min(1 - high / halfM, 1 - Math.hypot(at.x - view.x, at.z - view.z) / (high * off))
      if (near <= 0 || (kind !== 'kettle' && kind !== 'gramophone')) return []
      const record = after ? 1 : 0, every = kind === 'kettle' ? CAMP_SOUND.kettle.every : phraseSeconds(record), n = Math.floor(time / every)
      // Each begins with its own beat: whoever comes near in the middle of one hears the next.
      if (time === before || (before > 0 && n === Math.floor(before / every))) return []
      const cue = { at: { x: at.x, y: 2, z: at.z }, volume: low + (loud - low) * near }
      return [kind === 'kettle' ? { sound: 'camp.kettle', ...cue } : { sound: 'camp.waltz', ...cue, count: campCount(record, n) }]
    }),
    lights: () => shown.flatMap((c) => { const p = placed(c, LAMP); return [{ ...p, r: LIT }, { ...p, r: LIT / 2 }] }),
    man: () => (empty ? null : shown.find((c) => c.third)?.third!.man ?? null),
    where: () => people().map(({ p, x, z }) => ({ who: p.who, x, z })),
  }
}
