// The escape that is due is taken first, by the scripted hand and off the page; then the clock stands, as a player has it who looks about.
const r=[];
r.push(await e.state('(()=>{const was=__areas.isle().outs;let i=0;for(;i<4000&&__areas.isle().outs===was;i++){__areas.skip(1);__areas.answer()}for(let k=0;k<60;k++){__areas.skip(1);__areas.answer()}return JSON.stringify([i,was,__areas.isle().outs,!!window.__control])})()'));
await e.run(3); await e.key(' '); await e.run(3); r.push(await words()); await s('00-open');
const zone=JSON.parse(await e.state('JSON.stringify(__areas.isle().areas.map(a=>a.id))'));
for (const id of zone.slice(0,7)) { await e.state(`__areas.enter(${JSON.stringify(id)})`); await e.run(14); r.push(id+' '+await e.state('JSON.stringify([__areas.view(),!!window.__control])')); await s('10-zone-'+id.replace(/\W/g,'_')) }
return r.join('\n')
