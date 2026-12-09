(() => {
 document.querySelectorAll('form[data-workspace-inquiry]').forEach(form=>{
  const button=form.querySelector('button[type="submit"],button:not([type]),input[type="submit"]');
  let status=form.querySelector('[data-inquiry-status]');
  if(!status){status=document.createElement('p');status.dataset.inquiryStatus='true';status.setAttribute('role','status');status.setAttribute('aria-live','polite');form.append(status);}
  let previousPayload,submissionId;
  // Preserve the ID across network retries and browser refreshes without storing PII.
  const storageKey='tbk-inquiry-retry:'+location.pathname;
  form.addEventListener('submit',async event=>{
   event.preventDefault();if(button.disabled)return;button.disabled=true;
   const fields=new URLSearchParams(new FormData(form));
   fields.delete('_next');fields.delete('_template');fields.delete('_subject');fields.delete('submission_id');
   fields.set('inquiry_page',location.pathname);
   const payload=fields.toString();
   const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload));
   const fingerprint=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
   if(previousPayload!==payload){
    submissionId=crypto.randomUUID();previousPayload=payload;
    try{const saved=JSON.parse(sessionStorage.getItem(storageKey)||'null');if(saved?.fingerprint===fingerprint&&Date.now()-saved.time<86400000)submissionId=saved.id;sessionStorage.setItem(storageKey,JSON.stringify({id:submissionId,fingerprint,time:Date.now()}));}catch{}
   }
   fields.set('submission_id',submissionId);button.disabled=true;status.textContent='Saving your inquiry…';
   // Reuse the existing anonymous, revocable measurement context. Saving a
   // form never qualifies it. Tokens never enter email, URLs or form details.
   const preparation={};
   window.dispatchEvent(new CustomEvent('tuning_inquiry_prepare',{detail:preparation}));
   try{const token=await preparation.measurement;if(/^[a-f0-9]{64}$/.test(token||'')){fields.set('measurement_token',token);fields.set('measurement_ads','yes');}}catch{}
   try{
    const response=await fetch(form.action,{method:'POST',body:fields,headers:{Accept:'application/json'}});
    const result=await response.json();
    if(!response.ok||result.saved!==true||result.inquiryId!==submissionId){if(response.status===409){previousPayload=undefined;try{sessionStorage.removeItem(storageKey);}catch{}}throw Error(result.error||'Your inquiry could not be saved. Please retry or email keith@tunedbykeith.com.');}
   }catch(error){status.textContent=error instanceof TypeError||error instanceof SyntaxError?'Could not reach the inquiry service. Your details are still here. Retry or email keith@tunedbykeith.com.':error.message;button.disabled=false;return;}
   const source=new URLSearchParams(location.search),destination=new URL('/inquiry-received.html',location.origin);
   let internal=source.get('tbk_test')==='1'||source.get('tbk_owner')==='1'||source.get('utm_source')==='qa'&&source.get('utm_medium')==='test';
   try{internal=internal||sessionStorage.getItem('tbk-measurement-test')==='1'||localStorage.getItem('tbk-owner-exclude-v1')==='1';}catch{}
   if(internal)destination.searchParams.set('tbk_test','1');
   try{sessionStorage.removeItem(storageKey);sessionStorage.setItem('tbk-inquiry-pending',JSON.stringify({time:Date.now(),receipt:submissionId,workspace_saved:true,inquiry_page:location.pathname,build_source:source.get('build')}));destination.searchParams.set('inquiry_receipt',submissionId);}catch{}
   const detail={inquiryId:submissionId,formId:form.id};
   window.dispatchEvent(new CustomEvent('tuning_inquiry_saved',{detail}));
   if(detail.subaruLeadReceipt)destination.searchParams.set('subaru_inquiry_receipt',submissionId);
   location.assign(destination.href);
  });
 });
})();
