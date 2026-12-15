// A saved form is never a qualified lead. Only an authenticated, explicit review
// can create qualify_lead; the existing consented context is checked again at send.
export const leadReviewSchema=[
 "CREATE TABLE IF NOT EXISTS tuning_inquiry_review(id TEXT PRIMARY KEY,state TEXT NOT NULL CHECK(state IN ('qualified','spam','not_qualified')),human INTEGER NOT NULL,relevant INTEGER NOT NULL,updated_at INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS tuning_qualified_outbox(id TEXT PRIMARY KEY,state TEXT NOT NULL CHECK(state IN ('sending','accepted','unknown','rejected','excluded')),attempted INTEGER NOT NULL,http_status INTEGER)",
 "CREATE TABLE IF NOT EXISTS tuning_inquiry_ad_consent(id TEXT PRIMARY KEY,allowed INTEGER NOT NULL)"
];
const epoch=()=>Math.floor(Date.now()/1000);
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('');
export function isInternalLead(details){return !!details.website_test||/\b(?:qa|test)\b|do not tune/i.test(details.name||'')||/^(?:keith@(?:tunedbykeith|awdtuning|acalibrations)\.com|calibrationsllc@icloud\.com)$/i.test(details.email||'');}
export async function claimInquiryMeasurement(env,id,form){
 const token=form.get('measurement_token');
 if(form.get('measurement_ads')!=='yes'||!/^([a-f0-9]{64})$/.test(token||''))return;
 // This table is created by the existing /api/analytics-context endpoint.
 const claimed=await env.DB.prepare('UPDATE analytics_purchase_context SET request_id=? WHERE digest=? AND revoked=0 AND claim_expires>=? AND expires>=? AND (request_id IS NULL OR request_id=?) RETURNING request_id').bind('inquiry:'+id,await digest(token),epoch(),epoch(),'inquiry:'+id).first();
 if(claimed)await env.DB.prepare('INSERT INTO tuning_inquiry_ad_consent(id,allowed) VALUES(?,1) ON CONFLICT(id) DO NOTHING').bind(id).run();
}
export async function reportQualifiedLead(env,id,{send=fetch}={}){
 const db=env.DB,now=epoch();
 const old=await db.prepare('SELECT state FROM tuning_qualified_outbox WHERE id=?').bind(id).first();
 if(old)return old.state;
 const row=await db.prepare("SELECT c.data,c.revoked,c.expires,r.state,a.allowed FROM tuning_inquiry_review r LEFT JOIN analytics_purchase_context c ON c.request_id='inquiry:'||r.id LEFT JOIN tuning_inquiry_ad_consent a ON a.id=r.id LEFT JOIN tuning_inquiry_archive ar ON ar.id=r.id WHERE r.id=? AND ar.id IS NULL").bind(id).first();
 let context;try{context=JSON.parse(row?.data||'null');}catch{}
 const eligible=row?.state==='qualified'&&row.allowed===1&&row.revoked===0&&row.expires>=now&&context?.analytics===true&&context.version==='purchase-v1'&&context.is_test===false&&context.is_owner===false&&context.privacy_signal===false&&context.revoked===false&&/^\d{1,20}\.\d{1,20}$/.test(context.client_id||'')&&/^\d{1,16}$/.test(context.session_id||'')&&env.GA4_PURCHASE_ENABLED==='true'&&!!env.GA4_PURCHASE_API_SECRET;
 if(!eligible)return 'excluded';
 // One claim per inquiry, including ambiguous transport outcomes. Never replay.
 const claim=await db.prepare("INSERT INTO tuning_qualified_outbox(id,state,attempted) SELECT ?,'sending',? WHERE EXISTS(SELECT 1 FROM tuning_inquiry_review WHERE id=? AND state='qualified' AND human=1 AND relevant=1) ON CONFLICT(id) DO NOTHING RETURNING id").bind(id,now,id).first();
 if(!claim)return (await db.prepare('SELECT state FROM tuning_qualified_outbox WHERE id=?').bind(id).first())?.state||'excluded';
 const payload={client_id:context.client_id,consent:{ad_user_data:'GRANTED',ad_personalization:'DENIED'},events:[{name:'qualify_lead',params:{session_id:Number(context.session_id),engagement_time_msec:1,event_id:await digest('qualified:'+id)}}]};
 const url=new URL('https://www.google-analytics.com/mp/collect');url.searchParams.set('measurement_id','G-NTVQD1HRNV');url.searchParams.set('api_secret',env.GA4_PURCHASE_API_SECRET);
 let state='unknown',status=null;
 try{const response=await send(url.href,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(10000)});status=response.status;state=response.ok?'accepted':response.status>=400&&response.status<500?'rejected':'unknown';}catch{}
 await db.prepare('UPDATE tuning_qualified_outbox SET state=?,http_status=? WHERE id=?').bind(state,status,id).run();
 return state;
}
export async function reviewInquiry(req,env,{admin,setupInquiries,send=fetch}){
 const url=new URL(req.url),match=url.pathname.match(/^\/admin\/inquiries\/([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})\/review$/);
 if(!match)return null;admin(req,env);
 const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
 if(req.method!=='POST')return reply({error:'Method not allowed'},405);
 if(req.headers.get('Origin')!==url.origin)return reply({error:'Use the inquiry workspace.'},403);
 if(!req.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Use JSON.'},415);
 const text=await req.text();if(text.length>1024)return reply({error:'Request too large'},413);
 let body;try{body=JSON.parse(text);}catch{return reply({error:'Invalid review'},400);}
 if(!['qualified','spam','not_qualified'].includes(body?.state))return reply({error:'Choose a review result.'},400);
 if(body.state==='qualified'&&(body.human!==true||body.relevant!==true))return reply({error:'Confirm a real person and a suitable tuning inquiry first.'},400);
 await setupInquiries(env);
 const id=match[1],row=await env.DB.prepare('SELECT details FROM tuning_inquiries WHERE id=?').bind(id).first();
 if(!row)return reply({error:'Inquiry not found'},404);
 if(body.state==='qualified'&&(isInternalLead(JSON.parse(row.details))||await env.DB.prepare('SELECT id FROM tuning_inquiry_archive WHERE id=?').bind(id).first()))return reply({error:'Test, owner and archived inquiries cannot qualify.'},409);
 await env.DB.prepare('INSERT INTO tuning_inquiry_review(id,state,human,relevant,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state,human=excluded.human,relevant=excluded.relevant,updated_at=excluded.updated_at').bind(id,body.state,body.human===true?1:0,body.relevant===true?1:0,epoch()).run();
 const saved=await env.DB.prepare('SELECT state,human,relevant,updated_at FROM tuning_inquiry_review WHERE id=?').bind(id).first();
 if(saved?.state!==body.state)return reply({error:'Review was not saved'},503);
 const reporting=body.state==='qualified'?await reportQualifiedLead(env,id,{send}):'not_sent';
 return reply({id,state:saved.state,reviewed_at:saved.updated_at,reporting,note:reporting==='accepted'?'GA4 accepted the request; attribution is not yet proven.':reporting==='excluded'?'Review saved. No eligible consented measurement context; no event sent.':reporting==='unknown'?'Delivery outcome unknown. Do not resend.':'Review saved. Changing a review does not retract an event already reported.'});
}
