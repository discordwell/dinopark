/**
 * The island's placeholders (until art/island lands): one function a piece, each drawn in ISLAND_PLACEHOLDER's flat
 * colours, so the art job's swap is one function each: the land, the town, the airstrip, the plane, the resort and the
 * council's seal. The kit's own pieces (the pens, the control room, the crates, the threat meter, the letters' wax)
 * are drawn by islandScene.ts and islandScreen.ts from the brochure look as the zoo draws them.
 */
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, type Object3D } from 'three'
import { ISLAND_LOOK, ISLAND_PLACEHOLDER as P } from '../../core/data/islandLook.ts'
import type { IslandTerrain } from '../../core/data/island.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { wax } from '../../assets/looks/brochure/ui/letters.ts'
import { gold } from '../../assets/looks/brochure/ui/print.ts'

/** One material a colour, shared by every piece drawn in it (the town's houses are many). */
const made = new Map<string, MeshBasicMaterial | MeshLambertMaterial>()
const flat = (colour: string) => (made.get(`flat:${colour}`) ?? made.set(`flat:${colour}`, new MeshBasicMaterial({ color: colour })).get(`flat:${colour}`)!) as MeshBasicMaterial
const lit = (colour: string) => (made.get(`lit:${colour}`) ?? made.set(`lit:${colour}`, new MeshLambertMaterial({ color: colour })).get(`lit:${colour}`)!) as MeshLambertMaterial

/** A flat rectangle of ground `w` by `d` metres, its middle at the origin, `y` above the ground. */
function ground(w: number, d: number, colour: string, y = 0): Mesh {
  const m = new Mesh(new PlaneGeometry(w, d), flat(colour))
  m.rotation.x = -Math.PI / 2
  m.position.y = y
  return m
}

/** PLACEHOLDER (art/island: the lands): a zone's land, `w` by `d` metres, middle at the origin. */
export function landPiece(terrain: IslandTerrain, w: number, d: number): Object3D {
  return ground(w, d, P.land[terrain])
}

/** PLACEHOLDER (art/island: the town): its ground and rows of bright roofs, `w` by `d` metres, middle at the origin. */
export function townPiece(w: number, d: number): Object3D {
  const g = new Group()
  g.add(ground(w, d, P.townGround))
  const { rows, cols, side, gap } = ISLAND_LOOK.town
  const s = side * M
  const step = (side + gap) * M
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const house = new Group()
      const walls = new Mesh(new BoxGeometry(s, s * 0.55, s), lit(P.walls))
      walls.position.y = s * 0.275
      const roof = new Mesh(new ConeGeometry(s * 0.78, s * 0.5, 4), lit(P.roofs[(r * cols + c) % P.roofs.length]!))
      roof.position.y = s * 0.55 + s * 0.25
      roof.rotation.y = Math.PI / 4
      house.add(walls, roof)
      house.position.set((c - (cols - 1) / 2) * step, 0, (r - (rows - 1) / 2) * step)
      g.add(house)
    }
  }
  return g
}

/** PLACEHOLDER (art/island: the landing): the airstrip, `long` by `deep` metres along x, middle at the origin, its line painted. */
export function stripPiece(long: number, deep: number): Object3D {
  const g = new Group()
  g.add(ground(long, deep, P.strip, 0.3))
  const dash = deep * 0.08
  for (let x = -long / 2 + deep * 0.4; x < long / 2 - deep * 0.4; x += deep * 0.7) {
    const d = ground(deep * 0.38, dash, P.stripLine, 0.5)
    d.position.x = x + deep * 0.19
    g.add(d)
  }
  return g
}

/** PLACEHOLDER (art/island: the landing): the plane on the strip, its nose east, about 40 m across the wings. */
export function planePiece(): Object3D {
  const g = new Group()
  const body = new Mesh(new CylinderGeometry(2.6, 2.2, 34, 10), lit(P.plane))
  body.rotation.z = Math.PI / 2
  body.position.y = 4
  const wings = new Mesh(new BoxGeometry(8, 0.8, 40), lit(P.plane))
  wings.position.set(1, 3.6, 0)
  const tail = new Mesh(new BoxGeometry(4, 7, 0.8), lit(P.planeTrim))
  tail.position.set(-15, 7.5, 0)
  const stab = new Mesh(new BoxGeometry(3.5, 0.6, 13), lit(P.planeTrim))
  stab.position.set(-15, 4.5, 0)
  const stripe = new Mesh(new BoxGeometry(30, 1, 5.3), lit(P.planeTrim))
  stripe.position.set(0, 4.4, 0)
  g.add(body, wings, tail, stab, stripe)
  return g
}

/** PLACEHOLDER (art/island: the resort): a low hotel, about two cells across, its base at the origin. */
export function resortPiece(): Object3D {
  const g = new Group()
  const w = 2 * M * 0.8
  const walls = new Mesh(new BoxGeometry(w, 12, w * 0.6), lit(P.resortWalls))
  walls.position.y = 6
  const roof = new Mesh(new BoxGeometry(w * 1.08, 2.4, w * 0.66), lit(P.resortRoof))
  roof.position.y = 13.2
  const tower = new Mesh(new BoxGeometry(w * 0.3, 20, w * 0.3), lit(P.resortWalls))
  tower.position.set(w * 0.28, 10, 0)
  const top = new Mesh(new BoxGeometry(w * 0.34, 2.4, w * 0.34), lit(P.resortRoof))
  top.position.set(w * 0.28, 21.2, 0)
  g.add(walls, roof, tower, top)
  return g
}

/** PLACEHOLDER (art/island: the council's letter): the island council's wax, the zoo's die with a plain star. */
export const councilSeal = (): string => wax('#2f8f6b', `<path d="M40 19l6 14 15 1-12 9 4 15-13-8-13 8 4-15-12-9 15-1z" fill="${gold}"/>`)
