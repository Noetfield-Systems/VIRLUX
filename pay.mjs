const $=id=>document.getElementById(id);let invoice=null,config=null;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
async function api(path,opts){const r=await fetch(path,opts);const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||('HTTP '+r.status));return j}
async function load(){try{config=await api('/api/x402');
 $('config').textContent=config.configured?('Testnet checkout configured. Pay to '+config.payTo+' on '+config.networkName+'.'):'Simulated mode: no receiving address configured yet (founder gate). Invoices and receipts below are simulated; no chain transaction occurs.';
 $('prices').replaceChildren(...config.prices.map(p=>{const a=document.createElement('article');a.innerHTML='<small>'+esc(p.offerId)+'</small><strong>'+esc(p.amountDisplay)+'</strong><p>'+esc(p.title)+'</p>';const b=document.createElement('button');b.className='primary';b.textContent='Create invoice';b.onclick=()=>create(p.offerId);a.append(b);return a}));
}catch(e){$('config').textContent='Payment configuration unavailable: '+e.message}}
async function create(offerId){try{invoice=await api('/api/x402/invoices',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({offerId})});
 $('invoice').innerHTML='<p><strong>'+esc(invoice.title)+'</strong> · '+esc(invoice.amountAtomic)+' atomic test USDC · mode: <strong>'+esc(invoice.mode)+'</strong></p><p>Invoice '+esc(invoice.id)+' · expires '+esc(invoice.expiresAt)+'</p>'+(invoice.payTo?'<p>Pay exact amount to <code>'+esc(invoice.payTo)+'</code> (asset <code>'+esc(invoice.asset)+'</code>, '+esc(invoice.networkName)+'), then verify with the tx hash.</p>':'<p>'+esc(invoice.note)+'</p>')+'<details><summary>x402 payment requirements</summary><pre>'+esc(JSON.stringify(invoice.requirements,null,2))+'</pre></details>';
 $('receipt').textContent='';}catch(e){$('invoice').textContent='Could not create invoice: '+e.message}}
async function verify(payload){if(!invoice){$('receipt').textContent='Create an invoice first.';return}
 try{const r=await api('/api/x402/invoices/'+invoice.id+'/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
  $('receipt').innerHTML='<p><strong>Receipt '+esc(r.receipt.receiptId)+'</strong> · '+(r.receipt.simulated?'SIMULATED':'testnet verified')+'</p><pre>'+esc(JSON.stringify(r.receipt,null,2))+'</pre>';
  const b=document.createElement('button');b.textContent='Download receipt JSON';b.onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(r.receipt,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='virlux-receipt.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};$('receipt').append(b);
 }catch(e){$('receipt').textContent='Verification failed: '+e.message}}
$('verify').onsubmit=e=>{e.preventDefault();verify({txHash:new FormData(e.target).get('txHash')})};
$('sim').onclick=()=>verify({simulated:true});
load();
