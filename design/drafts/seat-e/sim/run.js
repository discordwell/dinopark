'use strict';
const {hash,ids,sum,mean,proposal,assess,play}=require('./model');
const fs=require('node:fs'),path=require('node:path');
const count=Number(process.argv[2]||6400), names=['Random','Valuation','Twist-aware'], shapes=['ribbon','fork','circuit'];
const records=names.map(()=>[]), options=[], examples={};
let fortified=0,fortListed=0,fortWon=0,fortSelected=0;
const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—';
for(let site=1;site<=count;site++){
  const choices=[];
  for(let j=0;j<48;j++){
    const p=proposal(site,j),a=assess(p);
    if(a.legal)choices.push({p,a,j});
  }
  if(!choices.length)throw Error('No certified proposal on site '+site);
  // Price a deliberately defensive refit of every floor plan, including a parked bunker.
  for (const base of choices.slice()){
    const p={...base.p,flags:[0,0,0],bunker:base.p.door,
      st:[...new Set([...base.p.st,base.p.door])].sort((u,v)=>u-v),
      pens:base.p.pens.map(x=>({...x,steel:1}))};
    const a=assess(p);
    if(a.legal)choices.push({p,a,j:48+base.j});
  }
  const byValue=(u,v)=>Number(v.a.ipo)-Number(u.a.ipo)||v.a.value-u.a.value||u.j-v.j;
  const candidates=choices.filter(x=>x.a.ipo);
  for(const x of candidates)x.wins=sum(ids(12).map(k=>+play(x.p,x.a,hash(site,12,k)).alive));
  const informed=candidates.slice().sort((u,v)=>v.wins-u.wins||byValue(u,v))[0];
  const greedy=choices.slice().sort(byValue)[0];
  const fort=candidates.filter(x=>x.j>=48).sort((u,v)=>v.wins-u.wins||byValue(u,v))[0];
  if(choices.some(x=>x.j>=48))fortified++;
  if(fort){fortListed++;fortWon+=+play(fort.p,fort.a,hash(site,160)).alive;}
  if(informed?.j>=48)fortSelected++;
  const selected=[choices[0],greedy,informed||greedy];
  const exam=hash(site,160);
  for(let i=0;i<3;i++){
    const {p,a,j}=selected[i], t=a.ipo?play(p,a,exam):null;
    records[i].push({listed:a.ipo,value:a.value,shape:a.shape,n:p.xy.length,t:t&&{alive:t.alive,seconds:t.seconds,visited:t.visited}});
    const key=['careful','thrill','aware'][i];
    const accept=i===0?a.risk<=1&&a.shape==='ribbon':i===1?a.risk>=2&&a.shape==='fork'&&p.bunker!==t?.l.rally&&a.ps.some(x=>x.near===2):a.shape==='circuit'&&p.xy.length>=8&&a.risk<=1&&a.contain;
    if(!examples[key]&&t&&t.alive&&accept&&t.seconds/60>=30&&t.seconds/60<=40){
      const {g,...stats}=a;
      examples[key]={site,j,exam,p,a:stats,t:play(p,a,exam,true)};
    }
  }
  if(informed){
    const pool=shapes.map(shape=>candidates.filter(x=>x.a.shape===shape).sort((u,v)=>v.wins-u.wins||byValue(u,v))[0]);
    if(pool.every(Boolean)){
      options.push(pool.map(x=>({value:x.a.value,wins:sum(ids(16).map(k=>+play(x.p,x.a,hash(site,711,k)).alive))})));
    }
  }
}
let out='# Listing and escape trials\n\n';
out+='| Builder | Reaches IPO | Mean valuation (k) | Escapes / IPO | Escapes / starts | Ribbon / fork / circuit (all submitted parks) |\n|---|---:|---:|---:|---:|---|\n';
for(let i=0;i<3;i++){
  const row=records[i], listed=row.filter(x=>x.listed), survivors=listed.filter(x=>x.t.alive);
  out+='| '+[names[i],pct(listed.length,count)+' ('+listed.length+'/'+count+')',mean(row.map(x=>x.value)).toFixed(1),pct(survivors.length,listed.length)+' ('+survivors.length+'/'+listed.length+')',pct(survivors.length,count),shapes.map(s=>pct(row.filter(x=>x.shape===s).length,count)).join(' / ')].join(' | ')+' |\n';
}
out+='\nAll cells above are **M** (measured). Mean valuation covers every submission, including failed bids. Valuation is the final indicative bid in thousands of park dollars. A breach is played only on listing. Escape means reaching the strongpoint alive on the first attempt.\n\n';
out+='## Did one shape solve the breach?\n\n';
out+='| Shape of informed finalist | Sites strictly best on fresh escapes | Sites strictly best on valuation | Sites both at least as valuable and at least as survivable as both rivals |\n|---|---:|---:|---:|\n';
for(let i=0;i<3;i++){
  const hits=fn=>options.filter(set=>set.every((v,j)=>j===i||fn(set[i],v))).length;
  out+='| '+[shapes[i],hits((a,b)=>a.wins>b.wins),hits((a,b)=>a.value>b.value),hits((a,b)=>a.value>=b.value&&a.wins>=b.wins)].join(' | ')+' |\n';
}
out+='\nSites with a listing finalist in every shape family numbered **'+options.length+' M**. Strict wins exclude ties. Last column allows ties in both quantities. A dominant family must meet that last condition on every matched site. ';
const dominant=shapes.filter((s,i)=>options.length&&options.every(set=>set.every(v=>set[i].wins>=v.wins&&set[i].value>=v.value)));
out+=dominant.length?'Dominant family found: '+dominant.join(', ')+'.':'**No dominant build found.** Each family concedes either escape probability or price on some of the same sites. This is a finite search over footprints and fittings, with sampling noise in survival.';
out+='\n\nThe deliberate bolt-hole refit puts the bunker and a stocked station on the final door, upgrades every fence and declines every voluntary risk. Of '+count+' sites, '+fortified+' had a solvent refit, '+fortListed+' had one that listed, and '+fortWon+' of those selected refits escaped on examination (all M). The informed search chose a refit on '+fortSelected+' sites (M). Interior faults still draw this player away from the door.\n';
out+='\n\n## Reproduction and interpretation\n\n';
out+='Run `node design/drafts/seat-e/sim/run.js` from the checkout root. It prints this report. Add `6400 --write` to regenerate this file and the example traces alongside it. No packages or browser required. **J** means a chosen design or test setting, **D** arithmetic from those settings, **M** a model observation. Counts in tables are M.\n\n';
out+='- '+count+' **J** independent survey seeds, shared across policies. Each site draws 48 **J** connected proposals with random fittings, auto-completes station cover, then filters by the capital limit. Random submits the first legal proposal. Both optimizers also price a bolt-hole refit per solvent layout and drop insolvent refits. Valuation chooses the largest final bid among listing proposals, or the largest bid available if none list. Twist-aware searches the same pool for the most escapes over 12 **J** common rehearsal seeds per listing candidate, breaking ties by bid then proposal order. The policies use shortest dispatch and decline refunded holds. At dispatch loads of 9 or 10 (J) a refunded capture costs 12 against 10 for lethal clearance (D), and the policies score listing, price and escape. A human can accept that loss to keep the restoration warrant in play. Both optimizers see the site and the two console forecasts. The examination seed is held out until submission. A submission is one complete works test per site. Humans can revise failed bids.\n';
out+='- Every policy uses the same first-person controller on one fresh seed per site. It visits muster, isolates the nearer fault first, uses sufficiently short tunnels, spends darts on small contacts, and seeks a missing escort when alone after isolation. Intercepts consume people. Route and stock matter even for the same runner. The model represents human execution with contact and avoidance draws. Checkpoint retries and the optional containment ending are excluded.\n';
out+='- Exposure settings are J. On a public entry the small-contact chance is 0.22 + 0.09 per proximity step + 0.07 per signature. A separate heavy-contact draw uses 0.09 + 0.20 at a loose pen + 0.05 per proximity step + 0.03 per signature. A dart clears a small contact. With an empty carbine the runner clears a small contact by movement 48% of the time. It evades a heavy contact 65% of the time. Otherwise an escort intercepts or the run ends. These draws approximate short-range pressure and skip continuous patrol movement. Median times sum traversal and action allowances, with no human playtime data.\n';
out+='- For the shape test take the most successful rehearsal build per family, with the same tie break, then race them on 16 **J** additional common seeds per matched site. A ribbon is an acyclic public path, a fork an acyclic graph with a junction, a circuit any graph with a cycle. Geometry, pen order, terrain, fences, stations, tunnel, console and errands vary within a family. The test can detect a repeatable shape advantage within the sampled editor choices.\n';
for(let i=0;i<3;i++){
  const row=records[i].filter(x=>x.t?.alive), mins=row.map(x=>x.t.seconds/60).sort((a,b)=>a-b);
  out+='- Surviving '+names[i]+' runs had a median crossing of '+mins[Math.floor(mins.length/2)]?.toFixed(1)+' minutes **M**, mean surveyed junctions visited '+pct(sum(row.map(x=>x.t.visited)),sum(row.map(x=>x.n)))+' **M**.\n';
}
if(process.argv.includes('--write')){
  fs.writeFileSync(path.join(__dirname,'results.md'),out);
  fs.writeFileSync(path.join(__dirname,'examples.json'),JSON.stringify(examples,null,2)+'\n');
}
process.stdout.write(out);
