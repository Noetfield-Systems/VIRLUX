import test from 'node:test';import assert from 'node:assert/strict';
import {X402,paymentRequirements,makeInvoice,verifyTransfer,receiptFor,x402Config} from '../x402.mjs';
import {handleMcp,platformStatus} from '../platform.mjs';
import {compare} from '../calculator.mjs';import {offers} from '../commercial.mjs';
const PAYTO='0x1111111111111111111111111111111111111111';
test('x402 requirements are Base Sepolia test USDC exact scheme',()=>{
 const r=paymentRequirements({offerId:'platform_test',payTo:PAYTO});
 assert.equal(r.scheme,'exact');assert.equal(r.network,'eip155:84532');
 assert.equal(r.asset,'0x036CbD53842c5426634e7929541eC2318f3dCF7e');
 assert.equal(r.amount,'10000');assert.equal(r.payTo,PAYTO);assert.deepEqual(r.extra,{name:'USDC',version:'2'});
 assert.equal(x402Config(null).configured,false);assert.equal(x402Config(PAYTO).livePayment,false);
 assert.throws(()=>paymentRequirements({offerId:'nope',payTo:PAYTO}));
});
test('simulated invoice when no payTo, testnet invoice when configured',()=>{
 const sim=makeInvoice({offerId:'workflow_setup',payTo:null,id:'aaaaaaaa-0000-0000-0000-000000000000'});
 assert.equal(sim.mode,'simulated');assert.equal(sim.payTo,null);assert.equal(sim.livePayment,false);
 const real=makeInvoice({offerId:'workflow_setup',payTo:PAYTO,id:'bbbbbbbb-0000-0000-0000-000000000000'});
 assert.equal(real.mode,'testnet');assert.equal(real.amountAtomic,'500000000');
 const rec=receiptFor(sim,{simulated:true});assert.equal(rec.simulated,true);assert.match(rec.disclaimer,/SIMULATED/);
});
test('verifyTransfer accepts matching USDC transfer, rejects wrong amount/recipient/failed',()=>{
 const inv=makeInvoice({offerId:'platform_test',payTo:PAYTO,id:'cccccccc-0000-0000-0000-000000000000'});
 const topic='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
 const pad=a=>'0x'+'0'.repeat(24)+a.slice(2).toLowerCase();
 const log=(to,value)=>({address:X402.asset,topics:[topic,pad('0x2222222222222222222222222222222222222222'),pad(to)],data:'0x'+value.toString(16)});
 assert.equal(verifyTransfer({status:'0x1',logs:[log(PAYTO,10000n)]},inv).ok,true);
 assert.equal(verifyTransfer({status:'0x1',logs:[log(PAYTO,9999n)]},inv).reason,'amount_below_invoice');
 assert.equal(verifyTransfer({status:'0x1',logs:[log('0x3333333333333333333333333333333333333333',10000n)]},inv).ok,false);
 assert.equal(verifyTransfer({status:'0x0',logs:[log(PAYTO,10000n)]},inv).reason,'transaction_failed');
 assert.equal(verifyTransfer(null,inv).reason,'transaction_not_found');
});
test('MCP tools read/prepare only and status is honest zero',()=>{
 const ctx={compare,offers,x402Config:()=>x402Config(null),paymentRequirements,payTo:null,status:()=>platformStatus({})};
 assert.equal(handleMcp({id:1,method:'tools/list'},ctx).result.tools.length,4);
 const q=handleMcp({id:2,method:'tools/call',params:{name:'virlux_x402_quote',arguments:{offerId:'platform_test'}}},ctx);
 assert.equal(q.result.structuredContent.accepts[0].network,'eip155:84532');
 const st=handleMcp({id:3,method:'tools/call',params:{name:'virlux_status',arguments:{}}},ctx).result.structuredContent;
 assert.equal(st.users,0);assert.equal(st.revenue,0);assert.equal(st.livePayment,false);
});
