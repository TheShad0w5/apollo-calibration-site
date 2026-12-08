// The workspace owns persistence and notifications. No D1 or Microsoft credentials
// are copied into Vercel; this credential permits only validated inquiry intake.
export default {
 async fetch(request){
  if(request.method==='GET'&&new URL(request.url).searchParams.get('health')==='1'){
   if(!process.env.INQUIRY_GATEWAY_TOKEN)return Response.json({ok:false},{status:503});
   try{const r=await fetch('https://tbk-store-production.keith-787.workers.dev/api/inquiry/health',{headers:{Authorization:'Bearer '+process.env.INQUIRY_GATEWAY_TOKEN},signal:AbortSignal.timeout(5000)});return Response.json(await r.json(),{status:r.status,headers:{'Cache-Control':'no-store'}});}catch{return Response.json({ok:false},{status:503});}
  }
  if(request.method!=='POST')return Response.json({error:'Method not allowed'},{status:405});
  const origin=request.headers.get('Origin'),url=new URL(request.url);
  if(origin!==url.origin)return Response.json({error:'Submit from this website.'},{status:403});
  if(!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded'))return Response.json({error:'Unsupported form format.'},{status:415});
  if(!process.env.INQUIRY_GATEWAY_TOKEN)return Response.json({error:'Inquiry service unavailable. Please email keith@tunedbykeith.com.'},{status:503});
  const text=await request.text();
  if(Buffer.byteLength(text)>65536)return Response.json({error:'Inquiry is too large.'},{status:413});
  const form=new URLSearchParams(text);
  // Native no-JavaScript form submissions still save, but never create an Ads receipt.
  if(!form.get('submission_id'))form.set('submission_id',crypto.randomUUID());
  try{
   const upstream=await fetch('https://tbk-store-production.keith-787.workers.dev/api/inquiry',{method:'POST',headers:{Authorization:'Bearer '+process.env.INQUIRY_GATEWAY_TOKEN,'Content-Type':'application/x-www-form-urlencoded',Origin:origin,'X-Inquiry-IP':request.headers.get('x-vercel-forwarded-for')||request.headers.get('x-forwarded-for')||'unknown'},body:form.toString(),signal:AbortSignal.timeout(12000)});
   const data=await upstream.json();
   if(request.headers.get('accept')?.includes('text/html')&&upstream.ok&&data.saved)return Response.redirect(url.origin+'/inquiry-received.html',303);
   return Response.json(data,{status:upstream.status,headers:{'Cache-Control':'no-store'}});
  }catch{return Response.json({error:'Could not reach the inquiry service. Please retry or email keith@tunedbykeith.com.'},{status:503});}
 }
};
