/** 438, 405 (playtest far-9: the letters of far signs "flicker and garble", "mirrored at a distance"): from afar no stroke of a name is thinner than a line of the picture, from whichever side one comes. */
import type { Mesh } from 'three'
import { zoneWith } from '../../core/testing/zonesLaid.ts'
import { breachScenery } from '../../core/view/firstPersonView.ts'
import { groundAt } from '../../core/ground/world.ts'
import { Vector3 } from 'three'
import { expect, it } from 'vitest'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { clearOnSky, fromAfar, lettered, skyNames, type OnSky } from './skyNames.ts'

const PIXEL = (2 * Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360)) / NIGHT_PRINT.rows
/** How many of the picture's dots a dot of the name is wide, seen from `to` (the way from it to the eye). */
const wide = (away: number, dot: number, facing: number, to: number): number => { const { scale, turn } = fromAfar(away, dot, facing, to); return (dot * scale * Math.abs(Math.cos(to - turn))) / away / PIXEL }

it.each(['THE ROAD', 'HATCHERY', 'CLIFFS', 'STABLES'])('%s: from where its strokes would be finer than the picture on, each keeps a dot of its own', (name) => {
  const { dot } = lettered(name)
  for (let away = 70; away <= 400; away += 15) for (let k = 0; k < 24; k++) expect(wide(away, dot, 0.4, (k * Math.PI) / 12), `${away} m, ${k * 15} degrees`).toBeGreaterThan(0.98)
})
it('near by it is as large as it is and looks where it looks', () => {
  const { dot } = lettered('THE ROAD'), near = fromAfar(25, dot, 0.4, 1.2)
  expect(near).toEqual({ scale: 1, turn: 0.4, behind: false })
})
// 470, 477 (far-9 and far-10, 2026-12-27): "TOWN GATE over the letters CALDERA: one muddle from the seat"; "the letters stand one behind the other: HATC STABLES".
it('no name stands behind another: the nearer has that piece of the sky, a hut\'s number none that a name wants', () => {
  const name = (to: number, away: number, more: Partial<OnSky> = {}): OnSky => ({ to, half: 0.12, low: 0.05, high: 0.09, away, ...more })
  expect(clearOnSky([name(0, 300), name(0.1, 180), name(1, 350)])).toEqual([false, true, true])
  // Round the back of him too, where the angle turns over.
  expect(clearOnSky([name(Math.PI - 0.05, 100), name(-Math.PI + 0.05, 200)])).toEqual([true, false])
  // Clear over it, both stand; and one that is hidden hides nobody.
  expect(clearOnSky([name(0, 100), name(0, 200, { low: 0.12, high: 0.16 })])).toEqual([true, true])
  expect(clearOnSky([name(0, 100), name(0.2, 200), name(0.4, 300)])).toEqual([true, false, true])
  expect(clearOnSky([name(0, 60, { after: true, half: 0.01 }), name(0.05, 300)])).toEqual([false, true])
})
// 559 (far-11, 2026-12-27, from the jeep's seat at a fork): "sometimes the same word twice at two places: looks like a fault".
it('says a word once: the nearer sign has it, and the far gate again as he is past that sign', () => {
  const name = (to: number, away: number, says?: string): OnSky => ({ to, away, half: 0.1, low: 0.05, high: 0.09, ...(says === undefined ? {} : { says }) })
  expect(clearOnSky([name(0, 40, 'STABLES'), name(0.8, 300, 'STABLES'), name(1.4, 280, 'HATCHERY')])).toEqual([true, false, true])
  // From behind the arm's sign has a dark back and says nothing.
  expect(clearOnSky([name(0, 40), name(0.8, 300, 'STABLES')])).toEqual([true, true])
})
it('it grows and turns without a jump as he walks up to it', () => {
  const { dot } = lettered('THE ROAD')
  let was = fromAfar(200, dot, 0, 1)
  for (let away = 199.5; away > 5; away -= 0.5) { const now = fromAfar(away, dot, 0, 1); expect(Math.abs(now.turn - was.turn)).toBeLessThan(0.06); expect(Math.abs(now.scale / away - was.scale / (away + 0.5)) * away).toBeLessThan(0.12); was = now }
})
it('from behind he sees its second face, and it does not swing round as he comes by its line', () => {
  const { dot } = lettered('THE ROAD'), before = fromAfar(200, dot, 0, Math.PI / 2 - 0.01), after = fromAfar(200, dot, 0, Math.PI / 2 + 0.01)
  expect([before.behind, after.behind]).toEqual([false, true])
  // The one face to him, then the other: the same plane.
  expect(Math.abs(Math.sin(before.turn - after.turn))).toBeLessThan(0.05)
  expect(Math.cos(Math.PI / 2 + 0.01 - after.turn)).toBeLessThan(-0.99)
})

