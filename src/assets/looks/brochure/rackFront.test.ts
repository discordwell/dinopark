/**
 * The coordinating session's ruling R216 (2026-12-21): from the walk, a lit station shows whether its rack holds rounds.
 * Sprawling's step-mode player went twelve minutes with an empty pistol, tried three stations with empty racks and left
 * 16 rounds on four others (docs/play/night-step-42): past about 21 m every lit station's counter window was the same lit
 * glass, whatever its rack held (the near glass warmed to the far front's lit window, frontage.ts). Now the
 * windows of a station whose rack holds rounds are lit from afar on all four sides, its rounds brass inside the counter's
 * near; an empty rack's are dark at every distance, near and far, and a rack taken is drawn empty (src/core/view/firstPersonView.ts stationLook).
 *
 * R226 (2026-12-22; night-step-51: "The orange sign and its shield stay lit when the hut has nothing ... I felt cheated
 * the first time and tired the third time"): the whole of it, near and far: its eaves, its name, its door's lamp and its pool
 * on the paving are dark as well, and the shields' crosses alone are lit, since it still mends you.
 */
import { Mesh } from 'three'
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { STATION_ROOM } from '../../../core/data/look.ts'
import { getAsset } from '../../registry.ts'
import { SHUT } from './frontage.ts'
import { tile } from './index.ts'

/**
 * The lit room of a station drawn with `rounds` on its rack: near, whether its counter's glass warms, whether any frosted
 * pane is lit (1), whether its name is, and how many of its four sides have lit amber eaves and a lit shield; far, the
 * pools on the paving and its four faces' painting columns.
 */
function litStation(rounds: number) {
  const a = getAsset('station.security', assetSpec('station.security').size, STATION_ROOM.brass + rounds, 'breach')
  a.setPose('staffed', 0)
  const meshes: Mesh[] = []
  a.root.traverseVisible((o) => { if (o instanceof Mesh) meshes.push(o) })
  const room = meshes[0]!
  const near = room.geometry.drawRange.count
  const paint = room.geometry.getAttribute('paint')
  const uv = room.geometry.getAttribute('uv')
  const at = room.geometry.getAttribute('position')
  let warmGlass = false
  let name = false
  const eaves = new Set<number>()
  const shields = new Set<number>()
  let lit = 0
  for (let i = 0; i < near; i++) {
    // A station's own walls carry a quarter over their kind (frontage.ts cutsTheFog).
    const kind = Math.floor(paint.getW(i))
    if (kind === tile.rackGlass) warmGlass = true
    if (kind === tile.cap) name = true
    if (kind === tile.counterSign && paint.getX(i) === 1) (paint.getY(i) > 0.8 ? shields : eaves).add(Math.abs(at.getX(i)) > 3.35 ? Math.sign(at.getX(i)) : 2 * Math.sign(at.getZ(i)))
    // A frosted pane's light behind it (press.ts: tile.security printed left of the sheet).
    if (kind === tile.security && uv.getX(i) < 0) lit++
  }
  let pools = 0
  for (let i = near; i < paint.count; i += 6) if (paint.getW(i) === tile.apron) pools++
  // The far draw: the apron's quad, then the four faces, the front first (frontage.ts stationFronts).
  const columns = [0, 1, 2, 3].map((k) => Math.floor((uv.getX(near + 6 * (pools + k)) * 512 - 224) / 34))
  a.dispose()
  return { warmGlass, name, litPanes: lit === 0 ? 0 : 1, eaves: eaves.size, shields: shields.size, pools, columns }
}

it("draws a station with an empty rack dark near and far on every side but for its shields' crosses, and one with rounds lit", () => {
  expect(litStation(0)).toEqual({ warmGlass: false, name: false, litPanes: 0, eaves: 0, shields: 4, pools: 0, columns: [SHUT, SHUT + 1, SHUT + 1, SHUT + 1] })
  for (const rounds of [1, 3, 4, 16]) expect(litStation(rounds)).toEqual({ warmGlass: true, name: true, litPanes: 1, eaves: 4, shields: 4, pools: 1, columns: [0, 1, 1, 1] })
})
