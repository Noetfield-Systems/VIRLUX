import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {createServer} from '../server.mjs';
test('service inquiry to manual receipt, private access and duplicate reference rejection',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'virlux-orders-'));const token='test-token-only-123456789012345678';const server=createServer({file:join(dir,'leads.json'),token});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const call=(path,method='GET',data,auth=true)=>fetch(base+path,{method,headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+token}:{})},...(data?{body:JSON.stringify(data)}:{})});
 try{assert.equal((await(await call('/api/offers','GET',null,false)).json()).offers.length,3);assert.equal((await call('/api/operator/orders','GET',null,false)).status,401);
 const resp=await call('/api/requests','POST',{company:'Fictional Company',email:'fixture@example.invalid',kind:'workflow_service',corridor:'CAD-USD',volume:'25k_100k',consent:true},false);assert.equal(resp.status,201);const {id}=await resp.json();
 const create=async()=>{const r=await call('/api/operator/orders','POST',{leadId:id,offerId:'workflow_setup'});assert.equal(r.status,201);return (await r.json()).id};
 const a=await create(),b=await create();const step=(id,action,reference)=>call('/api/operator/orders/'+id,'PATCH',{action,reference});
 assert.equal((await step(a,'record_receipt','fixture-receipt')).status,400);for(const id of [a,b]){assert.equal((await step(id,'accept','fixture-agreement-'+id)).status,200);assert.equal((await step(id,'deliver','fixture-delivery-'+id)).status,200)}
 assert.equal((await step(a,'record_receipt','fixture-receipt')).status,200);assert.equal((await step(b,'record_receipt','fixture-receipt')).status,400);assert.equal((await(await call('/api/operator/orders')).json()).summary.operatorRecordedReceiptsMinor,50000);
 }finally{await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true})}
});
