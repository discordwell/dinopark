const r=[];
for (const t of ['land','animals','houses','rides','garden','evenings']) { await shut(); r.push(t+' '+await sign('sign:'+t)); await e.run(8); await s('20-tray-'+t); r.push((await e.buttons()).split('\n').filter(l=>Number(l.split(',')[1])<680).map(l=>l.replace(/^\d+,\d+ /,'')).join(' ; ').slice(0,700));
  const pages=JSON.parse(await e.state('JSON.stringify([...document.querySelectorAll(".b-pages [data-b^=\'page:\']")].filter(b=>b.getBoundingClientRect().width).map(b=>b.dataset.b))')); r.push('pages '+pages.join(','));
  for (const p of pages.slice(1)) { await e.press(`=[data-b="${p}"]`); await e.run(6); await s('20-tray-'+t+'-'+p.split(':')[1]) } }
for (const b of ['book:inbox','book:goals','book:money','book:guests','do:threat','book:menu']) { await shut(); r.push(b+' '+await e.press(`=[data-b="${b}"]`)); await e.run(8); await s('30-window-'+b.replace(/\W/g,'_')); r.push((await words()).slice(0,500)); await e.key('Escape'); await e.run(3) }
return r.join('\n')
