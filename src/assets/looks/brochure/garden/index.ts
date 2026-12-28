/**
 * The player's own scenery drawn (R299): each piece as an asset of the kit, its look, colour and joins in its variant, and
 * `gardenPiece`, which stands a piece of the park (src/core/frontback/pieces.ts) as an entity any screen can lay.
 */
import { Group, Mesh } from 'three'
import type { AssetName } from '../../../../contract/asset-names.ts'
import type { SpeciesId } from '../../../../contract/park.ts'
import type { EntityView } from '../../../../contract/view.ts'
import { coatParts } from '../../../../core/data/coatMix.ts'
import { lookOf } from '../../../../core/data/genes.ts'
import { SCENERY, SCENERY_KINDS, type SceneryKind } from '../../../../core/data/scenery.ts'
import type { FbPiece, Moment, Turn } from '../../../../core/frontback/park.ts'
import { JOIN, joinsOf, middleOf, type StatueOf } from '../../../../core/frontback/pieces.ts'
import { coatInk, type Coat } from '../coats.ts'
import { define } from '../definition.ts'
import { Cut, ink, instance, tile, type Press } from '../ink.ts'
import { lettering } from '../lettering.ts'
import type { LitDef } from '../lights.ts'
import { readName, wreathName } from '../signs.ts'
import { cast } from './bake.ts'
import { cut, standOf } from './moment.ts'
import { cutLines } from '../../../../core/view/momentWords.ts'
import { PIECE_WEARS } from '../../../../core/data/corners.ts'
import { corner, dressAt, type Dress } from '../corner/index.ts'
import { FOLK_THINGS } from '../../../../core/data/folk.ts'
import { folkHand } from '../folk/index.ts'
import folkPart from '../folk/part.ts'
import { garden } from './hand.ts'
import { coats, sandpit, seesaw, seesawPlank, swing, swingSeat } from './play.ts'
import { GARDEN_INKS, lampLight, type Joins } from './seam.ts'
import { stone } from './stone.ts'
import { heap, hedgeTorn, wallTorn } from './torn.ts'

export { PLAY_SHAPE } from './play.ts'
export { GARDEN_INKS } from './seam.ts'
/** The light of one of the player's lamps on the ground at dusk, where its glass is coloured. */
export const lampInk = (p: Pick<FbPiece, 'ink'>): { readonly ink?: string } => { const ink = lampLight(GARDEN_INKS[p.ink % 6]!); return ink ? { ink } : {} }

const joinsIn = (mask: number): Joins => ({ north: (mask & JOIN.north) > 0, east: (mask & JOIN.east) > 0, south: (mask & JOIN.south) > 0, west: (mask & JOIN.west) > 0 })
/** A variant is look * 96 + ink * 16 + joins. */
export const pieceVariant = (look: number, colour: number, joins = 0): number => look * 96 + colour * 16 + joins
const read = (v: number): { look: number; col: string; joins: Joins } => ({ look: Math.floor(v / 96), col: GARDEN_INKS[Math.floor(v / 16) % 6]!, joins: joinsIn(v % 16) })

/** A piece of his that wears its corner (R350), and its own variant under that. */
const wears = (v: number): { own: number; worn: Dress | null } => ({ own: v % PIECE_WEARS, worn: dressAt(Math.floor(v / PIECE_WEARS)) })

const drawn = (name: AssetName, draw: (m: Cut, look: number, col: string, joins: Joins) => void): LitDef =>
  define(name, (press, variant) => {
    const m = new Cut(press), { look, col, joins } = read(variant)
    draw(m, look, col, joins)
    return instance(m.finish())
  })

/** One in a single colour: its own, or its corner's. */
const inItsCorner = (name: AssetName, draw: (m: Cut, col: string) => void): LitDef =>
  define(name, (press, variant) => { const { own, worn } = wears(variant), m = new Cut(press); draw(m, worn?.cloth[0] ?? read(own).col); return instance(m.finish()) })

/** The animals a beast can be cut like, by its look. */
export const TOPIARY: readonly SpeciesId[] = ['stegosaurus', 'triceratops', 'gallimimus', 'tyrannosaurus']
const KINDS: readonly SpeciesId[] = ['gallimimus', 'stegosaurus', 'triceratops', 'diplodocus', 'dilophosaurus', 'velociraptor', 'tyrannosaurus']
const COATS = Object.keys(coatInk) as Coat[]
const dyeOf = (c: string | null): number => 1 + COATS.indexOf(c as Coat)

