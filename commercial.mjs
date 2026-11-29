// Shared local/edge commercial domain. Financial transfers are not service orders.
export const offers=Object.freeze([
{id:'cost_review',title:'International Payment Cost Review',priceMinor:0,description:'Compare redacted payment examples and identify avoidable FX and workflow costs.',deliverables:['Matched cost comparison','Next-step recommendations']},
{id:'workflow_setup',title:'Supplier Payment Workflow Setup',priceMinor:50000,description:'Configure a non-financial invoice and approval workflow for one business.',deliverables:['Invoice register template','Approval workflow','Reconciliation export template','One handover session']},
{id:'workflow_plus',title:'Payment Operations Setup Plus',priceMinor:75000,description:'Extended configuration for a small finance team; no money movement or financial account access.',deliverables:['Workflow setup','Team process mapping','Two handover sessions']}
]);
export function makeOrder(lead,offerId,id,now){
 const offer=offers.find(x=>x.id===offerId&&x.priceMinor>0);
 if(!lead||lead.kind!=='workflow_service'||!offer)throw Error('A workflow-service inquiry and paid offer are required');
 return {id,leadId:lead.id,offerId,amountMinor:offer.priceMinor,currency:'CAD',stage:'proposed',createdAt:now,updatedAt:now,agreementRef:null,deliveryRef:null,receiptRef:null};
}
export function advanceOrder(order,action,reference,now){
 const moves={accept:['proposed','accepted','agreementRef'],deliver:['accepted','delivered','deliveryRef'],record_receipt:['delivered','receipt_recorded','receiptRef'],cancel:['proposed','cancelled',null]};
 const m=moves[action];if(!m||order.stage!==m[0])throw Error('Invalid order transition');
 if(m[2]&&(typeof reference!=='string'||!reference.trim()||reference.length>160))throw Error('Evidence reference required (no sensitive details)');
 const next={...order,stage:m[1],updatedAt:now};if(m[2])next[m[2]]=reference.trim();return next;
}
export function summarizeOrders(rows){return {proposedMinor:rows.filter(x=>['proposed','accepted','delivered'].includes(x.stage)).reduce((a,x)=>a+x.amountMinor,0),operatorRecordedReceiptsMinor:rows.filter(x=>x.stage==='receipt_recorded'&&x.receiptRef).reduce((a,x)=>a+x.amountMinor,0),currency:'CAD',verification:'manual operator references; independent bank reconciliation required',count:rows.length}}
