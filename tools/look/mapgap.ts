// Usage: node tools/look/mapgap.ts <state> [metres...]
// Round seven's "the dot sits on the blot 42 m out": in the held map's grown circle, the face pixels
// between your red dot and the first relay's blue blot when you stand 40, 20 and 5 m (or the given
// distances) short of the relay on the straight line from the map's spot (the level's door) to it, in
// each of four directions round it as well. Reads a saved breach state (.audit/look-states); draws
// nothing: the paper's own projection (parkPicture's iso camera, the face's crop) and the circle's
// layout are the ones src/game/fp/mapFace.ts draws with. "apart" is centre to centre, "gap" edge to
// edge (negative: the dot lies on the blot), both in face pixels (MAP_FACE.pixels).
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Vector3 } from 'three'
import type { GameState } from '../../src/contract/game.ts'
import { MAP_FACE } from '../../src/core/data/look.ts'
import { SITE } from '../../src/core/data/scale.ts'
import { cellX, cellY } from '../../src/core/ids.ts'
import { breachView, manRoute } from '../../src/core/view/firstPersonView.ts'
import { dotToBlot, fitted, onFace, type Picture } from '../../src/game/fp/mapFace.ts'
import { isoPictureCamera } from '../../src/gfx/rigs/iso.ts'
import { root } from '../drive.ts'

const [file, ...given] = process.argv.slice(2)
if (!file) throw new Error('usage: node tools/look/mapgap.ts <state> [metres...]')
const game = JSON.parse(await readFile(join(root, '.audit', 'look-states', file), 'utf8')) as GameState
if (game.act !== 'breach') throw new Error(`${file} is not a breach state`)
const view = breachView({ ...game, breach: { ...game.breach, map: game.breach.map ?? { raisedSeconds: 0, circle: null, notes: [] } } }, [])
const map = view.hud?.map
if (!map) throw new Error('no map in the view')
const metres = game.level.cellWorldMetres
const [width, height] = MAP_FACE.picture
const camera = isoPictureCamera({ min: { x: 0, z: 0 }, max: { x: SITE.width * metres, z: SITE.height * metres } }, width / height, undefined, MAP_FACE.northUp)
const pic: Picture = {
  canvas: { width, height } as HTMLCanvasElement,
  toPicture: (x, z) => {
    const p = new Vector3(x, 0, z).project(camera)
    return { u: (p.x + 1) / 2, v: (1 - p.y) / 2 }
  },
}
const at = onFace(pic, fitted(pic, map, metres, (MAP_FACE.pixels[0] - 2 * MAP_FACE.margin) / (MAP_FACE.pixels[1] - 2 * MAP_FACE.margin)), metres)
const relay = manRoute(game.level).find((s) => s.kind === 'relay')
if (!relay) throw new Error('the route has no relay')
// The blot stands at the relay's box (R95 a), as the map draws it.
const box = game.level.relays.find((x) => x.cell === relay.cell)!.box
const r = { x: box.x / metres, y: box.z / metres }
const door = { x: cellX(game.level.door) + 0.5, y: cellY(game.level.door) + 0.5 }
const span = Math.hypot(door.x - r.x, door.y - r.y)
const dirs: [string, number, number][] = [['from the door', (door.x - r.x) / span, (door.y - r.y) / span], ['north', 0, -1], ['east', 1, 0], ['south', 0, 1], ['west', -1, 0]]
console.log(`${file}: first relay's box at ${box.x.toFixed(0)},${box.z.toFixed(0)}, ${(span * metres).toFixed(0)} m from the door; circle shows ${MAP_FACE.circleCells} cells (${(MAP_FACE.circleCells * metres).toFixed(0)} m) round you`)
for (const d of given.length ? given.map(Number) : [40, 20, 5]) {
  const row = dirs.map(([name, dx, dy]) => {
    const g = dotToBlot(at, { x: r.x + (dx * d) / metres, y: r.y + (dy * d) / metres }, r, metres)
    return `${name} apart ${g.apart.toFixed(0)} gap ${g.gap.toFixed(0)}${g.inCircle ? '' : ' (rim)'}`
  })
  console.log(`${String(d).padStart(3)} m: ${row.join(' | ')}`)
}
const me = game.breach.player.at
console.log(`you stand ${Math.hypot(me.x - box.x, me.z - box.z).toFixed(0)} m from it: apart ${dotToBlot(at, { x: me.x / metres, y: me.z / metres }, r, metres).apart.toFixed(0)} gap ${dotToBlot(at, { x: me.x / metres, y: me.z / metres }, r, metres).gap.toFixed(0)}`)
// Round seven's blot, for the record: the whole map's note size (MAP_FACE.noteCells of a cell, at least noteMin) times relayMark, whatever the zoom.
const [ox, oy] = at(0, 0)
const [ux, uy] = at(1, 0)
const old = MAP_FACE.relayMark * Math.max(MAP_FACE.noteMin, Math.hypot(ux - ox, uy - oy) * MAP_FACE.noteCells)
console.log(`round seven's blot radius ${old.toFixed(0)} px; now ${dotToBlot(at, r, r, metres).apart.toFixed(0) === '0' ? (MAP_FACE.circleShare * MAP_FACE.pixels[1] / MAP_FACE.circleCells * MAP_FACE.circleBlotMetres / metres).toFixed(0) : '?'} px`)
