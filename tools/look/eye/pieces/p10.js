// To the end of the ten minutes: a coaster looked at, the garden, whatever comes.
const r=[]; r.push(now()+' '+await words());
r.push(await sign('book:inbox')); await e.run(12); await shot('inbox-3'); r.push(await words()); await e.key('Escape'); await e.run(3);
r.push(await sign('sign:rides')); await e.run(8); r.push(await e.press('Gondola')); await e.run(6); await shot('gondola-in-hand'); r.push(await hand()+' | '+await words()); await e.key('Escape'); await e.key('Escape'); await e.run(3);
r.push(await seek('animals','Gallimimus','gallimimus')); await alarm(r);
let n=0; while (now()<18000 && n++<40) { await go(Math.min(450,18000-now()+1)); await alarm(r) }
r.push(now()+' '+await words()); r.push(JSON.stringify(await run())); return r.join('\n')