/** The statues of a moment (R349), each by a number of its own below nought: the line under them is more than a variant can say. */
const carved: { readonly look: number; readonly of: StatueOf & { readonly moment: Moment } }[] = [], carvedAs = new Map<string, number>()
function carvedVariant(look: number, of: StatueOf & { readonly moment: Moment }): number {
  const { moment: m } = of, key = [look, of.species, of.coat, of.name, m.what, m.when, m.ride, m.does].join('|')
  let n = carvedAs.get(key)
  if (n === undefined) { n = -1 - carved.push({ look, of }) + 1; carvedAs.set(key, n) }
  return n
}

/** A statue's variant: its plinth, whose it is, its coat, body and back, and its name. What it was born with comes with the entity (`traits`). */
export const statueVariant = (look: number, of: StatueOf): number => {
  if (of.moment) return carvedVariant(look, { ...of, moment: of.moment })
  const { body, back } = coatParts(of.coat)
  return (wreathName(of.name) * 49 + dyeOf(body) * 7 + dyeOf(back)) * 21 + KINDS.indexOf(of.species) * 3 + look
}
export const readStatue = (v: number): { look: number; species: SpeciesId; coat: string | null; name: string; moment?: Moment } => {
  const own = v < 0 ? carved[-v - 1] : undefined
  if (own) return { look: own.look, species: own.of.species, coat: own.of.coat ?? null, name: readName(wreathName(own.of.name)), moment: own.of.moment }
  const tin = (n: number): Coat | '' => (n ? COATS[n - 1]! : ''), body = tin(Math.floor(v / 147) % 7), back = tin(Math.floor(v / 21) % 7)
  return { look: v % 3, species: KINDS[Math.floor(v / 3) % 7]!, coat: body === back ? body || null : `${body}+${back}`, name: readName(Math.floor(v / 1029)) }
}

const hex = (c: string): [number, number, number] => { const n = parseInt(c.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] }

/** A cast statue's light and shade, dark to light. */
const GOLDS = ['#a8660f', '#d99a1c', '#ffbf2e', '#ffe08a'].map(hex), STONES = ['#8f8a7c', '#b5ae9b', '#d3ccb8', '#ece6d3'].map(hex)

/** Every piece's asset. `animals`: the kit's own, for the statues and the beasts cut from hedges. */
export function gardenAssets(animals: ReadonlyMap<string, LitDef>): readonly LitDef[] {
  const both = (press: Press, m: Cut, body: Mesh): Group => { const g = new Group(); g.add(m.finish(), body); return g }
  return [
    drawn('garden.hedge', (m, _look, col, joins) => garden.hedge(m, joins, col)),
    drawn('garden.wall', (m, look, col, joins) => garden.wall(m, joins, look, col)),
    drawn('garden.hedgeTorn', (m, _look, _col, joins) => hedgeTorn(m, joins)),
    drawn('garden.wallTorn', (m, _look, col, joins) => wallTorn(m, joins, col)),
    drawn('garden.heap', (m, look, col) => heap(m, look, col)),
    drawn('garden.roof', (m, _look, _col, joins) => garden.roof(m, joins)),
    drawn('garden.flowers', (m, _look, col, joins) => garden.flowers(m, joins, col)),
    drawn('garden.trees', (m, look) => garden.trees(m, look)),
    inItsCorner('garden.bench', garden.bench),
    inItsCorner('garden.swing', swing), inItsCorner('garden.swingSeat', swingSeat), inItsCorner('garden.seesaw', seesaw), inItsCorner('garden.seesawPlank', seesawPlank), inItsCorner('garden.sandpit', sandpit),
    drawn('garden.coats', (m) => coats(m)),
    folkPart, ...FOLK_THINGS.map((thing) => drawn(`garden.${thing}`, (m, _look, col) => folkHand.stands(m, thing, col))),
    define('garden.stall', (press, variant) => {
      const { own, worn } = wears(variant), { look, col } = read(own), m = new Cut(press)
      garden.stall(m, look, col, worn && ((g) => corner.roof(m, worn, g)))
      return instance(m.finish())
    }),
    drawn('garden.fountain', (m, look, col) => garden.fountain(m, look, col)),
    drawn('garden.arch', (m, look, col) => garden.arch(m, look, col)),
    drawn('garden.rack', (m, _look, col) => garden.rack(m, col)),
    drawn('garden.pool', (m, look) => garden.pool(m, look)),
    drawn('garden.shade', (m, look) => garden.shade(m, look)),
    drawn('garden.post', (m, look) => garden.post(m, look)),
    define('garden.lamp', (press, variant) => {
      const { own, worn } = wears(variant), m = new Cut(press), { col } = read(own), root = new Group()
      if (worn) corner.lamp(m, worn)
      else garden.lamp(m, col)
      const glass = new Cut(press)
      glass.surface = tile.lit
      if (worn) corner.lampGlass(glass, worn)
      else garden.lampGlass(glass, col)
      const shines = glass.finish(false)
      root.add(m.finish(), shines)
      // `dead`: one that has gone out by a road of the night (R432).
      return instance(root, { dead: 1 }, (clip) => { shines.visible = clip !== 'dead' })
    }),
    define('garden.topiary', (press, variant) => {
      const m = new Cut(press), greens = garden.leaves.map(hex)
      garden.tub(m)
      const { geometry } = cast(press, animals, TOPIARY[Math.floor(variant / 96) % TOPIARY.length]!, null, 7.4, 5.4, 0.7, ([r, g, b], tri) => {
        // Leaves: the hide's own light and shade in four greens, a leaf here and there a step lighter or darker.
        const l = 0.29 * r + 0.59 * g + 0.12 * b, k = Math.min(3, Math.max(0, Math.floor(l * 3.4) + [0, 1, 0, -1, 0, 0, 1][(tri * 7919) % 7]!))
        return greens[k]!
      })
      return instance(both(press, m, new Mesh(geometry, press.stock)))
    }),
    define('garden.stone', (press, variant) => { const m = new Cut(press); stone(m, (named[variant] ?? []).map(cut)); return instance(m.finish()) }),
    define('garden.statue', (press, variant) => {
      const m = new Cut(press), s = readStatue(variant)
      garden.plinth(m, s.look)
      const lines = s.moment ? cutLines(s.moment) : null
      for (let q = 0; q < 4; q++) m.at([0, 0, 0], (q * Math.PI) / 2, () => {
        lettering(m, s.name, 0, lines ? 2.07 : 1.75, 3.27, Math.min(4.9, s.name.length * (lines ? 0.52 : 0.84)), lines ? 0.46 : 0.86, ink)
        lines?.forEach((line, i) => { const text = cut(line); lettering(m, text, 0, 1.65 - i * 0.33, 3.27, Math.min(4.95, text.length * 0.25), 0.27, ink) })
      })
      // Stone and gold are the whole of it, the painted one wears its own coat (zoo-1, zoo-2, zoo-3: gold had been gold at its block alone).
      const metal = s.look === 1 ? GOLDS : s.look === 0 ? STONES : null
      const stand = s.moment ? standOf(s.moment, s.species) : null
      if (stand) stand.beside?.(m, metal ? (k) => `#${metal[k]!.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}` : null)
      const { geometry } = cast(press, animals, s.species, s.coat, stand?.long ?? 11.5, stand?.tall ?? 8.4, stand?.up ?? 3.2, metal ? ([r, g, b]) => metal[Math.min(3, Math.floor((0.3 * r + 0.59 * g + 0.11 * b) * 4.2))]! : undefined, stand?.hold)
      return instance(both(press, m, new Mesh(geometry, press.stock)))
    }),
  ]
}

