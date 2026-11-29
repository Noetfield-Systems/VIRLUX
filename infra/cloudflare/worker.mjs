// PAGES and RELEASE_SHA are prepended by the central release script.
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
const kinds=['cost_review','workflow_service','distribution_partner','financial_partner','community','investor'];
const stages=['new','qualified','review_booked','partner_referred','closed','lost'];
const available=env=>Boolean(env.INTAKE_ENABLED==='true'&&env.PRIVACY_CONTACT&&env.OPERATOR_TOKEN?.length>=24);
async function authorized(request,env){if(!env.OPERATOR_TOKEN||env.OPERATOR_TOKEN.length<24)return false;const enc=new TextEncoder();const a=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(request.headers.get('authorization')||'')));const b=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode('Bearer '+env.OPERATOR_TOKEN)));let d=0;for(let i=0;i<a.length;i++)d|=a[i]^b[i];return d===0}
async function body(req){if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))throw Error('JSON required');const reader=req.body?.getReader();if(!reader)throw Error('Body required');let size=0;const chunks=[];while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>8192){await reader.cancel();throw Error('Too large')}chunks.push(value)}const bytes=new Uint8Array(size);let p=0;for(const c of chunks){bytes.set(c,p);p+=c.length}return JSON.parse(new TextDecoder().decode(bytes))}
function validate(x){const fields=['company','email','kind','corridor','volume'];if(!x||!fields.every(k=>typeof x[k]==='string'&&x[k].trim()&&x[k].length<=(k==='email'?254:k==='company'?120:40))||x.consent!==true)throw Error('Invalid fields or consent');const v=Object.fromEntries(fields.map(k=>[k,x[k].trim()]));if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)||!kinds.includes(v.kind)||!['CAD-USD','CAD-EUR','CAD-GBP','other','not_applicable'].includes(v.corridor)||!['under_25k','25k_100k','100k_250k','over_250k','not_applicable'].includes(v.volume))throw Error('Invalid fields');return v}
export default {async fetch(req,env){const path=new URL(req.url).pathname;try{
 if(req.method==='GET'&&path==='/api/health'){await env.DB.prepare('SELECT 1').first();return json({ok:true,source:RELEASE_SHA,mode:'sandbox',livePayment:false,intake:available(env)})}
 if(req.method==='GET'&&path==='/api/offers')return json({offers,indicative:true,checkout:false});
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
 if(req.method==='GET'&&Object.hasOwn(PAGES,path)){const page=PAGES[path];return new Response(page.body,{headers:{'content-type':page.type,'x-content-type-options':'nosniff','referrer-policy':'no-referrer','cache-control':'no-store','content-security-policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"}})}
 return json({error:'Not found'},404)
 }catch{return json({error:'Service unavailable'},503)}}};
