(() => {
 document.querySelectorAll('form[data-workspace-inquiry]').forEach(form=>{
  const button=form.querySelector('button[type="submit"],button:not([type]),input[type="submit"]');
  let status=form.querySelector('[data-inquiry-status]');
  if(!status){status=document.createElement('p');status.dataset.inquiryStatus='true';status.setAttribute('role','status');status.setAttribute('aria-live','polite');form.append(status);}
  // Keep only the generated reference and retry metadata. Never store the form.
  const storageKey='tbk-inquiry-retry:'+location.pathname;
  const referenceFormat=/^TBK-\d{8}-[A-F0-9]{8}-(?:[A-F0-9]{4}-){3}[A-F0-9]{12}$/;
  let attempt,confirmed=false;
  function newId(){
   if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
   const b=crypto.getRandomValues(new Uint8Array(16));
   b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;
   const hex=Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
   return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
  }
  // Optional labels can change while a save is pending. Preserve the customer's
  // submission ID across retries with the same request and a different choice.
  const campaignKeys=['utm_source','utm_medium','utm_campaign','utm_content',
   'attribution_source','attribution_medium','attribution_campaign','attribution_content'];
  const analyticsKeys=[...campaignKeys,'landing_page','service_page','attribution_vehicle','attribution_build'];
  const adsKeys=['utm_term','ads_device','ads_network','ads_matchtype'];
  function permission(){
   // This snapshot can only narrow while a save is pending. A fresh choice
   // must never give credit to a previously unmeasured or retried request.
   let analytics=false,ads=false,openai=false;
   try{
    const q=new URLSearchParams(location.search);
    analytics=localStorage.getItem('tbk-analytics-choice')==='yes'&&navigator.doNotTrack!=='1'&&navigator.globalPrivacyControl!==true&&
     localStorage.getItem('tbk-owner-exclude-v1')!=='1'&&sessionStorage.getItem('tbk-measurement-test')!=='1'&&
     q.get('tbk_owner')!=='1'&&q.get('tbk_test')!=='1'&&!(q.get('utm_source')==='qa'&&q.get('utm_medium')==='test');
    ads=analytics&&localStorage.getItem('tbk-ad-measurement-choice')==='yes';
    openai=ads&&localStorage.getItem('tbk-openai-ad-measurement-v1')==='yes';
   }catch{analytics=ads=openai=false;}
   return {analytics,ads,openai};
  }
  let activeScope = null;
  function restrictScope() {
   if(!activeScope)return;
   const current=permission();
   let changed=false;
   for(const k of ['analytics','ads','openai']){
    if(activeScope[k]&&!current[k]){activeScope[k]=false;changed=true;}
   }
   if(changed&&attempt?.scope===activeScope){
    try{sessionStorage.setItem(storageKey,JSON.stringify(attempt))}catch{}
   }
  }
  window.addEventListener('storage',restrictScope);
  document.addEventListener('click',e=>{
   if(e.target.closest?.('#tbk-analytics-choice button[data-choice]'))restrictScope();
  });
  function trimMeasurement(fields,{analytics,ads,openai}){
   if(!analytics)for(const k of analyticsKeys)fields.delete(k);
   if(!ads)for(const k of [...adsKeys,'measurement_ads','measurement_token'])fields.delete(k);
   if(!openai&&fields.get('utm_source')==='chatgpt'&&fields.get('utm_medium')==='paid'){
    for(const k of campaignKeys)fields.delete(k);
   }
  }
  async function fingerprint(input,legacy=false){
   const fields=new URLSearchParams(input);
   if(!legacy)for(const k of [...analyticsKeys,...adsKeys])fields.delete(k);
   const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(fields.toString()));
   return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  }
  function showReference(value){
   const field=form.querySelector('input[type="hidden"][name="inquiry_reference"]');
   if(!field||!referenceFormat.test(value))return;
   field.value=value;
   const hint=form.querySelector('#inquiry-reference');
   if(hint)hint.textContent='Your inquiry reference: '+value;
  }
  function freshReference(){return 'TBK-'+new Date().toISOString().slice(0,10).replace(/-/g,'')+'-'+newId().toUpperCase()}
  async function prepare(fields){
   let old=attempt;
   if(!old)try{old=JSON.parse(sessionStorage.getItem(storageKey)||'null')}catch{}
   const now=Date.now(),age=now-old?.time;
   const reusable=old&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(old.id)&&age>=0&&age<86400000;
   let reference=fields.get('inquiry_reference');
   const shop=form.id==='tune-intake'&&referenceFormat.test(reference);
   const retry=new URLSearchParams(fields);
   // Shop issues a fresh reference on reload. Restore it only if every
   // other field also matches the exact body of the unconfirmed request.
   if(reusable&&shop&&referenceFormat.test(old.reference))retry.set('inquiry_reference',old.reference);
   if(reusable&&(old.fingerprint===await fingerprint(retry)||(!old.core&&old.fingerprint===await fingerprint(retry,true)))){
    if(shop&&referenceFormat.test(old.reference)){fields.set('inquiry_reference',old.reference);showReference(old.reference)}
    // Unconfirmed older submissions lack permission evidence. Keep their ID
    // for safe retries but never acquire optional credit retrospectively.
    for(const k of ['analytics','ads','openai'])activeScope[k]=activeScope[k]&&old.scope?.[k]===true;
    old.scope=activeScope;
    try{sessionStorage.setItem(storageKey,JSON.stringify(old))}catch{}
    return old;
   }
   if(shop&&old?.reference===reference){
    reference=freshReference();fields.set('inquiry_reference',reference);showReference(reference);
   }
   const record={id:newId(),fingerprint:await fingerprint(fields),time:now,core:true,scope:activeScope};
   if(shop)record.reference=reference;
   try{sessionStorage.setItem(storageKey,JSON.stringify(record))}catch{}
   return record;
  }
  function recover(message){
   activeScope=null;
   button.disabled=false;status.textContent=message;
   status.tabIndex=-1;status.focus();
  }
  window.addEventListener('pageshow',event=>{
   if(!event.persisted||!confirmed)return;
   confirmed=false;button.disabled=false;status.textContent='Your previous inquiry was saved.';
   try{if(form.id==='tune-intake')showReference(freshReference())}catch{}
  });
  form.addEventListener('submit',async event=>{
   event.preventDefault();if(button.disabled)return;button.disabled=true;
   activeScope=permission();
   let fields;
   try{
    fields=new URLSearchParams(new FormData(form));
    fields.delete('_next');fields.delete('_template');fields.delete('_subject');fields.delete('submission_id');
    fields.set('inquiry_page',location.pathname);
    status.textContent='Saving your inquiry…';
    attempt=await prepare(fields);
   }catch{
    recover('Your inquiry was not sent. Your details are still here. Retry in an updated browser or email keith@tunedbykeith.com.');return;
   }
   const submissionId=attempt.id;fields.set('submission_id',submissionId);
   // Reuse the existing anonymous, revocable measurement context. Saving a
   // form never qualifies it. Tokens never enter email, URLs or form details.
   const preparation={};
   restrictScope();
   if(activeScope.ads)window.dispatchEvent(new CustomEvent('tuning_inquiry_prepare',{detail:preparation}));
   try{const token=await preparation.measurement;if(/^[a-f0-9]{64}$/.test(token||'')){fields.set('measurement_token',token);fields.set('measurement_ads','yes');}}catch{}
   try{
    // Recheck after awaiting the optional context, immediately before sending.
    restrictScope();
    trimMeasurement(fields,activeScope);
    const controller=typeof AbortController==='function'?new AbortController():null;
    const timer=controller?setTimeout(()=>controller.abort(),30000):null;
    let response,result;
    try{
     response=await fetch(form.action,{method:'POST',body:fields,headers:{Accept:'application/json'},signal:controller?.signal});
     result=await response.json();
    }finally{if(timer!==null)clearTimeout(timer)}
    if(response.status===409)throw Error('An earlier inquiry may already be saved. Please email keith@tunedbykeith.com to check before submitting again.');
    if(!response.ok||result.saved!==true||result.inquiryId!==submissionId)throw Error(result.error||'Your inquiry could not be saved. Please retry or email keith@tunedbykeith.com.');
   }catch(error){recover(error instanceof TypeError||error instanceof SyntaxError||error.name==='AbortError'?'We could not confirm the save. Your details are still here. Retry without changing them or email keith@tunedbykeith.com.':error.message);return;}
   restrictScope();
   const {analytics:analyticsAtSave,ads:adsAtSave,openai:openAIAtSave}=activeScope;
   activeScope=null;
   const source=new URLSearchParams(location.search),destination=new URL('/inquiry-received.html',location.origin);
   let internal=source.get('tbk_test')==='1'||source.get('tbk_owner')==='1'||source.get('utm_source')==='qa'&&source.get('utm_medium')==='test';
   try{internal=internal||sessionStorage.getItem('tbk-measurement-test')==='1'||localStorage.getItem('tbk-owner-exclude-v1')==='1';}catch{}
   if(internal)destination.searchParams.set('tbk_test','1');
   try{sessionStorage.removeItem(storageKey);sessionStorage.setItem('tbk-inquiry-pending',JSON.stringify({time:Date.now(),receipt:submissionId,workspace_saved:true,analyticsAtSave,adsAtSave,inquiry_page:location.pathname,build_source:analyticsAtSave?source.get('build'):null}));destination.searchParams.set('inquiry_receipt',submissionId);}catch{}
   // Share only the classification locally. No vehicle or customer text in pixels.
   const subaruSetup=/\b(?:wrx|sti)\b/i.test(fields.get('vehicle')||'') &&
    !/\b(?:ecutek|porsche|hondata|brz|gr86)\b/i.test([fields.get('platform'),fields.get('tuning_interest'),fields.get('service')].join(' '));
   const detail={inquiryId:submissionId,formId:form.id,subaruSetup,openAIAtSave};
   window.dispatchEvent(new CustomEvent('tuning_inquiry_saved',{detail}));
   if(detail.subaruLeadReceipt)destination.searchParams.set('subaru_inquiry_receipt',submissionId);
   confirmed=true;attempt=undefined;status.textContent='Your inquiry was saved.';
   location.assign(destination.href);
  });
 });
})();
