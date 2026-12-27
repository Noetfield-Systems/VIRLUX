import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = p => readFile(new URL('../' + p, import.meta.url), 'utf8');
test('evidence/tools/agent surface is complete and honest', async () => {
  const [evidence, tools, agent, sitemap, server, worker] = await Promise.all([
    read('evidence.html'), read('tools.html'), read('.well-known/agent.json'),
    read('sitemap.xml'), read('server.mjs'), read('infra/cloudflare/worker.mjs')]);
  assert.match(evidence, /zero users, zero revenue/i);
  assert.match(evidence, /SIMULATED/);
  assert.match(tools, /tools\.mjs/);
  const a = JSON.parse(agent);
  assert.equal(a.boundaries.users, 0); assert.equal(a.boundaries.live_payment, false);
  assert.match(sitemap, /\/evidence/); assert.match(sitemap, /\/tools/);
  assert.match(server, /\/api\/pricing/); assert.match(worker, /\/api\/pricing/);
  assert.match(server, /\/evidence/); assert.match(server, /agent\.json/);
});
