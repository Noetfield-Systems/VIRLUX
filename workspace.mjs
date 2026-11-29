import {initialState,beneficiary,draft,transition} from '/payment.mjs';
const $=x=>document.getElementById(x), key='virlux-sandbox-v1';let state;try{state=JSON.parse(localStorage.getItem(key))||initialState();if(state.version!==1||!Array.isArray(state.payments)||!Array.isArray(state.beneficiaries)||!Array.isArray(state.events))state=initialState()}catch{state=initialState()}
const money=(n,c='CAD')=>new Intl.NumberFormat('en-CA',{style:'currency',currency:c}).format(n/100);
const text=(tag,s)=>{const x=document.createElement(tag);x.textContent=s;return x};
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{$('message').textContent='Browser storage unavailable; changes are session-only.'}}
function tab(name){for(const x of document.querySelectorAll('main section'))x.hidden=x.id!==name;for(const b of document.querySelectorAll('aside button'))b.classList.toggle('active',b.dataset.tab===name);$('heading').textContent=({overview:'Overview',beneficiaries:'Recipients',send:'New payment',activity:'Activity & audit',settings:'Settings'})[name]}
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>tab(b.dataset.tab);
function perform(fn){try{fn();save();render();$('message').textContent='Sandbox update saved.'}catch(e){$('message').textContent=e.message}}
function item(parent,title,sub){const x=document.createElement('div');x.className='item';x.append(text('strong',title),text('small',sub));parent.append(x);return x}
function render(){
 $('volume').textContent=money(state.payments.reduce((a,p)=>a+p.amountMinor,0));$('drafts').textContent=state.payments.filter(p=>['draft','quoted','approved'].includes(p.status)).length;$('handoffs').textContent=state.payments.filter(p=>p.status==='simulated_handoff').length;
 for(const id of ['recipientList','recipientSelect','payments','events','recent'])$(id).replaceChildren();
 if(!state.beneficiaries.length){const o=text('option','Add a recipient first');o.value='';$('recipientSelect').append(o)}
 for(const b of state.beneficiaries){item($('recipientList'),b.name,b.currency);const o=text('option',b.name+' · '+b.currency);o.value=b.id;$('recipientSelect').append(o)}
 const role=$('role').value;
 for(const p of [...state.payments].reverse()){
 const name=state.beneficiaries.find(b=>b.id===p.beneficiaryId)?.name||'Recipient';
 item($('recent'),p.invoice+' · '+money(p.amountMinor),p.status);
 const row=item($('payments'),name+' · '+money(p.amountMinor),p.invoice+' · '+p.status);
 if(p.quote)row.append(text('small','Illustrative rate '+p.quote.rate+' · fee '+money(p.quote.feeMinor)+' · recipient '+money(p.quote.recipientMinor,p.currency)+' · expires '+new Date(p.quote.expiresAt).toLocaleTimeString()));
 if(p.sandboxReference)row.append(text('small',p.sandboxReference+' · no funds moved'));
 const actions=document.createElement('div');actions.className='actions';
 const choices=role==='maker'?(p.status==='draft'||p.status==='quoted'?['quote','cancel']:p.status==='approved'?['handoff','cancel']:[]):p.status==='quoted'?['approve']:[];
 for(const action of choices){const b=text('button',({quote:'Get demo quote',cancel:'Cancel',handoff:'Simulate handoff',approve:'Approve'})[action]);b.onclick=()=>perform(()=>transition(state,p.id,action,role));actions.append(b)}row.append(actions);
 }
 for(const e of [...state.events].reverse())item($('events'),e.action+' · '+e.actor,new Date(e.at).toLocaleString()+' · '+e.paymentId);
 if(!state.payments.length)for(const id of ['recent','payments'])$(id).append(text('p','No sample payments yet.'));
}
$('recipient').onsubmit=e=>{e.preventDefault();perform(()=>{beneficiary(state,Object.fromEntries(new FormData(e.target)));e.target.reset()})};
$('payment').onsubmit=e=>{e.preventDefault();perform(()=>{const x=Object.fromEntries(new FormData(e.target));draft(state,{...x,amountMinor:Math.round(Number(x.amount)*100)});e.target.reset();tab('activity')})};
$('role').onchange=render;$('reset').onclick=()=>{if(confirm('Clear local sandbox data?')){state=initialState();save();render()}};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({mode:'sandbox',...state},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='virlux-sandbox-audit.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};render();