// Playtest day-6, 2026-12-27 (591): "the arch reads STABLES from both sides": twenty seconds not knowing whether it stood within or without, and then 45 seconds along the road the wrong way.
it('a gate read from behind says where it leads from there, and not backwards', () => {
  const names = skyNames([{ text: 'Stables', behind: 'The road', at: { x: 0, y: 0, z: 0 }, facing: 0, fails: false }, { text: 'Range', at: { x: 60, y: 0, z: 0 }, facing: 0, fails: false }]), [gate, other] = names.object.children as Mesh[]
  const letters = (m: Mesh): number => m.geometry.getAttribute('position').count, count = (says: string): number => lettered(says).position.length / 3
  names.frame(new Vector3(0, 1.6, 20), 0, false)
  expect([letters(gate!), letters(other!), Math.sign(gate!.scale.x)]).toEqual([count('Stables'), count('Range'), 1])
  names.frame(new Vector3(0, 1.6, -20), 0.1, false)
  expect([letters(gate!), letters(other!), Math.sign(gate!.scale.x)]).toEqual([count('The road'), count('Range'), -1])
  names.dispose()
})

// 2027-01-02: "THE LANDING" over the gate to one who stood in the landing, and THE ROAD ten steps aside; told apart by the endless line through the gate.
it('from all the ground of a landing its gate says where it leads, also from what of it lies past the gate’s line', () => {
  const { act } = zoneWith(6, (a) => { const g = a.level.way?.town.gate, { min, max } = a.level.geometry.bounds; return a.level.called !== undefined && g !== undefined && Math.max(...[min, max, { x: min.x, z: max.z }, { x: max.x, z: min.z }].map((p) => Math.sin(g.yaw) * (p.x - g.at.x) + Math.cos(g.yaw) * (p.z - g.at.z))) > 40 ? true : null }), { level } = act, { gateNames } = breachScenery(level, act.park), { min, max } = level.geometry.bounds
  const names = skyNames(gateNames!), gate = names.object.children[0] as Mesh, count = (says: string): number => lettered(says).position.length / 3, g = level.way!.town.gate
  const yaw = { x: Math.sin(g.yaw), z: Math.cos(g.yaw) }
  let past = 0, t = 0
  for (let x = min.x + 10; x < max.x; x += 30) for (let z = min.z + 10; z < max.z; z += 30) {
    const beyond = yaw.x * (x - g.at.x) + yaw.z * (z - g.at.z), aside = Math.abs(yaw.z * (x - g.at.x) - yaw.x * (z - g.at.z))
    // Right behind it he has gone through.
    if (beyond > 0 && aside < 12) continue
    if (beyond > 0) past++
    names.frame(new Vector3(x, groundAt(level, { x, z }) + 1.6, z), (t += 0.1), false)
    expect(gate.geometry.getAttribute('position').count, `from ${x}, ${z}`).toBe(count('The road'))
  }
  expect(past).toBeGreaterThan(5)
  names.dispose()
}, 120_000)

// 2027-01-02: he crouched for four seconds: "failing current".
it('no lit name goes out behind a dead one, however near that stands', () => {
  const at = { to: 0, half: 0.1, low: 0.05, high: 0.09 }
  expect(clearOnSky([{ ...at, away: 250, says: 'Resort' }, { ...at, away: 40, says: 'Caldera', dark: true }])).toEqual([true, false])
  const names = skyNames([{ text: 'Resort', at: { x: 0, y: 0, z: 0 }, facing: 0, fails: false }, { text: 'Caldera', at: { x: 0, y: 0, z: 200 }, facing: 0, fails: false, dark: true }])
  for (let k = 0; k < 6; k++) names.frame(new Vector3(0, 1.6, 245), k * 0.2, false)
  expect((names.object.children[0] as Mesh).visible).toBe(true)
  names.dispose()
})
