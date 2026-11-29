import http from 'node:http';
import {offers,makeOrder,advanceOrder,summarizeOrders} from './commercial.mjs';
import {readFile, mkdir, writeFile, rename} from 'node:fs/promises';
import {resolve, dirname} from 'node:path';
import {randomUUID,timingSafeEqual} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const base=dirname(fileURLToPath(import.meta.url));
const allowed=new Map([['/','index.html'],['/calculator.mjs','calculator.mjs'],['/request','request.html'],['/discovery.json','discovery.json'],['/llms.txt','llms.txt'],['/workspace','workspace.html'],['/workspace.css','workspace.css'],['/workspace.mjs','workspace.mjs'],['/payment.mjs','payment.mjs'],['/operator','operator.html'],['/operator.mjs','operator.mjs'],['/offers','offers.html'],['/offers.mjs','offers.mjs']]);
const types={html:'text/html; charset=utf-8',mjs:'text/javascript; charset=utf-8',json:'application/json',txt:'text/plain; charset=utf-8',css:'text/css; charset=utf-8'};
const stages=['new','qualified','review_booked','partner_referred','closed','lost'];
export function validateLead(x){
 if(!x||typeof x!=='object'||Array.isArray(x))throw Error('Invalid request');
 const clean=(k,max)=>{const v=x[k];if(typeof v!=='string'||!v.trim()||v.length>max)throw Error('Invalid '+k);return v.trim()};
 const company=clean('company',120),email=clean('email',254),kind=clean('kind',40),corridor=clean('corridor',40),volume=clean('volume',40);
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Invalid email');
 if(!['cost_review','workflow_service','distribution_partner','financial_partner','community','investor'].includes(kind))throw Error('Invalid kind');
 if(!['CAD-USD','CAD-EUR','CAD-GBP','other','not_applicable'].includes(corridor))throw Error('Invalid corridor');
 if(!['under_25k','25k_100k','100k_250k','over_250k','not_applicable'].includes(volume))throw Error('Invalid volume');
 if(x.consent!==true)throw Error('Contact consent required');
 return {company,email,kind,corridor,volume,consent:true};
}
export function createServer({file=resolve(base,'data-private','leads.json'),token=process.env.OPERATOR_TOKEN||''}={}){
 let serial=Promise.resolve();const rate=new Map();
 const load=async()=>{try{return JSON.parse(await readFile(file,'utf8'))}catch(e){if(e.code==='ENOENT')return [];throw e}};
 const change=fn=>{const p=serial.then(async()=>{const rows=await load();const value=fn(rows);await mkdir(dirname(file),{recursive:true,mode:0o700});const tmp=file+'.'+randomUUID()+'.tmp';await writeFile(tmp,JSON.stringify(rows),{mode:0o600});await rename(tmp,file);return value});serial=p.catch(()=>{});return p};
 const authed=req=>{const a=Buffer.from(req.headers.authorization||''),b=Buffer.from('Bearer '+token);return token.length>=24&&a.length===b.length&&timingSafeEqual(a,b)};
 const send=(res,status,data)=>{res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(data))};
 async function body(req){let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>8192)throw Error('Request too large');chunks.push(chunk)}return JSON.parse(Buffer.concat(chunks).toString())}
 return http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  const path=new URL(req.url,'http://localhost').pathname;
  try{
   if(req.method==='GET'&&path==='/api/health')return send(res,200,{ok:true,mode:'intake',livePayment:false});
   if(req.method==='GET'&&path==='/api/offers')return send(res,200,{offers,indicative:true,checkout:false});
   if(req.method==='GET'&&path==='/api/capabilities')return send(res,200,{mode:'local-test',intake:true,livePayment:false,privacyContact:null});
   if(req.method==='POST'&&path==='/api/requests'){
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return send(res,415,{error:'JSON required'});
    const ip=req.socket.remoteAddress||'unknown',now=Date.now();for(const [key,v] of rate)if(now-v.start>60000)rate.delete(key);
    const slot=rate.get(ip)||{start:now,count:0};if(++slot.count>15)return send(res,429,{error:'Try again later'});rate.set(ip,slot);
    let lead;try{lead=validateLead(await body(req))}catch(e){return send(res,400,{error:e.message})}
    const item=await change(rows=>{const row={id:randomUUID(),...lead,stage:'new',createdAt:new Date().toISOString()};rows.push(row);return row});
    return send(res,201,{id:item.id,stage:item.stage});
   }
   if(path==='/api/operator/orders'||path.startsWith('/api/operator/orders/')){
    if(!authed(req))return send(res,401,{error:'Operator authorization required'});
    if(req.method==='GET'&&path==='/api/operator/orders'){await serial;const orders=(await load()).flatMap(r=>r.orders||[]);return send(res,200,{orders,summary:summarizeOrders(orders)})}
    let x;try{x=await body(req)}catch{return send(res,400,{error:'Invalid JSON'})}
    try{
      if(req.method==='POST'&&path==='/api/operator/orders'){const o=await change(rows=>{const lead=rows.find(r=>r.id===x.leadId);const o=makeOrder(lead,x.offerId,randomUUID(),new Date().toISOString());(lead.orders??=[]).push(o);return o});return send(res,201,o)}
      if(req.method==='PATCH'){const id=path.split('/').at(-1);const o=await change(rows=>{const all=rows.flatMap(r=>r.orders||[]);const lead=rows.find(r=>r.orders?.some(v=>v.id===id));if(!lead)return null;const i=lead.orders.findIndex(v=>v.id===id);const next=advanceOrder(lead.orders[i],x.action,x.reference,new Date().toISOString());if(next.receiptRef&&all.some(v=>v.id!==id&&v.receiptRef===next.receiptRef))throw Error('Duplicate receipt reference');lead.orders[i]=next;return next});return send(res,o?200:404,o||{error:'Not found'})}
    }catch(e){return send(res,400,{error:e.message})}
   }
   if(path==='/api/operator/requests'||path.startsWith('/api/operator/requests/')){
    if(!authed(req))return send(res,401,{error:'Operator authorization required'});
    if(req.method==='GET'&&path==='/api/operator/requests'){await serial;return send(res,200,await load())}
    if(req.method==='PATCH'){let x;try{x=await body(req)}catch{return send(res,400,{error:'Invalid JSON'})};if(!stages.includes(x?.stage))return send(res,400,{error:'Invalid stage'});
     const id=path.split('/').at(-1);const row=await change(rows=>{const r=rows.find(v=>v.id===id);if(!r)return null;r.stage=x.stage;r.updatedAt=new Date().toISOString();return r});return send(res,row?200:404,row||{error:'Not found'});
    }
   }
   if(req.method==='GET'&&allowed.has(path)){const name=allowed.get(path);res.writeHead(200,{'content-type':types[name.split('.').at(-1)],'cache-control':'no-store'});return res.end(await readFile(resolve(base,name)))}
   return send(res,404,{error:'Not found'});
  }catch{return send(res,500,{error:'Unable to complete request'})}
 });
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))createServer().listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1');
