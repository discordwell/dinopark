import { writeFileSync } from 'node:fs'
import { oneNight } from './src/core/testing/oneNight.ts'
const l = oneNight('compact').level as any
const out = { land: l.land, cols: l.geometry.colliders, houses: l.houses, rooms: l.rooms, stations: l.stations, way: l.way, prowl: l.prowl }
writeFileSync(process.argv[2]!, JSON.stringify(out, null, 1))
