import {graphToken} from './notifications.mjs';
import {equal} from './security.mjs';
export async function productionMailRelay(req,env){
 if(new URL(req.url).pathname!=='/_production-mail')return null;
 const json=(v,s=200)=>Response.json(v,{status:s,headers:{'Cache-Control':'no-store'}});
 if(req.method!=='POST'||!env.PRODUCTION_MAIL_TOKEN||!equal(req.headers.get('Authorization'),'Bearer '+env.PRODUCTION_MAIL_TOKEN))return json({error:'Unavailable'},404);
 const raw=await req.text();if(raw.length>20000)return json({error:'Too large'},413);
 let b;try{b=JSON.parse(raw)}catch{return json({error:'Invalid payload'},400)}
 if(b.checkOnly===true){try{const token=await graphToken(env);const c=JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));return json({authentication:'ok',sent:false,tenant:c.tid,app:c.appid||c.azp,principal:c.oid,audience:c.aud,roles:c.roles||[],configuredApp:env.MS_CLIENT_ID,configuredTenant:env.MS_TENANT_ID});}catch(e){const m=String(e.message);return json({authentication:'failed',sent:false,error:m.startsWith('Microsoft sign-in rejected')?m:'Mail authentication unavailable'},502);}}
 if(b.replyTo!==undefined&&(typeof b.replyTo!=='string'||b.replyTo.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.replyTo)))return json({error:'Invalid reply address'},400);
 if(typeof b.to!=='string'||b.to.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.to)||typeof b.subject!=='string'||b.subject.length>200||typeof b.text!=='string'||b.text.length>16000||!b.text.includes('https://tbk-store-production.keith-787.workers.dev/')||!/^[a-f0-9]{64}$/.test(b.id||''))return json({error:'Invalid notification'},400);
 try{const token=await graphToken(env);const r=await fetch('https://graph.microsoft.com/v1.0/users/9ba3b506-47e6-4a6a-b058-2e86f28b0cb5/sendMail',{method:'POST',signal:AbortSignal.timeout(20000),headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({message:{subject:b.subject,...(b.replyTo?{replyTo:[{emailAddress:{address:b.replyTo}}]}:{}),body:{contentType:'Text',content:b.text},toRecipients:[{emailAddress:{address:b.to}}],internetMessageHeaders:[{name:'x-tbk-notification',value:b.id}]},saveToSentItems:true})});const detail=r.ok?{}:await r.json().catch(()=>({}));return json({accepted:r.status===202,providerStatus:r.status,providerCode:detail.error?.code||null,providerMessage:detail.error?.message||null},r.status===202?202:r.status===429?429:502);}catch{return json({error:'Mail provider unavailable; verify Sent Items before retrying'},502);}
}
