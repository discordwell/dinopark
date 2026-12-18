/**
 * Unit `shell`. What the beds and the tune need to know about the moment, read from the game and the
 * frame's view: which half you are in, how grown the park is, how many guests are on the walk, which
 * animals are where and what you are standing on. Pure: the same state hears the same scene.
 */
import type { GameState } from '../../contract/game.ts'
import type { ScreenView } from '../../contract/view.ts'
import { HUNTER_SIGHT } from '../../core/data/animals.ts'
import { OPENING } from '../../core/data/opening.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { DAY_BED, GROWTH } from '../../core/data/sound.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { cellCentreWorld, cellOfWorld, cellX, cellY } from '../../core/ids.ts'
import type { AnimalKind } from './voices.ts'

/** An animal the night can hear, where it stands. */
export interface HeardAnimal {
  readonly at: Vec2
  readonly kind: AnimalKind
  readonly hunts: boolean
}

/** The parts of the day's and the night's beds, for the sounds page to hear one alone (`solo`); the game never sets it. */
/** `park` is the day's bed whole without the tune. */
export type DayPart = 'tune' | 'breeze' | 'birds' | 'crowd' | 'calls' | 'events' | 'shore' | 'park'
export type NightPart = 'floor' | 'wind' | 'insects' | 'calls'

export type SoundScene =
  /**
   * The first half: the park by day. `growth` 0 to 1 brings the tune's layers in; `guests` on the
   * walk make the crowd; `pens` are where a far call can come from, about `centre` across `span` metres.
   */
  | {
      readonly kind: 'day'
      readonly growth: number
      readonly guests: number
      readonly pens: readonly HeardAnimal[]
      readonly centre: Vec2
      readonly span: number
      /** How near the view is to the island's shore, 0 to 1: the waves are heard as much. */
      readonly coast: number
      readonly solo?: DayPart
    }
  /** The cut's first second: the dome before the claw. Whatever was playing goes on (the tune, mid-phrase). */
  | { readonly kind: 'hold' }
  /** The dome and the tunnel after the claw: the claw's animal and the raptor, where they are. */
  | { readonly kind: 'room'; readonly animals: readonly HeardAnimal[] }
  /** Outside at night. */
  | {
      readonly kind: 'night'
      readonly player: Vec2
      readonly surface: 'paving' | 'grass'
      readonly animals: readonly HeardAnimal[]
      /** The nearest living hunter, in metres (Infinity with none). */
      readonly hunterMetres: number
      readonly visitorCenter: Vec2 | null
      /** The animals that have fallen, so a death is heard in the voice of the one that died. */
      readonly fallen?: readonly HeardAnimal[]
      readonly solo?: NightPart
    }
  /** The ending card, or nothing to hear; the sounds page's samples name the space and the animal they are heard in. */
  | { readonly kind: 'quiet'; readonly space?: 'day' | 'room' | 'night'; readonly animals?: readonly HeardAnimal[]; readonly surface?: 'paving' | 'grass' }

const PAVED = new Set(['path', 'gate', 'station', 'strongpoint', 'bunker', 'glass'])
const HUNTERS: ReadonlySet<string> = new Set(HUNTER_SIGHT.hunters)

const animal = (at: Vec2, kind: AnimalKind): HeardAnimal => ({ at, kind, hunts: HUNTERS.has(kind) })

/** How far the park has grown, for the tune's layers: by the round, the pens and the guests. */
export function growthOf(act: GameState['act'], pens: number, guests: number): number {
  const g = GROWTH.acts[act as keyof typeof GROWTH.acts] ?? GROWTH.acts.seed
  return Math.min(1, g.base + Math.min(g.pens, pens * g.perPen) + g.guests * Math.min(1, guests / GROWTH.fullGuests))
}

