/** The garden's list as it stands on the page, and larger: one HTML file to be drawn. */
import { writeFileSync } from 'node:fs'
import { GARDEN_ICON } from '../src/game/running/gardenIcons.ts'

const row = (px: number): string => `<div style="display:flex;gap:10px;margin:10px">${Object.entries(GARDEN_ICON).map(([k, s]) => `<div style="width:${Math.max(px, 40)}px;text-align:center;font:11px system-ui">${s.replace('<svg', `<svg style="width:${px}px;height:${px}px"`)}<br>${k}</div>`).join('')}</div>`
writeFileSync(process.argv[2]!, `<!doctype html><body style="background:#fff5d5">${row(28)}${row(64)}`)
