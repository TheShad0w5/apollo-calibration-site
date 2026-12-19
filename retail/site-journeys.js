(()=>{'use strict';
 // Put the inquiry within reach of paid visitors without recording their visit.
 const paidPages=new Set(['/subaru-wrx-sti-tuning.html','/2022-plus-wrx-etuning.html','/2015-2021-wrx-etuning.html','/ej-wrx-sti-etuning.html']);
 const campaign=new URLSearchParams(location.search);
 const paidVisit=(campaign.get('utm_source')==='google'&&campaign.get('utm_medium')==='cpc')||(campaign.get('utm_source')==='chatgpt'&&campaign.get('utm_medium')==='paid');
 if(paidPages.has(location.pathname)&&paidVisit){const inquiry=document.getElementById('inquiry-form')?.closest('details.journey-details');if(inquiry)inquiry.open=true;}
 function revealTarget(){let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return;}if(!id)return;const target=document.getElementById(id);if(!target)return;let node=target,changed=false;while(node){if(node.tagName==='DETAILS'&&!node.open){node.open=true;changed=true;}node=node.parentElement;}if(changed)(window.requestAnimationFrame||window.setTimeout)(()=>target.scrollIntoView({block:'start'}));}
 window.addEventListener('hashchange',revealTarget);revealTarget();
 const search=document.getElementById('library-search');if(search){const updateGroups=()=>{const active=search.value.trim().length>0;for(const section of document.querySelectorAll('.resource-group')){const detail=section.closest('.journey-details');if(detail){detail.hidden=active&&section.hidden;detail.open=active&&!section.hidden;}}};search.addEventListener('input',updateGroups);document.getElementById('library-search-clear')?.addEventListener('click',updateGroups);}
})();


(()=>{'use strict';
 for(const video of document.querySelectorAll('main video')){
  let note=null,link=null,message=null,ready=false;
  function fileUrl(){
   let base;try{base=new URL(document.baseURI);}catch{return null;}
   const declared=[video.getAttribute('src'),...Array.from(video.querySelectorAll('source')).map(s=>s.getAttribute('src'))].filter(Boolean);
   const allowed=[];for(const src of declared){try{const u=new URL(src,base);if(['http:','https:'].includes(u.protocol)&&u.origin===base.origin&&u.pathname.startsWith('/assets/')&&/\.mp4$/i.test(u.pathname))allowed.push(u.href);}catch{}}
   return allowed.includes(video.currentSrc)?video.currentSrc:allowed[0]||null;
  }
  function show(){
   const url=fileUrl();if(!url)return;ready=false;
   if(!note){
    note=document.createElement('div');note.className='video-recovery';note.setAttribute('role','status');
    message=document.createElement('p');link=document.createElement('a');link.textContent='Open video file →';
    const label=video.getAttribute('aria-label');if(label)link.setAttribute('aria-label','Open video file — '+label);
    note.append(message,link);video.insertAdjacentElement('afterend',note);
    note.addEventListener('focusout',()=>setTimeout(()=>{if(ready&&!note.contains(document.activeElement))note.hidden=true;},0));
   }
   message.textContent='This video could not play here. You can open the file directly.';link.href=url;note.hidden=false;
  }
  function recovered(){
   ready=true;if(!note)return;
   if(note.contains(document.activeElement)){message.textContent='The video is ready. You can also open the file directly.';return;}
   note.hidden=true;
  }
  video.addEventListener('error',event=>{const sources=video.querySelectorAll('source');if(event.target===video||(sources.length===1&&event.target===sources[0]))show();},true);
  video.addEventListener('loadeddata',recovered);video.addEventListener('canplay',recovered);
  if(video.error||video.networkState===3)show();
 }
})();

// Keep the section heading for navigation when the disclosure already names it.
(() => {
  const label = element => element.textContent.trim().replace(/\s+/g, ' ');
  for (const section of document.querySelectorAll('main details.journey-details > .journey-detail-content > section.section:first-child:not(.resource-group)')) {
    const summary = section.parentElement.previousElementSibling;
    const title = section.querySelector(':scope > h2:first-of-type');
    if (!summary || summary.tagName !== 'SUMMARY' || !title || title.children.length ||
        title.attributes.length || !label(title) || label(summary) !== label(title)) continue;
    title.classList.add('journey-repeated-title');
  }
})();
