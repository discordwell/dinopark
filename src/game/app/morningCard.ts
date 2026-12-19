/**
 * The card the island opens on the morning after its night (round twenty-four, step 1; the coordinator: "the morning
 * opens on a card that says it is the morning after and who fell"). It stands over the island's screen until its
 * button is pressed; the island's screen then shows each loss on the zone it happened to.
 */
import { SPECIES } from '../../core/data/species.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { Island } from '../../core/island/state.ts'
import { MORNING_CARD, NIGHT_CARD } from '../move/moveWords.ts'

/**
 * The card's lines for the island's morning: what ended the day before (R185: said now, not at the cut), how the night
 * ended, who fell, the animals lost by kind.
 */
export function morningLines(island: Island): string[] {
  const m = island.morning
  if (!m || !island.cut) throw new Error('morningLines: the island has had no night')
  const heads = new Map<SpeciesId, number>()
  for (const l of m.lost) heads.set(l.species, (heads.get(l.species) ?? 0) + l.heads)
  const lots = [...heads].map(([s, n]) => `${SPECIES[s].name} ${n}`)
  return [MORNING_CARD.ended(island.cut.by), m.ending === 'town' ? MORNING_CARD.town(m.stripOpens) : MORNING_CARD.plane, MORNING_CARD.fallen(m.fallen), MORNING_CARD.lost(lots)]
}

/** Shows the morning's card; resolves when its button is pressed. */
export const morningCard = (island: Island): Promise<void> => islandCard('morning', MORNING_CARD.title, morningLines(island), MORNING_CARD.go)

/** The lines of the card at the island's cut, shown only with ISLAND_CUT.card (R185): what ended the day, and that the night comes now. */
export function nightLines(island: Island): string[] {
  if (!island.cut) throw new Error('nightLines: the island is not cut')
  return [island.cut.by === 'part' ? NIGHT_CARD.part : NIGHT_CARD.bell, NIGHT_CARD.falls]
}

/** Shows the card at the island's cut over the island's last frame; resolves in its button's click (its gesture). */
export const nightCard = (island: Island, inClick: () => void): Promise<void> => islandCard('night', NIGHT_CARD.title, nightLines(island), NIGHT_CARD.go, inClick)

function islandCard(act: string, heading: string, lines: readonly string[], go: string, inClick?: () => void): Promise<void> {
  const layer = document.createElement('div')
  layer.className = `overlay ${act}-card`
  layer.style.zIndex = '20'
  const panel = document.createElement('section')
  panel.className = 'panel card'
  const title = document.createElement('h1')
  title.textContent = heading
  const list = document.createElement('ul')
  list.className = 'lines'
  for (const line of lines) {
    const li = document.createElement('li')
    li.textContent = line
    list.append(li)
  }
  const button = document.createElement('button')
  button.className = 'primary'
  button.dataset.act = act
  button.textContent = go
  panel.append(title, list, button)
  layer.append(panel)
  document.body.append(layer)
  button.focus()
  return new Promise((done) => {
    button.onclick = () => {
      inClick?.()
      layer.remove()
      done()
    }
  })
}
