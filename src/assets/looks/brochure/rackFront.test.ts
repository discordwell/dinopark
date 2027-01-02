/**
 * The coordinating session's ruling R216 (2026-12-21): from the walk, a lit station shows whether its rack holds rounds.
 * Sprawling's step-mode player went twelve minutes with an empty pistol, tried three stations with empty racks and left
 * 16 rounds on four others (notes/play/night-step-42): past about 21 m every lit station's counter window was the same lit
 * glass, whatever its rack held (the near glass warmed to the far front's lit window, frontage.ts). Now the
 * windows of a station whose rack holds rounds are lit from afar on all four sides, its rounds brass inside the counter's
 * near; an empty rack's are dark at every distance, near and far, and a rack taken is drawn empty (src/core/view/firstPersonView.ts stationLook).
 *
 * R226 (2026-12-22; night-step-51: "The orange sign and its shield stay lit when the hut has nothing ... I felt cheated
 * the first time and tired the third time"): the whole of it, near and far: its eaves, its name, its door's lamp and its pool
 * on the paving are dark as well.
 *
 * R333 (2026-12-23; three of four fresh players of the one night walked to such a cross, unhurt, for rounds): rounds and a dressing have each a sign of their own on all
 * four sides, near and far, lit while it is there; a hut with neither has nothing lit.
 */
import { Mesh } from 'three'
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { STATION_ROOM } from '../../../core/data/look.ts'
import { getAsset } from '../../registry.ts'
import { AID, SHUT, SIGN_INK } from './frontage.ts'
import { tile } from './index.ts'

/**
 * The lit room of a station drawn with `rounds` on its rack and, or not, a dressing in its box: near, whether its counter's glass warms, whether any frosted
 * pane is lit (1), whether its name is, and how many of its four sides have the sign of each lit; far, the pools on the paving and its four faces' painting columns.
 */
function litStation(rounds: number, aid: boolean) {
  const a = getAsset('station.security', assetSpec('station.security').size, STATION_ROOM.brass + (aid ? STATION_ROOM.aid : 0) + rounds, 'breach')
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
  const signs = { rounds: new Set<number>(), aid: new Set<number>() }
  const inkOf = (hex: string): string => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(2)).join()
  let lit = 0
  for (let i = 0; i < near; i++) {
    // A station's own walls carry a quarter over their kind (frontage.ts cutsTheFog).
    const kind = Math.floor(paint.getW(i))
    if (kind === tile.rackGlass) warmGlass = true
    if (kind === tile.cap) name = true
    if (kind === tile.counterSign && at.getY(i) > 3.2) for (const what of ['rounds', 'aid'] as const) {
      const ink = [paint.getX(i), paint.getY(i), paint.getZ(i)].map((v) => v.toFixed(2)).join()
      if (ink === inkOf(SIGN_INK[what])) signs[what].add(Math.abs(at.getX(i)) > 3.35 ? Math.sign(at.getX(i)) : 2 * Math.sign(at.getZ(i)))
    }
    // A frosted pane's light behind it (press.ts: tile.security printed left of the sheet).
    if (kind === tile.security && uv.getX(i) < 0) lit++
  }
  let pools = 0
  for (let i = near; i < paint.count; i += 6) if (paint.getW(i) === tile.apron) pools++
  // The far draw: the apron's quad, then the four faces, the front first (frontage.ts stationFronts).
  const columns = [0, 1, 2, 3].map((k) => Math.floor((uv.getX(near + 6 * (pools + k)) * 512 - 224) / 34))
  a.dispose()
  return { warmGlass, name, litPanes: lit === 0 ? 0 : 1, signs: [signs.rounds.size, signs.aid.size], pools, columns }
}

it('shows what a hut holds, rounds and a dressing each by a sign of its own on all four sides, near and far, and lights nothing of one that holds neither', () => {
  const dark = { warmGlass: false, name: false, litPanes: 0 }
  const warm = { warmGlass: true, name: true, litPanes: 1 }
  expect(litStation(0, false)).toEqual({ ...dark, signs: [0, 0], pools: 0, columns: [SHUT, SHUT + 1, SHUT + 1, SHUT + 1] })
  expect(litStation(0, true)).toEqual({ ...dark, signs: [0, 4], pools: 1, columns: [AID + SHUT, AID + SHUT + 1, AID + SHUT + 1, AID + SHUT + 1] })
  for (const rounds of [1, 3, 4, 16]) {
    expect(litStation(rounds, false)).toEqual({ ...warm, signs: [4, 0], pools: 1, columns: [0, 1, 1, 1] })
    expect(litStation(rounds, true)).toEqual({ ...warm, signs: [4, 4], pools: 1, columns: [AID, AID + 1, AID + 1, AID + 1] })
  }
})
