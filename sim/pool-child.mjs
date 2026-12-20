// The child side of pool.mjs: imports the work module and answers one item at a time.
const mod = await import(process.env.POOL_MODULE);
const ctx = JSON.parse(process.env.POOL_CTX);
process.on('message', (m) => {
  if (m.stop) process.exit(0);
  process.send(mod.work(m.item, ctx));
});
process.send('ready');
