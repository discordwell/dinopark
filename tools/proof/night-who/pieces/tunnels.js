// What happens in a tunnel, in one of his own (inHisTunnels.ts).
const out = []
for (const w of ['steam', 'speaker', 'phone', 'knock']) {
  await e.open('seed=1&state=look-states/his-' + w + '.json')
  await page.mouse.move(640, 360); await page.mouse.down(); await e.run(2); await page.mouse.up(); await e.run(20); await e.shot('his-' + w)
  out.push([w, (await e.heard()).filter((h) => /way\.|hum|tap/.test(h)).slice(0, 4)])
}
return JSON.stringify(out)
