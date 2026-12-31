// The escape that is due is taken first, by the scripted hand and off the page; then the clock stands, as a player has it who looks about.
const r=[];
r.push(await e.state('(()=>{const g=__areas;let i=0,n=0;for(;i<2500&&n<1;i++){g.skip(1);if(g.run().escape!=null){g.answer();n++}}for(let k=0;k<20;k++)g.skip(1);return JSON.stringify([i,n,g.run().escape!=null,!!window.__control])})()'));
await e.run(3); await e.key(' '); await e.run(3); r.push(await words()); await s('00-open');
const zone=JSON.parse(await e.state('JSON.stringify(__areas.isle().areas.map(a=>a.id))'));
for (const id of zone.slice(0,7)) { await e.state(`__areas.enter(${JSON.stringify(id)})`); await e.run(14); r.push(id+' '+await e.state('JSON.stringify([__areas.view(),!!window.__control])')); await s('10-zone-'+id.replace(/\W/g,'_')) }
return r.join('\n')
