const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'"};
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export async function conversionDiagnostics(req,env,{admin,ensurePurchaseSchema,send=fetch}){
 const u=new URL(req.url);if(u.pathname!=='/admin/analytics/verify')return null;
 admin(req,env);
 if(!['GET','POST'].includes(req.method))return new Response('Method not allowed',{status:405,headers:{...headers,Allow:'GET, POST'}});
 await ensurePurchaseSchema(env.DB);
 let receipt=null;
 if(req.method==='POST'){
  if(req.headers.get('Origin')!==u.origin)return new Response('Same-origin request required',{status:403,headers});
  if(!req.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded'))return new Response('Unsupported request',{status:415,headers});
  const b=await req.text();if(b.length>100||new URLSearchParams(b).get('action')!=='diagnostic')return new Response('Invalid request',{status:400,headers});
  if(env.GA4_PURCHASE_ENABLED!=='true'||!env.GA4_PURCHASE_API_SECRET)return new Response('Reporting not configured',{status:503,headers});
  const now=Math.floor(Date.now()/1000),bucket='conversion-diagnostic:'+Math.floor(now/60);
  const gate=await env.DB.prepare('INSERT OR IGNORE INTO analytics_context_limits(digest,n,expires) VALUES(?,1,?) RETURNING digest').bind(bucket,now+120).first();
  if(!gate)return new Response('A diagnostic was already requested this minute. Check GA4 DebugView before trying again.',{status:429,headers});
  const diagnosticId=crypto.randomUUID();
  const payload={client_id:'1.'+now,consent:{ad_user_data:'DENIED',ad_personalization:'DENIED'},events:[{name:'test_tracking_diagnostic',params:{session_id:now,engagement_time_msec:1,debug_mode:true,diagnostic_id:diagnosticId,diagnostic_origin:'admin_verification'}}]};
  const url=new URL('https://www.google-analytics.com/mp/collect');url.searchParams.set('measurement_id','G-NTVQD1HRNV');url.searchParams.set('api_secret',env.GA4_PURCHASE_API_SECRET);
  try{const r=await send(url.href,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(10000)});receipt={diagnosticId,event:'test_tracking_diagnostic',httpStatus:r.status,note:'HTTP receipt is not proof of GA4 processing. Find this diagnostic ID in GA4 DebugView. This is not an inquiry or purchase.'};}
  catch{receipt={diagnosticId,note:'Transport outcome unknown. Do not automatically resend; check DebugView.'};}
 }
 const all=async(sql,...args)=>(await env.DB.prepare(sql).bind(...args).all()).results;
 const snapshot={outbox:await all('SELECT state,count(*) AS count FROM analytics_purchase_outbox GROUP BY state'),contexts:await all('SELECT count(*) AS retained,sum(request_id IS NOT NULL) AS claimed,sum(revoked=1) AS revoked FROM analytics_purchase_context'),recentCheckoutCoverage:await all("SELECT r.status,count(*) AS requests,sum(c.request_id IS NOT NULL) AS retained_measurement_context FROM customer_requests r LEFT JOIN analytics_purchase_context c ON c.request_id=r.id WHERE r.created>=? GROUP BY r.status",Math.floor(Date.now()/1000)-30*86400),note:'Contexts are consented, expire and are pruned. Missing retained context cannot establish whether a historical customer declined, was blocked, used another route, or already completed reporting. No customer details are shown.'};
 return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Conversion verification | Tuned by Keith</title><main><h1>Conversion verification</h1><p>Private reporting diagnostics. No customer files, messages or payments are changed.</p>'+(receipt?'<h2>Diagnostic receipt</h2><pre>'+escape(JSON.stringify(receipt,null,2))+'</pre>':'')+'<h2>Reporting coverage</h2><pre>'+escape(JSON.stringify(snapshot,null,2))+'</pre><h2>Verify GA4 ingestion</h2><p>This sends one explicitly named test_tracking_diagnostic event using the production sender credentials. It contains synthetic identifiers only and is not a key event, inquiry or purchase. Confirm the matching diagnostic ID in GA4 DebugView.</p><form method="post"><input type="hidden" name="action" value="diagnostic"><button>Send one diagnostic event</button></form></main></html>',{headers});
}