/** The stones for the men (R390), each by its place here: their names are more than a variant can say. */
const named: (readonly string[])[] = []
export function stoneVariant(names: readonly string[]): number {
  const at = named.findIndex((n) => n.join() === names.join())
  return at < 0 ? named.push(names) - 1 : at
}

export const gardenAsset = (kind: SceneryKind): AssetName => `garden.${kind}`
/** The kinds drawn many at a time: every piece but the statues and the stones, each of which is somebody. */
export const GARDEN_INSTANCED: readonly AssetName[] = SCENERY_KINDS.filter((k) => k !== 'statue' && k !== 'stone').map(gardenAsset)

export const FACING: Readonly<Record<Turn, number>> = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }
/** Metres up a roof over a building stands more than one over a lane: a yard is drawn as large as its ground. */
const OVER_A_YARD = 9

/** A piece where it stands, laid or in hand. `at` gives the kinds beside it, for its joins; `yard`: it roofs a building. */
export function gardenPiece(key: string, p: Pick<FbPiece, 'kind' | 'spot' | 'turn' | 'look' | 'ink' | 'names'>, at: (spot: number) => SceneryKind | undefined, of: StatueOf | null, yard = false, tint: EntityView['tint'] = 'none', wears = 0): EntityView {
  const { x, z } = middleOf(p), spec = SCENERY[p.kind], joins = spec.run ? joinsOf(p, at) : 0
  const variant = p.names ? stoneVariant(p.names) : p.kind === 'statue' && of ? statueVariant(p.look, of) : pieceVariant(p.look, p.ink, joins) + PIECE_WEARS * wears
  return {
    key: `${key}:${p.kind}:${p.spot}:${p.turn}:${variant}:${yard ? 'y' : ''}`, asset: gardenAsset(p.kind), at: { x, y: yard ? OVER_A_YARD : 0, z }, facing: spec.run ? 0 : FACING[p.turn], variant,
    clip: null, clipTime: 0, scale: 1, length: null, tint, ...(p.kind === 'statue' && of?.genes ? { traits: lookOf(of.species, of.genes) } : {}),
  }
}
