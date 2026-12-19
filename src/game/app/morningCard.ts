/**
 * The card the island opens on the morning after its night (round twenty-four, step 1; the coordinator: "the morning
 * opens on a card that says it is the morning after and who fell"). It stands over the island's screen until its
 * button is pressed; the island's screen then shows each loss on the zone it happened to.
 */
import { SPECIES } from '../../core/data/species.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { Island } from '../../core/island/state.ts'
import { MORNING_CARD } from '../move/moveWords.ts'

/** The card's lines for the island's morning: how the night ended, who fell, the animals lost by kind. */
export function morningLines(island: Island): string[] {
  const m = island.morning
  if (!m) throw new Error('morningLines: the island has had no night')
  const heads = new Map<SpeciesId, number>()
  for (const l of m.lost) heads.set(l.species, (heads.get(l.species) ?? 0) + l.heads)
  const lots = [...heads].map(([s, n]) => `${SPECIES[s].name} ${n}`)
  return [m.ending === 'town' ? MORNING_CARD.town(m.stripOpens) : MORNING_CARD.plane, MORNING_CARD.fallen(m.fallen), MORNING_CARD.lost(lots)]
}

/** Shows the card; resolves when its button is pressed. */
export function morningCard(island: Island): Promise<void> {
  const layer = document.createElement('div')
  layer.className = 'overlay morning-card'
  layer.style.zIndex = '20'
  const panel = document.createElement('section')
  panel.className = 'panel card'
  const title = document.createElement('h1')
  title.textContent = MORNING_CARD.title
  const list = document.createElement('ul')
  list.className = 'lines'
  for (const line of morningLines(island)) {
    const li = document.createElement('li')
    li.textContent = line
    list.append(li)
  }
  const button = document.createElement('button')
  button.className = 'primary'
  button.dataset.act = 'morning'
  button.textContent = MORNING_CARD.go
  panel.append(title, list, button)
  layer.append(panel)
  document.body.append(layer)
  button.focus()
  return new Promise((done) => {
    button.onclick = () => {
      layer.remove()
      done()
    }
  })
}