/** The guests the frame shows on the walk: the console's, or the builder's once its walk comes back round. */
function guestsOf(view: ScreenView | null): number {
  if (!view) return 0
  if (view.screen === 'console') return view.view.guests.length
  if (view.screen === 'card') return view.view.card === 'ipo' ? GROWTH.bellGuests : 0
  if (view.screen !== 'builder') return 0
  const { route, act } = view.view
  if (act === 'seed' || act === 'build' || route.length <= 3) return 0
  const [first, last] = [route[0]!, route[route.length - 1]!]
  const looped = Math.abs(cellX(first) - cellX(last)) + Math.abs(cellY(first) - cellY(last)) <= 1
  return looped ? Math.round(route.length * PLAN_LOOK.guestsPerWalkCell) : 0
}

export function sceneOf(game: GameState, view: ScreenView | null): SoundScene {
  if (game.act === 'ending') return { kind: 'quiet' }
  if (game.act !== 'breach') {
    const pens = game.park.pens.map((p) => {
      const m = view?.screen === 'builder' || view?.screen === 'console' ? view.view.pens.find((v) => v.pen === p.id) : undefined
      return animal(m ? { x: m.x + m.span / 2, z: m.z + m.span / 2 } : { x: 0, z: 0 }, p.species)
    })
    const guests = guestsOf(view)
    const site = view?.screen === 'builder' ? view.view.site : null
    const metres = site ? site.cellWorldMetres : 0
    const centre = site ? { x: (site.width * metres) / 2, z: (site.height * metres) / 2 } : { x: 0, z: 0 }
    return { kind: 'day', growth: growthOf(game.act, pens.length, guests), guests, pens, centre, span: site ? site.width * metres : 1, coast: DAY_BED.shore.guess }
  }
  const { breach: b, level } = game
  const o = b.opening
  if (o && o.beat === 'dome' && o.sinceCut < OPENING.clawSeconds) return { kind: 'hold' }
  if (o && (o.beat === 'dome' || o.beat === 'tunnel' || o.beat === 'door')) {
    const inside = [animal(o.claw?.at ?? b.headline.at, level.headline.species)]
    if (o.raptor) inside.push(animal(o.raptor.at, o.raptor.kind))
    return { kind: 'room', animals: inside }
  }
  const animals: HeardAnimal[] = b.actors.filter((a) => a.mode !== 'dead').map((a) => animal(a.at, a.kind))
  const fallen: HeardAnimal[] = b.actors.filter((a) => a.mode === 'dead').map((a) => animal(a.at, a.kind))
  const hl = b.headline
  if (hl.phase !== 'away' || o) animals.push(animal(hl.at, level.headline.species))
  if (o?.pair) animals.push(animal(o.pair.large.at, o.pair.large.kind), animal(o.pair.small.at, o.pair.small.kind))
  const p = b.player.at
  const cell = cellOfWorld(p, level.cellWorldMetres)
  const hunterMetres = animals.reduce((near, a) => (a.hunts ? Math.min(near, Math.hypot(a.at.x - p.x, a.at.z - p.z)) : near), Infinity)
  return {
    kind: 'night',
    player: p,
    surface: cell !== null && PAVED.has(level.grid[cell] ?? 'open') ? 'paving' : 'grass',
    animals,
    hunterMetres,
    visitorCenter: cellCentreWorld(game.park.visitorCenter, level.cellWorldMetres),
    fallen,
  }
}

/** The animal a placed cue comes from: the nearest one heard within a few metres of where it plays. */
export function kindAt(scene: SoundScene, at: { readonly x: number; readonly z: number } | null): AnimalKind | null {
  const animals = [...('animals' in scene ? (scene.animals ?? []) : []), ...('fallen' in scene ? (scene.fallen ?? []) : [])]
  if (!at) return null
  let best: HeardAnimal | null = null
  let bestMetres: number = GROWTH.voiceMetres
  for (const a of animals) {
    const d = Math.hypot(a.at.x - at.x, a.at.z - at.z)
    if (d < bestMetres) [best, bestMetres] = [a, d]
  }
  return best?.kind ?? null
}
