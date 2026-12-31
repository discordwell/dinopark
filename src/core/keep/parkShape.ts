/** The shapes (shape.ts) of a park as it is kept: the zoo's, and each area's site on the island. How to change one: keep.ts. */
import type { Cause } from '../data/breaks.ts'
import type { SpeciesId, Terrain } from '../../contract/park.ts'
import { ANSWERS, COASTER_LOOKS } from '../data/coaster.ts'
import { ATTENTION, FB_BUILDING, FB_FENCE, FB_SPECIES, TAGS, type Tag } from '../data/frontBack.ts'
import { COPIES, TRAITS, type Copy, type CopyOf, type Genes, type Pair, type Trait } from '../data/genes.ts'
import { CABIN_KINDS, LINE_INKS, LINE_TUNES } from '../data/gondola.ts'
import { RUN_OFFERS } from '../data/running.ts'
import { SCENERY } from '../data/scenery.ts'
import {
  N, TURNS, type Ahead, type Attack, type Attention, type BestDay, type Brought, type Cast, type Chalk, type CoasterBack, type CoasterHead, type CoasterStation, type Drawing, type Fallen, type FbBuilding, type FbCoaster, type FbGround, type FbHerd, type FbLine,
  type GlassDays,
  type FbPark, type FbPen, type FbPiece, type FbPlot, type Had, type Killed, type LineBack, type LinePost, type Moment, type PastBreakout, type PenLook, type RoundRecord, type Sale, type Security, type Sold, type SoldSquare, type TrackNode, type WalkLook,
} from '../frontback/park.ts'
import type { GoneTo } from '../frontback/left.ts'
import { costNothing } from '../frontback/pieces.ts'
import { momentDated } from './dated.ts'
import { asRow, bool, cellsOf, digits, either, flag, list, maybe, namedCells, namesOf, notKept, num, oneOf, orNull, pair, priced, recordOf, str, thing, whole, type Maybe, type Shape } from './shape.ts'

export const species: Shape<SpeciesId> = namesOf<SpeciesId>(FB_SPECIES)
export const turn = oneOf(...TURNS)
export const fence = namesOf(FB_FENCE)
const ink = oneOf(...LINE_INKS)
const tune = oneOf(...LINE_TUNES)

const pairOf = <T extends Trait>(t: T): Maybe<Pair<CopyOf<T>>> => { const copy = orNull(oneOf<string>(...COPIES[t])); return maybe(pair(copy, copy)) as Maybe<Pair<CopyOf<T>>> }
export const genes: Shape<Genes> = thing<Genes>({ size: pairOf('size'), coat: pairOf('coat'), marking: pairOf('marking'), crown: pairOf('crown'), voice: pairOf('voice'), temper: pairOf('temper'), build: pairOf('build'), brood: pairOf('brood'), glow: pairOf('glow') })
export const trait = oneOf(...TRAITS)
export const copy: Shape<Copy> = oneOf(...Object.values(COPIES).flat() as Copy[])

const walkLook = thing<WalkLook>({ day: num, roof: maybe(num), paving: maybe(num), lamps: maybe(num), stall: maybe(num) })
export const penLook: Shape<PenLook> = thing<PenLook>({ fence: num, ground: num, plants: num, sign: num, walk: maybe(walkLook) })
export const attention: Shape<Attention> = thing<Attention>({ named: num, painted: num, moved: num, looked: num, tower: num } satisfies Record<keyof typeof ATTENTION, Shape<number>>)

