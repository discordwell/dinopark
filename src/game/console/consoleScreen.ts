/** Unit `park-screens`. The console (R9): a small live map, the alarms with stun or lethal and a station, teams walking, the day clock. */
import type { AlarmId, SiteCell, ViewId } from '../../contract/ids.ts'
import type { OpsSpeed } from '../../contract/operations.ts'
import type { Rounds } from '../../contract/park.ts'
import type { ConsoleView } from '../../contract/view.ts'
import { FUNDING } from '../../core/data/economy.ts'
import { HURT } from '../../core/data/operations.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { CELL_WORLD_METRES, SITE } from '../../core/data/scale.ts'
import { SPECIES } from '../../core/data/species.ts'
import { alarmId, cellAt, cellX, cellY, memberId, viewId } from '../../core/ids.ts'
import { ADVISOR_CSS, createAdvisor } from '../builder/advisor.ts'
import { createPanel, esc, money, mountOverlay } from '../builder/panels.ts'
import { createTopDownScene, type CellMark, type TopDownScene } from '../builder/topDownScene.ts'
import type { MountConsole } from '../screens.ts'

/** Section 6's toggle, its prices read from the tables (r50, r52). */
const ROUNDS_NOTE: Readonly<Record<Rounds, string>> = {
  stun: `Stun: no kill fee, ${HURT.stunMultiplier}x the chance guests are hurt`,
  lethal: `Lethal: -${FUNDING.killValuationShare * 100}% valuation and ${FUNDING.killAnimalPriceShare * 100}% of the animal's price`,
}

const SPEEDS: readonly OpsSpeed[] = [0, 1, 2]
const SPEED_LABEL: Readonly<Record<OpsSpeed, string>> = { 0: 'Pause', 1: 'Play', 2: 'Fast' }

const at = (cell: SiteCell) => `(${cellX(cell)}, ${cellY(cell)})`
const pct = (share: number) => `${Math.round(share * 100)}%`

/**
 * The spotter the test ride's warning names. ConsoleView.testRide carries the warning but not the
 * member's id; members are named by roster order (r3), so the id is the roster index of the name.
 */
function spotterIn(warning: string) {
  const i = ROSTER.findIndex((name) => warning.includes(name))
  return i < 0 ? null : memberId(i)
}

