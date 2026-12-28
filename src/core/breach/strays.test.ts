/** Whoever got away by day and is out still when the night comes is met in it (R331): the one whose pen is on this ground, and those from another area. */
import { expect, it } from 'vitest'
import { cutArea } from '../areas/night.ts'
import { gotAway } from '../areas/lost.ts'
import { leftEmpty } from '../areas/empty.ts'
import { playIsle } from '../areas/play.ts'
import { areaOf, firstOf, withArea, type Isle, type Lost } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { TICK_HZ } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import { distance } from '../geom/vec2.ts'
import { atTheDoor } from '../testing/cut.ts'
import { stepNight } from '../testing/oneNight.ts'
import { breachView } from '../view/firstPersonView.ts'
import { levelNav } from '../../level/geometry.ts'
import { clearLine } from './way.ts'
import { withOneNight } from './oneNight.ts'

it('is out in the night by the way the night has for the park’s own', () => {
  const isle = playIsle(5, landingZoo(5), 'sensible', 14).isle, landing = areaOf(isle, 'landing')!
  // One of the landing's that does not hunt in a pack, out of its own pen; a triceratops and a raptor from the stables.
  const own = landing.site.pens.find((p) => ['large', 'gentle'].includes(SPECIES[p.species].breach.role.kind))!
  const gone = gotAway(withArea(isle, leftEmpty(landing, own, isle.day)), landing, [own])
  const stripes = { marking: ['stripes', 'stripes'] } as const
  const from = (key: number, species: 'triceratops' | 'velociraptor', name: string, coat: string): Lost => ({ key, animal: { species, name, coat, genes: stripes }, from: { area: firstOf(isle, 'stables')!.id, pen: 40 + key }, day: isle.day - 3, due: 0, seen: null, sent: null, tries: 1 })
  const lost: Isle = { ...gone, lost: [...gone.lost!, from(7, 'triceratops', 'Moss', 'violet'), from(8, 'velociraptor', 'Thistle', 'red')] }
  const cut = cutArea(lost, 'landing')!, plain = cutArea(isle, 'landing')!

  // Handed over by name and with its record.
  expect(cut.act.park.strays).toMatchObject([{ here: true, pen: own.id, name: own.name }, { here: false, name: 'Moss', days: 3, tries: 1, coat: 'violet' }, { here: false, name: 'Thistle' }])
  expect(plain.act.park.strays).toBeUndefined()
  expect(cut.act.level.animals.find((a) => a.pen === own.id)).toMatchObject({ species: own.species })
  expect(cut.act.level.animals.find((a) => a.pen === own.id)!.state).not.toBe('held')

  let act = withOneNight(atTheDoor(cut.act), { built: cut.park })
  const of = (name: string) => act.park.strays!.find((s) => s.name === name)!.pen
  const moss = act.breach.actors.find((a) => a.pen === of('Moss'))!, nav = levelNav(act.level)
  expect(moss).toMatchObject({ kind: 'triceratops', mode: 'wander' })
  expect(clearLine(nav, moss.at, { x: moss.at.x + 2, z: moss.at.z })).toBe(true)
  // He leads a pack, and wears what he was painted and born with; so does Moss.
  const led = act.level.packs.find((p) => p.cause.kind === 'fence' && p.cause.pen === of('Thistle'))
  expect(led?.species).toBe('velociraptor')
  const view = breachView(act, []), first = act.breach.actors.find((a) => a.pack === led!.id)!
  expect(view.coats).toMatchObject({ [`actor:${moss.id}`]: 'violet', [`actor:${first.id}`]: 'red' })

  // Moss goes about, and keeps to open ground.
  const start = moss.at
  let far = 0
  for (let i = 0; i < 20 * TICK_HZ; i++) { act = stepNight(act).act; far = Math.max(far, distance(start, act.breach.actors.find((a) => a.id === moss.id)!.at)) }
  expect(far).toBeGreaterThan(5)
}, 240_000)