const momentIn = { what: oneOf('out', 'beside', 'hatched', 'posters', 'night', 'day'), when: str, at: maybe(num), ride: maybe(str), does: maybe(oneOf(...ANSWERS)) }
const came = thing<NonNullable<Had['came']>>({ why: maybe(namesOf<Cause>({ storm: 1, hungry: 1, stirred: 1, cabins: 1, maneater: 1, wire: 1, first: 1 })), killed: num, hurt: num, billM: num })
export const had: Shape<Had> = thing<Had>({ ...momentIn, on: str, came: maybe(came) }, momentDated)
const plated = thing<Exclude<Cast, number>>({ cast: num, plate: str })
/** A statue on its way: a number, or with its plate. */
export const cast: Shape<Cast> = { is: `number or ${plated.is}`, read: (raw, on) => (typeof raw === 'number' ? num.read(raw, on) : plated.read(raw, on)), write: (v) => (typeof v === 'number' ? v : plated.write(v)) }
export const killed = maybe(thing<Killed>({ people: num, breaks: num }))
export const lately = maybe(thing<NonNullable<FbPen['lately']>>({ carer: maybe(num), look: maybe(num), coat: maybe(num) }))
const pen = thing<FbPen>({
  thatNight: maybe(thing<NonNullable<FbPen['thatNight']>>({ day: num, out: flag, met: flag, held: flag, struck: flag })),
  id: num, species, tunnel: flag, corner: num, turn, fence, name: str, named: flag, tower: maybe(oneOf(3, 5)), coat: maybe(str), genes: maybe(genes), who: maybe(num), breed: notKept, zoo: flag,
  look: maybe(penLook), casts: maybe(list(cast)), wood: maybe(num), carer: maybe(num), lately, had: maybe(list(had)), stands: maybe(num), knows: flag, killed,
})
const building = thing<FbBuilding>({ id: num, kind: namesOf(FB_BUILDING), corner: num, turn, tunnel: flag, armoury: bool, weapons: num })
const piece = thing<FbPiece>({
  id: num, kind: namesOf(SCENERY), spot: num, turn, look: num, ink: num, day: num,
  names: maybe(list(str)), of: maybe(thing<NonNullable<FbPiece['of']>>({ pen: num, species, name: str, coat: maybe(str), genes: maybe(genes), moment: maybe(thing<Moment>(momentIn, momentDated)) })), plate: maybe(str), plated: maybe(num), came: flag, from: maybe(num),
})
/** A player with a garden brings some twenty of them. */
export const brought = asRow(thing<Brought>({ key: num, kind: namesOf(SCENERY), look: num, ink: num, turn, n: num }), ['key', 'kind', 'look', 'ink', 'turn', 'n'])

/** What a piece is given back for when it cannot stay: all of its price. */
export const pieceM = (p: FbPiece): number => (costNothing(p) ? 0 : SCENERY[p.kind].priceM)

const cells = list(num)
const roundRecord = thing<RoundRecord>({ round: num, firstDeadline: bool, met: bool, bridged: bool, late: bool, day: num, guests: num })
const plot = thing<FbPlot>({ id: num, part: num, corner: num, side: num, day: num })
const herd = thing<FbHerd>({ id: num, day: num, cells, front: num, back: num })
export const goneTo = thing<GoneTo>({ kind: namesOf<GoneTo['kind']>({ park: 1, buyer: 1, company: 1, order: 1 }), nth: num })
const ground = thing<FbGround>({ id: num, use: oneOf('safari', 'hunt'), species, head: num, name: str, cells, fence, front: num, back: num, empty: maybe(thing<NonNullable<FbGround['empty']>>({ pen, since: num, to: maybe(goneTo), sign: flag })) })
const bestDay = thing<BestDay>({ day: num, guests: num })
const attack = thing<Attack>({
  by: oneOf('part', 'pickUp', 'bell'), round: num, day: num, parts: num, wait: num, security: list(namesOf<Security>({ stations: 1, armouries: 1, moats: 1, kept: 1 })), pens: num, ending: orNull(oneOf('contain', 'escape')),
})
const fallen = thing<Fallen>({ name: str, building: num, cut: flag })
const breakout = thing<PastBreakout>({ day: num, round: num, pen: num, team: num, rounds: oneOf('stun', 'lethal'), steps: num, billM: num })
const sale = thing<Sale>({ species, priceM: num })

const standsOn = {
  station: thing<Extract<LinePost, { what: 'station' }>>({ what: oneOf('station'), corner: num, turn, door: num, at: notKept }),
  mast: thing<Extract<LinePost, { what: 'mast' }>>({ what: oneOf('mast'), cell: num, high: bool, at: notKept }),
}
/** A post of a line from zone to zone, which goes through no glass. */
export const farPost: Shape<Exclude<LinePost, { what: 'mouth' }>> = either<'what', Exclude<LinePost, { what: 'mouth' }>>('what', standsOn)
const linePost: Shape<LinePost> = either<'what', LinePost>('what', { ...standsOn, mouth: thing<Extract<LinePost, { what: 'mouth' }>>({ what: oneOf('mouth'), cell: num }) })
const glassDays = maybe(thing<GlassDays>({ day: num, worn: list(thing<GlassDays['worn'][number]>({ at: str, by: num })), blinds: maybe(num) }))
const lineInks = thing<FbLine['ink']>({ cabins: ink, towers: ink, lamps: ink })
/** What a line has that goes through one zone, or from one to another. */
export const anyLine = { id: num, ring: bool, name: str, named: flag, cabin: oneOf(...CABIN_KINDS), cabins: num, ink: lineInks, tune, fareM: maybe(num), costM: num, open: flag, best: num, news: num, zoo: flag }
const line = thing<FbLine>({ ...anyLine, posts: whole(linePost), theme: maybe(oneOf<Tag>(...TAGS)), glass: glassDays })
const lineWas = { id: num, was: orNull(line), priceM: num, decor: maybe(list(piece)) }
const lineBack = thing<LineBack>({ ...lineWas, before: maybe(whole(thing<Omit<LineBack, 'before'>>(lineWas))) })
export const lineCrate = { name: str, named: flag, ink: lineInks, tune, cabin: oneOf(...CABIN_KINDS), cabins: num, best: num }