export const mountConsole: MountConsole = (host) => {
  const rounds = new Map<AlarmId, Rounds>()
  let deck: ViewId | null = null
  let scene: TopDownScene | null = null
  let last: ConsoleView | null = null

  const unmountOverlay = mountOverlay(host.overlay)
  const style = document.createElement('style')
  style.textContent = ADVISOR_CSS
  host.overlay.append(style)
  const advisor = createAdvisor(host.overlay)
  let numbersOpen = false
  const onAction = (action: string, data: DOMStringMap) => {
    const view = last
    if (!view) return
    switch (action) {
      case 'speed':
        host.console({ kind: 'setSpeed', speed: Number(data.speed) as OpsSpeed })
        break
      case 'rounds':
        rounds.set(alarmId(Number(data.alarm)), data.rounds === 'lethal' ? 'lethal' : 'stun')
        break
      case 'dispatch': {
        const alarm = alarmId(Number(data.alarm))
        const n = Number(data.station)
        const station = cellAt(n % SITE.width, Math.floor(n / SITE.width))
        if (station !== null) host.console({ kind: 'dispatch', alarm, station, rounds: rounds.get(alarm) ?? 'stun' })
        break
      }
      case 'rebuild':
        host.setUi({ rebuilding: true })
        break
      case 'fold':
        numbersOpen = !numbersOpen
        break
      case 'startDay':
        host.console({ kind: 'startDay' })
        break
      case 'ringBell':
        host.console({ kind: 'ringBell' })
        break
      case 'deck':
        deck = data.value ? viewId(Number(data.value)) : null
        break
      case 'testRide': {
        const spotter = spotterIn(view.testRide.warning)
        const chosen = deck ?? view.testRide.decks[0] ?? null
        if (spotter !== null && chosen !== null) host.console({ kind: 'testRide', deck: chosen, spotter })
        break
      }
    }
  }
  const top = createPanel(host.overlay, 'dp-top', onAction)
  const left = createPanel(host.overlay, 'dp-left', onAction)
  const right = createPanel(host.overlay, 'dp-right', onAction)
  left.el.classList.add('dp-console')

  const topHtml = (v: ConsoleView) =>
    [
      `<div class="row"><span class="round">${v.dayProgress !== null ? `Day ${v.day} of ${v.lastDay}` : v.day === 0 ? 'Opening week' : `Day ${v.day} of ${v.lastDay} done`}</span>`,
      v.dayProgress === null ? '' : `<div class="dp-bar"><div style="width:${(v.dayProgress * 100).toFixed(1)}%"></div></div>`,
      ...(v.dayProgress === null ? [] : SPEEDS.map((s) => `<button data-action="speed" data-speed="${s}" class="${v.speed === s ? 'on' : ''}">${SPEED_LABEL[s]}</button>`)),
      `<span class="fig">Value <b>${money(v.valuationM)}</b><span class="dim"> / ${money(v.gate.targetM)}</span></span>`,
      '</div>',
    ].join(' ')

  const alarmsHtml = (v: ConsoleView) => {
    const live = v.alarms.filter((a) => a.phase !== 'resolved')
    return live
      .map((a) => {
        const name = SPECIES[a.species].name
        const head = `<div><b class="bad">${esc(name)} out</b> <span class="dim">${a.secondsLoose.toFixed(0)}s</span> ${a.phase === 'responding' ? '<span class="warn">team on the way</span>' : ''}</div>`
        if (a.phase !== 'loose') return head
        const chosen = rounds.get(a.alarm) ?? 'stun'
        const toggle = (['stun', 'lethal'] as const)
          .map((r) => `<button data-action="rounds" data-alarm="${a.alarm}" data-rounds="${r}" class="half ${chosen === r ? 'on' : ''}" title="${esc(ROUNDS_NOTE[r])}">${r === 'stun' ? 'Stun' : 'Lethal'}</button>`)
          .join('')
        const options = a.options
          .map(
            (o, i) =>
              `<button data-action="dispatch" data-alarm="${a.alarm}" data-station="${o.station}" class="${i === 0 ? 'go' : ''}" title="Station ${at(o.station)}, ${o.pathCells} cells">Send team ${i + 1}: ${o.seconds.toFixed(0)}s, ${pct(o.hurtChance[chosen])} hurt</button>`,
          )
          .join('')
        return head + `<div class="pair">${toggle}</div>` + (options || '<div class="bad">No station can reach it.</div>')
      })
      .join('<hr>')
  }

  const leftHtml = (v: ConsoleView) => {
    const parts = [alarmsHtml(v)]
    if (v.canStartDay) parts.push(`<button data-action="startDay" class="go">Start day ${v.day + 1}</button>`)
    if (v.canRingBell) parts.push('<button data-action="ringBell" class="go">Ring the IPO bell</button>')
    if (v.canRebuild) parts.push('<button data-action="rebuild">Rebuild</button>')
    if (!v.testRide.taken && v.testRide.decks.length > 0 && v.canStartDay) {
      parts.push(`<select data-action="deck" aria-label="Deck">${v.testRide.decks.map((d, i) => `<option value="${d}" ${deck === d ? 'selected' : ''}>Deck ${i + 1}</option>`).join('')}</select>`)
      parts.push('<button data-action="testRide" title="Dangerous. Investors will love it.">Book the test ride</button>')
    }
    return parts.join('')
  }

  const rightHtml = (v: ConsoleView) => {
    const head = `<div class="dp-head"><b>Numbers</b><button class="fold" data-action="fold" aria-label="${numbersOpen ? 'Close' : 'Open'} the numbers">${numbersOpen ? '&#9656;' : '&#9666;'}</button></div>`
    if (!numbersOpen) return head
    return [
      head,
      '<div class="dp-body">',
      `<div class="dp-big">${money(v.valuationM)} <span class="dim" style="font-size:13px;font-weight:400">of ${money(v.gate.targetM)}</span></div>`,
      v.gate.gaps.length ? '<h3>Would add most</h3>' : '',
      v.gate.gaps.map((g) => `<div class="dp-cause"><span>${esc(g.sentence || g.lever)}</span><b>+${money(g.worthM)}</b></div>`).join(''),
      '<h3>Underwriters\' drill</h3>',
      `<div>${v.drill.cells} cells from the bunker to the headline's pen: ${Math.round(v.drill.lossPercent) > 0 ? `-${v.drill.lossPercent.toFixed(0)}%` : 'nothing off'} at the IPO</div>`,
      v.drill.boltHole ? '<div class="warn">The bunker is a bolt hole.</div>' : '',
      v.log.length ? '<h3>Log</h3>' + v.log.map((l) => `<div>${esc(l)}</div>`).join('') : '',
      '</div>',
    ].join('')
  }

  const marksOf = (v: ConsoleView): CellMark[] =>
    v.alarms
      .filter((a) => a.phase !== 'resolved')
      .flatMap((a) => {
        const cell = cellAt(Math.floor(a.x), Math.floor(a.y))
        return cell === null ? [] : [{ cell, colour: 0xff3b3b, opacity: 0.7 }]
      })

  return {
    draw(view, frameSeconds) {
      last = view
      scene ??= createTopDownScene(host, { width: view.site.width, height: view.site.height, cellWorldMetres: CELL_WORLD_METRES })
      const labels = view.alarms.flatMap((a) =>
        a.phase === 'resolved' ? [] : [{ x: a.x * CELL_WORLD_METRES, z: a.y * CELL_WORLD_METRES, text: `${SPECIES[a.species].name} loose`, kind: 'alarm' }],
      )
      scene.frame(frameSeconds, { entities: view.entities, pens: view.pens, marks: marksOf(view), labels, guests: view.guests })
      top.set(topHtml(view))
      const leftBody = leftHtml(view)
      left.set(leftBody)
      left.el.hidden = leftBody === ''
      right.set(rightHtml(view))
      right.el.classList.toggle('folded', !numbersOpen)
      advisor.instruct(view.advice)
      advisor.frame(frameSeconds)
    },
    dispose() {
      scene?.dispose()
      for (const p of [top, left, right]) p.dispose()
      advisor.dispose()
      style.remove()
      unmountOverlay()
    },
  }
}
