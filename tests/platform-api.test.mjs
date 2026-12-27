import test from 'node:test';import assert from 'node:assert/strict';
import {createServer} from '../server.mjs';import {mkdtemp} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
test('platform API: x402 simulated flow, 402 resource, MCP, status',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'virlux-'));
 const srv=createServer({file:join(dir,'leads.json'),token:'x'.repeat(32)});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+srv.address().port;
 try{
  const cfg=await (await fetch(base+'/api/x402')).json();
  assert.equal(cfg.livePayment,false);assert.equal(cfg.network,'eip155:84532');
  const inv=await (await fetch(base+'/api/x402/invoices',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({offerId:'platform_test'})})).json();
  assert.equal(inv.mode,'simulated');
  const locked=await fetch(base+'/api/x402/protected/cost-review-pack');
  assert.equal(locked.status,402);assert.ok(locked.headers.get('payment-required'));
  const ver=await (await fetch(base+'/api/x402/invoices/'+inv.id+'/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({simulated:true})})).json();
  assert.equal(ver.receipt.simulated,true);assert.equal(ver.invoice.status,'paid');
  const open=await fetch(base+'/api/x402/protected/cost-review-pack?invoice='+inv.id);
  assert.equal(open.status,200);
  const mcp=await (await fetch(base+'/mcp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list'})})).json();
  assert.equal(mcp.result.tools.length,4);
  const st=await (await fetch(base+'/api/status')).json();
  assert.equal(st.users,0);assert.equal(st.revenue,0);
  for(const p of ['/pay','/openapi.json','/llms-full.txt','/.well-known/mcp.json','/robots.txt']){const r=await fetch(base+p);assert.equal(r.status,200,p)}
 }finally{srv.close()}
});
