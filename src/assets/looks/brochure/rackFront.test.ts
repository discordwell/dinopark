/**
 * The coordinating session's ruling R216 (2026-12-21): from the walk, a lit station shows whether its rack holds rounds.
 * Sprawling's step-mode player went twelve minutes with an empty pistol, tried three stations with empty racks and left
 * 16 rounds on four others (docs/play/night-step-42): past about 21 m every lit station's counter window was the same lit
 * glass, whatever its rack held (the near glass warmed to the far front's lit window, frontage.ts). Now the counter
 * window of a rack that holds rounds is lit from afar, its rounds brass inside it near; an empty rack's is dark glass at
 * every distance, near and far, and a rack taken is drawn empty (src/core/view/firstPersonView.ts stationLook).
 */
import { Mesh } from 'three'
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { STATION_ROOM } from '../../../core/data/look.ts'
import { getAsset } from '../../registry.ts'
import { SHUT } from './frontage.ts'
import { tile } from './index.ts'

/** The lit room of a station drawn with `rounds` on its rack: its near glass's kinds, and the far front's painting column. */
function litStation(rounds: number): { readonly warmGlass: boolean; readonly frontColumn: number } {
  const a = getAsset('station.security', assetSpec('station.security').size, STATION_ROOM.brass + rounds, 'breach')
  a.setPose('staffed', 0)
  const meshes: Mesh[] = []
  a.root.traverseVisible((o) => { if (o instanceof Mesh) meshes.push(o) })
  const room = meshes[0]!
  const near = room.geometry.drawRange.count
  const paint = room.geometry.getAttribute('paint')
  const uv = room.geometry.getAttribute('uv')
  let warmGlass = false
  for (let i = 0; i < near; i++) if (paint.getW(i) === tile.rackGlass) warmGlass = true
  // The far draw: the apron's quad, then the four faces, the front first (frontage.ts stationFronts).
  const front = near + 6
  const column = Math.floor((uv.getX(front) * 512 - 224) / 34)
  a.dispose()
  return { warmGlass, frontColumn: column }
}

it('draws an empty rack as dark glass near and far, and a rack with rounds as the lit window', () => {
  expect(litStation(0)).toEqual({ warmGlass: false, frontColumn: SHUT })
  for (const rounds of [1, 3, 4, 16]) expect(litStation(rounds)).toEqual({ warmGlass: true, frontColumn: 0 })
})
