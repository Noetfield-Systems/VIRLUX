// PAGES and RELEASE_SHA are prepended by the central release script.
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
const kinds=['cost_review','workflow_service','distribution_partner','financial_partner','community','investor'];
const stages=['new','qualified','review_booked','partner_referred','closed','lost'];
const available=env=>Boolean(env.INTAKE_ENABLED==='true'&&env.PRIVACY_CONTACT&&env.OPERATOR_TOKEN?.length>=24);
async function authorized(request,env){if(!env.OPERATOR_TOKEN||env.OPERATOR_TOKEN.length<24)return false;const enc=new TextEncoder();const a=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(request.headers.get('authorization')||'')));const b=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode('Bearer '+env.OPERATOR_TOKEN)));let d=0;for(let i=0;i<a.length;i++)d|=a[i]^b[i];return d===0}
async function body(req){if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))throw Error('JSON required');const reader=req.body?.getReader();if(!reader)throw Error('Body required');let size=0;const chunks=[];while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>8192){await reader.cancel();throw Error('Too large')}chunks.push(value)}const bytes=new Uint8Array(size);let p=0;for(const c of chunks){bytes.set(c,p);p+=c.length}return JSON.parse(new TextDecoder().decode(bytes))}
function validate(x){const fields=['company','email','kind','corridor','volume'];if(!x||!fields.every(k=>typeof x[k]==='string'&&x[k].trim()&&x[k].length<=(k==='email'?254:k==='company'?120:40))||x.consent!==true)throw Error('Invalid fields or consent');const v=Object.fromEntries(fields.map(k=>[k,x[k].trim()]));if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)||!kinds.includes(v.kind)||!['CAD-USD','CAD-EUR','CAD-GBP','other','not_applicable'].includes(v.corridor)||!['under_25k','25k_100k','100k_250k','over_250k','not_applicable'].includes(v.volume))throw Error('Invalid fields');return v}

