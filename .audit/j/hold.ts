// What a leg holds in typed arrays, by who made them. node --expose-gc .audit/j/hold.ts SEED DAYS AREA MINUTES
const alive = new Map<string, number>(), reg = new FinalizationRegistry<[string, number]>(([k, n]) => alive.set(k, (alive.get(k) ?? 0) - n))
for (const name of ['Float32Array', 'Float64Array', 'Int32Array', 'Uint8Array', 'Int16Array', 'Uint16Array', 'Uint32Array', 'Int8Array'] as const) {
  const Was = globalThis[name] as unknown as new (...a: unknown[]) => { byteLength: number }
  const Now = new Proxy(Was, { construct(t, args, nt) {
    const a = Reflect.construct(t, args, nt === Now ? t : nt) as { byteLength: number }
    if (a.byteLength > 20000) { const k = `${name} ${(new Error().stack ?? '').split('\n').slice(2, 5).map((l) => l.replace(/.*at /, '').replace(/file:.*\/src\//, '')).join(' < ')}`; alive.set(k, (alive.get(k) ?? 0) + a.byteLength); reg.register(a, [k, a.byteLength]) }
    return a
  } })
  ;(globalThis as Record<string, unknown>)[name] = Now
}
const { playIsle } = await import('../../src/core/areas/play.ts')
const { landingZoo } = await import('../../src/core/areas/zoo.ts')
const { startJourney } = await import('../../src/core/journey/areas.ts')
const { layLeg, stepInto } = await import('../../src/core/journey/legs.ts')
const { FRESH_DRIVER, nextDriverStep } = await import('../../src/core/scripted/driverBot.ts')
const { advanceBreach } = await import('../../src/core/acts/breach.ts')
const [seed, days, area, minutes] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4] as 'hatchery', Number(process.argv[5] ?? 5)]
const { isle } = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' })
const j = startJourney(isle)
const first = layLeg(isle, j)
const last = { ...first, breach: { ...first.breach, armed: true, rounds: 6, opening: null, phase: 'crossing' as const, mapNight: { ...first.breach.mapNight!, armedAt: first.breach.tick } } }
let act = stepInto(last, layLeg(isle, { ...j, seen: ['landing', area], done: ['landing'], leg: { kind: 'area', area } }))
let mind = FRESH_DRIVER
const say = async (t: string): Promise<void> => { globalThis.gc!(); await new Promise((r) => setTimeout(r, 50)); globalThis.gc!(); await new Promise((r) => setTimeout(r, 50)); console.log(t, `buffers ${(process.memoryUsage().arrayBuffers / 1e6).toFixed(0)} MB`); for (const [k, n] of [...alive].sort((a, b) => b[1] - a[1]).slice(0, 6)) console.log(`   ${(n / 1e6).toFixed(0)} MB ${k}`) }
await say('laid')
for (let i = 1; i <= minutes * 1800; i++) {
  const s = nextDriverStep(act, 0.7, mind); mind = s.mind
  const n = advanceBreach(act, s.input); if (!n.ok || n.state.act !== 'breach') break
  act = n.state
  if (i % 1800 === 0) await say(`${i / 1800} min at ${act.breach.player.at.x.toFixed(0)},${act.breach.player.at.z.toFixed(0)}`)
}
