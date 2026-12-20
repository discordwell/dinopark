// A pool of at most `workers` child processes. Each child imports `module` and calls its
// exported `work(item, ctx)`; results come back in item order.
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export async function pool(module, items, ctx, workers = Number(process.env.POOL_WORKERS || 4)) {
  const results = new Array(items.length);
  const queue = items.map((item, i) => i);
  await Promise.all(
    Array.from({ length: Math.min(workers, items.length) }, () =>
      new Promise((resolve, reject) => {
        const child = fork(fileURLToPath(new URL('./pool-child.mjs', import.meta.url)), [], { env: { ...process.env, POOL_MODULE: module, POOL_CTX: JSON.stringify(ctx) } });
        let current = -1;
        const next = () => {
          if (!queue.length) return child.send({ stop: true });
          current = queue.shift();
          child.send({ i: current, item: items[current] });
        };
        child.on('message', (m) => {
          if (m !== 'ready') results[current] = m;
          next();
        });
        child.on('error', reject);
        child.on('exit', (code) => (code ? reject(new Error(`worker exit ${code}`)) : resolve()));
      }),
    ),
  );
  return results;
}
