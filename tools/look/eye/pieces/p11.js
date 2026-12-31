// A little on: land bought by its sign, the gallimimus on it, a gondola's first station, the coaster's tile.
const r=[]; const f=await e.find('=.fb-sale'); r.push(JSON.stringify(f));
r.push(await sign('sign:land')); await e.run(6); await shot('tray-land-2'); r.push((await e.buttons()).split('\n').filter(l=>Number(l.split(',')[1])<680).join(' ; ').slice(0,500)); await e.key('Escape'); await e.run(3);
const q=await e.find('=.fb-sale'); if (q) { await e.click(q.x,q.y); await e.run(12); await shot('sale-pressed'); r.push(await words()); r.push(await hand()) }
r.push(await seek('animals','Gallimimus','gallimimus',/earns/i,300,70)); await alarm(r);
await sign('sign:rides'); await e.run(8); await shot('tray-rides-3'); r.push(await words()); r.push(await e.press('Gondola')); await e.run(6); for (const [x,y,n] of [[520,330,1],[760,420,2],[930,330,3]]) { await e.move(x,y); await e.run(6); await shot('gondola-'+n); r.push(await hand()); await e.click(x,y); await e.run(8) } await shot('gondola-laid'); r.push(await words());
return r.join('\n')
