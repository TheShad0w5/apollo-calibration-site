// Use the existing anonymous consent context and purchase outbox. Never create invoices or change payment state.
export async function ecutekPurchaseInput(env,id,{now,activatedAt,qbo}){
 const row=await env.DB.prepare("SELECT i.id,i.created_at,i.name,i.email,q.approved_quote,q.state,q.customer_id,q.vehicle_id,q.invoice_id,q.payment_id,c.data AS analytics_context FROM analytics_purchase_context c JOIN ecutek_inquiries i ON i.id=c.request_id JOIN ecutek_quotes q ON q.id=i.id WHERE i.id=? AND c.revoked=0 AND c.expires>=? AND q.state='paid' AND q.payment_id IS NOT NULL").bind(id,now).first();
 if(!row)return null;
 let quote,context;try{quote=JSON.parse(row.approved_quote);context=JSON.parse(row.analytics_context);}catch{return null;}
 if(quote.id!==id||quote.customerId!==row.customer_id||quote.vehicleId!==row.vehicle_id||quote.realm!==env.QBO_REALM_ID||!/^ecutek-fa(?:20|24)-(?:na|boosted-single|boosted-flex)$/.test(quote.sku||''))return null;
 return {order:{id:row.id,created:row.created_at,name:row.name,email:row.email,product:quote.sku,amount:quote.amountCents,currency:quote.currency,invoice_id:row.invoice_id,customer_id:row.customer_id,status:'paid_reviewed'},invoice:(await qbo(env,'invoice/'+row.invoice_id)).Invoice,context,activatedAt,now};
}
export async function ecutekPurchaseCandidates(db,now){
 try{return(await db.prepare("SELECT i.id AS order_id FROM analytics_purchase_context c JOIN ecutek_inquiries i ON i.id=c.request_id JOIN ecutek_quotes q ON q.id=i.id WHERE c.revoked=0 AND c.expires>=? AND q.state='paid' AND q.payment_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM analytics_purchase_outbox p WHERE p.order_id=i.id) ORDER BY i.created_at LIMIT 10").bind(now).all()).results||[];}catch{return [];}
}
export async function pruneEcutekPurchaseContexts(db){
 await db.prepare("DELETE FROM analytics_purchase_context WHERE request_id IN(SELECT i.id FROM ecutek_inquiries i JOIN analytics_purchase_outbox p ON p.order_id=i.id WHERE p.state IN ('accepted','unknown','rejected','excluded'))").run();
}