const payToOf=env=>isAddress(env.VIRLUX_X402_PAYTO)?env.VIRLUX_X402_PAYTO:null;
async function rpcReceipt(env,txHash){const r=await fetch(env.VIRLUX_BASE_SEPOLIA_RPC||X402.rpcDefault,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_getTransactionReceipt',params:[txHash]})});if(!r.ok)throw Error('RPC unavailable');const j=await r.json();return j.result||null}
const invoiceRow=r=>r?{id:r.id,offerId:r.offerId,title:priceFor(r.offerId).title,amountAtomic:r.amountAtomic,asset:X402.asset,assetSymbol:X402.assetSymbol,network:X402.network,networkName:X402.networkName,payTo:r.payTo,mode:r.mode,status:r.status,livePayment:false,requirements:paymentRequirements({offerId:r.offerId,payTo:r.payTo}),createdAt:r.createdAt,expiresAt:r.expiresAt,txHash:r.txHash,receipt:r.receiptJson?JSON.parse(r.receiptJson):null}:null;
export default {async fetch(req,env){const path=new URL(req.url).pathname;try{
 if(req.method==='GET'&&path==='/api/health'){await env.DB.prepare('SELECT 1').first();return json({ok:true,source:RELEASE_SHA,mode:'sandbox',livePayment:false,intake:available(env)})}
 if(req.method==='GET'&&path==='/api/offers')return json({offers,indicative:true,checkout:false});
 if(req.method==='GET'&&path==='/api/pricing')return json({offers,indicative:true,checkout:false,livePayment:false,note:'Indicative service pricing for non-financial services; x402 checkout is simulated/testnet only. No live payment, custody or money transmission.'});
 if(req.method==='GET'&&path==='/api/capabilities')return json({mode:'sandbox',intake:available(env),livePayment:false,privacyContact:available(env)?env.PRIVACY_CONTACT:null});
 if(req.method==='POST'&&path==='/api/requests'){
  if(!available(env))return json({error:'Public intake is not enabled. Please use the sandbox.'},503);
  let x;try{x=validate(await body(req))}catch(e){return json({error:e.message},400)}
  const day=Math.floor(Date.now()/60000),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode((req.headers.get('CF-Connecting-IP')||'unknown')+':'+day)))).map(x=>x.toString(16).padStart(2,'0')).join('');
  const bucket=day+':'+hash;const r=await env.DB.prepare('INSERT INTO rate_limits(bucket,count) VALUES(?,1) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count').bind(bucket).first();if(r.count>10)return json({error:'Try again later'},429);
  await env.DB.prepare('DELETE FROM rate_limits WHERE bucket < ?').bind(String(day-5)+':').run();
  const id=crypto.randomUUID();await env.DB.prepare('INSERT INTO inquiries(id,company,email,kind,corridor,volume,consent,stage,createdAt) VALUES(?,?,?,?,?,?,1,?,?)').bind(id,x.company,x.email,x.kind,x.corridor,x.volume,'new',new Date().toISOString()).run();return json({id,stage:'new'},201)
 }
 if(path==='/api/operator/orders'||path.startsWith('/api/operator/orders/')){
  if(!await authorized(req,env))return json({error:'Unauthorized'},401);
  if(req.method==='GET'&&path==='/api/operator/orders'){const r=await env.DB.prepare('SELECT * FROM service_orders ORDER BY createdAt DESC LIMIT 200').all();return json({orders:r.results,summary:summarizeOrders(r.results),limitedTo:200})}
  let x;try{x=await body(req)}catch{return json({error:'Invalid body'},400)}
  if(req.method==='POST'&&path==='/api/operator/orders'){
   const lead=await env.DB.prepare('SELECT id,kind FROM inquiries WHERE id=?').bind(x.leadId||'').first();let o;try{o=makeOrder(lead,x.offerId,crypto.randomUUID(),new Date().toISOString())}catch(e){return json({error:e.message},400)}
   await env.DB.prepare('INSERT INTO service_orders(id,leadId,offerId,amountMinor,currency,stage,createdAt,updatedAt) VALUES(?,?,?,?,?,?,?,?)').bind(o.id,o.leadId,o.offerId,o.amountMinor,o.currency,o.stage,o.createdAt,o.updatedAt).run();return json(o,201)
  }
  if(req.method==='PATCH'){
   const id=path.split('/').at(-1);const old=await env.DB.prepare('SELECT * FROM service_orders WHERE id=?').bind(id).first();if(!old)return json({error:'Not found'},404);let o;
   try{o=advanceOrder(old,x.action,x.reference,new Date().toISOString())}catch(e){return json({error:e.message},400)}
   if(o.receiptRef&&await env.DB.prepare('SELECT id FROM service_orders WHERE receiptRef=? AND id<>?').bind(o.receiptRef,id).first())return json({error:'Duplicate receipt reference'},409);
   try{const r=await env.DB.prepare('UPDATE service_orders SET stage=?,updatedAt=?,agreementRef=?,deliveryRef=?,receiptRef=? WHERE id=? AND stage=? RETURNING *').bind(o.stage,o.updatedAt,o.agreementRef,o.deliveryRef,o.receiptRef,id,old.stage).first();return json(r||{error:'Order changed; reload'},r?200:409)}catch{return json({error:'Order update conflict or storage failure'},409)}
  }
 }
 if(path==='/api/operator/requests'||path.startsWith('/api/operator/requests/')){
  if(!await authorized(req,env))return json({error:'Unauthorized'},401);
  if(req.method==='GET'&&path==='/api/operator/requests'){const r=await env.DB.prepare('SELECT * FROM inquiries ORDER BY createdAt DESC LIMIT 200').all();return json(r.results)}
  if(req.method==='PATCH'){let x;try{x=await body(req)}catch{return json({error:'Invalid body'},400)}if(!stages.includes(x?.stage))return json({error:'Invalid stage'},400);const id=path.split('/').at(-1);const r=await env.DB.prepare('UPDATE inquiries SET stage=?,updatedAt=? WHERE id=? RETURNING *').bind(x.stage,new Date().toISOString(),id).first();return json(r||{error:'Not found'},r?200:404)}
 }

 if(req.method==='GET'&&path==='/api/status')return json(platformStatus({payTo:payToOf(env),source:RELEASE_SHA}));
 if(req.method==='GET'&&path==='/api/x402')return json(x402Config(payToOf(env)));
 if(req.method==='POST'&&path==='/mcp'){let b;try{b=await body(req)}catch{return json({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}},400)}const out=handleMcp(b,{compare,offers,x402Config:()=>x402Config(payToOf(env)),paymentRequirements,payTo:payToOf(env),status:()=>platformStatus({payTo:payToOf(env),source:RELEASE_SHA})});return out?json(out):new Response(null,{status:202})}
 if(req.method==='POST'&&path==='/api/x402/invoices'){let x;try{x=await body(req)}catch{return json({error:'Invalid body'},400)}let inv;try{inv=makeInvoice({offerId:x.offerId,payTo:payToOf(env),id:crypto.randomUUID()})}catch(e){return json({error:e.message},400)}await env.DB.prepare('INSERT INTO x402_invoices(id,offerId,amountAtomic,payTo,mode,status,createdAt,expiresAt) VALUES(?,?,?,?,?,?,?,?)').bind(inv.id,inv.offerId,inv.amountAtomic,inv.payTo,inv.mode,inv.status,inv.createdAt,inv.expiresAt).run();return json(inv,201)}
 if(path.startsWith('/api/x402/invoices/')){const parts=path.split('/');const id=parts[4];const row=await env.DB.prepare('SELECT * FROM x402_invoices WHERE id=?').bind(id||'').first();if(!row)return json({error:'Invoice not found'},404);const inv=invoiceRow(row);
  if(req.method==='GET'&&parts.length===5)return json(inv);
  if(req.method==='POST'&&parts[5]==='verify'){if(inv.status==='paid')return json({invoice:inv,receipt:inv.receipt});let x;try{x=await body(req)}catch{return json({error:'Invalid body'},400)}let receipt;
   if(x.simulated===true){if(inv.mode!=='simulated')return json({error:'Simulated verification is only available for simulated invoices'},400);receipt=receiptFor(inv,{simulated:true})}
   else{if(inv.mode!=='testnet')return json({error:'Invoice is simulated; no payTo configured yet (founder gate)'},400);if(!/^0x[0-9a-fA-F]{64}$/.test(x.txHash||''))return json({error:'Valid Base Sepolia tx hash required'},400);const dup=await env.DB.prepare('SELECT id FROM x402_invoices WHERE txHash=? AND id<>?').bind(x.txHash,id).first();if(dup)return json({error:'Transaction already used for another invoice'},409);let v;try{v=verifyTransfer(await rpcReceipt(env,x.txHash),inv)}catch{return json({error:'Base Sepolia RPC unavailable; retry'},502)}if(!v.ok)return json({error:'Payment not verified: '+v.reason},400);receipt=receiptFor(inv,{txHash:x.txHash,verification:v})}
   await env.DB.prepare("UPDATE x402_invoices SET status='paid',txHash=?,receiptJson=? WHERE id=? AND status='awaiting_payment'").bind(x.txHash||null,JSON.stringify(receipt),id).run();const paid=invoiceRow(await env.DB.prepare('SELECT * FROM x402_invoices WHERE id=?').bind(id).first());return json({invoice:paid,receipt:paid.receipt})}
  return json({error:'Not found'},404)}
 if(req.method==='GET'&&path==='/api/x402/protected/cost-review-pack'){const q=new URL(req.url).searchParams.get('invoice');if(q){const row=await env.DB.prepare('SELECT * FROM x402_invoices WHERE id=?').bind(q).first();if(row&&row.status==='paid')return json({pack:'VIRLUX cost-review pack (sandbox)',checklist:['Collect redacted invoice economics','Compare all-in cost on identical amount/corridor/timestamp','Record maker/checker approval','Reconcile partner settlement reference'],receipt:JSON.parse(row.receiptJson),livePayment:false})}const reqs={x402Version:2,error:'Payment required',accepts:[paymentRequirements({offerId:'platform_test',payTo:payToOf(env)})]};return new Response(JSON.stringify(reqs),{status:402,headers:{'content-type':'application/json','cache-control':'no-store','PAYMENT-REQUIRED':btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(reqs))))}})}
 if(req.method==='GET'&&Object.hasOwn(PAGES,path)){const page=PAGES[path];return new Response(page.body,{headers:{'content-type':page.type,'x-content-type-options':'nosniff','referrer-policy':'no-referrer','cache-control':'no-store','content-security-policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"}})}
 return json({error:'Not found'},404)
 }catch{return json({error:'Service unavailable'},503)}}};
