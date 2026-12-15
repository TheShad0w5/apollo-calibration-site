const limits={name:100,email:254,vehicle:200,message:5000,service:200,business:200,phone:40,location:200,facility:250,preferred_dates:250,vehicle_count:3,dyno_access:500,ecu:200,tuning_system:200,tuning_route:200,tuning_interest:300,configuration:3000,platform:200,platform_details:1000,fuel:200,modifications:3000,wideband_setup:1000,flex_fuel_setup:1000,current_tune:1000,known_issues:3000,reported_source:300,vehicle_generation:100,inquiry_reference:200,inquiry_page:250,landing_page:250,service_page:250,build_source:200,utm_source:200,utm_medium:200,utm_campaign:250,utm_content:250,utm_term:250,ad_campaign_id:100,ad_group_id:100,ad_id:100,ad_keyword:250,ad_match_type:50,ad_network:50,ad_device:50};
Object.assign(limits,{website_test:100,ads_network:50,ads_device:50,ads_matchtype:50,hardware_option:150,service_finder_selections:1500,attribution_source:200,attribution_medium:200,attribution_campaign:250,attribution_content:250,attribution_vehicle:200,attribution_build:200});
import {leadReviewSchema,claimInquiryMeasurement,reviewInquiry} from './lead-review.mjs';
export const inquirySchema=[
 ...leadReviewSchema,
 `CREATE TABLE IF NOT EXISTS tuning_inquiry_archive(id TEXT PRIMARY KEY,archived_at TEXT NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS tuning_inquiries(id TEXT PRIMARY KEY,details TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),notified_at TEXT)`,
 `CREATE TABLE IF NOT EXISTS tuning_inquiry_delivery(id TEXT PRIMARY KEY,state TEXT NOT NULL DEFAULT 'queued',attempts INTEGER NOT NULL DEFAULT 0,next_attempt INTEGER NOT NULL DEFAULT 0,provider_status INTEGER,error TEXT)`,
 `CREATE TABLE IF NOT EXISTS tuning_inquiry_limits(key TEXT PRIMARY KEY,count INTEGER NOT NULL)`
];
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const now=()=>Math.floor(Date.now()/1000);
export async function setupInquiries(env){for(const sql of inquirySchema)await env.DB.prepare(sql).run();}
export function readInquiry(form){
 const details={};
 for(const [key,max]of Object.entries(limits)){const value=(form.get(key)||'').trim();if(value.length>max)return null;if(value)details[key]=value;}
 if(!details.name||!details.vehicle||!details.message||details.message.length<10||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email||''))return null;
 if(details.vehicle_count&&!/^(?:[1-9][0-9]?|100)$/.test(details.vehicle_count))return null;
 return details;
}
async function digest(value){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),v=>v.toString(16).padStart(2,'0')).join('');}
export async function dispatchInquiry(env,id){
 const inquiry=await env.DB.prepare('SELECT id,details,notified_at FROM tuning_inquiries WHERE id=?').bind(id).first();
 if(!inquiry||inquiry.notified_at)return {state:inquiry?'accepted':'missing'};
 if(!env.MAILER||!env.PRODUCTION_MAIL_TOKEN)return {state:'queued'};
 const claimed=await env.DB.prepare("UPDATE tuning_inquiry_delivery SET state='sending',attempts=attempts+1,error=NULL WHERE id=? AND state IN ('queued','retry') AND next_attempt<=? RETURNING attempts").bind(id,now()).first();
 if(!claimed)return {state:'already_claimed'};
 const details=JSON.parse(inquiry.details);
 const summary=Object.entries(details).map(([k,v])=>k.replaceAll('_',' ')+': '+v).join('\n');
 const brief=summary.length>14000?summary.slice(0,14000)+'\n[Full project details are saved in the workspace.]':summary;
 let response;
 try{
  response=await env.MAILER.fetch('https://mail.internal/_production-mail',{method:'POST',headers:{Authorization:'Bearer '+env.PRODUCTION_MAIL_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({to:'keith@tunedbykeith.com',replyTo:details.email,subject:'Tuned by Keith | New inquiry — '+details.name.replace(/[\r\n\x00-\x1f]/g,' ').slice(0,100),text:'A website inquiry was saved in your tuning workspace.\n\nInquiry: '+id+'\n\n'+brief+'\n\nReview inquiries: https://tbk-store-production.keith-787.workers.dev/inquiries\nReply to customer: '+details.email,id:await digest('tuning-inquiry:'+id)})});
 }catch{
  await env.DB.prepare("UPDATE tuning_inquiry_delivery SET state='uncertain',error='Mail transport interrupted; check Sent Items before retrying' WHERE id=?").bind(id).run();
  return {state:'uncertain'};
 }
 if(response.status===202){
  await env.DB.batch([env.DB.prepare("UPDATE tuning_inquiries SET notified_at=datetime('now') WHERE id=?").bind(id),env.DB.prepare("UPDATE tuning_inquiry_delivery SET state='accepted',provider_status=202 WHERE id=?").bind(id)]);
  return {state:'accepted'};
 }
 const state=response.status===429&&claimed.attempts<5?'retry':response.status>=500?'uncertain':'failed';
 await env.DB.prepare('UPDATE tuning_inquiry_delivery SET state=?,provider_status=?,next_attempt=?,error=? WHERE id=?').bind(state,response.status,now()+300,'Mailer response '+response.status+(state==='uncertain'?'; check Sent Items before retrying':''),id).run();
 return {state};
}
export async function processInquiryQueue(env){
 // A previous invocation may have reached Microsoft before losing its connection.
 // Never automatically resend an ambiguous send.
 await env.DB.prepare('DELETE FROM tuning_inquiry_limits WHERE key < ?').bind((Math.floor(now()/3600)-1)+':').run();
 const pending=await env.DB.prepare("SELECT d.id FROM tuning_inquiry_delivery d JOIN tuning_inquiries i ON i.id=d.id WHERE d.state IN ('queued','retry') AND d.next_attempt<=? AND i.notified_at IS NULL ORDER BY i.created_at LIMIT 10").bind(now()).all();
 for(const {id}of pending.results)await dispatchInquiry(env,id);
}
export async function submitInquiry(req,env,ctx){
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 const origin=req.headers.get('Origin');
 if(!origin||!/^https:\/\/(?:www\.tunedbykeith\.com|tunedbykeith\.com|tuned-by-keith-[a-z0-9-]+-theshad0w5s-projects\.vercel\.app)$/.test(origin))return json({error:'Submit from the Tuned by Keith website.'},403);
 if(!req.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded'))return json({error:'Unsupported form format.'},415);
 if(Number(req.headers.get('Content-Length'))>65536)return json({error:'Inquiry is too large.'},413);
 const text=await req.text();if(new TextEncoder().encode(text).length>65536)return json({error:'Inquiry is too large.'},413);
 const form=new URLSearchParams(text),id=form.get('submission_id')||'',details=readInquiry(form);
 if(form.get('_honey')||!details||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id))return json({error:'Check your name, email, vehicle and project details.'},400);
 const payload=JSON.stringify(details);
 try{
  await setupInquiries(env);
  const existing=await env.DB.prepare('SELECT details FROM tuning_inquiries WHERE id=?').bind(id).first();
  if(existing){if(existing.details!==payload)return json({error:'Retry with a new submission.'},409);try{await claimInquiryMeasurement(env,id,form);}catch{}return json({saved:true,inquiryId:id});}
  const window=Math.floor(now()/3600),ip=await digest(req.headers.get('X-Inquiry-IP')||'unknown'),email=await digest(details.email.toLowerCase());
  for(const [key,limit]of [[window+':ip:'+ip,15],[window+':email:'+email,5],[window+':global',250]]){
   const r=await env.DB.prepare('INSERT INTO tuning_inquiry_limits(key,count) VALUES(?,1) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').bind(key).first();
   if(r.count>limit)return json({error:'Too many inquiries. Please email keith@tunedbykeith.com.'},429);
  }
  await env.DB.batch([
   env.DB.prepare('INSERT INTO tuning_inquiries(id,details) VALUES(?,?) ON CONFLICT(id) DO NOTHING').bind(id,payload),
   env.DB.prepare("INSERT INTO tuning_inquiry_delivery(id) VALUES(?) ON CONFLICT(id) DO NOTHING").bind(id)
  ]);
  const saved=await env.DB.prepare('SELECT details FROM tuning_inquiries WHERE id=?').bind(id).first();
  if(!saved)throw Error('Readback failed');
  if(saved.details!==payload)return json({error:'Retry with a new submission.'},409);
 }catch{return json({error:'Your inquiry could not be saved. Please try again or email keith@tunedbykeith.com.'},503);}
 // Optional measurement must never prevent the committed inquiry delivery.
 try{await claimInquiryMeasurement(env,id,form);}catch{}
 // The response and notification are both downstream of the committed readback.
 const delivery=dispatchInquiry(env,id).catch(()=>{});
 if(ctx?.waitUntil)ctx.waitUntil(delivery);else await delivery;
 return json({saved:true,inquiryId:id});
}
export async function inquiryRoute(req,env,ctx,{admin,equal}){
 const review=await reviewInquiry(req,env,{admin,setupInquiries});if(review)return review;
 const p=new URL(req.url).pathname;
 if(p==='/api/inquiry/health'){
  if(!env.INQUIRY_GATEWAY_TOKEN||!equal(req.headers.get('Authorization'),'Bearer '+env.INQUIRY_GATEWAY_TOKEN))return json({error:'Unavailable'},404);
  if(req.method!=='GET')return json({error:'Method not allowed'},405);
  try{await env.DB.prepare('SELECT 1 AS ok').first();return json({ok:!!(env.MAILER&&env.PRODUCTION_MAIL_TOKEN),database:'available',mailer:env.MAILER&&env.PRODUCTION_MAIL_TOKEN?'configured':'missing'});}catch{return json({ok:false,database:'unavailable'},503);}
 }
 if(p==='/api/inquiry'){
  if(!env.INQUIRY_GATEWAY_TOKEN||!equal(req.headers.get('Authorization'),'Bearer '+env.INQUIRY_GATEWAY_TOKEN))return json({error:'Unavailable'},404);
  return submitInquiry(req,env,ctx);
 }
 if(p==='/api/inquiry/receipt'){
  if(!env.INQUIRY_GATEWAY_TOKEN||!equal(req.headers.get('Authorization'),'Bearer '+env.INQUIRY_GATEWAY_TOKEN))return json({error:'Unavailable'},404);
  const id=new URL(req.url).searchParams.get('id');
  if(req.method!=='GET'||!/^[a-f0-9-]{36}$/.test(id||''))return json({error:'Invalid receipt'},400);
  const row=await env.DB.prepare('SELECT i.id,i.created_at,i.notified_at,d.state AS email_state,d.attempts,d.provider_status FROM tuning_inquiries i LEFT JOIN tuning_inquiry_delivery d ON d.id=i.id WHERE i.id=?').bind(id).first();
  return json(row||{error:'Not found'},row?200:404);
 }
 const archiveMatch=p.match(/^\/admin\/inquiries\/([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})\/archive$/);
 if(archiveMatch){
  admin(req,env);
  if(req.method!=='POST')return json({error:'Method not allowed'},405);
  if(req.headers.get('Origin')!==new URL(req.url).origin)return json({error:'Use the inquiry workspace.'},403);
  if(!req.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Use JSON.'},415);
  let body;try{body=await req.json();}catch{return json({error:'Invalid archive request.'},400);}
  if(!body||typeof body.archived!=='boolean')return json({error:'Choose archive or restore.'},400);
  await setupInquiries(env);
  const id=archiveMatch[1],exists=await env.DB.prepare('SELECT id FROM tuning_inquiries WHERE id=?').bind(id).first();
  if(!exists)return json({error:'Inquiry not found.'},404);
  if(body.archived)await env.DB.prepare("INSERT INTO tuning_inquiry_archive(id,archived_at) VALUES(?,strftime('%Y-%m-%dT%H:%M:%fZ','now')) ON CONFLICT(id) DO NOTHING").bind(id).run();
  else await env.DB.prepare('DELETE FROM tuning_inquiry_archive WHERE id=?').bind(id).run();
  const saved=await env.DB.prepare('SELECT archived_at FROM tuning_inquiry_archive WHERE id=?').bind(id).first();
  if(Boolean(saved)!==body.archived)return json({error:'Archive change could not be saved. Refresh and try again.'},503);
  return json({id,archived:!!saved,archived_at:saved?.archived_at||null});
 }
 if(p==='/admin/inquiries'){
  admin(req,env);
  if(req.method!=='GET')return json({error:'Method not allowed'},405);
  await setupInquiries(env);
  const view=new URL(req.url).searchParams.get('view')||'active';
  if(!['active','archived','all'].includes(view))return json({error:'Invalid inquiry view.'},400);
  const filter=view==='active'?' WHERE a.id IS NULL':view==='archived'?' WHERE a.id IS NOT NULL':'';
  const rows=await env.DB.prepare('SELECT i.*,a.archived_at,r.state AS review_state,r.updated_at AS reviewed_at,q.state AS qualified_reporting,d.state AS email_state,d.attempts,d.provider_status,d.error FROM tuning_inquiries i LEFT JOIN tuning_inquiry_archive a ON a.id=i.id LEFT JOIN tuning_inquiry_review r ON r.id=i.id LEFT JOIN tuning_qualified_outbox q ON q.id=i.id LEFT JOIN tuning_inquiry_delivery d ON d.id=i.id'+filter+' ORDER BY i.created_at DESC LIMIT 100').all();
  return json({inquiries:rows.results.map(r=>({...r,details:JSON.parse(r.details)}))});
 }
 if(p==='/inquiries'&&req.method==='GET')return new Response(inquiriesHtml,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"}});
 if(p==='/inquiries.js'&&req.method==='GET')return new Response(inquiriesJs,{headers:{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'}});
 return null;
}
export const inquiriesHtml=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Website inquiries | Tuned by Keith</title><link rel="stylesheet" href="/store.css"><body><header><a class="brand" href="/manage">TUNED BY KEITH<small>WEBSITE INQUIRIES</small></a><nav><a href="/manage">Orders</a> <a href="/tuning">Logs &amp; revisions</a> <a href="/notifications">Email outbox</a></nav></header><main><section class="hero admin-hero"><h1>Website inquiries</h1><p>Saved customer questions and project details. Email delivery does not affect whether an inquiry is saved.</p></section><section class="panel"><form id="inquiry-login"><label>Admin password<input id="password" type="password" required autocomplete="current-password"></label><label class="check"><input id="remember" type="checkbox">Keep me signed in for 30 days</label><button>Sign in</button></form><p id="status" role="status"></p><div id="inquiry-controls" hidden><label>Show inquiries<select id="inquiry-view"><option value="active">Active inquiries</option><option value="archived">Archived inquiries</option><option value="all">All inquiries</option></select></label><button id="refresh" type="button">Refresh inquiries</button></div><div id="inquiries"></div></section></main><script src="/inquiries.js" defer></script></body></html>`;
export const inquiriesJs="const $=s=>document.querySelector(s);\nconst node=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};\nlet loadVersion=0;\nconst reviewLabels={pending:'Needs review',qualified:'Qualified',spam:'Spam',not_qualified:'Not a fit'};\nconst reportingLabels={\n accepted:'GA4 received the event request. Google Ads attribution is not confirmed.',\n excluded:'No event sent. This inquiry did not have eligible consented tracking.',\n rejected:'GA4 rejected the event request. No automatic retry.',\n unknown:'GA4 delivery could not be confirmed. No automatic retry.',\n sending:'The event request is in progress or its outcome is not yet recorded.',\n not_sent:'No new event sent for this review.',\n unrecorded:'No GA4 event send is recorded for this inquiry.'\n};\nfunction inquiryComposer(inquiry){\n const {name,email,vehicle,message}=inquiry.details;\n const fromLine='Inquiry from '+name+' ('+email+')';\n const context=[fromLine,vehicle,message||''].filter(Boolean).join('\\n');\n const excerpt=Array.from(context).slice(0,650).join('');\n const quoted=excerpt.split('\\n').map(line=>'> '+line).join('\\n');\n const body='\\n\\nOn your Tuned by Keith website inquiry:\\n'+quoted+(context!==excerpt?'\\n> [Excerpt. Full inquiry is in the workspace.]':'');\n const link=node('a','Start email with inquiry');\n link.href='mailto:'+encodeURIComponent(email)+'?subject='+encodeURIComponent('Tuned by Keith inquiry'+(vehicle?' | '+vehicle:''))+'&body='+encodeURIComponent(body);\n const panel=node('div');const actions=node('p');actions.append(link);\n const copy=node('button','Copy full inquiry');copy.type='button';\n const note=node('p');note.setAttribute('role','status');\n copy.addEventListener('click',async()=>{\n  try{await navigator.clipboard.writeText(context);note.textContent='Full inquiry copied.';}\n  catch{note.textContent='Clipboard unavailable. You can select and copy the inquiry below.';}\n });\n actions.append(' ',copy);\n panel.append(actions,node('p','This starts a new email with the original submission. If you’ve already emailed the customer, find that conversation in your mail app and reply there. No previous emails are stored on this page.'),note);\n return panel;\n}\nfunction renderLeadReview(item,inquiry,receipt){\n const box=node('section');box.className='panel';box.dataset.leadReview='';\n const current=Object.hasOwn(reviewLabels,inquiry.review_state)?inquiry.review_state:'pending';\n const heading=node('h3','Lead review: '+reviewLabels[current]);heading.tabIndex=-1;\n box.append(heading);\n if(current!=='pending'){\n  let reviewText='Review saved';\n  if(inquiry.reviewed_at)reviewText+=' · '+new Date(inquiry.reviewed_at*1000).toLocaleString();\n  const result=node('p',reviewText+'. No customer email was sent by this review.');\n  result.setAttribute('role','status');box.append(result);\n  const historical=inquiry.qualified_reporting;\n  const reported=historical||receipt?.reporting||(current==='qualified'?'unrecorded':'not_sent');\n  box.append(node('p','Analytics: '+(reportingLabels[reported]||reportingLabels.unrecorded)));\n  if(historical&&current!=='qualified')box.append(node('p','Changing the review does not retract any previously sent event.'));\n  const next=node('p');\n  if(inquiry.archived_at)next.textContent='Next: restore this inquiry to review it again.';\n  else if(current==='qualified')next.textContent='Next: follow up with the customer to confirm the setup or send a quote.';\n  else next.textContent='Next: no reply needed. You can archive this inquiry to clear it from the active list.';\n  box.append(next);\n }\n const previous=item.querySelector('[data-lead-review]');\n if(previous)previous.replaceWith(box);else item.append(box);\n function focusResult(){heading.focus();}\n if(inquiry.archived_at)return focusResult;\n const controls=node('div');\n if(current!=='pending'){\n  const edit=node('button','Change review');edit.type='button';controls.hidden=true;\n  edit.addEventListener('click',()=>{controls.hidden=false;edit.hidden=true;human.focus();});box.append(edit);\n }\n box.append(controls);\n controls.append(node('p','Check both boxes to qualify this inquiry. Saving a review does not email the customer or create an order.'));\n const human=document.createElement('input');human.type='checkbox';\n const fit=document.createElement('input');fit.type='checkbox';\n const humanLabel=node('label');humanLabel.className='check';humanLabel.append(human,document.createTextNode('I verified this is a real person.'));\n const fitLabel=node('label');fitLabel.className='check';fitLabel.append(fit,document.createTextNode('This is a suitable tuning inquiry.'));\n controls.append(humanLabel,fitLabel);\n const feedback=node('p');feedback.setAttribute('role','status');\n const buttons=[];\n let saving=false;\n function sync(){buttons.forEach((b,i)=>b.disabled=saving||(i===0&&(!human.checked||!fit.checked)));}\n for(const[state,label]of [['qualified','Mark qualified'],['spam','Mark as spam'],['not_qualified','Not a suitable lead']]){\n  const button=node('button',label);button.type='button';buttons.push(button);\n  button.addEventListener('click',async()=>{\n   if(saving||(state==='qualified'&&(!human.checked||!fit.checked)))return;\n   saving=true;sync();feedback.textContent='Saving review…';\n   try{\n    const response=await fetch('/admin/inquiries/'+encodeURIComponent(inquiry.id)+'/review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({state,human:human.checked,relevant:fit.checked})});\n    const result=await response.json();\n    if(!response.ok||result.state!==state)throw Error(result.error||'Review could not be confirmed. Refresh this inquiry before retrying.');\n    if(result.reporting!=='not_sent'&&result.reporting!=='excluded')inquiry.qualified_reporting=result.reporting;\n    inquiry.review_state=state;inquiry.reviewed_at=result.reviewed_at||null;\n    renderLeadReview(item,inquiry,result)();\n   }catch(error){feedback.textContent=error.message||'Could not confirm the review. Refresh this inquiry before retrying.';saving=false;sync();}\n  });controls.append(button);\n }\n human.onchange=fit.onchange=sync;sync();\n controls.append(feedback);\n return focusResult;\n}\nasync function load(){\n const version=++loadVersion;\n  const view=$('#inquiry-view').value,r=await fetch('/admin/inquiries?view='+encodeURIComponent(view));\n  if(version!==loadVersion)return;\n  if(r.status===401){$('#status').textContent='Sign in with your workspace password.';$('#inquiry-login').hidden=false;$('#inquiry-controls').hidden=true;$('#inquiries').replaceChildren();return;}\n  const d=await r.json();if(version!==loadVersion)return;if(!r.ok)throw Error(d.error||'Could not load inquiries');\n  $('#inquiry-login').hidden=true;$('#inquiry-controls').hidden=false;\n  $('#status').textContent=d.inquiries.length+' '+view+' inquiries'+(d.inquiries.length===100?' (latest 100)':'');\n  const list=$('#inquiries');list.replaceChildren();\n  if(!d.inquiries.length)list.append(node('p',view==='archived'?'No archived inquiries.':'No '+view+' inquiries.'));\n  for(const inquiry of d.inquiries){\n   const item=node('article');item.className='panel';\n   item.append(node('h2',inquiry.details.name),node('p',inquiry.details.vehicle),node('p',new Date(inquiry.created_at).toLocaleString()+' · Email: '+(inquiry.email_state||(inquiry.notified_at?'accepted':'pending'))));\n   if(inquiry.archived_at)item.append(node('p','Archived '+new Date(inquiry.archived_at).toLocaleString()));\n    if(!inquiry.archived_at)item.append(inquiryComposer(inquiry));\n   const action=node('button',inquiry.archived_at?'Restore inquiry':'Archive inquiry');action.type='button';\n   const feedback=node('p');feedback.setAttribute('role','status');\n   action.addEventListener('click',async()=>{\n    action.disabled=true;feedback.textContent='Saving…';\n    try{\n     const archived=!inquiry.archived_at;\n     const r=await fetch('/admin/inquiries/'+encodeURIComponent(inquiry.id)+'/archive',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({archived})});\n     const saved=await r.json();if(!r.ok||saved.archived!==archived)throw Error(saved.error||'Could not save this change.');\n     await load();$('#status').textContent=(archived?'Inquiry archived. ':'Inquiry restored. ')+$('#status').textContent;\n    }catch(e){feedback.textContent=e.message;action.disabled=false;}\n   });item.append(action,feedback);renderLeadReview(item,inquiry);\n   const dl=node('dl');for(const[label,value]of Object.entries(inquiry.details))dl.append(node('dt',label.replaceAll('_',' ')),node('dd',value));\n   item.append(dl,node('small','Inquiry '+inquiry.id));if(inquiry.error)item.append(node('p',inquiry.error));list.append(item);\n  }\n}\n$('#inquiry-login').addEventListener('submit',async event=>{\n event.preventDefault();event.submitter.disabled=true;\n try{const input=$('#password');const r=await fetch('/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:input.value,remember:$('#remember').checked})});input.value='';if(!r.ok)throw Error((await r.json()).error||'Sign-in failed');await load();}\n catch(e){$('#status').textContent=e.message;}finally{event.submitter.disabled=false;}\n});\n$('#refresh').onclick=()=>load().catch(e=>$('#status').textContent=e.message);\n$('#inquiry-view').onchange=()=>load().catch(e=>$('#status').textContent=e.message);\nload().catch(e=>$('#status').textContent=e.message);\n";
