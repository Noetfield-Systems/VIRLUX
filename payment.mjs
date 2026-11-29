// Pure sandbox domain. No funds, credentials, provider calls or real settlement.
const allowedCurrencies=['USD','EUR','GBP'];
export const initialState=()=>({version:1,beneficiaries:[],payments:[],events:[]});
const assert=(ok,message)=>{if(!ok)throw new Error(message)};
const clean=(s,n=100)=>typeof s==='string'?s.trim().slice(0,n):'';
const event=(s,p,action,actor,now)=>s.events.push({id:crypto.randomUUID(),paymentId:p.id,action,actor,at:now,mode:'sandbox'});
export function beneficiary(s,{name,currency}){
 name=clean(name);assert(name&&allowedCurrencies.includes(currency),'Enter a sample beneficiary and supported currency.');
 const b={id:crypto.randomUUID(),name,currency};s.beneficiaries.push(b);return b;
}
export function draft(s,{beneficiaryId,amountMinor,invoice,actor='maker'},now=Date.now()){
 const b=s.beneficiaries.find(x=>x.id===beneficiaryId);
 assert(b,'Unknown beneficiary');assert(Number.isSafeInteger(amountMinor)&&amountMinor>0&&amountMinor<=100000000,'Amount must be 0.01–1,000,000 CAD');
 assert(clean(invoice),'Sample invoice reference required');assert(actor==='maker','Maker required');
 const p={id:crypto.randomUUID(),beneficiaryId,amountMinor,invoice:clean(invoice),currency:b.currency,status:'draft',maker:actor,quote:null,mode:'sandbox'};
 s.payments.push(p);event(s,p,'draft',actor,now);return p;
}
export function transition(s,id,action,actor,now=Date.now()){
 const p=s.payments.find(x=>x.id===id);assert(p,'Unknown payment');
 if(action==='quote'){
  assert(['draft','quoted'].includes(p.status)&&actor==='maker','Draft or quote refresh by maker required');
  const rates={USD:0.72,EUR:0.66,GBP:0.56},feeMinor=Math.round(p.amountMinor*0.01);
  p.quote={rate:rates[p.currency],feeMinor,recipientMinor:Math.round((p.amountMinor-feeMinor)*rates[p.currency]),expiresAt:now+300000,source:'illustrative fixed rate; not market data'};
  p.status='quoted';
 }else if(action==='approve'){
  assert(p.status==='quoted'&&actor==='checker'&&p.maker!==actor,'Separate checker required');
  assert(p.quote.expiresAt>now,'Quote expired; refresh required');p.status='approved';
 }else if(action==='handoff'){
  assert(p.status==='approved'&&actor==='maker','Approved payment required');
  assert(p.quote.expiresAt>now,'Quote expired; cancel and create a new draft');p.status='simulated_handoff';p.sandboxReference='SIM-'+p.id.slice(0,8);
 }else if(action==='cancel'){
  assert(['draft','quoted','approved'].includes(p.status)&&actor==='maker','Cannot cancel this state');p.status='cancelled';
 }else throw new Error('Unknown action');
 event(s,p,action,actor,now);return p;
}
