/**
 * The coordinating session's ruling R216 (2026-12-21): from the walk, a lit station shows whether its rack holds rounds.
 * Sprawling's step-mode player went twelve minutes with an empty pistol, tried three stations with empty racks and left
 * 16 rounds on four others (docs/play/night-step-42): past about 21 m every lit station's counter window was the same lit
 * glass, whatever its rack held (the near glass warmed to the far front's lit window, frontage.ts). Now the
 * windows of a station whose rack holds rounds are lit from afar on all four sides, its rounds brass inside the counter's
 * near; an empty rack's are dark at every distance, near and far, and a rack taken is drawn empty (src/core/view/firstPersonView.ts stationLook).
 */
import { Mesh } from 'three'
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { STATION_ROOM } from '../../../core/data/look.ts'
import { getAsset } from '../../registry.ts'
import { SHUT } from './frontage.ts'
import { tile } from './index.ts'

/** The lit room of a station drawn with `rounds` on its rack: whether its counter's glass warms and whether any frosted pane is lit (1) near, and its four far faces' painting columns. */
function litStation(rounds: number): { readonly warmGlass: boolean; readonly litPanes: number; readonly columns: readonly number[] } {
  const a = getAsset('station.security', assetSpec('station.security').size, STATION_ROOM.brass + rounds, 'breach')
  a.setPose('staffed', 0)
  const meshes: Mesh[] = []
  a.root.traverseVisible((o) => { if (o instanceof Mesh) meshes.push(o) })
  const room = meshes[0]!
  const near = room.geometry.drawRange.count
  const paint = room.geometry.getAttribute('paint')
  const uv = room.geometry.getAttribute('uv')
  let warmGlass = false
  let lit = 0
  for (let i = 0; i < near; i++) {
    if (paint.getW(i) === tile.rackGlass) warmGlass = true
    // A frosted pane's light behind it (press.ts: tile.security printed left of the sheet).
    if (paint.getW(i) === tile.security && uv.getX(i) < 0) lit++
  }
  // The far draw: the apron's quad, then the four faces, the front first (frontage.ts stationFronts).
  const columns = [0, 1, 2, 3].map((k) => Math.floor((uv.getX(near + 6 + 6 * k) * 512 - 224) / 34))
  a.dispose()
  return { warmGlass, litPanes: lit === 0 ? 0 : 1, columns }
}

it('draws a station with an empty rack dark-windowed near and far on every side, and one with rounds lit', () => {
  expect(litStation(0)).toEqual({ warmGlass: false, litPanes: 0, columns: [SHUT, SHUT + 1, SHUT + 1, SHUT + 1] })
  for (const rounds of [1, 3, 4, 16]) expect(litStation(rounds)).toEqual({ warmGlass: true, litPanes: 1, columns: [0, 1, 1, 1] })
})
