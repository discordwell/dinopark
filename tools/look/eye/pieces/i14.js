// A coaster that stands and runs, from near: a scripted builder's zoo with one.
const r=[]; await e.open('day=run&seed=5&played=careful&days=9&coasters=good&escape=none'); await e.run(6); r.push(await words());
const c=JSON.parse(await e.state('JSON.stringify((__run.run().park.coasters??[]).map(c=>({name:c.name,corner:c.station?.corner})))')); r.push(JSON.stringify(c)); await e.shot('64-coaster-zoo');
if (c[0]) { const q=await at(c[0].corner); r.push(JSON.stringify(q)); if (q) { await page.mouse.move(q.x,q.y); for (let i=0;i<3;i++) { await page.mouse.wheel(0,-120); await e.run(6) } } await e.run(30); await e.shot('65-coaster-near'); await e.run(30); await e.shot('66-coaster-near') } return r.join('\n')
