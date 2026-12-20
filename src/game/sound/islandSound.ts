/**
 * Unit `shell`. Sound fourteen: the island's day by ear (the owner's "Zoo, then island": the first half a "happy fun place
 * to live in"; 07 sections 2 and 15). Two pure readings of the rules' own state, which the island's screen hands over each
 * frame with its camera:
 * - `islandSceneOf`: what the island's bed hears (beds.ts createIslandBed): the camera's view, the coast, the town, every
 *   animal penned or loose where it stands, the guests in each zone's resorts.
 * - `islandSoundsFor`: what changed since the last frame that the page's own clicks do not already say (the screen plays a
 *   coin for money out, the deed for land, a crate opened, a resort): the island arrived at, a building going up, a setting
 *   switched, animals let loose, a stake driven; and at a month's end the takings (or the bills), young born, animals
 *   starved, guests up, a letter missed or bridged.
 */
import type { SoundCue, SoundName } from '../../contract/view.ts'
import { isHunterKind } from '../../core/data/island.ts'
import { ISLAND_BED, ISLAND_SOUND } from '../../core/data/sound.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import type { Island, OurZone, Zone, ZoneBuildings } from '../../core/island/state.ts'
import { ISLAND_BOUNDS, penPlace, zoneBounds } from '../island/islandScene.ts'
import type { HeardAnimal, SoundScene } from './scene.ts'

export type IslandScene = Extract<SoundScene, { kind: 'island' }>

/** What the island's camera shows: the ground point at its middle and half its height, in metres (islandScene.ts IslandView). */
export interface IslandCamera {
  readonly centre: Vec2
  readonly half: number
}

const ours = (z: Zone | undefined): z is OurZone => z?.land === 'ours'

const middleOf = (z: { readonly x: number; readonly y: number }): Vec2 => {
  const b = zoneBounds(z.x, z.y)
  return { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 }
}

/** How near the view comes to the island's edge, where the sea is: 0 deep inland to 1 at the shore (never under `sea.nearest`). */
function coastOf(centre: Vec2, span: number): number {
  const half = span / 2
  const { min, max } = ISLAND_BOUNDS
  const gap = Math.max(0, Math.min(centre.x - half - min.x, centre.z - half - min.z, max.x - (centre.x + half), max.z - (centre.z + half)))
  return Math.max(ISLAND_BED.sea.nearest, Math.min(1, 1 - gap / span))
}

/** The island as its bed hears it, through the screen's camera. */
export function islandSceneOf(island: Island, camera: IslandCamera): IslandScene {
  const span = camera.half * 2 * ISLAND_BED.view.aspect
  const animals: HeardAnimal[] = []
  const guests: { at: Vec2; n: number }[] = []
  const filled = island.history.at(-1)?.filled ?? 0
  const beds = island.zones.reduce((n, z) => n + (ours(z) ? z.buildings.resorts : 0), 0)
  island.zones.forEach((z, i) => {
    if (!ours(z)) return
    const landing = i === island.landing
    z.pens.forEach((p, slot) => {
      if (p.heads > 0) animals.push({ at: penPlace(z, landing, slot), kind: p.species, hunts: isHunterKind(p.species) })
    })
    const at = middleOf(z)
    for (const loose of [z.herd, z.pack]) if (loose) animals.push({ at, kind: loose.kind, hunts: isHunterKind(loose.kind), herd: loose.n, key: `zone:${i}:${loose.kind}` })
    if (z.buildings.resorts > 0 && filled > 0) guests.push({ at, n: Math.round((filled * z.buildings.resorts) / Math.max(1, beds)) })
  })
  const town = island.zones[island.town]
  return { kind: 'island', centre: camera.centre, span, coast: coastOf(camera.centre, span), town: town ? middleOf(town) : camera.centre, animals, guests }
}

const at3 = (p: Vec2) => ({ x: p.x, y: 0, z: p.z })
const placed = (sound: SoundName, where: Vec2 | null, after: number, count?: number): SoundCue => ({ sound, at: where && at3(where), volume: 1, after, ...(count !== undefined ? { count } : {}) })

const BUILT: readonly Exclude<keyof ZoneBuildings, 'resorts'>[] = ['stations', 'fence', 'moat', 'armoury', 'restaurant', 'stable', 'guestShelter', 'guestEscape']

/** A building went up in a zone between two states: a station more, a piece that was not there, a track laid, a field planted. */
function builtIn(was: OurZone, now: OurZone): boolean {
  const b = was.buildings
  const a = now.buildings
  return BUILT.some((k) => Number(a[k]) > Number(b[k])) || (!('track' in was.use && was.use.track) && 'track' in now.use && now.use.track) || now.fields.length > was.fields.length
}

