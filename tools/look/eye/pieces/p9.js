// Minutes five to eight: faster, more land, a big one, a gondola, the evening, until the first one gets out.
const r=[]; r.push(await words());
r.push(await sign('news')); await e.run(16); await shot('news-3'); r.push(await words()); await e.key('Escape'); await e.key('Escape'); await e.run(3); await alarm(r);
r.push(await seek('animals','Diplodocus','diplodocus')); r.push(await seek('houses','Keeper yard','yard-2',/feeds|\$/i)); await alarm(r);
await go(450); await alarm(r); r.push(now()+' '+await words());
r.push(await sign('sign:rides')); await e.run(8); await shot('tray-rides-2'); r.push(await words()); await e.key('Escape'); await e.run(3);
r.push(await sign('sign:evenings')); await e.run(8); await shot('tray-evenings'); r.push(await words()); await e.key('Escape'); await e.run(3);
await sign('clock:2'); P.speed=3; await go(450); await alarm(r); await go(450); await alarm(r); await sign('clock:1'); P.speed=1; r.push(now()+' '+await words()); r.push(JSON.stringify(await run()));
return r.join('\n')
