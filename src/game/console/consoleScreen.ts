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

  const topHtml = (v: ConsoleView) =>
    [
      `<b>Day ${v.day} of ${v.lastDay}</b>`,
      v.dayProgress === null ? '<span class="dim">Between days</span>' : `<div class="dp-bar"><div style="width:${(v.dayProgress * 100).toFixed(1)}%"></div></div>`,
      ...SPEEDS.map((s) => `<button data-action="speed" data-speed="${s}" class="${v.speed === s ? 'on' : ''}" ${v.dayProgress === null ? 'disabled' : ''}>${SPEED_LABEL[s]}</button>`),
      `<span>Valuation <b>${money(v.valuationM)}</b></span>`,
      `<span class="${v.gate.reached ? 'ok' : 'bad'}">IPO gate ${money(v.gate.targetM)}</span>`,
    ].join(' ')

  const alarmsHtml = (v: ConsoleView) => {
    const live = v.alarms.filter((a) => a.phase !== 'resolved')
    if (live.length === 0) return '<h3>Alarms</h3><div class="dim">All quiet.</div>'
    return (
      '<h3>Alarms</h3>' +
      live
        .map((a) => {
          const name = SPECIES[a.species].name
          const head = `<div><b class="bad">${esc(name)} loose</b> <span class="dim">${a.secondsLoose.toFixed(0)}s</span> ${a.phase === 'responding' ? '<span class="warn">team on the way</span>' : ''}</div>`
          if (a.phase !== 'loose') return head
          const chosen = rounds.get(a.alarm) ?? 'stun'
          const toggle = (['stun', 'lethal'] as const)
            .map((r) => `<button data-action="rounds" data-alarm="${a.alarm}" data-rounds="${r}" class="${chosen === r ? 'on' : ''}">${esc(ROUNDS_NOTE[r])}</button>`)
            .join('')
          const options = a.options
            .map(
              (o, i) =>
                `<button data-action="dispatch" data-alarm="${a.alarm}" data-station="${o.station}" class="${i === 0 ? 'on' : ''}">Dispatch from ${at(o.station)}: ${o.pathCells} cells, ${o.seconds.toFixed(0)}s, guests hurt ${pct(o.hurtChance[chosen])}</button>`,
            )
            .join('')
          return head + toggle + (options || '<div class="bad">No station can reach this pen.</div>')
        })
        .join('<hr>')
    )
  }

  const leftHtml = (v: ConsoleView) => {
    const parts = [alarmsHtml(v)]
    if (v.canRebuild || v.canStartDay || v.canRingBell) {
      parts.push('<h3>Between days</h3>')
      if (v.canRebuild) parts.push('<button data-action="rebuild">Rebuild (full price)</button>')
      if (v.canStartDay) parts.push(`<button data-action="startDay">Start day ${v.day + 1}</button>`)
      if (v.canRingBell) parts.push('<button data-action="ringBell">Ring the IPO bell</button>')
      if (!v.testRide.taken && v.testRide.decks.length > 0 && v.canStartDay) {
        parts.push('<h3>Test ride</h3>')
        parts.push(`<select data-action="deck">${v.testRide.decks.map((d) => `<option value="${d}" ${deck === d ? 'selected' : ''}>Deck ${d}</option>`).join('')}</select>`)
        parts.push(`<div class="warn">${esc(v.testRide.warning)}</div>`)
        parts.push('<button data-action="testRide">Take the test ride tomorrow</button>')
      }
    }
    return parts.join('')
  }

  const rightHtml = (v: ConsoleView) =>
    [
      '<h3>IPO</h3>',
      `<div>Target ${money(v.gate.targetM)}, valuation ${money(v.valuationM)}</div>`,
      v.gate.gaps.map((g) => `<div>${esc(g.sentence || g.lever)} <span class="dim">${money(g.worthM)}</span></div>`).join(''),
      '<h3>Underwriters\' drill</h3>',
      `<div>${v.drill.cells} cells from the bunker to the headline's pen: ${Math.round(v.drill.lossPercent) > 0 ? `-${v.drill.lossPercent.toFixed(0)}%` : 'nothing off'} at the IPO</div>`,
      v.drill.boltHole ? '<div class="warn">The bunker is a bolt hole.</div>' : '',
      v.testRide.taken ? '<div class="dim">Test ride taken.</div>' : '',
      '<h3>Log</h3>',
      v.log.length ? v.log.map((l) => `<div>${esc(l)}</div>`).join('') : '<div class="dim">No breaches yet.</div>',
    ].join('')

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
      scene.frame(frameSeconds, { entities: view.entities, pens: view.pens, marks: marksOf(view), labels })
      top.set(topHtml(view))
      left.set(leftHtml(view))
      right.set(rightHtml(view))
    },
    dispose() {
      scene?.dispose()
      for (const p of [top, left, right]) p.dispose()
      unmountOverlay()
    },
  }
}