const way = oneOf(0, 1, 2, 3, 4, 5, 6, 7)
const node = thing<TrackNode>({ cell: num, way, up: num, glass: flag, brake: flag })
const station = thing<CoasterStation>({ corner: num, turn, door: num, flip: bool })
const head = thing<CoasterHead>({ pen: num, species, name: str, coat: maybe(str), genes: maybe(genes) })
const coasterInks = thing<FbCoaster['ink']>({ train: ink, rails: ink, posts: ink })
const coasterLook = oneOf(...COASTER_LOOKS)
const coaster = thing<FbCoaster>({
  id: num, station, track: whole(node), name: str, named: flag, look: coasterLook, ink: coasterInks, tune, trains: num, head: maybe(head), camera: maybe(num), fareM: maybe(num), costM: num, open: maybe(num), best: num, news: num, glass: glassDays, zoo: flag,
})
export const drawing = thing<Drawing>({ id: num, name: str, flip: bool, track: whole(thing<Drawing['track'][number]>({ x: num, y: num, way, up: num, glass: flag, brake: flag })), look: coasterLook, ink: coasterInks, tune, head: maybe(head), thrill: num, shipped: flag, zoo: flag })
const ahead = thing<Ahead>({ key: num, species, name: str, wood: maybe(num), day: num })
const chalk = thing<Chalk>({ station, before: whole(node), after: whole(node), of: maybe(num), paper: maybe(num) })
const coasterWas = { id: num, was: orNull(coaster), priceM: num, decor: maybe(list(piece)) }
const coasterBack = thing<CoasterBack>({ ...coasterWas, before: maybe(whole(thing<Omit<CoasterBack, 'before'>>(coasterWas))) })
/** What was sold today, whole: with a part of it unreadable none of it can be put back. */
const sold = thing<Sold>({
  day: num, priceM: num, at: num, pen: maybe(pen), building: maybe(building), line: maybe(line), coaster: maybe(coaster), broken: flag, decor: maybe(list(piece)), walks: maybe(list(num)),
  ground: whole(thing<SoldSquare>({ cell: num, kind: num, owner: num, path: num, lane: num, then: num, below: maybe(num) })),
})

export const parkShape: Shape<FbPark> = thing<FbPark>({
  stands: notKept, about: notKept, brought: notKept, farLines: notKept,
  mapSeed: num, terrain: namedCells(namesOf<Terrain>({ open: 1, forest: 1, ridge: 1, water: 1 }), N), pens: list(priced(pen, (p) => FB_SPECIES[p.species].priceM + FB_FENCE[p.fence].priceM), 'animal'), buildings: list(priced(building, (b) => FB_BUILDING[b.kind].priceM), 'building'),
  kind: cellsOf(Uint8Array, N), owner: cellsOf(Int16Array, N), pathParent: cellsOf(Int16Array, N), laneParent: cellsOf(Int16Array, N), below: maybe(cellsOf(Int16Array, N)), walks: maybe(whole(num)), byHand: maybe(thing<NonNullable<FbPark['byHand']>>({ walk: whole(num), tunnel: whole(num) })),
  cashM: num, day: num, round: num, deadline: num, bridged: bool, late: bool, grantShare: num, nextId: num, record: list(roundRecord), breakouts: list(breakout), over: bool, project: bool, letter: orNull(num), herd: orNull(herd),
  nearSpot: orNull(num), bought: num, landOn: maybe(list(num)), landNamed: orNull(num), attention: recordOf(digits, attention) as Shape<FbPark['attention']>, grounds: list(ground), best: orNull(bestDay), plots: list(plot), attack: orNull(attack),
  broken: list(num), fallen: list(fallen), sale: maybe(sale), ahead: maybe(list(priced(ahead, (a) => FB_SPECIES[a.species].priceM * RUN_OFFERS.saleShare), 'animal')), gone: maybe(list(str)), lines: maybe(list(priced(line, (l) => l.costM), 'gondola')), lineBack: maybe(lineBack), sold: maybe(list(sold)), coasters: maybe(list(priced(coaster, (c) => c.costM), 'coaster')), coasterBack: maybe(coasterBack), chalk: maybe(chalk), drawings: maybe(list(drawing)),
  sightlines: flag, keepersM: maybe(num), opened: maybe(num), squares: maybe(whole(num)), decor: maybe(list(priced(piece, pieceM), 'piece')), crated: maybe(list(priced(piece, pieceM), 'piece')), shed: maybe(list(namesOf(SCENERY))), asked: maybe(list(namesOf(SCENERY))), nextPiece: maybe(num),
})
