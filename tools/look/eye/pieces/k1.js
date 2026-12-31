// How many people are on foot in each zone, and how many of them walk, over a month of the quiet island.
const r=[]; const count=async()=>e.state('JSON.stringify(__areas.isle().areas.map(a=>{const p=__areas.parties(a.id);return [a.id.split("@")[0],p.length,p.reduce((n,x)=>n+(x.size??1),0),[...new Set(p.map(x=>x.doing))].join("/")]}))');
r.push((await e.text()).split('\n').slice(0,6).join(' | ')); for (let i=0;i<5;i++) { r.push(await count()); await e.state('__areas.skip(200)') } return r.join('\n')
