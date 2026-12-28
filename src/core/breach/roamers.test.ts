/** Whoever of his has a name and ran loose on a range by day is out there by night under its name, and the night has as many bodies as without (R425). */
import { expect, it } from 'vitest'
import { cutArea } from '../areas/night.ts'
import { looseIn } from '../areas/roamers.ts'
import { areaOf, withArea, type Area, type Isle, type Roamer } from '../areas/state.ts'
import { keptIn } from '../journey/kept.ts'
import { lovedIn } from '../journey/loved.ts'
import { atTheDoor } from '../testing/cut.ts'
import { isleWith } from '../testing/isleWith.ts'
import { whereIs } from './atHome.ts'
import { withOneNight } from './oneNight.ts'
import { placesOn } from './roamers.ts'

it('has a named one of the herd by its range, a named hunter before its pack, and nobody besides', () => {
  // With a pen in it as well: a zone of herds alone has no night yet (home/loan).
  const hunted = (a: Area): boolean => a.site.pens.length > 0 && a.ranges.some((r) => r.prey && r.pack), isle = isleWith((i) => i.areas.some(hunted)), area = isle.areas.find(hunted)!, range = area.ranges.find((r) => r.prey && r.pack)!
  const one = (id: number, species: Roamer['species'], name: string, carer: number, coat: string): Roamer => ({ id, species, name, genes: {}, coat, carer, who: 900 + id })
  const named: Isle = withArea(isle, { ...area, ranges: area.ranges.map((r) => (r === range ? { ...r, named: [one(800, r.prey!.kind, 'Robin', 1, 'violet'), one(801, r.pack!.kind, 'Hazel', 0, 'red')] } : r)) })
  const night = (i: Isle) => { const cut = cutArea(i, area.id)!; return { cut, act: withOneNight(atTheDoor(cut.act), { built: cut.park }) } }
  const plain = night(isle).act, { act } = night(named), him = (name: string) => act.park.roamers!.find((r) => r.name === name)!.pen

  // The same animals in the same places.
  expect(act.breach.actors.map((a) => [a.kind, a.at, a.mode, a.pack])).toEqual(plain.breach.actors.map((a) => [a.kind, a.at, a.mode, a.pack]))
  expect(act.level.animals.filter((a) => a.state !== 'held')).toEqual(plain.level.animals.filter((a) => a.state !== 'held'))
  expect(plain.park.roamers).toBeUndefined()
  // Hers is a pack of that range; his ground is a piece of it, and he comes to whoever waits there.
  const ours = act.level.packs.filter((p) => p.cause.kind === 'fence' && p.cause.pen === him('Hazel')), was = plain.level.packs.filter((p) => p.cause.kind === 'ground' && p.cause.ground === range.id)
  expect(ours.length).toBe(Math.min(1, was.filter((p) => p.species === range.pack!.kind).length))
  const [robin] = lovedIn(named, area.id).filter((l) => l.name === 'Robin'), cells = act.park.grounds!.find((g) => g.id === range.id)!.cells
  expect(robin).toMatchObject({ pen: him('Robin'), coat: 'violet' })
  expect(whereIs(act.level, act.breach, robin!)).toEqual({ is: 'out' })
  expect(act.level.animals.find((a) => a.pen === him('Robin'))!.cells.every((c) => cells.includes(c))).toBe(true)
  // Their keepers know them by night too, and the map and the boards have their names.
  expect(keptIn(named, area.id).filter((k) => ['Robin', 'Hazel'].includes(k.name)).map((k) => k.carer)).toEqual([1, 0])
  const ground = act.level.paper!.pens.find((p) => p.kind === 'ground' && p.id === range.id)!
  expect(ground.name).toBe('Robin and Hazel')
  expect(ground).toMatchObject({ species: range.pack!.kind, coat: 'red' })
  expect(ground.named!.map((n) => n.name)).toEqual(looseIn(areaOf(named, area.id)!).map((l) => l.who.name))
}, 240_000)

it('finds each of them a piece of its own', () => {
  const field = Array.from({ length: 40 }, (_, i) => (i % 10) + 5 + (4 + Math.floor(i / 10)) * 30) as never[], places = placesOn(field, 4 + 5 * 30 as never, 3)
  expect(places).toHaveLength(3)
  expect(new Set(places.flat()).size).toBe(12)
  // One square wide it is a square each; and with more of them than ground they share it.
  expect(placesOn(field.slice(0, 4), null, 2).map((p) => p.length)).toEqual([1, 1])
  expect(placesOn(field.slice(0, 1), null, 2)).toHaveLength(2)
})