/** Whether the island was just landed on: its first month, nothing done, no crate opened (a reloaded island is not arrived at again). */
const landed = (island: Island): boolean => island.month === 0 && island.history.length === 0 && island.crates.every((c) => c.heads > 0)

/** What the island's day says between two frames of its state (`before` null on the screen's first frame). */
export function islandSoundsFor(before: Island | null, after: Island): SoundCue[] {
  if (!before) return landed(after) ? [placed('island.arrive', null, 0)] : []
  if (before === after) return []
  const heard: SoundCue[] = []
  const monthEnded = after.history.length > before.history.length
  // What a click did, heard after its coin. A month's end changes herds and packs by births: those are the month's.
  if (!monthEnded) {
    const crated = before.crates.reduce((n, c) => n + c.heads, 0) !== after.crates.reduce((n, c) => n + c.heads, 0)
    after.zones.forEach((z, i) => {
      const was = before.zones[i]
      if (!ours(z) || !ours(was)) return
      const at = middleOf(z)
      // A setting switched says so; what it builds with it (Tours's track, its resort) is the setting's.
      if (z.use.setting !== was.use.setting) heard.push(placed(`island.set.${z.use.setting}`, at, ISLAND_SOUND.afterClick))
      else if (builtIn(was, z)) heard.push(placed('island.build', at, ISLAND_SOUND.afterClick))
      const more = (now: { n: number } | null, then: { n: number } | null) => (now?.n ?? 0) > (then?.n ?? 0)
      const singles = (u: OurZone['use']) => (u.setting === 'hunt' ? u.singles.length : 0)
      if (more(z.herd, was.herd) || more(z.pack, was.pack) || singles(z.use) > singles(was.use)) heard.push(placed('island.loose', at, ISLAND_SOUND.afterClick))
      // A pen bought (not one of the zoo's crates, which the screen opens with its own sound): its crate opened all the same.
      if (z.pens.length > was.pens.length && !crated) heard.push(placed('island.crate', penPlace(z, i === after.landing, z.pens.length - 1), ISLAND_SOUND.afterClick))
    })
    if (after.runway && !before.runway) heard.push(placed('island.build', middleOf(after.zones[after.landing]!), ISLAND_SOUND.afterClick))
    const parts = (i: Island) => (i.ice.asked === null ? 0 : i.ice.parts)
    if (parts(after) > parts(before)) heard.push(placed('build.stake', null, ISLAND_SOUND.afterClick))
    return heard
  }
  // The month's end: after the page (the screen's park.month), each thing it brought, one after another.
  const month = after.history.at(-1)!
  const last = before.history.at(-1)
  const next = (): number => (heard.length + 1) * ISLAND_SOUND.monthGapSeconds
  const T = ISLAND_SOUND.takings
  if (month.netM > 0) heard.push(placed('island.takings', null, next(), Math.max(1, Math.min(T.most, Math.round(month.netM / T.perCoinM)))))
  else if (month.netM < 0) heard.push(placed('island.coin', null, next()))
  const born = [...month.zones].sort((a, b) => b.born - a.born)[0]
  if (born && born.born > 0) heard.push(placed('island.young', middleOf(after.zones[born.zone]!), next()))
  // Stranger Z (docs/play/move-z: "My dilophosaurs died silently"): animals starved in a zone, the air let out where they were.
  const starved = [...month.zones].sort((a, b) => b.starved - a.starved)[0]
  if (starved && starved.starved > 0) heard.push(placed('park.starLost', middleOf(after.zones[starved.zone]!), next()))
  if (last && month.filled > last.filled) {
    const resort = after.zones.findIndex((z) => ours(z) && z.buildings.resorts > 0)
    heard.push(placed('park.crowd', resort >= 0 ? middleOf(after.zones[resort]!) : null, next()))
  }
  // A letter met is the screen's (verdict.met, with its moment); missed and bridged are said here.
  for (const d of after.letters.decided.slice(before.letters.decided.length)) if (d.how === 'missed') heard.push(placed('verdict.missed', null, next()))
  if (after.letters.bridged && !before.letters.bridged) heard.push(placed('verdict.bridge', null, next()))
  return heard
}

/** The island's hearing on the page: each frame's state against the last one heard. */
export function createIslandHearing(): { heard(island: Island): SoundCue[] } {
  let last: Island | null = null
  return {
    heard(island) {
      const cues = islandSoundsFor(last, island)
      last = island
      return cues
    },
  }
}
